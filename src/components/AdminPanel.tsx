import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { collection, query, orderBy, doc, getDoc, getDocs, where, setDoc, updateDoc, deleteField } from 'firebase/firestore';
import { ref, set as rtdbSet } from 'firebase/database';
import { db, realtimeDb } from '@/config/firebase';
import { PeriodEntry } from '@/types/period';
import { Calendar, User, Activity, TrendingUp, BarChart3, Clock, Heart, Target, AlertCircle, Users, Zap, X, Droplet, Brain, Moon, Smile, ThermometerSun, Wind, Sparkles, Coffee, ShowerHead, Dumbbell, BookOpen, Apple, Star, MessageCircle } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, ResponsiveContainer, BarChart, Bar, PieChart, Pie, Cell } from 'recharts';
import { calculateAverageCycleLength, getPredictedPeriods } from '@/utils/periodCalculations';
import UserEntriesView from './UserEntriesView';
import PartnerProfileForm, { PartnerProfile } from './PartnerProfileForm';
import { motion } from 'framer-motion';

interface AdminOverride {
  cycleLength?: number;
  lastPeriodStart?: string;
  periodLength?: number;
  note?: string;
  correctedAt?: string;
  correctedBy?: string;
}

interface UserLog extends PeriodEntry {
  userId: string;
  userName: string;
  userEmail: string;
}

interface User {
  id: string;
  name: string;
  email: string;
  photoURL?: string;
  lastLogin?: string;
  totalLogs?: number;
  lastLogDate?: string;
  lastSymptoms?: string[];
  lastMood?: string;
  accountCreated?: string;
  loginFrequency?: number;
  averageCycleLength?: number;
  cycleRegularity?: string;
  /** Firestore `users/{uid}.chatAccess` — missing treated as false */
  chatAccess?: boolean;
  isAdmin?: boolean;
}

interface DetailedAnalytics {
  // Basic Info
  email: string;
  name: string;
  photoURL?: string;
  lastLogin?: string;
  accountCreated?: string;
  
  // Entry Analytics
  totalEntries: number;
  lastActivity?: string;
  entriesLast30Days: number;
  averageEntriesPerWeek: number;
  
  // Cycle Analytics
  averageCycleLength: number;
  cycleRegularity: string;
  cyclePredictionAccuracy: number;
  totalCycles: number;
  
  // Symptom Analytics
  topSymptoms: [string, number][];
  lastSymptoms?: string[];
  totalUniqueSymptoms: number;
  symptomTrends: { name: string; count: number; month: string }[];
  
  // Mood Analytics
  lastMood?: string;
  moodTrends: { mood: string; count: number }[];
  averageMoodScore: number;
  
  // Engagement Analytics
  loginFrequency: number;
  longestStreak: number;
  currentStreak: number;
  
  // Charts Data
  cycleChartData: { month: string; length: number }[];
  symptomChartData: { name: string; value: number }[];
  moodChartData: { date: string; mood: number }[];
  activityChartData: { date: string; entries: number }[];
  flowChartData: { name: string; value: number }[];

  // Phase Prediction
  currentPhase?: string;
  currentDayOfCycle?: number;
  daysUntilNextPeriod?: number;
  nextPeriodDate?: string;
  nextPeriodDates?: string[];
  periodLengthEstimate?: number;
}

const isUserOnline = (lastLogin?: string) => {
  if (!lastLogin) return false;
  const last = new Date(lastLogin).getTime();
  const now = Date.now();
  // Consider online if last login within 5 minutes (300,000 ms)
  return now - last < 5 * 60 * 1000;
};

const AdminPanel = () => {
  const { user: adminUser } = useAuth();
  const [userLogs, setUserLogs] = useState<UserLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [users, setUsers] = useState<User[]>([]);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [userAnalytics, setUserAnalytics] = useState<DetailedAnalytics | null>(null);
  const [analyticsLoading, setAnalyticsLoading] = useState(false);
  const [userEntries, setUserEntries] = useState<PeriodEntry[]>([]);

  // Top-level view
  const [adminView, setAdminView] = useState<'users' | 'profile'>('users');

  // Partner profile (loaded once for use in Partner Guide tips)
  const [partnerProfile, setPartnerProfile] = useState<PartnerProfile | null>(null);

  // Admin override/correction state
  const [existingOverride, setExistingOverride] = useState<AdminOverride | null>(null);
  const [overrideCycleLength, setOverrideCycleLength] = useState('');
  const [overrideLastPeriodStart, setOverrideLastPeriodStart] = useState('');
  const [overridePeriodLength, setOverridePeriodLength] = useState('');
  const [overrideNote, setOverrideNote] = useState('');
  const [savingOverride, setSavingOverride] = useState(false);
  const [chatAccessSavingId, setChatAccessSavingId] = useState<string | null>(null);

  const fetchDashboardData = useCallback(async () => {
    setLoading(true);
    try {
      const [usersSnapshot, entriesSnapshot] = await Promise.all([
        getDocs(collection(db, 'users')),
        getDocs(query(collection(db, 'periodEntries'), orderBy('date', 'desc'))),
      ]);

      const userMap = new Map<
        string,
        {
          name: string;
          email: string;
          photoURL: string;
          lastLogin: string;
          chatAccess: boolean;
          isAdmin: boolean;
        }
      >();
      for (const docSnap of usersSnapshot.docs) {
        const data = docSnap.data();
        userMap.set(docSnap.id, {
          name: data.name || '',
          email: data.email || '',
          photoURL: data.photoURL || '',
          lastLogin: data.lastLogin || '',
          chatAccess: !!data.chatAccess,
          isAdmin: !!data.isAdmin,
        });
      }

      const entriesByUser = new Map<string, PeriodEntry[]>();
      const logs: UserLog[] = [];
      for (const docSnap of entriesSnapshot.docs) {
        const data = docSnap.data() as PeriodEntry & { userId: string };
        const userData = userMap.get(data.userId);
        logs.push({
          ...data,
          userId: data.userId,
          userName: userData?.name || 'Unknown',
          userEmail: userData?.email || 'Unknown',
        });
        if (!entriesByUser.has(data.userId)) entriesByUser.set(data.userId, []);
        entriesByUser.get(data.userId)!.push({
          id: docSnap.id,
          userId: data.userId,
          date: data.date,
          flow: data.flow,
          symptoms: data.symptoms,
          mood: data.mood,
          notes: data.notes,
          isFirstDayOfCycle: data.isFirstDayOfCycle || false,
        });
      }

      setUserLogs(logs);

      const userList: User[] = [];
      for (const [userId, info] of userMap.entries()) {
        const entries = entriesByUser.get(userId) || [];
        const totalLogs = entries.length;
        const lastLogDate = entries.length > 0 ? entries.map(e => e.date).sort().reverse()[0] : null;
        const lastEntry = entries.length > 0 ? entries.sort((a, b) => b.date.localeCompare(a.date))[0] : undefined;
        userList.push({
          id: userId,
          name: info.name,
          email: info.email,
          photoURL: info.photoURL,
          lastLogin: info.lastLogin,
          totalLogs,
          lastLogDate,
          lastSymptoms: lastEntry?.symptoms || [],
          lastMood: lastEntry?.mood || '',
          chatAccess: info.chatAccess,
          isAdmin: info.isAdmin,
        });
      }
      setUsers(userList);
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  /**
   * Admin-only write for chat visibility.
   * Firestore `chatAccess` + RTDB mirror `userChatAccess/{uid}` for database.rules.json.
   * Cloud Function `syncUserAccessMirrors` also syncs on user doc writes.
   */
  const handleChatAccessToggle = async (target: User, enabled: boolean) => {
    if (target.isAdmin) return;
    setChatAccessSavingId(target.id);
    const previous = !!target.chatAccess;
    setUsers((prev) =>
      prev.map((u) => (u.id === target.id ? { ...u, chatAccess: enabled } : u))
    );
    try {
      await updateDoc(doc(db, 'users', target.id), { chatAccess: enabled });
      // Best-effort RTDB mirror (needs userAdmin/{adminUid}=true once via Functions/Console)
      try {
        await rtdbSet(ref(realtimeDb, `userChatAccess/${target.id}`), enabled);
      } catch (mirrorErr) {
        console.warn(
          'RTDB userChatAccess mirror failed (deploy syncUserAccessMirrors or set userAdmin in Console):',
          mirrorErr,
        );
      }
    } catch (error) {
      console.error('Error updating chat access:', error);
      setUsers((prev) =>
        prev.map((u) => (u.id === target.id ? { ...u, chatAccess: previous } : u))
      );
    } finally {
      setChatAccessSavingId(null);
    }
  };

  // Load partner profile for personalised tips in analytics
  useEffect(() => {
    if (!adminUser) return;
    getDoc(doc(db, 'adminProfile', adminUser.uid)).then(snap => {
      if (snap.exists() && snap.data()?.partnerProfile) {
        setPartnerProfile(snap.data()!.partnerProfile as PartnerProfile);
      }
    }).catch(() => {});
  }, [adminUser]);

  const handleViewAnalytics = async (user: User) => {
    setSelectedUser(user);
    setAnalyticsLoading(true);
    // Reset override form
    setExistingOverride(null);
    setOverrideCycleLength('');
    setOverrideLastPeriodStart('');
    setOverridePeriodLength('');
    setOverrideNote('');
    
    try {
      // Fetch period entries for this user - try without orderBy first
      let entries: PeriodEntry[] = [];
      
      try {
        // Try with orderBy first
        const q = query(collection(db, 'periodEntries'), where('userId', '==', user.id), orderBy('date', 'desc'));
        const querySnapshot = await getDocs(q);
        
        console.log('Fetching entries for user:', user.id);
        console.log('Query snapshot size:', querySnapshot.size);
        
        querySnapshot.forEach((doc) => {
          const data = doc.data();
          console.log('Entry data:', data);
          entries.push({
            id: doc.id,
            userId: data.userId,
            date: data.date,
            flow: data.flow || 'none',
            symptoms: data.symptoms || [],
            mood: data.mood || '',
            notes: data.notes || '',
            isFirstDayOfCycle: data.isFirstDayOfCycle || false,
          });
        });
      } catch (queryError) {
        console.warn('Index required for ordered user entries; using simple query instead.');
        // If compound index is not set up, try without orderBy
        const simpleQ = query(collection(db, 'periodEntries'), where('userId', '==', user.id));
        const simpleSnapshot = await getDocs(simpleQ);
        
        console.log('Simple query snapshot size:', simpleSnapshot.size);
        
        simpleSnapshot.forEach((doc) => {
          const data = doc.data();
          entries.push({
            id: doc.id,
            userId: data.userId,
            date: data.date,
            flow: data.flow || 'none',
            symptoms: data.symptoms || [],
            mood: data.mood || '',
            notes: data.notes || '',
            isFirstDayOfCycle: data.isFirstDayOfCycle || false,
          });
        });
        
        // Sort entries by date manually
        entries.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
      }
      
      console.log('Total entries fetched:', entries.length);

      // Fetch user document for additional info + existing override
      const userDoc = await getDoc(doc(db, 'users', user.id));
      const userData = userDoc.data();
      const accountCreated = userData?.createdAt || userData?.accountCreated || 'Unknown';
      const existingOvr: AdminOverride | null = userData?.adminOverride || null;
      setExistingOverride(existingOvr);
      if (existingOvr) {
        setOverrideCycleLength(existingOvr.cycleLength ? String(existingOvr.cycleLength) : '');
        setOverrideLastPeriodStart(existingOvr.lastPeriodStart || '');
        setOverridePeriodLength(existingOvr.periodLength ? String(existingOvr.periodLength) : '');
        setOverrideNote(existingOvr.note || '');
      }

      // Basic calculations
      const totalEntries = entries.length;
      const lastActivity = entries.length > 0 ? entries[0].date : undefined;
      const sortedEntries = entries.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
      const lastEntry = sortedEntries[0];

      // Calculate entries in last 30 days
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
      const entriesLast30Days = entries.filter(e => new Date(e.date) >= thirtyDaysAgo).length;
      
      // Calculate average entries per week
      const firstEntryDate = entries.length > 0 ? new Date(Math.min(...entries.map(e => new Date(e.date).getTime()))) : new Date();
      const weeksActive = Math.max(1, Math.ceil((Date.now() - firstEntryDate.getTime()) / (1000 * 60 * 60 * 24 * 7)));
      const averageEntriesPerWeek = Math.round((totalEntries / weeksActive) * 10) / 10;

      // Cycle Analytics
      const averageCycleLength = calculateAverageCycleLength(entries);
      const firstDayEntries = entries.filter(e => e.isFirstDayOfCycle);
      const totalCycles = firstDayEntries.length;
      
      // Calculate cycle regularity
      let cycleRegularity = 'Not enough data';
      if (firstDayEntries.length >= 3) {
        const cycleLengths = [];
        for (let i = 1; i < firstDayEntries.length; i++) {
          const prevDate = new Date(firstDayEntries[i - 1].date);
          const currentDate = new Date(firstDayEntries[i].date);
          const cycleLength = Math.round((prevDate.getTime() - currentDate.getTime()) / (1000 * 60 * 60 * 24));
          if (cycleLength > 0) cycleLengths.push(cycleLength);
        }
        
        if (cycleLengths.length > 0) {
          const avg = cycleLengths.reduce((a, b) => a + b, 0) / cycleLengths.length;
          const variance = cycleLengths.reduce((acc, length) => acc + Math.pow(length - avg, 2), 0) / cycleLengths.length;
          const standardDeviation = Math.sqrt(variance);
          
          if (standardDeviation <= 2) cycleRegularity = 'Very Regular';
          else if (standardDeviation <= 4) cycleRegularity = 'Regular';
          else cycleRegularity = 'Irregular';
        }
      }

      // Symptom Analytics
      const symptomCount: Record<string, number> = {};
      const symptomsByMonth: Record<string, Record<string, number>> = {};
      
      entries.forEach(entry => {
        const month = new Date(entry.date).toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
        if (!symptomsByMonth[month]) symptomsByMonth[month] = {};
        
        entry.symptoms.forEach(symptom => {
          symptomCount[symptom] = (symptomCount[symptom] || 0) + 1;
          symptomsByMonth[month][symptom] = (symptomsByMonth[month][symptom] || 0) + 1;
        });
      });

      const topSymptoms = Object.entries(symptomCount)
        .sort(([, a], [, b]) => b - a)
        .slice(0, 5) as [string, number][];

      const totalUniqueSymptoms = Object.keys(symptomCount).length;
      
      const symptomTrends = Object.entries(symptomsByMonth).flatMap(([month, symptoms]) =>
        Object.entries(symptoms).map(([name, count]) => ({ name, count, month }))
      );

      // Mood Analytics
      const moodCount: Record<string, number> = {};
      const moodValues: Record<string, number> = {
        'happy': 5, 'content': 4, 'neutral': 3, 'sad': 2, 'angry': 1, 'anxious': 2, 'excited': 5
      };
      
      entries.forEach(entry => {
        if (entry.mood) {
          moodCount[entry.mood] = (moodCount[entry.mood] || 0) + 1;
        }
      });

      const moodTrends = Object.entries(moodCount).map(([mood, count]) => ({ mood, count }));
      const averageMoodScore = entries.length > 0 ? 
        entries.reduce((sum, entry) => sum + (moodValues[entry.mood] || 3), 0) / entries.length : 3;

      // Engagement Analytics
      const loginFrequency = user.loginFrequency || 0;
      
      // Calculate streaks (consecutive days with entries)
      const entryDates = entries.map(e => e.date).sort();
      let currentStreak = 0;
      let longestStreak = 0;
      let tempStreak = 1;
      
      if (entryDates.length > 0) {
        for (let i = 1; i < entryDates.length; i++) {
          const prevDate = new Date(entryDates[i - 1]);
          const currDate = new Date(entryDates[i]);
          const daysDiff = Math.abs((currDate.getTime() - prevDate.getTime()) / (1000 * 60 * 60 * 24));
          
          if (daysDiff === 1) {
            tempStreak++;
          } else {
            longestStreak = Math.max(longestStreak, tempStreak);
            tempStreak = 1;
          }
        }
        longestStreak = Math.max(longestStreak, tempStreak);
        
        // Current streak (from most recent entry)
        const today = new Date();
        const lastEntryDate = new Date(entryDates[entryDates.length - 1]);
        const daysSinceLastEntry = Math.floor((today.getTime() - lastEntryDate.getTime()) / (1000 * 60 * 60 * 24));
        currentStreak = daysSinceLastEntry <= 1 ? 1 : 0;
      }

      // Real cycle lengths from actual first-day entries (no random data)
      const sortedFirstDaysSorted = [...firstDayEntries].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
      const realCycleLengths: { month: string; length: number }[] = [];
      for (let i = 1; i < sortedFirstDaysSorted.length; i++) {
        const prev = new Date(sortedFirstDaysSorted[i - 1].date);
        const curr = new Date(sortedFirstDaysSorted[i].date);
        const length = Math.round((curr.getTime() - prev.getTime()) / (1000 * 60 * 60 * 24));
        if (length >= 18 && length <= 45) {
          realCycleLengths.push({
            month: curr.toLocaleDateString('en-US', { month: 'short', year: '2-digit' }),
            length
          });
        }
      }
      const cycleChartData = realCycleLengths.slice(-8);

      const symptomChartData = topSymptoms.map(([name, value]) => ({ name, value }));

      const moodChartData = [...entries]
        .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
        .slice(-14)
        .map(entry => ({
          date: new Date(entry.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
          mood: moodValues[entry.mood] || 3
        }));

      const activityChartData = Array.from({ length: 30 }, (_, i) => {
        const date = new Date();
        date.setDate(date.getDate() - (29 - i));
        const dateStr = date.toISOString().split('T')[0];
        const entriesOnDate = entries.filter(e => e.date === dateStr).length;
        return {
          date: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
          entries: entriesOnDate
        };
      });

      // Flow intensity chart
      const flowCount: Record<string, number> = { light: 0, medium: 0, heavy: 0 };
      entries.forEach(e => { if (e.flow && e.flow !== 'none' && flowCount[e.flow] !== undefined) flowCount[e.flow]++; });
      const flowChartData = Object.entries(flowCount).filter(([, v]) => v > 0).map(([name, value]) => ({ name, value }));

      // Prediction accuracy based on real standard deviation (more accurate formula)
      let cyclePredictionAccuracy = 0;
      if (realCycleLengths.length >= 1) {
        const lengths = realCycleLengths.map(r => r.length);
        const avg = lengths.reduce((a, b) => a + b, 0) / lengths.length;
        const sd = lengths.length > 1
          ? Math.sqrt(lengths.reduce((acc, l) => acc + Math.pow(l - avg, 2), 0) / lengths.length)
          : 0;
        // SD 0 = 98%, SD 7 = ~50%
        cyclePredictionAccuracy = Math.round(Math.max(50, Math.min(98, 98 - (sd * 7))));
      } else if (totalCycles >= 1) {
        cyclePredictionAccuracy = 60;
      }

      // Current phase prediction — apply admin override values first
      let currentPhase: string | undefined;
      let currentDayOfCycle: number | undefined;
      let daysUntilNextPeriod: number | undefined;
      let nextPeriodDate: string | undefined;
      const nextPeriodDates: string[] = [];
      let periodLengthEstimate = 5;

      const overrideLastPeriodStart = existingOvr?.lastPeriodStart
        ? new Date(existingOvr.lastPeriodStart + 'T00:00:00')
        : null;
      const overrideCycleLen = existingOvr?.cycleLength || null;
      const overridePeriodLen = existingOvr?.periodLength || null;

      const hasEnoughForPhase = sortedFirstDaysSorted.length > 0 || overrideLastPeriodStart;

      if (hasEnoughForPhase) {
        const rawLastFirstDay = sortedFirstDaysSorted.length > 0
          ? sortedFirstDaysSorted[sortedFirstDaysSorted.length - 1]
          : null;
        const lastPeriodStart = overrideLastPeriodStart
          || new Date(rawLastFirstDay!.date + 'T00:00:00');
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const daysSinceStart = Math.floor((today.getTime() - lastPeriodStart.getTime()) / 86400000);
        const cycleLen = overrideCycleLen || (averageCycleLength > 0 ? averageCycleLength : 28);
        const dayOfCycleRaw = daysSinceStart % cycleLen;
        currentDayOfCycle = dayOfCycleRaw + 1;
        daysUntilNextPeriod = cycleLen - dayOfCycleRaw;

        // Estimate period length
        if (overridePeriodLen) {
          periodLengthEstimate = overridePeriodLen;
        } else if (sortedFirstDaysSorted.length >= 2) {
          const lastTwoFirstDays = sortedFirstDaysSorted.slice(-2);
          const cyclePeriodEntries = entries.filter(e => {
            const d = new Date(e.date + 'T00:00:00');
            return d >= new Date(lastTwoFirstDays[0].date + 'T00:00:00') && d < new Date(lastTwoFirstDays[1].date + 'T00:00:00') && (e.flow === 'light' || e.flow === 'medium' || e.flow === 'heavy');
          });
          if (cyclePeriodEntries.length > 0) periodLengthEstimate = Math.min(cyclePeriodEntries.length, 7);
        }

        const ovulationDay = cycleLen - 14;
        if (currentDayOfCycle <= periodLengthEstimate) currentPhase = 'period';
        else if (currentDayOfCycle <= ovulationDay - 3) currentPhase = 'follicular';
        else if (currentDayOfCycle <= ovulationDay + 2) currentPhase = 'ovulation';
        else if (currentDayOfCycle <= cycleLen - 5) currentPhase = 'luteal';
        else currentPhase = 'pms';

        // Next 3 period predictions
        for (let i = 1; i <= 3; i++) {
          const nextD = new Date(lastPeriodStart);
          nextD.setDate(lastPeriodStart.getDate() + cycleLen * i);
          nextPeriodDates.push(nextD.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }));
        }
        nextPeriodDate = nextPeriodDates[0];
      }

      const detailedAnalytics: DetailedAnalytics = {
        // Basic Info
        email: user.email,
        name: user.name,
        photoURL: user.photoURL,
        lastLogin: user.lastLogin,
        accountCreated,
        
        // Entry Analytics
        totalEntries,
        lastActivity,
        entriesLast30Days,
        averageEntriesPerWeek,
        
        // Cycle Analytics
        averageCycleLength,
        cycleRegularity,
        cyclePredictionAccuracy,
        totalCycles,
        
        // Symptom Analytics
        topSymptoms,
        lastSymptoms: lastEntry?.symptoms,
        totalUniqueSymptoms,
        symptomTrends,
        
        // Mood Analytics
        lastMood: lastEntry?.mood,
        moodTrends,
        averageMoodScore: Math.round(averageMoodScore * 10) / 10,
        
        // Engagement Analytics
        loginFrequency,
        longestStreak,
        currentStreak,
        
        // Charts Data
        cycleChartData,
        symptomChartData,
        moodChartData,
        activityChartData,
        flowChartData,

        // Phase Prediction
        currentPhase,
        currentDayOfCycle,
        daysUntilNextPeriod,
        nextPeriodDate,
        nextPeriodDates,
        periodLengthEstimate,
      };

      setUserAnalytics(detailedAnalytics);
      setUserEntries(entries); // Store entries for the UserEntriesView
    } catch (error) {
      console.error('Error fetching user analytics:', error);
      // Set empty analytics data in case of error
      setUserAnalytics({
        email: user.email,
        name: user.name,
        photoURL: user.photoURL,
        lastLogin: user.lastLogin,
        accountCreated: 'Unknown',
        totalEntries: 0,
        lastActivity: undefined,
        entriesLast30Days: 0,
        averageEntriesPerWeek: 0,
        averageCycleLength: 0,
        cycleRegularity: 'Not enough data',
        cyclePredictionAccuracy: 0,
        totalCycles: 0,
        topSymptoms: [],
        lastSymptoms: [],
        totalUniqueSymptoms: 0,
        symptomTrends: [],
        lastMood: '',
        moodTrends: [],
        averageMoodScore: 0,
        loginFrequency: 0,
        longestStreak: 0,
        currentStreak: 0,
        cycleChartData: [],
        symptomChartData: [],
        moodChartData: [],
        activityChartData: [],
        flowChartData: [],
      });
      setUserEntries([]);
    }
    
    setAnalyticsLoading(false);
  };

  const closeAnalytics = () => {
    setSelectedUser(null);
    setUserAnalytics(null);
    setUserEntries([]);
    setExistingOverride(null);
    setOverrideCycleLength('');
    setOverrideLastPeriodStart('');
    setOverridePeriodLength('');
    setOverrideNote('');
  };

  const saveAdminOverride = async () => {
    if (!selectedUser) return;
    setSavingOverride(true);
    try {
      const noteVal = overrideNote.trim();
      const override: Record<string, unknown> = {
        correctedAt: new Date().toISOString(),
        correctedBy: 'admin',
      };
      if (noteVal) override.note = noteVal;
      if (overrideCycleLength) override.cycleLength = Number(overrideCycleLength);
      if (overrideLastPeriodStart) override.lastPeriodStart = overrideLastPeriodStart;
      if (overridePeriodLength) override.periodLength = Number(overridePeriodLength);

      await setDoc(doc(db, 'users', selectedUser.id), { adminOverride: override }, { merge: true });
      setExistingOverride(override as AdminOverride);
      // Re-run analytics so Overview, Predictions, Partner Guide immediately reflect the correction
      handleViewAnalytics(selectedUser);
    } catch (err) {
      console.error('Error saving override:', err);
    } finally {
      setSavingOverride(false);
    }
  };

  const clearAdminOverride = async () => {
    if (!selectedUser) return;
    setSavingOverride(true);
    try {
      await updateDoc(doc(db, 'users', selectedUser.id), { adminOverride: deleteField() });
      setExistingOverride(null);
      setOverrideCycleLength('');
      setOverrideLastPeriodStart('');
      setOverridePeriodLength('');
      setOverrideNote('');
      handleViewAnalytics(selectedUser);
    } catch (err) {
      console.error('Error clearing override:', err);
    } finally {
      setSavingOverride(false);
    }
  };

  // Helper to filter entries by time
  const filterEntriesByPeriod = (entries: PeriodEntry[], period: '1d' | '1w' | '1y') => {
    const now = new Date();
    let cutoff = new Date();
    if (period === '1d') cutoff.setDate(now.getDate() - 1);
    if (period === '1w') cutoff.setDate(now.getDate() - 7);
    if (period === '1y') cutoff.setFullYear(now.getFullYear() - 1);
    return entries.filter(e => new Date(e.date) >= cutoff);
  };


  if (loading) {
    return (
      <div className="flex min-h-64 items-center justify-center">
        <p className="text-[0.8125rem] text-muted-foreground">Loading care console…</p>
      </div>
    );
  }

  const onlineCount = users.filter((u) => isUserOnline(u.lastLogin)).length;

  return (
    <div className="mx-auto w-full max-w-lg px-4 pb-32 pt-4 md:max-w-3xl md:px-6 md:pb-28 md:pt-8">
      <header className="rise mb-5 md:mb-7">
        <p className="eyebrow text-primary">{adminView === 'users' ? 'Users' : 'Care'}</p>
        <h1 className="display mt-2 text-[1.85rem] leading-[1.05] md:text-[2.5rem]">
          {adminView === 'users' ? 'All users' : 'Know her better'}
        </h1>
        <p className="mt-2 max-w-md text-[0.875rem] leading-relaxed text-muted-foreground">
          {adminView === 'users'
            ? 'Open care analytics, ping, and stay quietly informed.'
            : 'Likes, health, and comfort — for better care.'}
        </p>
      </header>

      <div
        className="mb-6 flex gap-1 rounded-full border border-hairline bg-card p-1 shadow-card"
        role="tablist"
        aria-label="Users views"
      >
        <button
          type="button"
          role="tab"
          aria-selected={adminView === 'users'}
          onClick={() => setAdminView('users')}
          className={`quiet-ring h-11 flex-1 rounded-full text-[0.8125rem] font-semibold transition-colors ${
            adminView === 'users'
              ? 'bg-charcoal text-white shadow-sm'
              : 'text-foreground/70 hover:bg-coral-soft/60 hover:text-foreground'
          }`}
        >
          All Users
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={adminView === 'profile'}
          onClick={() => setAdminView('profile')}
          className={`quiet-ring h-11 flex-1 rounded-full text-[0.8125rem] font-semibold transition-colors ${
            adminView === 'profile'
              ? 'bg-charcoal text-white shadow-sm'
              : 'text-foreground/70 hover:bg-coral-soft/60 hover:text-foreground'
          }`}
        >
          Her profile
        </button>
      </div>

      {adminView === 'profile' && (
        <PartnerProfileForm
          hideHero
          users={users.map((u) => ({
            id: u.id,
            name: u.name,
            email: u.email,
            photoURL: u.photoURL,
            lastLogin: u.lastLogin,
          }))}
          onSaved={(p) => setPartnerProfile(p)}
        />
      )}

      {adminView === 'users' && (
        <div className="min-w-0">
          <div className="mb-4 flex items-center justify-between gap-3 px-0.5">
            <p className="text-[0.9375rem] font-bold tracking-tight text-foreground">
              {loading ? 'Loading…' : `${users.length} ${users.length === 1 ? 'user' : 'users'}`}
            </p>
            {!loading && users.length > 0 ? (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-coral-soft px-2.5 py-1 text-[0.7rem] font-bold text-primary">
                <span className="h-1.5 w-1.5 rounded-full bg-phase-follicular" aria-hidden />
                {onlineCount} online
              </span>
            ) : null}
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-16">
              <div className="h-7 w-7 animate-spin rounded-full border-2 border-primary border-t-transparent" />
            </div>
          ) : users.length === 0 ? (
            <div className="soft-card border-transparent bg-blush/50 p-10 text-center">
              <Users className="mx-auto mb-3 h-8 w-8 text-primary/50" />
              <p className="text-sm font-medium text-foreground">No users found.</p>
              <p className="mt-1 text-[0.75rem] text-muted-foreground">New accounts show up here.</p>
            </div>
          ) : (
            <>
              {/* Mobile cards */}
              <ul className="space-y-3 md:hidden">
                {users.map((user) => {
                  const online = isUserOnline(user.lastLogin);
                  return (
                    <li key={user.id} className="soft-card overflow-hidden border-hairline/80 !p-0">
                      <div className="border-b border-hairline/60 bg-blush/40 px-4 py-3.5">
                        <div className="flex items-center gap-3">
                          <div className="relative shrink-0">
                            {user.photoURL ? (
                              <img
                                src={user.photoURL}
                                alt=""
                                className="h-11 w-11 rounded-full border border-hairline bg-surface object-cover"
                                onError={(e) => {
                                  (e.target as HTMLImageElement).style.display = 'none';
                                  const fallback = (e.target as HTMLImageElement).nextElementSibling as HTMLElement | null;
                                  if (fallback) fallback.style.display = 'flex';
                                }}
                              />
                            ) : null}
                            <div
                              className={`flex h-11 w-11 items-center justify-center rounded-full border border-primary/15 bg-coral-soft ${user.photoURL ? 'hidden' : ''}`}
                            >
                              <User className="h-4 w-4 text-primary" strokeWidth={1.75} />
                            </div>
                            <span
                              className={`absolute -bottom-0.5 -right-0.5 block h-2.5 w-2.5 rounded-full border-2 border-card ${
                                online ? 'bg-phase-follicular' : 'bg-muted-foreground/40'
                              }`}
                              aria-hidden
                            />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-baseline justify-between gap-2">
                              <p className="truncate text-[0.9375rem] font-bold tracking-tight text-foreground">
                                {user.name}
                              </p>
                              <span
                                className={`shrink-0 text-[0.6875rem] font-semibold ${
                                  online ? 'text-phase-follicular' : 'text-muted-foreground'
                                }`}
                              >
                                {online ? 'Online' : 'Offline'}
                              </span>
                            </div>
                            <p className="mt-0.5 truncate text-[0.8125rem] text-muted-foreground">
                              {user.email}
                            </p>
                          </div>
                        </div>
                      </div>
                      <div className="space-y-3 px-4 py-3.5">
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[0.75rem] text-muted-foreground">
                          <span className="font-semibold text-foreground/70">
                            {user.totalLogs || 0} logs
                          </span>
                          <span className="text-border" aria-hidden>
                            ·
                          </span>
                          <span>
                            {user.lastLogDate
                              ? new Date(user.lastLogDate).toLocaleDateString(undefined, {
                                  month: 'short',
                                  day: 'numeric',
                                })
                              : 'No logs yet'}
                          </span>
                          {user.lastMood ? (
                            <>
                              <span className="text-border" aria-hidden>
                                ·
                              </span>
                              <span className="capitalize">{user.lastMood}</span>
                            </>
                          ) : null}
                        </div>
                        <div className="flex items-center justify-between gap-3 rounded-2xl border border-primary/15 bg-coral-soft/70 px-3.5 py-3">
                          <div className="flex min-w-0 items-center gap-2.5">
                            <MessageCircle className="h-4 w-4 shrink-0 text-primary" strokeWidth={1.75} />
                            <div className="min-w-0">
                              <p className="text-[0.8125rem] font-semibold text-foreground">Chat access</p>
                              <p className="text-[0.6875rem] text-muted-foreground">
                                {user.isAdmin ? 'Admin always on' : 'Show live chat FAB'}
                              </p>
                            </div>
                          </div>
                          <Switch
                            checked={!!user.isAdmin || !!user.chatAccess}
                            disabled={!!user.isAdmin || chatAccessSavingId === user.id}
                            onCheckedChange={(checked) => handleChatAccessToggle(user, checked)}
                            aria-label={`Chat access for ${user.name}`}
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => handleViewAnalytics(user)}
                          className="quiet-ring inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground shadow-sm transition-transform active:scale-[0.98]"
                        >
                          <BarChart3 className="h-4 w-4" strokeWidth={2} />
                          View Analytics
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>

              {/* Desktop table */}
              <div className="soft-card hidden min-w-0 overflow-hidden border-hairline/80 !p-0 md:block">
                <table className="w-full table-fixed text-left">
                  <thead>
                    <tr className="border-b border-hairline bg-blush/70">
                      <th className="w-[32%] min-w-0 px-4 py-2.5 text-[0.6875rem] font-bold uppercase tracking-wider text-muted-foreground">
                        User
                      </th>
                      <th className="w-[12%] min-w-0 px-2 py-2.5 text-[0.6875rem] font-bold uppercase tracking-wider text-muted-foreground">
                        Status
                      </th>
                      <th className="w-[8%] min-w-0 px-2 py-2.5 text-[0.6875rem] font-bold uppercase tracking-wider text-muted-foreground">
                        Logs
                      </th>
                      <th className="w-[14%] min-w-0 px-2 py-2.5 text-[0.6875rem] font-bold uppercase tracking-wider text-muted-foreground">
                        Last log
                      </th>
                      <th className="w-[14%] min-w-0 px-2 py-2.5 text-[0.6875rem] font-bold uppercase tracking-wider text-muted-foreground">
                        Chat
                      </th>
                      <th className="w-[20%] min-w-0 px-3 py-2.5 text-right text-[0.6875rem] font-bold uppercase tracking-wider text-muted-foreground">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.map((user) => {
                      const online = isUserOnline(user.lastLogin);
                      return (
                        <tr
                          key={user.id}
                          className="border-b border-hairline/70 last:border-0 hover:bg-coral-soft/35"
                        >
                          <td className="min-w-0 overflow-hidden px-4 py-3">
                            <div className="flex min-w-0 items-center gap-3">
                              <div className="relative shrink-0">
                                {user.photoURL ? (
                                  <img
                                    src={user.photoURL}
                                    alt=""
                                    className="h-10 w-10 rounded-full border border-hairline bg-surface object-cover"
                                    onError={(e) => {
                                      (e.target as HTMLImageElement).style.display = 'none';
                                      const fallback = (e.target as HTMLImageElement)
                                        .nextElementSibling as HTMLElement | null;
                                      if (fallback) fallback.style.display = 'flex';
                                    }}
                                  />
                                ) : null}
                                <div
                                  className={`flex h-10 w-10 items-center justify-center rounded-full border border-primary/15 bg-coral-soft ${user.photoURL ? 'hidden' : ''}`}
                                >
                                  <User className="h-4 w-4 text-primary" strokeWidth={1.75} />
                                </div>
                              </div>
                              <div className="min-w-0 flex-1 overflow-hidden">
                                <p className="truncate text-[0.875rem] font-bold text-foreground">
                                  {user.name}
                                </p>
                                <p className="mt-0.5 truncate text-[0.75rem] text-muted-foreground">
                                  {user.email}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="min-w-0 overflow-hidden px-2 py-3">
                            <span
                              className={`inline-flex max-w-full items-center gap-1.5 truncate text-[0.75rem] font-semibold ${
                                online ? 'text-phase-follicular' : 'text-muted-foreground'
                              }`}
                            >
                              <span
                                className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                                  online ? 'bg-phase-follicular' : 'bg-muted-foreground/50'
                                }`}
                              />
                              {online ? 'Online' : 'Offline'}
                            </span>
                          </td>
                          <td className="min-w-0 px-2 py-3 text-[0.8125rem] font-semibold tabular-nums text-foreground/80">
                            {user.totalLogs || 0}
                          </td>
                          <td className="min-w-0 overflow-hidden px-2 py-3 text-[0.8125rem] text-muted-foreground">
                            <span className="block truncate">
                              {user.lastLogDate
                                ? new Date(user.lastLogDate).toLocaleDateString(undefined, {
                                    month: 'short',
                                    day: 'numeric',
                                    year: 'numeric',
                                  })
                                : '—'}
                            </span>
                          </td>
                          <td className="min-w-0 overflow-hidden px-2 py-3">
                            <div className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-primary/15 bg-coral-soft/80 px-2 py-1.5">
                              <Switch
                                checked={!!user.isAdmin || !!user.chatAccess}
                                disabled={!!user.isAdmin || chatAccessSavingId === user.id}
                                onCheckedChange={(checked) => handleChatAccessToggle(user, checked)}
                                aria-label={`Chat access for ${user.name}`}
                              />
                              <span className="truncate text-[0.6875rem] font-semibold text-foreground/80">
                                {user.isAdmin ? 'Admin' : user.chatAccess ? 'On' : 'Off'}
                              </span>
                            </div>
                          </td>
                          <td className="min-w-0 px-3 py-3 text-right">
                            <button
                              type="button"
                              onClick={() => handleViewAnalytics(user)}
                              className="quiet-ring inline-flex h-9 max-w-full items-center justify-center gap-1.5 rounded-full bg-primary px-2.5 text-[0.8125rem] font-semibold text-primary-foreground shadow-sm transition-transform active:scale-[0.98]"
                            >
                              <BarChart3 className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
                              <span className="truncate">Analytics</span>
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      )}

      {/* User Analytics Dialog */}
      <Dialog open={selectedUser !== null} onOpenChange={() => closeAnalytics()}>
        <DialogContent className="flex h-[92vh] w-[96vw] max-w-7xl flex-col gap-0 overflow-hidden p-0 md:h-[90vh] md:w-[90vw] [&>button.absolute]:hidden">
          <div className="flex-shrink-0 border-b border-hairline bg-card px-4 py-4 md:px-6 md:py-5">
            <div className="flex items-start justify-between gap-3">
              <div className="flex min-w-0 flex-1 items-center gap-3">
                {userAnalytics?.photoURL ? (
                  <img
                    src={userAnalytics.photoURL}
                    alt={userAnalytics.name}
                    className="h-12 w-12 shrink-0 rounded-full border border-hairline object-cover md:h-14 md:w-14"
                  />
                ) : (
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-hairline bg-coral-soft md:h-14 md:w-14">
                    <User className="h-5 w-5 text-primary md:h-6 md:w-6" strokeWidth={1.5} />
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <h2 className="display truncate text-xl md:text-2xl">{userAnalytics?.name}</h2>
                  <p className="mt-0.5 truncate text-[0.75rem] text-muted-foreground md:text-sm">
                    {userAnalytics?.email}
                  </p>
                  <p className="mt-1.5 text-[0.75rem] font-medium text-muted-foreground">
                    {isUserOnline(userAnalytics?.lastLogin) ? 'Online' : 'Offline'}
                    <span className="mx-1.5 text-border">·</span>
                    {userAnalytics?.totalEntries || 0} entries
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => closeAnalytics()}
                className="quiet-ring flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-hairline bg-surface"
                aria-label="Close"
              >
                <X className="h-4 w-4 text-foreground" strokeWidth={1.5} />
              </button>
            </div>
          </div>

          {analyticsLoading ? (
            <div className="flex items-center justify-center py-16">
              <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
              <span className="ml-3 text-sm text-muted-foreground">Loading care view…</span>
            </div>
          ) : userAnalytics ? (
            <Tabs defaultValue="overview" className="flex min-h-0 w-full flex-1 flex-col">
              <TabsList className="h-auto w-full flex-shrink-0 justify-start gap-1.5 overflow-x-auto rounded-none border-b border-hairline bg-surface p-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                {(
                  [
                    { value: 'overview', label: 'Overview', icon: Activity },
                    { value: 'predictions', label: 'Predict', icon: Target },
                    { value: 'cycles', label: 'Cycles', icon: Calendar },
                    { value: 'symptoms', label: 'Symptoms', icon: Heart },
                    { value: 'mood', label: 'Mood', icon: Smile },
                    { value: 'partner', label: 'Guide', icon: Sparkles },
                    { value: 'corrections', label: 'Fix', icon: Target, dot: !!existingOverride },
                  ] as const
                ).map((tab) => {
                  const Icon = tab.icon;
                  return (
                    <TabsTrigger
                      key={tab.value}
                      value={tab.value}
                      className="relative h-10 shrink-0 rounded-full px-3.5 text-[0.75rem] font-semibold text-muted-foreground data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-none md:px-4 md:text-[0.8125rem]"
                    >
                      <Icon className="mr-1.5 h-3.5 w-3.5" />
                      {tab.label}
                      {'dot' in tab && tab.dot ? (
                        <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-amber-500" />
                      ) : null}
                    </TabsTrigger>
                  );
                })}
              </TabsList>

              {/* Overview Tab - Comprehensive Stats */}
              <TabsContent value="overview" className="flex-1 space-y-4 overflow-y-auto p-4 md:space-y-5 md:p-6">
                {/* Current Phase Quick Banner */}
                {userAnalytics.currentPhase && (
                  <div className="soft-card hero-wash flex items-center gap-3 !p-4">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-card/80 shadow-card">
                      <Droplet className="h-5 w-5 text-primary" strokeWidth={1.75} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-[0.7rem] font-bold uppercase tracking-wider text-muted-foreground">Current phase</p>
                      <p className="mt-0.5 text-sm font-bold capitalize text-foreground">
                        {userAnalytics.currentPhase} · Day {userAnalytics.currentDayOfCycle}
                      </p>
                    </div>
                    {userAnalytics.daysUntilNextPeriod !== undefined && (
                      <div className="shrink-0 text-right">
                        <p className="text-[0.7rem] font-medium text-muted-foreground">Next period</p>
                        <p className="text-sm font-bold text-primary">in {userAnalytics.daysUntilNextPeriod}d</p>
                      </div>
                    )}
                  </div>
                )}
                {/* Key Metrics Grid */}
                <div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
                  <div className="soft-card !p-4">
                    <p className="display text-2xl md:text-3xl">{userAnalytics.totalEntries}</p>
                    <p className="mt-1.5 text-[0.75rem] font-medium text-muted-foreground">Entries</p>
                  </div>
                  <div className="soft-card !p-4">
                    <p className="display text-2xl md:text-3xl">{userAnalytics.totalCycles}</p>
                    <p className="mt-1.5 text-[0.75rem] font-medium text-muted-foreground">Cycles</p>
                  </div>
                  <div className="soft-card !p-4">
                    <p className="display text-2xl md:text-3xl">{userAnalytics.averageCycleLength}<span className="ml-0.5 text-sm font-semibold text-muted-foreground">d</span></p>
                    <p className="mt-1.5 text-[0.75rem] font-medium text-muted-foreground">Avg cycle</p>
                  </div>
                  <div className="soft-card !p-4">
                    <p className="display text-2xl md:text-3xl">{userAnalytics.currentStreak}</p>
                    <p className="mt-1.5 text-[0.75rem] font-medium text-muted-foreground">Streak</p>
                  </div>
                </div>

                {/* Account & Activity Info */}
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2 md:gap-4">
                  <div className="soft-card !p-4 md:!p-5">
                    <h3 className="mb-3 flex items-center gap-2 text-sm font-bold">
                      <User className="h-4 w-4 text-primary" />
                      Account
                    </h3>
                    <div className="space-y-0 text-sm">
                      <div className="flex justify-between gap-3 border-b border-hairline py-2.5">
                        <span className="text-muted-foreground">Created</span>
                        <span className="text-right font-semibold">
                          {userAnalytics.accountCreated !== 'Unknown'
                            ? new Date(userAnalytics.accountCreated).toLocaleDateString('en-US', {
                                month: 'short',
                                day: 'numeric',
                                year: 'numeric',
                              })
                            : 'N/A'}
                        </span>
                      </div>
                      <div className="flex justify-between gap-3 border-b border-hairline py-2.5">
                        <span className="text-muted-foreground">Last login</span>
                        <span className="text-right font-semibold">
                          {userAnalytics.lastLogin
                            ? new Date(userAnalytics.lastLogin).toLocaleDateString('en-US', {
                                month: 'short',
                                day: 'numeric',
                                year: 'numeric',
                              })
                            : 'Never'}
                        </span>
                      </div>
                      <div className="flex justify-between gap-3 py-2.5">
                        <span className="text-muted-foreground">Logins</span>
                        <span className="font-semibold">{userAnalytics.loginFrequency}</span>
                      </div>
                    </div>
                  </div>

                  <div className="soft-card !p-4 md:!p-5">
                    <h3 className="mb-3 flex items-center gap-2 text-sm font-bold">
                      <TrendingUp className="h-4 w-4 text-primary" />
                      Activity
                    </h3>
                    <div className="space-y-0 text-sm">
                      <div className="flex justify-between gap-3 border-b border-hairline py-2.5">
                        <span className="text-muted-foreground">Last 30 days</span>
                        <span className="font-semibold">{userAnalytics.entriesLast30Days}</span>
                      </div>
                      <div className="flex justify-between gap-3 border-b border-hairline py-2.5">
                        <span className="text-muted-foreground">Per week</span>
                        <span className="font-semibold">{userAnalytics.averageEntriesPerWeek}</span>
                      </div>
                      <div className="flex justify-between gap-3 py-2.5">
                        <span className="text-muted-foreground">Best streak</span>
                        <span className="font-semibold">{userAnalytics.longestStreak}d</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Cycle Regularity & Accuracy */}
                <div className="soft-card !p-4 md:!p-5">
                  <h3 className="mb-3 text-sm font-bold">Cycle health</h3>
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                    <div>
                      <p className="mb-1 text-[0.75rem] text-muted-foreground">Regularity</p>
                      <p className="text-lg font-bold">{userAnalytics.cycleRegularity}</p>
                    </div>
                    <div>
                      <p className="mb-1 text-[0.75rem] text-muted-foreground">Prediction accuracy</p>
                      <div className="flex items-center gap-2">
                        <p className="text-lg font-bold">{userAnalytics.cyclePredictionAccuracy}%</p>
                        <Progress value={userAnalytics.cyclePredictionAccuracy} className="h-2 flex-1" />
                      </div>
                    </div>
                    <div>
                      <p className="mb-1 text-[0.75rem] text-muted-foreground">Unique symptoms</p>
                      <p className="text-lg font-bold">{userAnalytics.totalUniqueSymptoms}</p>
                    </div>
                  </div>
                </div>
              </TabsContent>

              {/* Predictions Tab - Comprehensive Predictions & Insights */}
              <TabsContent value="predictions" className="flex-1 space-y-4 overflow-y-auto p-4 md:space-y-5 md:p-6">
                {/* Current Phase Banner */}
                {userAnalytics.currentPhase && userAnalytics.currentDayOfCycle && (
                  <div className="soft-card hero-wash !rounded-2xl !p-5">
                    <p className="text-sm font-medium text-muted-foreground mb-1">Currently in</p>
                    <p className="text-2xl font-bold capitalize text-foreground">{userAnalytics.currentPhase} Phase — Day {userAnalytics.currentDayOfCycle}</p>
                    {userAnalytics.daysUntilNextPeriod !== undefined && (
                      <p className="text-sm text-muted-foreground mt-2">
                        Next period expected in <strong>{userAnalytics.daysUntilNextPeriod} days</strong>
                        {userAnalytics.nextPeriodDate && ` (${userAnalytics.nextPeriodDate})`}
                      </p>
                    )}
                  </div>
                )}

                {/* Next Period Prediction */}
                <div className="soft-card border-primary/15 bg-coral-soft/70 !rounded-2xl !p-6">
                  <h3 className="text-lg font-bold text-foreground mb-4 flex items-center gap-2">
                    <Calendar className="w-5 h-5" />
                    Period Predictions
                  </h3>
                  {userAnalytics.nextPeriodDates && userAnalytics.nextPeriodDates.length > 0 ? (
                    <div className="space-y-3">
                      {userAnalytics.nextPeriodDates.map((date, i) => (
                        <div key={i} className="bg-card rounded-lg p-4 flex items-center justify-between">
                          <div>
                            <p className="text-xs text-muted-foreground mb-0.5">{i === 0 ? 'Next period' : i === 1 ? 'Period after' : 'Further ahead'}</p>
                            <p className="text-lg font-bold text-foreground">{date}</p>
                          </div>
                          <div className="text-right">
                            <p className="text-xs text-muted-foreground mb-1">Confidence</p>
                            <div className="flex items-center gap-2">
                              <p className="text-sm font-bold text-primary">{Math.max(50, userAnalytics.cyclePredictionAccuracy - i * 5)}%</p>
                              <Progress value={Math.max(50, userAnalytics.cyclePredictionAccuracy - i * 5)} className="w-16 h-2" />
                            </div>
                          </div>
                        </div>
                      ))}
                      <p className="text-xs text-muted-foreground px-1">
                        Based on {userAnalytics.totalCycles} tracked cycle{userAnalytics.totalCycles !== 1 ? 's' : ''} · Avg cycle: {userAnalytics.averageCycleLength} days · {userAnalytics.cycleRegularity}
                      </p>
                    </div>
                  ) : (
                    <p className="text-muted-foreground">Insufficient data for predictions. Need at least 1 recorded cycle start.</p>
                  )}
                </div>

                {/* Symptom Predictions */}
                {userAnalytics.topSymptoms && userAnalytics.topSymptoms.length > 0 && (
                  <div className="bg-card rounded-xl p-6 border border-border shadow-sm">
                    <h3 className="text-lg font-bold text-foreground mb-4 flex items-center gap-2">
                      <Heart className="w-5 h-5 text-primary" />
                      Expected Symptoms
                    </h3>
                    <p className="text-sm text-muted-foreground mb-4">Based on historical data, user is likely to experience:</p>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {userAnalytics.topSymptoms.slice(0, 6).map(([symptom, count], idx) => (
                        <div key={idx} className="flex items-center justify-between p-3 bg-surface rounded-lg">
                          <span className="text-sm font-medium text-foreground capitalize">{symptom}</span>
                          <div className="flex items-center gap-2">
                            <span className="text-xs text-muted-foreground">{count}x</span>
                            <div className="w-16 bg-surface-strong rounded-full h-2">
                              <div 
                                className="bg-primary h-2 rounded-full" 
                                style={{ width: `${(count / userAnalytics.totalEntries) * 100}%` }}
                              ></div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Mood Predictions */}
                {userAnalytics.moodTrends && userAnalytics.moodTrends.length > 0 && (
                  <div className="soft-card border-primary/15 bg-blush !rounded-2xl !p-6">
                    <h3 className="text-lg font-bold text-foreground mb-4 flex items-center gap-2">
                      <Smile className="w-5 h-5" />
                      Mood Patterns
                    </h3>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                      {userAnalytics.moodTrends.map((mood, idx) => (
                        <div key={idx} className="bg-card rounded-lg p-3 text-center">
                          <p className="text-2xl font-bold text-foreground">{mood.count}</p>
                          <p className="text-xs text-muted-foreground capitalize mt-1">{mood.mood}</p>
                        </div>
                      ))}
                    </div>
                    {userAnalytics.lastMood && (
                      <div className="mt-4 p-3 bg-card rounded-lg">
                        <p className="text-xs text-muted-foreground">Most Recent Mood</p>
                        <p className="text-lg font-bold text-foreground capitalize">{userAnalytics.lastMood}</p>
                      </div>
                    )}
                  </div>
                )}

                {/* Recent Entry Timeline */}
                <div className="bg-card rounded-xl p-6 border border-border shadow-sm">
                  <h3 className="text-lg font-bold text-foreground mb-4 flex items-center gap-2">
                    <Clock className="w-5 h-5 text-primary" />
                    Recent Entry Timeline
                  </h3>
                  <div className="space-y-3 max-h-96 overflow-y-auto">
                    {userEntries.slice(0, 15).map((entry, idx) => (
                      <div key={idx} className="flex gap-4 p-4 bg-surface rounded-lg border-l-4 border-primary">
                        <div className="flex-shrink-0">
                          <div className="w-12 h-12 rounded-full bg-coral-soft flex items-center justify-center">
                            <Calendar className="w-6 h-6 text-primary" />
                          </div>
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between mb-2">
                            <p className="text-sm font-bold text-foreground">
                              {new Date(entry.date + 'T00:00:00').toLocaleDateString('en-US', { 
                                month: 'long', 
                                day: 'numeric',
                                year: 'numeric'
                              })}
                            </p>
                            {entry.isFirstDayOfCycle && (
                              <Badge className="bg-coral-soft text-primary text-xs border-0">Cycle Start</Badge>
                            )}
                          </div>
                          <div className="grid grid-cols-2 gap-2 text-xs mb-2">
                            {entry.flow && entry.flow !== 'none' && (
                              <div className="flex items-center gap-1">
                                <Droplet className="w-3 h-3 text-primary" />
                                <span className="text-muted-foreground">Flow:</span>
                                <span className="font-medium capitalize">{entry.flow}</span>
                              </div>
                            )}
                            {entry.mood && (
                              <div className="flex items-center gap-1">
                                <Smile className="w-3 h-3 text-primary" />
                                <span className="text-muted-foreground">Mood:</span>
                                <span className="font-medium capitalize">{entry.mood}</span>
                              </div>
                            )}
                          </div>
                          {entry.symptoms && entry.symptoms.length > 0 && (
                            <div className="mb-2">
                              <p className="text-xs text-muted-foreground mb-1">Symptoms:</p>
                              <div className="flex flex-wrap gap-1">
                                {entry.symptoms.map((symptom, sidx) => (
                                  <span key={sidx} className="text-xs px-2 py-0.5 bg-card text-foreground rounded-full border border-border">
                                    {symptom}
                                  </span>
                                ))}
                              </div>
                            </div>
                          )}
                          {entry.notes && (
                            <p className="text-xs text-muted-foreground italic line-clamp-2">
                              "{entry.notes}"
                            </p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </TabsContent>

              {/* Cycles Tab - Detailed Cycle Analysis */}
              <TabsContent value="cycles" className="flex-1 space-y-4 overflow-y-auto p-4 md:space-y-5 md:p-6">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="soft-card border-hairline bg-blush !rounded-2xl !p-6">
                    <Calendar className="w-8 h-8 text-primary mb-3" />
                    <p className="text-3xl font-bold text-foreground">{userAnalytics.totalCycles}</p>
                    <p className="text-sm text-primary font-medium">Total Cycles Tracked</p>
                  </div>
                  <div className="soft-card border-primary/15 bg-coral-soft/70 !rounded-2xl !p-6">
                    <TrendingUp className="w-8 h-8 text-primary mb-3" />
                    <p className="text-3xl font-bold text-foreground">{userAnalytics.cycleRegularity}</p>
                    <p className="text-sm text-primary font-medium">Cycle Regularity</p>
                  </div>
                  <div className="soft-card border-hairline bg-peach-soft/80 !rounded-2xl !p-6">
                    <Target className="w-8 h-8 text-phase-follicular mb-3" />
                    <p className="text-3xl font-bold text-foreground">{userAnalytics.cyclePredictionAccuracy}%</p>
                    <p className="text-sm font-medium text-phase-follicular">Prediction Accuracy</p>
                  </div>
                </div>

                {/* Cycle Length Chart */}
                {userAnalytics.cycleChartData && userAnalytics.cycleChartData.length > 0 && (
                  <div className="bg-card rounded-xl p-6 border border-border shadow-sm">
                    <h3 className="text-lg font-bold text-foreground mb-4">Cycle Length History</h3>
                    <ChartContainer config={{ length: { label: "Cycle Length", color: "#FF5A7D" } }} className="h-[250px]">
                      <LineChart data={userAnalytics.cycleChartData}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="month" />
                        <YAxis />
                        <ChartTooltip content={<ChartTooltipContent />} />
                        <Line type="monotone" dataKey="length" stroke="#FF5A7D" strokeWidth={2} />
                      </LineChart>
                    </ChartContainer>
                  </div>
                )}

                {/* Average Cycle Stats */}
                <div className="soft-card border-primary/15 bg-blush !rounded-2xl !p-6">
                  <h3 className="text-lg font-bold text-foreground mb-4">Cycle Statistics</h3>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div>
                      <p className="text-xs text-primary mb-1">Average Length</p>
                      <p className="text-2xl font-bold text-foreground">{userAnalytics.averageCycleLength} days</p>
                    </div>
                    <div>
                      <p className="text-xs text-primary mb-1">Total Entries</p>
                      <p className="text-2xl font-bold text-foreground">{userAnalytics.totalEntries}</p>
                    </div>
                    <div>
                      <p className="text-xs text-primary mb-1">Entries/Week</p>
                      <p className="text-2xl font-bold text-foreground">{userAnalytics.averageEntriesPerWeek}</p>
                    </div>
                    <div>
                      <p className="text-xs text-primary mb-1">Last 30 Days</p>
                      <p className="text-2xl font-bold text-foreground">{userAnalytics.entriesLast30Days}</p>
                    </div>
                  </div>
                </div>

                {/* Flow Intensity Chart */}
                {userAnalytics.flowChartData && userAnalytics.flowChartData.length > 0 && (
                  <div className="bg-card rounded-xl p-6 border border-border shadow-sm">
                    <h3 className="text-lg font-bold text-foreground mb-4 flex items-center gap-2">
                      <Droplet className="w-5 h-5 text-primary" />
                      Flow Intensity Distribution
                    </h3>
                    <ChartContainer config={{ value: { label: "Days", color: "#FF5A7D" } }} className="h-[220px]">
                      <BarChart data={userAnalytics.flowChartData}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="name" />
                        <YAxis />
                        <ChartTooltip content={<ChartTooltipContent />} />
                        <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                          {userAnalytics.flowChartData.map((_, i) => (
                            <Cell key={i} fill={['#fca5a5', '#f87171', '#ef4444', '#fda4af'][i % 4]} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ChartContainer>
                  </div>
                )}
              </TabsContent>

              {/* Symptoms Tab - Comprehensive Symptom Analysis */}
              <TabsContent value="symptoms" className="flex-1 space-y-4 overflow-y-auto p-4 md:space-y-5 md:p-6">
                <div className="bg-card rounded-xl p-6 border border-border shadow-sm">
                  <h3 className="text-lg font-bold text-foreground mb-4 flex items-center gap-2">
                    <Heart className="w-5 h-5 text-primary" />
                    Top Symptoms Analysis
                  </h3>
                  {userAnalytics.topSymptoms.length === 0 ? (
                    <p className="text-muted-foreground text-center py-8">No symptoms recorded yet</p>
                  ) : (
                    <div className="space-y-3">
                      {userAnalytics.topSymptoms.slice(0, 10).map(([symptom, count], index) => (
                        <div key={symptom} className="flex items-center justify-between p-3 bg-surface rounded-lg hover:bg-muted transition-colors">
                          <span className="font-semibold text-foreground capitalize">{symptom}</span>
                          <div className="flex items-center gap-3">
                            <div className="w-32 bg-surface-strong rounded-full h-3">
                              <div 
                                className="bg-primary h-3 rounded-full"
                                style={{ width: `${(count / userAnalytics.topSymptoms[0][1]) * 100}%` }}
                              />
                            </div>
                            <span className="text-sm font-bold text-foreground w-12 text-right">{count}x</span>
                            <span className="text-xs text-muted-foreground">({Math.round((count / userAnalytics.totalEntries) * 100)}%)</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Symptom Chart */}
                {userAnalytics.symptomChartData && userAnalytics.symptomChartData.length > 0 && (
                  <div className="bg-card rounded-xl p-6 border border-border shadow-sm">
                    <h3 className="text-lg font-bold text-foreground mb-4">Symptom Distribution</h3>
                    <ChartContainer config={{ value: { label: "Count", color: "#ef4444" } }} className="h-[300px]">
                      <PieChart>
                        <Pie
                          data={userAnalytics.symptomChartData.slice(0, 8)}
                          cx="50%"
                          cy="50%"
                          labelLine={false}
                          label={(entry) => entry.name}
                          outerRadius={100}
                          fill="#8884d8"
                          dataKey="value"
                        >
                          {userAnalytics.symptomChartData.slice(0, 8).map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={['#FF5A7D', '#F4A261', '#E8A0BF', '#7BC4A0', '#C9A0DC', '#F2C14E', '#FF8FAB', '#A8DADC'][index % 8]} />
                          ))}
                        </Pie>
                        <ChartTooltip content={<ChartTooltipContent />} />
                      </PieChart>
                    </ChartContainer>
                  </div>
                )}

                {/* Recent Symptoms */}
                <div className="soft-card border-primary/15 bg-coral-soft/70 !rounded-2xl !p-6">
                  <h3 className="text-lg font-bold text-red-900 mb-3">Recent Symptoms</h3>
                  {userAnalytics.lastSymptoms && userAnalytics.lastSymptoms.length > 0 ? (
                    <div className="flex flex-wrap gap-2">
                      {userAnalytics.lastSymptoms.map((symptom, idx) => (
                        <span key={idx} className="px-3 py-1.5 bg-card text-red-700 rounded-full text-sm font-medium border border-red-200">
                          {symptom}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="text-red-600">None recorded recently</p>
                  )}
                  <div className="mt-4 p-3 bg-card rounded-lg">
                    <p className="text-xs text-muted-foreground">Total Unique Symptoms Tracked</p>
                    <p className="text-2xl font-bold text-red-900">{userAnalytics.totalUniqueSymptoms}</p>
                  </div>
                </div>
              </TabsContent>

              {/* Mood Tab - Comprehensive Mood Analysis */}
              <TabsContent value="mood" className="flex-1 space-y-4 overflow-y-auto p-4 md:space-y-5 md:p-6">
                {/* Mood Overview */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="soft-card border-primary/15 bg-coral-soft/70 !rounded-2xl !p-6">
                    <Smile className="w-8 h-8 text-primary mb-3" />
                    <p className="text-sm text-primary mb-1">Most Recent Mood</p>
                    <p className="text-3xl font-bold text-foreground capitalize">{userAnalytics.lastMood || 'N/A'}</p>
                  </div>
                  <div className="soft-card border-hairline bg-blush !rounded-2xl !p-6">
                    <TrendingUp className="w-8 h-8 text-primary mb-3" />
                    <p className="text-sm text-primary mb-1">Average Mood Score</p>
                    <p className="text-3xl font-bold text-foreground">{userAnalytics.averageMoodScore}/5</p>
                  </div>
                </div>

                {/* Mood Distribution */}
                <div className="bg-card rounded-xl p-6 border border-border shadow-sm">
                  <h3 className="text-lg font-bold text-foreground mb-4 flex items-center gap-2">
                    <Brain className="w-5 h-5 text-primary" />
                    Mood Distribution
                  </h3>
                  {userAnalytics.moodTrends.length === 0 ? (
                    <p className="text-muted-foreground text-center py-8">No mood data recorded yet</p>
                  ) : (
                    <div className="space-y-3">
                      {userAnalytics.moodTrends.map(({ mood, count }) => (
                        <div key={mood} className="flex items-center justify-between p-3 bg-surface rounded-lg">
                          <span className="font-semibold text-foreground capitalize">{mood}</span>
                          <div className="flex items-center gap-3">
                            <div className="w-32 bg-surface-strong rounded-full h-3">
                              <div 
                                className="bg-primary h-3 rounded-full"
                                style={{ width: `${(count / userAnalytics.totalEntries) * 100}%` }}
                              />
                            </div>
                            <span className="text-sm font-bold text-foreground w-12 text-right">{count}x</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Mood Chart */}
                {userAnalytics.moodChartData && userAnalytics.moodChartData.length > 0 && (
                  <div className="bg-card rounded-xl p-6 border border-border shadow-sm">
                    <h3 className="text-lg font-bold text-foreground mb-4">Mood Timeline</h3>
                    <ChartContainer config={{ mood: { label: "Mood Score", color: "#FF5A7D" } }} className="h-[250px]">
                      <LineChart data={userAnalytics.moodChartData}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="date" />
                        <YAxis />
                        <ChartTooltip content={<ChartTooltipContent />} />
                        <Line type="monotone" dataKey="mood" stroke="#FF5A7D" strokeWidth={2} />
                      </LineChart>
                    </ChartContainer>
                  </div>
                )}
              </TabsContent>

              {/* Partner Guide Tab */}
              <TabsContent value="partner" className="flex-1 space-y-4 overflow-y-auto p-4 md:space-y-5 md:p-6">
                {(() => {
                  const phase = userAnalytics.currentPhase;
                  const phaseInfo: Record<string, { emoji: string; title: string; color: string; bgColor: string; borderColor: string; description: string; howSheFeel: string[]; careFor: string[]; avoid: string[]; foods: string[]; activities: string[] }> = {
                    period: {
                      emoji: '🌸',
                      title: 'Period Phase',
                      color: 'text-foreground',
                      bgColor: 'bg-coral-soft/80',
                      borderColor: 'border-primary/20',
                      description: 'She may be going through some discomfort right now. This is the time she needs your warmth the most.',
                      howSheFeel: ['Cramps or lower back pain', 'Fatigue and low energy', 'Bloating or headaches', 'Emotional sensitivity', 'Possibly irritable or teary'],
                      careFor: ['Offer a warm heating pad or hot water bottle', 'Bring her favourite comfort food or snacks', 'Give extra hugs and gentle back rubs', 'Be patient if she seems quiet or emotional', 'Watch a movie together — let her pick'],
                      avoid: ['Suggesting she should "just feel better"', 'Making plans that require a lot of energy', 'Taking her moods personally'],
                      foods: ['Warm soups & teas', 'Dark chocolate', 'Fruits rich in iron', 'Ginger for cramps'],
                      activities: ['Cozy movie nights', 'Gentle walks', 'Reading together', 'Ordering her favourite food'],
                    },
                    follicular: {
                      emoji: '🌱',
                      title: 'Follicular Phase',
                      color: 'text-foreground',
                      bgColor: 'bg-peach-soft/90',
                      borderColor: 'border-hairline',
                      description: 'She\'s entering her "rising" phase — energy is returning and her mood is lifting. Great time for fun activities together!',
                      howSheFeel: ['More energetic and optimistic', 'Clearer mind and better focus', 'Social and talkative', 'Ready to try new things'],
                      careFor: ['Plan a fun date or outing', 'Try something new together — adventure awaits!', 'Have meaningful conversations', 'Compliment her energy and efforts'],
                      avoid: ['Being too boring or passive', 'Cancelling plans at the last minute'],
                      foods: ['Fresh salads', 'Lean protein', 'Fruits & smoothies'],
                      activities: ['Day trips', 'Trying a new restaurant', 'Hiking or outdoor activities', 'Creative projects together'],
                    },
                    ovulation: {
                      emoji: '✨',
                      title: 'Ovulation Phase',
                      color: 'text-foreground',
                      bgColor: 'bg-lavender-soft/70',
                      borderColor: 'border-hairline',
                      description: 'She\'s at her peak — most energetic, confident and social. She might look and feel her best right now!',
                      howSheFeel: ['High energy and confidence', 'Outgoing and communicative', 'Feeling attractive and sociable', 'Warm and affectionate'],
                      careFor: ['Plan something special — she\'ll love it now!', 'Tell her how amazing she looks', 'Go on a proper date night', 'Be extra affectionate and attentive'],
                      avoid: ['Being distant or unresponsive', 'Forgetting to appreciate her'],
                      foods: ['Light and nutritious meals', 'Antioxidant-rich foods', 'Smoothies & juices'],
                      activities: ['Date nights', 'Social events together', 'Dancing or active outings', 'Quality time'],
                    },
                    luteal: {
                      emoji: '🌙',
                      title: 'Luteal Phase',
                      color: 'text-foreground',
                      bgColor: 'bg-blush',
                      borderColor: 'border-hairline',
                      description: 'Energy starts to wind down. She might feel more introspective. Gentle support goes a long way right now.',
                      howSheFeel: ['Gradually lower energy', 'More sensitive or introspective', 'Possible mood dips', 'Craving comfort and familiarity'],
                      careFor: ['Check in on her more often', 'Create a calm, cozy environment', 'Be a good listener', 'Don\'t push her into big decisions or events'],
                      avoid: ['Starting unnecessary arguments', 'Making her feel guilty for needing more rest'],
                      foods: ['Magnesium-rich foods (nuts, seeds)', 'Complex carbs', 'Warm herbal teas'],
                      activities: ['Low-key evenings at home', 'Watching her favourite shows', 'Journaling or relaxing hobbies', 'Gentle yoga together'],
                    },
                    pms: {
                      emoji: '💜',
                      title: 'PMS Phase',
                      color: 'text-foreground',
                      bgColor: 'bg-coral-soft/70',
                      borderColor: 'border-primary/20',
                      description: 'PMS week. She might feel emotional, sensitive or physically uncomfortable. Your patience and love matter immensely right now.',
                      howSheFeel: ['Mood swings or irritability', 'Bloating and physical discomfort', 'Cravings (especially sweets!)', 'Feeling misunderstood or overwhelmed', 'Anxiety or low mood'],
                      careFor: ['Be extra patient — she\'s not being "difficult"', 'Surprise her with her favourite treat or flowers', 'Ask her what she needs instead of assuming', 'Give her space when she needs it, closeness when she wants it', 'Validate her feelings without minimising them'],
                      avoid: ['Saying "it\'s just PMS" or dismissing her feelings', 'Getting into heated debates', 'Making her feel like a burden'],
                      foods: ['Dark chocolate', 'Fruits & berries', 'Warm comfort foods', 'Avoid salty/processed foods'],
                      activities: ['Quiet evenings together', 'Bubble baths', 'Cuddling & comfort TV', 'Gentle massages'],
                    },
                  };

                  const info = phase ? phaseInfo[phase] : null;

                  // Build personalised avoid list by merging generic + profile data
                  const personalAvoid: string[] = info ? [...info.avoid] : [];
                  if (partnerProfile) {
                    if ((phase === 'period' || phase === 'pms') && partnerProfile.thingsToAvoidDuringPeriod?.length) {
                      partnerProfile.thingsToAvoidDuringPeriod.forEach(t => {
                        if (!personalAvoid.includes(t)) personalAvoid.push(t);
                      });
                    }
                    if (partnerProfile.foodSensitivities?.length) {
                      partnerProfile.foodSensitivities.forEach(s => {
                        const avoidItem = `Giving her ${s.split('→')[0].trim()} (triggers ${s.split('→')[1]?.trim() || 'issues'} for her)`;
                        personalAvoid.push(avoidItem);
                      });
                    }
                  }

                  // Build personalised care-for list
                  const personalCareFor: string[] = [];
                  if (partnerProfile) {
                    if (partnerProfile.loveLanguages?.length) {
                      const ll = partnerProfile.loveLanguages[0].split(' ')[0];
                      if (ll === 'Words') personalCareFor.push('Tell her specifically what you love about her — words mean everything to her');
                      if (ll === 'Physical') personalCareFor.push('A long hug or gentle back rub is worth more than any words right now');
                      if (ll === 'Quality') personalCareFor.push('Put the phone down and give her your full, undivided attention');
                      if (ll === 'Acts') personalCareFor.push('Do something practical for her without being asked — cook, clean, sort something out');
                      if (ll === 'Gift') personalCareFor.push('Bring her something small and thoughtful — even her favourite snack counts');
                    }
                    if (partnerProfile.comfortActivities?.length) {
                      personalCareFor.push(...partnerProfile.comfortActivities.slice(0, 2));
                    }
                  }
                  const finalCareFor = info ? [...personalCareFor, ...info.careFor].slice(0, 6) : personalCareFor;

                  // Her name for personalisation
                  const herName = partnerProfile?.partnerName || 'her';

                  return (
                    <>
                      {/* Current Phase Hero Card */}
                      {info && userAnalytics.currentDayOfCycle ? (
                        <div className={`${info.bgColor} rounded-2xl p-5 md:p-6 border ${info.borderColor}`}>
                          <div className="flex items-start justify-between mb-4">
                            <div>
                              <div className="flex items-center gap-2 mb-1">
                                <span className="text-3xl">{info.emoji}</span>
                                <h3 className={`text-xl font-bold ${info.color}`}>{info.title}</h3>
                              </div>
                              <p className="text-sm text-muted-foreground max-w-lg">
                                {partnerProfile?.partnerName
                                  ? info.description.replace(/She's/g, `${partnerProfile.partnerName} is`).replace(/she /g, `${partnerProfile.partnerName} `)
                                  : info.description}
                              </p>
                            </div>
                            <div className="text-right flex-shrink-0 ml-4">
                              <p className="text-xs text-muted-foreground">Day of cycle</p>
                              <p className={`text-3xl font-bold ${info.color}`}>{userAnalytics.currentDayOfCycle}</p>
                            </div>
                          </div>
                          {userAnalytics.daysUntilNextPeriod !== undefined && (
                            <div className="flex items-center gap-2 mt-3 p-3 bg-card/60 rounded-xl">
                              <Calendar className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                              <span className="text-sm text-foreground">
                                Next period expected in <strong>{userAnalytics.daysUntilNextPeriod} days</strong>
                                {userAnalytics.nextPeriodDate && <span className="text-muted-foreground"> ({userAnalytics.nextPeriodDate})</span>}
                              </span>
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="bg-surface rounded-2xl p-6 border border-border text-center">
                          <Heart className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
                          <p className="text-muted-foreground font-medium">Not enough cycle data yet</p>
                          <p className="text-sm text-muted-foreground mt-1">Once she logs a few cycles, you'll see her current phase and care guide here.</p>
                        </div>
                      )}

                      {/* Next Period Predictions */}
                      {userAnalytics.nextPeriodDates && userAnalytics.nextPeriodDates.length > 0 && (
                        <div className="bg-card rounded-xl p-5 border border-border shadow-sm">
                          <h3 className="text-base font-bold text-foreground mb-3 flex items-center gap-2">
                            <Calendar className="w-4 h-4 text-primary" />
                            Upcoming Period Predictions
                          </h3>
                          <div className="space-y-2">
                            {userAnalytics.nextPeriodDates.map((date, i) => (
                              <div key={i} className="flex items-center gap-3 p-3 bg-coral-soft/60 rounded-lg border border-primary/15">
                                <div className="w-7 h-7 bg-rose-100 rounded-full flex items-center justify-center flex-shrink-0">
                                  <span className="text-xs font-bold text-primary">{i + 1}</span>
                                </div>
                                <div>
                                  <p className="text-sm font-semibold text-foreground">{date}</p>
                                  <p className="text-xs text-rose-600">
                                    {i === 0 ? 'Next period' : i === 1 ? 'Following period' : 'Period after that'}
                                    {' '}· {userAnalytics.cyclePredictionAccuracy}% confidence
                                  </p>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* How She May Feel */}
                      {info && (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div className="bg-card rounded-xl p-5 border border-border shadow-sm">
                            <h3 className="text-sm font-bold text-foreground mb-3 flex items-center gap-2">
                              <Brain className="w-4 h-4 text-primary" />
                              How {herName} may be feeling
                            </h3>
                            <ul className="space-y-2">
                              {info.howSheFeel.map((item, i) => (
                                <li key={i} className="flex items-start gap-2 text-sm text-foreground">
                                  <span className="mt-0.5 w-1.5 h-1.5 rounded-full bg-primary/70 flex-shrink-0" />
                                  {item}
                                </li>
                              ))}
                              {/* Extra from health profile */}
                              {partnerProfile?.crampSeverity && (phase === 'period' || phase === 'pms') && (
                                <li className="flex items-start gap-2 text-sm text-foreground font-medium mt-1">
                                  <span className="mt-0.5 w-1.5 h-1.5 rounded-full bg-primary flex-shrink-0" />
                                  Her cramps are typically <strong>{partnerProfile.crampSeverity.toLowerCase()}</strong> — plan accordingly
                                </li>
                              )}
                              {partnerProfile?.hasMigraines && (
                                <li className="flex items-start gap-2 text-sm text-red-600 font-medium">
                                  <span className="mt-0.5 w-1.5 h-1.5 rounded-full bg-red-500 flex-shrink-0" />
                                  She may get migraines — keep her environment calm and dark if needed
                                </li>
                              )}
                            </ul>
                          </div>

                          <div className="bg-card rounded-xl p-5 border border-border shadow-sm">
                            <h3 className="text-sm font-bold text-foreground mb-3 flex items-center gap-2">
                              <Heart className="w-4 h-4 text-primary" />
                              How to take care of {herName}
                            </h3>
                            <ul className="space-y-2">
                              {finalCareFor.map((item, i) => (
                                <li key={i} className={`flex items-start gap-2 text-sm ${i < personalCareFor.length ? 'text-primary font-medium' : 'text-foreground'}`}>
                                  <span className="mt-0.5 text-primary/70 flex-shrink-0">♥</span>
                                  {item}
                                  {i < personalCareFor.length && <span className="ml-auto text-[10px] text-primary/70 flex-shrink-0 pt-0.5">from her profile</span>}
                                </li>
                              ))}
                            </ul>
                          </div>
                        </div>
                      )}

                      {/* Things to avoid — personalised */}
                      {info && (
                        <div className="soft-card border-peach/30 bg-peach-soft/80 !rounded-2xl !p-5">
                          <h3 className="text-sm font-bold text-foreground mb-3 flex items-center gap-2">
                            <AlertCircle className="w-4 h-4" />
                            Things to avoid
                            {partnerProfile && <span className="text-[11px] font-normal text-muted-foreground ml-1">— personalised for {herName}</span>}
                          </h3>
                          <ul className="space-y-2">
                            {personalAvoid.map((item, i) => (
                              <li key={i} className={`flex items-start gap-2 text-sm ${i >= (info?.avoid?.length || 0) ? 'text-foreground font-semibold' : 'text-foreground/85'}`}>
                                <span className="mt-0.5 text-peach flex-shrink-0">✕</span>
                                {item}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {/* Foods & Activities — personalized from her profile */}
                      {info && (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div className="soft-card border-hairline bg-peach-soft/80 !rounded-2xl !p-5">
                            <h3 className="text-sm font-bold text-foreground mb-3 flex items-center gap-2">
                              <Apple className="w-4 h-4" />
                              {partnerProfile?.comfortFoods?.length ? 'Her comfort foods (from her profile)' : 'Foods she might love right now'}
                            </h3>
                            <div className="flex flex-wrap gap-2">
                              {(partnerProfile?.comfortFoods?.length ? partnerProfile.comfortFoods : info.foods).map((food, i) => (
                                <span key={i} className="px-3 py-1.5 bg-card text-foreground rounded-full text-xs font-medium border border-hairline shadow-sm">
                                  {food}
                                </span>
                              ))}
                            </div>
                            {partnerProfile?.favoriteDrinks?.length > 0 && (
                              <div className="mt-3 pt-3 border-t border-hairline">
                                <p className="text-xs font-semibold text-muted-foreground mb-2">Her favourite drinks</p>
                                <div className="flex flex-wrap gap-1.5">
                                  {partnerProfile.favoriteDrinks.map((d, i) => (
                                    <span key={i} className="px-2.5 py-1 bg-card text-foreground rounded-full text-xs border border-hairline">{d}</span>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                          <div className="soft-card border-hairline bg-lavender-soft/60 !rounded-2xl !p-5">
                            <h3 className="text-sm font-bold text-foreground mb-3 flex items-center gap-2">
                              <Star className="w-4 h-4" />
                              {partnerProfile?.comfortActivities?.length ? 'What comforts her (from her profile)' : 'Date ideas for this phase'}
                            </h3>
                            <div className="flex flex-wrap gap-2">
                              {(partnerProfile?.comfortActivities?.length ? partnerProfile.comfortActivities : info.activities).map((act, i) => (
                                <span key={i} className="px-3 py-1.5 bg-card text-foreground rounded-full text-xs font-medium border border-hairline shadow-sm">
                                  {act}
                                </span>
                              ))}
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Food Sensitivities Alert */}
                      {partnerProfile?.foodSensitivities?.length > 0 && (
                        <div className="soft-card border-peach/30 bg-peach-soft/80 !rounded-2xl !p-5">
                          <h3 className="text-sm font-bold text-foreground mb-2 flex items-center gap-2">
                            <AlertCircle className="w-4 h-4" />
                            ⚠️ Food sensitivities to watch out for
                          </h3>
                          <div className="flex flex-wrap gap-2">
                            {partnerProfile.foodSensitivities.map((s, i) => (
                              <span key={i} className="px-3 py-1.5 bg-card text-foreground rounded-full text-xs font-semibold border border-hairline">
                                {s}
                              </span>
                            ))}
                          </div>
                          {partnerProfile.thingsToAvoidDuringPeriod?.length > 0 && (
                            <div className="mt-3">
                              <p className="text-xs font-semibold text-foreground mb-1.5">Also avoid during her period:</p>
                              <div className="flex flex-wrap gap-1.5">
                                {partnerProfile.thingsToAvoidDuringPeriod.map((t, i) => (
                                  <span key={i} className="px-2.5 py-1 bg-card text-foreground rounded-full text-xs border border-hairline">{t}</span>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      )}

                      {/* Health Notes from Profile */}
                      {partnerProfile && (partnerProfile.hasMigraines || partnerProfile.hasHeadaches || partnerProfile.hasBackPain || partnerProfile.crampSeverity) && (
                        <div className="soft-card border-primary/15 bg-blush !rounded-2xl !p-5">
                          <h3 className="text-sm font-bold text-foreground mb-3 flex items-center gap-2">
                            <Brain className="w-4 h-4" />
                            Her health notes (from her profile)
                          </h3>
                          <div className="space-y-2">
                            {partnerProfile.crampSeverity && (
                              <div className="flex items-center gap-2 text-sm text-foreground">
                                <span className="w-1.5 h-1.5 rounded-full bg-primary/70 flex-shrink-0" />
                                Cramp severity: <strong>{partnerProfile.crampSeverity}</strong>
                              </div>
                            )}
                            {partnerProfile.hasBackPain && (
                              <div className="flex items-center gap-2 text-sm text-foreground">
                                <span className="w-1.5 h-1.5 rounded-full bg-primary/70 flex-shrink-0" />
                                She gets <strong>back pain</strong> during her period — a back massage would help a lot
                              </div>
                            )}
                            {partnerProfile.hasMigraines && (
                              <div className="flex items-start gap-2 text-sm text-foreground">
                                <span className="w-1.5 h-1.5 rounded-full bg-primary/70 flex-shrink-0 mt-1.5" />
                                <span>She gets <strong>migraines</strong>.{partnerProfile.migraneTriggers?.length > 0 && <> Triggers: <strong>{partnerProfile.migraneTriggers.join(', ')}</strong></>}</span>
                              </div>
                            )}
                            {partnerProfile.hasHeadaches && (
                              <div className="flex items-start gap-2 text-sm text-foreground">
                                <span className="w-1.5 h-1.5 rounded-full bg-primary/70 flex-shrink-0 mt-1.5" />
                                <span>She gets <strong>headaches</strong>.{partnerProfile.headacheTriggers?.length > 0 && <> Triggers: <strong>{partnerProfile.headacheTriggers.join(', ')}</strong></>}</span>
                              </div>
                            )}
                            {partnerProfile.otherHealthNotes && (
                              <div className="mt-2 p-3 bg-card rounded-lg text-xs text-muted-foreground italic border border-hairline">
                                "{partnerProfile.otherHealthNotes}"
                              </div>
                            )}
                          </div>
                        </div>
                      )}

                      {/* Love Language from Profile */}
                      {partnerProfile?.loveLanguages?.length > 0 && (
                        <div className="soft-card border-primary/20 bg-coral-soft/70 !rounded-2xl !p-5">
                          <h3 className="text-sm font-bold text-foreground mb-2 flex items-center gap-2">
                            <Heart className="w-4 h-4" />
                            Her love language{partnerProfile.loveLanguages.length > 1 ? 's' : ''}
                          </h3>
                          <div className="flex flex-wrap gap-2 mb-2">
                            {partnerProfile.loveLanguages.map((l, i) => (
                              <span key={i} className="px-3 py-1.5 bg-card text-rose-800 rounded-full text-xs font-semibold border border-rose-200">{l}</span>
                            ))}
                          </div>
                          {partnerProfile.needsSpaceOrCloseness && (
                            <p className="text-xs text-primary mt-2">
                              When upset, she prefers: <strong>{partnerProfile.needsSpaceOrCloseness}</strong>
                            </p>
                          )}
                          {partnerProfile.howToComfortNote && (
                            <div className="mt-2 p-3 bg-card rounded-lg text-xs text-primary italic border border-rose-100">
                              "{partnerProfile.howToComfortNote}"
                            </div>
                          )}
                        </div>
                      )}

                      {/* Special Things */}
                      {partnerProfile && (partnerProfile.favoriteFlowers || partnerProfile.romanticGestures || partnerProfile.favoriteShows) && (
                        <div className="soft-card overflow-hidden !rounded-xl border-transparent bg-lavender-soft/60 p-5">
                          <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-foreground">
                            <Sparkles className="h-4 w-4 text-lavender" />
                            Special things she loves
                          </h3>
                          <div className="grid grid-cols-1 gap-2 text-sm md:grid-cols-2">
                            {partnerProfile.favoriteFlowers && (
                              <div className="rounded-lg border border-border bg-card p-2.5">
                                <p className="text-xs text-muted-foreground">Favourite flowers</p>
                                <p className="mt-0.5 font-semibold text-foreground">{partnerProfile.favoriteFlowers}</p>
                              </div>
                            )}
                            {partnerProfile.favoriteColor && (
                              <div className="rounded-lg border border-border bg-card p-2.5">
                                <p className="text-xs text-muted-foreground">Favourite colour</p>
                                <p className="mt-0.5 font-semibold text-foreground">{partnerProfile.favoriteColor}</p>
                              </div>
                            )}
                            {partnerProfile.favoriteShows && (
                              <div className="rounded-lg border border-border bg-card p-2.5 md:col-span-2">
                                <p className="text-xs text-muted-foreground">Favourite shows/movies for cozy nights</p>
                                <p className="mt-0.5 font-semibold text-foreground">{partnerProfile.favoriteShows}</p>
                              </div>
                            )}
                            {partnerProfile.romanticGestures && (
                              <div className="rounded-lg border border-border bg-card p-2.5 md:col-span-2">
                                <p className="text-xs text-muted-foreground">Romantic gestures she loves</p>
                                <p className="mt-0.5 font-semibold text-foreground">{partnerProfile.romanticGestures}</p>
                              </div>
                            )}
                            {partnerProfile.specialDates && (
                              <div className="rounded-lg border border-border bg-card p-2.5 md:col-span-2">
                                <p className="text-xs text-muted-foreground">Special dates to remember</p>
                                <p className="mt-0.5 whitespace-pre-wrap font-semibold text-foreground">{partnerProfile.specialDates}</p>
                              </div>
                            )}
                          </div>
                        </div>
                      )}

                      {/* Hobbies & Things that make her happy */}
                      {partnerProfile && (partnerProfile.thingsThatMakeHerHappy?.length > 0 || partnerProfile.hobbies?.length > 0) && (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {partnerProfile.thingsThatMakeHerHappy?.length > 0 && (
                            <div className="bg-card rounded-xl p-5 border border-border shadow-sm">
                              <h3 className="text-sm font-bold text-foreground mb-2 flex items-center gap-2">
                                <Smile className="w-4 h-4 text-yellow-500" />
                                Things that make her smile
                              </h3>
                              <div className="flex flex-wrap gap-1.5">
                                {partnerProfile.thingsThatMakeHerHappy.map((t, i) => (
                                  <span key={i} className="px-2.5 py-1 bg-yellow-50 text-yellow-800 rounded-full text-xs border border-yellow-200">{t}</span>
                                ))}
                              </div>
                            </div>
                          )}
                          {partnerProfile.hobbies?.length > 0 && (
                            <div className="bg-card rounded-xl p-5 border border-border shadow-sm">
                              <h3 className="text-sm font-bold text-foreground mb-2 flex items-center gap-2">
                                <Star className="w-4 h-4 text-primary" />
                                Her hobbies & interests
                              </h3>
                              <div className="flex flex-wrap gap-1.5">
                                {partnerProfile.hobbies.map((h, i) => (
                                  <span key={i} className="px-2.5 py-1 bg-blush text-foreground rounded-full text-xs border border-hairline">{h}</span>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      )}

                      {/* No Profile Prompt */}
                      {!partnerProfile && (
                        <div className="soft-card overflow-hidden !rounded-xl border-transparent bg-coral-soft/70 p-5 text-center">
                          <Heart className="mx-auto mb-2 h-8 w-8 text-primary" />
                          <p className="text-sm font-semibold text-foreground">Make this guide personal</p>
                          <p className="mt-1 text-xs text-muted-foreground">Fill in her profile (Her Profile tab) to get recommendations tailored to her food, health and comfort preferences.</p>
                        </div>
                      )}

                      {/* Her Recent Symptoms — personalized care */}
                      {userAnalytics.lastSymptoms && userAnalytics.lastSymptoms.length > 0 && (
                        <div className="bg-card rounded-xl p-5 border border-border shadow-sm">
                          <h3 className="text-sm font-bold text-foreground mb-3 flex items-center gap-2">
                            <Sparkles className="w-4 h-4 text-pink-500" />
                            She recently logged these symptoms — show her you care
                          </h3>
                          <div className="flex flex-wrap gap-2 mb-4">
                            {userAnalytics.lastSymptoms.map((s, i) => (
                              <span key={i} className="px-3 py-1.5 bg-pink-50 text-pink-800 rounded-full text-sm font-medium border border-pink-200">
                                {s}
                              </span>
                            ))}
                          </div>
                          <div className="p-3 bg-pink-50 rounded-lg border border-pink-100">
                            <p className="text-xs text-pink-800 font-medium">💡 Tip</p>
                            <p className="text-sm text-pink-700 mt-0.5">
                              Ask her how she's feeling about these symptoms. She'll appreciate that you noticed and remembered.
                            </p>
                          </div>
                        </div>
                      )}

                      {/* Mood Wellness Score */}
                      <div className="soft-card border-primary/15 bg-coral-soft/70 !rounded-2xl !p-5">
                        <h3 className="text-sm font-bold text-foreground mb-3 flex items-center gap-2">
                          <Smile className="w-4 h-4" />
                          Her overall wellness snapshot
                        </h3>
                        <div className="grid grid-cols-3 gap-3">
                          <div className="text-center p-3 bg-card rounded-lg">
                            <p className="text-2xl font-bold text-foreground">{userAnalytics.averageMoodScore}/5</p>
                            <p className="text-xs text-muted-foreground mt-1">Avg mood</p>
                          </div>
                          <div className="text-center p-3 bg-card rounded-lg">
                            <p className="text-2xl font-bold text-foreground">{userAnalytics.totalCycles}</p>
                            <p className="text-xs text-muted-foreground mt-1">Cycles tracked</p>
                          </div>
                          <div className="text-center p-3 bg-card rounded-lg">
                            <p className="text-2xl font-bold text-foreground">{userAnalytics.longestStreak}d</p>
                            <p className="text-xs text-muted-foreground mt-1">Best streak</p>
                          </div>
                        </div>
                        <p className="text-xs text-muted-foreground mt-3 text-center">
                          She's been consistently tracking her health. That takes dedication — let her know you're proud of her! 💜
                        </p>
                      </div>
                    </>
                  );
                })()}
              </TabsContent>
              {/* Corrections Tab */}
              <TabsContent value="corrections" className="flex-1 space-y-4 overflow-y-auto p-4 md:space-y-5 md:p-6">
                {/* Header */}
                <div className="soft-card border-primary/20 bg-coral-soft/60 !rounded-2xl !p-5">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 bg-orange-100 rounded-xl flex items-center justify-center flex-shrink-0">
                      <Target className="w-5 h-5 text-orange-600" />
                    </div>
                    <div>
                      <h3 className="font-bold text-orange-900 text-base">Fix Cycle Data</h3>
                      <p className="text-sm text-orange-700 mt-0.5">
                        If the app's predictions are wrong (e.g. period shows as past but hasn't happened yet), correct the values here. The app will immediately recalculate everything using your corrections.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Active Override Badge */}
                {existingOverride && (
                  <div className="flex items-center gap-3 px-4 py-3 bg-green-50 rounded-xl border border-green-200">
                    <div className="w-2 h-2 bg-green-500 rounded-full flex-shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold text-foreground">Active Correction</p>
                      <p className="text-xs text-green-700">
                        Applied {existingOverride.correctedAt ? new Date(existingOverride.correctedAt).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }) : ''}
                        {existingOverride.note ? ` · "${existingOverride.note}"` : ''}
                      </p>
                    </div>
                    <button
                      onClick={clearAdminOverride}
                      disabled={savingOverride}
                      className="text-xs text-red-600 hover:text-red-800 font-medium px-3 py-1.5 bg-card rounded-lg border border-red-200 hover:bg-red-50 transition-colors disabled:opacity-50"
                    >
                      {savingOverride ? 'Clearing…' : 'Clear'}
                    </button>
                  </div>
                )}

                {/* Current Computed Values (read-only reference) */}
                <div className="bg-card rounded-xl p-5 border border-border shadow-sm">
                  <h4 className="text-sm font-bold text-foreground mb-3 flex items-center gap-2">
                    <Activity className="w-4 h-4 text-muted-foreground" />
                    What the app currently calculates
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <div className="p-3 bg-surface rounded-lg">
                      <p className="text-xs text-muted-foreground mb-1">Avg cycle length</p>
                      <p className="text-lg font-bold text-foreground">{userAnalytics?.averageCycleLength || 28} days</p>
                      {existingOverride?.cycleLength && (
                        <p className="text-xs text-orange-600 mt-0.5">→ Corrected: {existingOverride.cycleLength} days</p>
                      )}
                    </div>
                    <div className="p-3 bg-surface rounded-lg">
                      <p className="text-xs text-muted-foreground mb-1">Last period start (from logs)</p>
                      <p className="text-lg font-bold text-foreground">
                        {userEntries.filter(e => e.isFirstDayOfCycle).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())[0]?.date
                          ? new Date(userEntries.filter(e => e.isFirstDayOfCycle).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())[0].date + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
                          : 'No data'}
                      </p>
                      {existingOverride?.lastPeriodStart && (
                        <p className="text-xs text-orange-600 mt-0.5">→ Corrected: {new Date(existingOverride.lastPeriodStart + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</p>
                      )}
                    </div>
                    <div className="p-3 bg-surface rounded-lg">
                      <p className="text-xs text-muted-foreground mb-1">Next period predicted</p>
                      <p className="text-lg font-bold text-foreground">{userAnalytics?.nextPeriodDate || 'Unknown'}</p>
                      {existingOverride?.lastPeriodStart && existingOverride?.cycleLength && (
                        <p className="text-xs text-orange-600 mt-0.5">
                          → Corrected: {(() => {
                            const d = new Date(existingOverride.lastPeriodStart + 'T00:00:00');
                            d.setDate(d.getDate() + existingOverride.cycleLength);
                            return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
                          })()}
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                {/* Correction Form */}
                <div className="bg-card rounded-xl p-5 border border-border shadow-sm space-y-4">
                  <h4 className="text-sm font-bold text-foreground flex items-center gap-2">
                    <Zap className="w-4 h-4 text-orange-500" />
                    Apply a correction
                  </h4>

                  {/* Last Period Start — most common fix */}
                  <div>
                    <label className="block text-sm font-semibold text-foreground mb-1.5">
                      When did her last period actually start?
                    </label>
                    <p className="text-xs text-muted-foreground mb-2">
                      Use this when the app shows the wrong period date — e.g. the predicted period hasn't actually happened yet.
                    </p>
                    <input
                      type="date"
                      value={overrideLastPeriodStart}
                      onChange={e => setOverrideLastPeriodStart(e.target.value)}
                      max={new Date().toISOString().split('T')[0]}
                      className="w-full px-4 py-2.5 border border-border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-orange-400 focus:border-transparent transition"
                    />
                  </div>

                  {/* Cycle Length */}
                  <div>
                    <label className="block text-sm font-semibold text-foreground mb-1.5">
                      What is her actual cycle length? <span className="font-normal text-muted-foreground">(optional)</span>
                    </label>
                    <div className="flex items-center gap-3">
                      <input
                        type="number"
                        value={overrideCycleLength}
                        onChange={e => setOverrideCycleLength(e.target.value)}
                        min={18}
                        max={45}
                        placeholder={String(userAnalytics?.averageCycleLength || 28)}
                        className="w-32 px-4 py-2.5 border border-border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-orange-400 focus:border-transparent transition"
                      />
                      <span className="text-sm text-muted-foreground">days (18–45)</span>
                    </div>
                  </div>

                  {/* Period Length */}
                  <div>
                    <label className="block text-sm font-semibold text-foreground mb-1.5">
                      How many days does her period last? <span className="font-normal text-muted-foreground">(optional)</span>
                    </label>
                    <div className="flex items-center gap-3">
                      <input
                        type="number"
                        value={overridePeriodLength}
                        onChange={e => setOverridePeriodLength(e.target.value)}
                        min={1}
                        max={10}
                        placeholder="5"
                        className="w-32 px-4 py-2.5 border border-border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-orange-400 focus:border-transparent transition"
                      />
                      <span className="text-sm text-muted-foreground">days (1–10)</span>
                    </div>
                  </div>

                  {/* Note */}
                  <div>
                    <label className="block text-sm font-semibold text-foreground mb-1.5">
                      Why are you correcting this? <span className="font-normal text-muted-foreground">(optional)</span>
                    </label>
                    <textarea
                      value={overrideNote}
                      onChange={e => setOverrideNote(e.target.value)}
                      rows={2}
                      placeholder="e.g. Period predicted for Apr 26 but hasn't happened yet as of Apr 29"
                      className="w-full px-4 py-2.5 border border-border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-orange-400 focus:border-transparent transition resize-none"
                    />
                  </div>

                  {/* Preview of what will change */}
                  {(overrideLastPeriodStart || overrideCycleLength) && (
                    <div className="p-3 bg-orange-50 rounded-xl border border-orange-200">
                      <p className="text-xs font-bold text-orange-800 mb-1.5">Preview — app will predict:</p>
                      {(() => {
                        const startDate = overrideLastPeriodStart
                          ? new Date(overrideLastPeriodStart + 'T00:00:00')
                          : null;
                        const cl = overrideCycleLength
                          ? Number(overrideCycleLength)
                          : (userAnalytics?.averageCycleLength || 28);
                        if (!startDate) return <p className="text-xs text-orange-700">Set a last period start date to preview predictions.</p>;
                        const predictions = [1, 2, 3].map(i => {
                          const d = new Date(startDate);
                          d.setDate(d.getDate() + cl * i);
                          return d.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
                        });
                        return (
                          <ul className="space-y-1">
                            {predictions.map((p, i) => (
                              <li key={i} className="text-xs text-orange-800">
                                {i === 0 ? '📍 Next period:' : i === 1 ? '📅 Period after:' : '📅 Then:'} <strong>{p}</strong>
                              </li>
                            ))}
                          </ul>
                        );
                      })()}
                    </div>
                  )}

                  {/* Action buttons */}
                  <div className="flex flex-col sm:flex-row gap-3 pt-2">
                    <button
                      onClick={saveAdminOverride}
                      disabled={savingOverride || (!overrideLastPeriodStart && !overrideCycleLength && !overridePeriodLength)}
                      className="flex-1 py-2.5 px-5 bg-primary text-primary-foreground font-semibold rounded-full hover:bg-primary/90 disabled:opacity-40 disabled:cursor-not-allowed transition-all shadow-sm active:scale-95"
                    >
                      {savingOverride ? 'Applying…' : '✓ Apply Correction'}
                    </button>
                    {existingOverride && (
                      <button
                        onClick={clearAdminOverride}
                        disabled={savingOverride}
                        className="flex-1 sm:flex-none py-2.5 px-5 border border-red-300 text-red-600 font-semibold rounded-xl hover:bg-red-50 disabled:opacity-40 transition-all"
                      >
                        Remove Correction
                      </button>
                    )}
                  </div>

                  {existingOverride && (
                    <p className="text-xs text-muted-foreground text-center">
                      A correction is already active. Saving will replace it.
                    </p>
                  )}
                </div>
              </TabsContent>
            </Tabs>
          ) : null}
        </DialogContent>
      </Dialog>


    </div>
  );
};

export default AdminPanel;