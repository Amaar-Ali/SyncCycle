import { useState, useEffect, useMemo, useCallback } from 'react';
import {
  collection,
  query,
  where,
  onSnapshot,
  addDoc,
  updateDoc,
  getDocs,
  doc,
} from 'firebase/firestore';
import { db } from '@/config/firebase';
import { useAuth } from '@/contexts/AuthContext';
import { useChatAccess } from '@/hooks/useChatAccess';
import { MobileHeader, MobileNav, TopNav } from '@/components/AppNav';
import TodayView from '@/components/TodayView';
import NewHereHome from '@/components/NewHereHome';
import ModeWipeTransition from '@/components/ModeWipeTransition';
import CalendarView from '@/components/CalendarView';
import LogEntry from '@/components/LogEntry';
import EntriesView from '@/components/EntriesView';
import AdminPanel from '@/components/AdminPanel';
import Login from '@/components/Login';
import { PeriodEntry, CycleData } from '@/types/period';
import { useToast } from '@/hooks/use-toast';
import ReliefIdeas from '@/components/ReliefIdeas';
import PWAInstallPrompt from '@/components/PWAInstallPrompt';
import LiveChat from '@/components/LiveChat';
import AdminLiveChat from '@/components/AdminLiveChat';
import NotificationPrompt from '@/components/NotificationPrompt';
import NotificationSettings from '@/components/NotificationSettings';
import { AnimatePresence, motion } from 'framer-motion';
import CyclePredictions from '@/components/CyclePredictions';
import Profile from '@/components/Profile';
import MyCycles from '@/components/MyCycles';
import UnderstandingCycle from '@/components/UnderstandingCycle';
import ShareCycle from '@/components/ShareCycle';
import DataPrivacy from '@/components/DataPrivacy';
import AppLockSettings from '@/components/AppLockSettings';
import AppearanceSettings from '@/components/AppearanceSettings';
import HelpFaq from '@/components/HelpFaq';
import AppLockGate from '@/components/AppLockGate';
import WelcomeTutorial from '@/components/WelcomeTutorial';
import { useNewHereMode } from '@/hooks/useNewHereMode';
import {
  applyThemeClass,
  loadLocalPreferences,
  loadUserPreferences,
} from '@/utils/preferences';

const Index = () => {
  const { user, isAdmin, loading } = useAuth();
  const { chatAccess } = useChatAccess();
  const [activeTab, setActiveTab] = useState('today');
  const [selectedDate, setSelectedDate] = useState<string | undefined>();
  const { toast } = useToast();
  const [periodEntries, setPeriodEntries] = useState<PeriodEntry[]>([]);
  const { newHereMode, setMode } = useNewHereMode();
  const [displayNewHere, setDisplayNewHere] = useState(false);
  const [wipe, setWipe] = useState<{
    active: boolean;
    entering: boolean;
    origin: { x: number; y: number } | null;
  }>({ active: false, entering: false, origin: null });

  useEffect(() => {
    if (!wipe.active) setDisplayNewHere(newHereMode);
  }, [newHereMode, wipe.active]);

  const cycleData: CycleData = useMemo(() => {
    const firstDayEntries = periodEntries
      .filter((e) => e.isFirstDayOfCycle)
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

    const lastFirstDay = firstDayEntries[firstDayEntries.length - 1];

    const cycleLengths: number[] = [];
    for (let i = 1; i < firstDayEntries.length; i++) {
      const diff = Math.round(
        (new Date(firstDayEntries[i].date).getTime() -
          new Date(firstDayEntries[i - 1].date).getTime()) /
          86400000,
      );
      if (diff >= 21 && diff <= 45) cycleLengths.push(diff);
    }
    const avgCycle = cycleLengths.length
      ? Math.round(cycleLengths.reduce((a, b) => a + b, 0) / cycleLengths.length)
      : 28;

    const flowEntries = periodEntries.filter((e) => e.flow && e.flow !== 'none');
    const avgPeriodLength =
      firstDayEntries.length > 0
        ? Math.max(3, Math.round(flowEntries.length / firstDayEntries.length))
        : 5;

    return {
      lastPeriodStart: lastFirstDay?.date || new Date().toISOString().split('T')[0],
      cycleLength: cycleLengths.length ? cycleLengths[cycleLengths.length - 1] : avgCycle,
      averageCycleLength: avgCycle,
      periodLength: avgPeriodLength,
    };
  }, [periodEntries]);

  useEffect(() => {
    if (!user) {
      setPeriodEntries([]);
      return;
    }

    const q = query(collection(db, 'periodEntries'), where('userId', '==', user.uid));

    let isFirst = true;
    const unsubscribe = onSnapshot(
      q,
      (querySnapshot) => {
        if (isFirst) {
          const entries: PeriodEntry[] = [];
          querySnapshot.forEach((docSnap) => {
            const data = docSnap.data();
            entries.push({
              id: docSnap.id,
              date: data.date,
              flow: data.flow || 'none',
              symptoms: data.symptoms || [],
              mood: data.mood || '',
              notes: data.notes || '',
              isFirstDayOfCycle: data.isFirstDayOfCycle || false,
            });
          });
          setPeriodEntries(entries);
          isFirst = false;
          return;
        }

        setPeriodEntries((prev) => {
          const updated = [...prev];
          for (const change of querySnapshot.docChanges()) {
            const data = change.doc.data();
            const entry: PeriodEntry = {
              id: change.doc.id,
              date: data.date,
              flow: data.flow || 'none',
              symptoms: data.symptoms || [],
              mood: data.mood || '',
              notes: data.notes || '',
              isFirstDayOfCycle: data.isFirstDayOfCycle || false,
            };
            if (change.type === 'added') {
              if (!updated.find((e) => e.id === entry.id)) updated.push(entry);
            } else if (change.type === 'modified') {
              const idx = updated.findIndex((e) => e.id === entry.id);
              if (idx >= 0) updated[idx] = entry;
            } else if (change.type === 'removed') {
              const idx = updated.findIndex((e) => e.id === entry.id);
              if (idx >= 0) updated.splice(idx, 1);
            }
          }
          return updated;
        });
      },
      (error) => {
        console.error('Error loading period entries:', error);
        setPeriodEntries([]);
      },
    );

    return unsubscribe;
  }, [user]);

  // Theme preference + live system scheme when set to "system"
  useEffect(() => {
    if (!user) return;
    const local = loadLocalPreferences(user.uid);
    applyThemeClass(local.theme);
    loadUserPreferences(user.uid).then((p) => applyThemeClass(p.theme));

    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => {
      if (loadLocalPreferences(user.uid).theme === 'system') {
        applyThemeClass('system');
      }
    };
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, [user]);

  const handleDateClick = (date: string) => {
    setSelectedDate(date);
    setActiveTab('log');
  };

  const handleNavigate = (tab: string, date?: string) => {
    if (date) setSelectedDate(date);
    setActiveTab(tab);
  };

  const handleSaveEntry = async (entry: PeriodEntry) => {
    if (!user?.uid) {
      toast({
        title: 'Error',
        description: 'You must be signed in to save.',
        variant: 'destructive',
      });
      throw new Error('Not signed in');
    }

    try {
      if (entry.isFirstDayOfCycle) {
        toast({
          title: 'Cycle updated',
          description: 'New cycle started. Predictions refreshed from your history.',
        });
      }

      const payload = {
        date: entry.date,
        flow: entry.flow,
        symptoms: entry.symptoms || [],
        mood: entry.mood || '',
        notes: entry.notes || '',
        isFirstDayOfCycle: !!entry.isFirstDayOfCycle,
        userId: user.uid,
        updatedAt: new Date().toISOString(),
      };

      // Upsert: same userId + date → updateDoc (no duplicate same-day logs)
      let existingId =
        periodEntries.find((e) => e.date === entry.date && e.id)?.id || undefined;

      if (!existingId) {
        const existingQ = query(
          collection(db, 'periodEntries'),
          where('userId', '==', user.uid),
          where('date', '==', entry.date),
        );
        const existingSnap = await getDocs(existingQ);
        if (!existingSnap.empty) {
          existingId = existingSnap.docs[0].id;
        }
      }

      if (existingId) {
        await updateDoc(doc(db, 'periodEntries', existingId), payload);
      } else {
        await addDoc(collection(db, 'periodEntries'), {
          ...payload,
          createdAt: new Date().toISOString(),
        });
      }

      if (!entry.isFirstDayOfCycle) {
        toast({
          title: existingId ? 'Updated' : 'Saved',
          description: existingId
            ? 'Your entry for this day was updated.'
            : 'Your entry has been saved.',
        });
      }
    } catch (error) {
      console.error('Error saving entry:', error);
      toast({
        title: 'Error',
        description: 'Something went wrong. Please try again.',
        variant: 'destructive',
      });
      throw error;
    }
  };

  const handleEntryClick = (entry: PeriodEntry) => {
    setSelectedDate(entry.date);
    setActiveTab('log');
  };

  const handleToggleNewHere = useCallback(
    (origin: { x: number; y: number }) => {
      if (wipe.active) return;
      const entering = !displayNewHere;
      setWipe({ active: true, entering, origin });
      void setMode(entering);
      if (entering) setActiveTab('today');
    },
    [wipe.active, displayNewHere, setMode],
  );

  const handleWipeMidpoint = useCallback(() => {
    setDisplayNewHere(wipe.entering);
  }, [wipe.entering]);

  const handleWipeComplete = useCallback(() => {
    setWipe((w) => ({ ...w, active: false }));
  }, []);

  if (loading) {
    return (
      <div className="relative flex min-h-dvh items-center justify-center overflow-hidden bg-background">
        <div className="hero-wash absolute inset-0 opacity-70" />
        <div className="pointer-events-none absolute -left-24 top-[12%] h-72 w-72 rounded-full bg-primary/15 blur-3xl dark:bg-primary/20" />
        <div className="pointer-events-none absolute -right-20 bottom-[18%] h-80 w-80 rounded-full bg-lavender/20 blur-3xl dark:bg-lavender/25" />
        <div className="pointer-events-none absolute left-1/2 top-[58%] h-56 w-56 -translate-x-1/2 rounded-full bg-blush/60 blur-3xl dark:bg-blush/40" />
        <div className="relative z-10 text-center">
          <p className="display text-[2rem]">SyncCycle</p>
          <p className="mt-3 text-[0.8125rem] text-muted-foreground">Loading…</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Login />;
  }

  const renderActiveTab = () => {
    switch (activeTab) {
      case 'today':
        return displayNewHere ? (
          <NewHereHome
            periodEntries={periodEntries}
            cycleData={cycleData}
            onNavigate={handleNavigate}
            onToggleNewHere={handleToggleNewHere}
            wiping={wipe.active}
          />
        ) : (
          <TodayView
            periodEntries={periodEntries}
            cycleData={cycleData}
            onNavigate={handleNavigate}
            newHereMode={false}
            onToggleNewHere={handleToggleNewHere}
            wiping={wipe.active}
          />
        );
      case 'calendar':
        return (
          <CalendarView
            cycleData={cycleData}
            periodEntries={periodEntries}
            onDateClick={handleDateClick}
          />
        );
      case 'log':
        return (
          <LogEntry
            onSaveEntry={handleSaveEntry}
            selectedDate={selectedDate || new Date().toISOString().split('T')[0]}
            newHereMode={displayNewHere}
            periodEntries={periodEntries}
          />
        );
      case 'entries':
        return (
          <EntriesView
            entries={[...periodEntries].sort(
              (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
            )}
            onEntryClick={handleEntryClick}
          />
        );
      case 'predictions':
        return (
          <CyclePredictions periodEntries={periodEntries} onNavigate={handleNavigate} />
        );
      case 'my-cycles':
        return (
          <MyCycles
            periodEntries={periodEntries}
            cycleData={cycleData}
            onBack={() => setActiveTab('predictions')}
            onNavigate={handleNavigate}
          />
        );
      case 'understanding':
        return (
          <UnderstandingCycle
            periodEntries={periodEntries}
            cycleData={cycleData}
            onBack={() => setActiveTab('predictions')}
            onNavigate={handleNavigate}
          />
        );
      case 'share-cycle':
        return (
          <ShareCycle
            periodEntries={periodEntries}
            cycleData={cycleData}
            onBack={() => setActiveTab('predictions')}
          />
        );
      case 'data-privacy':
        return (
          <DataPrivacy
            periodEntries={periodEntries}
            onBack={() => setActiveTab('profile')}
            onNavigate={handleNavigate}
          />
        );
      case 'app-lock':
        return <AppLockSettings onBack={() => setActiveTab('profile')} />;
      case 'appearance':
        return <AppearanceSettings onBack={() => setActiveTab('profile')} />;
      case 'help':
        return <HelpFaq onBack={() => setActiveTab('profile')} />;
      case 'relief':
        return <ReliefIdeas periodEntries={periodEntries} />;
      case 'profile':
        return <Profile onNavigate={handleNavigate} />;
      case 'notifications':
        return <NotificationSettings onBack={() => setActiveTab('profile')} />;
      case 'admin':
        return isAdmin ? (
          <AdminPanel />
        ) : (
          <div className="flex min-h-[50vh] items-center justify-center px-5">
            <div className="max-w-sm text-center">
              <p className="display text-[2rem]">Restricted</p>
              <p className="mt-3 text-[0.875rem] text-muted-foreground">
                You don’t have access to the partner console.
              </p>
            </div>
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <AppLockGate>
      <div className="flex min-h-dvh flex-col bg-background">
        <TopNav activeTab={activeTab} onTabChange={setActiveTab} />
        <MobileHeader activeTab={activeTab} onTabChange={setActiveTab} />

        <main className="min-h-0 flex-1 overflow-x-clip overflow-y-auto">
          <AnimatePresence mode="wait">
            <motion.div
              key={`${activeTab}-${displayNewHere ? 'nh' : 'std'}`}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.35, ease: [0.22, 0.61, 0.36, 1] }}
            >
              {renderActiveTab()}
            </motion.div>
          </AnimatePresence>
        </main>

        <MobileNav activeTab={activeTab} onTabChange={setActiveTab} />
        <PWAInstallPrompt />
        <NotificationPrompt />
        {chatAccess ? (isAdmin ? <AdminLiveChat /> : <LiveChat />) : null}
        <WelcomeTutorial pauseForWipe={wipe.active} />
        <ModeWipeTransition
          active={wipe.active}
          entering={wipe.entering}
          origin={wipe.origin}
          onMidpoint={handleWipeMidpoint}
          onComplete={handleWipeComplete}
        />
      </div>
    </AppLockGate>
  );
};

export default Index;
