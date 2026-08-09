import { useState, useEffect, useRef, useMemo } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import {
  Bell,
  Camera,
  ChevronRight,
  Download,
  HelpCircle,
  Link as LinkIcon,
  Lock,
  MapPin,
  Moon,
  Search,
  Shield,
  UserPlus,
} from 'lucide-react';
import { collection, query, where, getDocs, doc, updateDoc, arrayUnion, arrayRemove, addDoc, getDoc, setDoc } from 'firebase/firestore';
import { db, storage } from '@/config/firebase';
import { ref as storageRef, uploadBytes, getDownloadURL } from 'firebase/storage';
import { updateProfile } from 'firebase/auth';
import { Page, PageHeader, SectionLabel, SoftCard, Stat, PillButton } from '@/components/layout-primitives';
import ThemeQuickToggle from '@/components/ThemeQuickToggle';
import { cn } from '@/lib/utils';
import { buildExportPayload, EXPORT_VERSION } from '@/utils/dataExport';
import { loadUserPreferences } from '@/utils/preferences';
import {
  getLastPushError,
  getPushSupportNote,
  isOneSignalConfigured,
  requestNotificationPermission,
  unsubscribeFromPushNotifications,
} from '@/services/notificationService';
import { syncReminderTags } from '@/services/oneSignalService';

const Profile = ({ onNavigate }: { onNavigate?: (tab: string) => void }) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [connections, setConnections] = useState<any[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [bio, setBio] = useState('');
  const [displayName, setDisplayName] = useState(user?.displayName || '');
  const [notificationSettings, setNotificationSettings] = useState({
    period: true,
    hydration: true,
    mood: true,
    connections: true,
    frequency: 'moderate', // low, moderate, high
    quietHours: { start: '22:00', end: '08:00' },
    browserNotifications: false,
    symptoms: true
  });
  const [savingSettings, setSavingSettings] = useState(false);
  const [loggedDates, setLoggedDates] = useState<string[]>([]);
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [location, setLocation] = useState('');
  const [website, setWebsite] = useState('');
  const [joinDate, setJoinDate] = useState('');
  const photoInputRef = useRef<HTMLInputElement>(null);

  // Load notification settings on component mount
  useEffect(() => {
    const loadNotificationSettings = async () => {
      if (!user) return;
      
      try {
        const settingsRef = doc(db, 'notificationSettings', user.uid);
        const settingsDoc = await getDoc(settingsRef);
        
        if (settingsDoc.exists()) {
          const data = settingsDoc.data();
          setNotificationSettings(prev => ({
            ...prev,
            ...data
          }));
          // Also save to localStorage as backup
          localStorage.setItem(`notificationSettings_${user.uid}`, JSON.stringify({
            ...notificationSettings,
            ...data
          }));
        } else {
          // Try to load from localStorage if Firebase doc doesn't exist
          const localSettings = localStorage.getItem(`notificationSettings_${user.uid}`);
          if (localSettings) {
            const parsedSettings = JSON.parse(localSettings);
            setNotificationSettings(prev => ({
              ...prev,
              ...parsedSettings
            }));
          }
        }
      } catch (error: any) {
        // Handle permission errors gracefully
        if (error?.code === 'permission-denied') {
          console.warn('Missing or insufficient permissions for notificationSettings. Falling back to local storage.');
        } else {
          console.error('Error loading notification settings:', error);
        }
        
        // Fallback to localStorage if Firebase fails
        try {
          const localSettings = localStorage.getItem(`notificationSettings_${user.uid}`);
          if (localSettings) {
            const parsedSettings = JSON.parse(localSettings);
            setNotificationSettings(prev => ({
              ...prev,
              ...parsedSettings
            }));
            
            toast({
              title: "Notice",
              description: "Using local settings. Some features may be limited.",
              variant: "default",
            });
          }
        } catch (localError) {
          console.error('Error loading local settings:', localError);
          // Continue with default settings
        }
      }
    };
    
    loadNotificationSettings();
  }, [user]);

  // Load logged entry dates for streak calculation
  useEffect(() => {
    if (!user) return;
    const q = query(collection(db, 'periodEntries'), where('userId', '==', user.uid));
    getDocs(q).then(snap => {
      setLoggedDates(snap.docs.map(d => d.data().date as string));
    }).catch(() => {});
  }, [user]);

  // Calculate current logging streak (consecutive days ending today or yesterday)
  const loggingStreak = useMemo(() => {
    if (!loggedDates.length) return 0;
    const dateSet = new Set(loggedDates);
    let streak = 0;
    const cursor = new Date();
    cursor.setHours(0, 0, 0, 0);
    // Allow streak to start from yesterday if nothing logged today yet
    const todayStr = cursor.toISOString().split('T')[0];
    if (!dateSet.has(todayStr)) cursor.setDate(cursor.getDate() - 1);
    while (true) {
      const d = cursor.toISOString().split('T')[0];
      if (!dateSet.has(d)) break;
      streak++;
      cursor.setDate(cursor.getDate() - 1);
    }
    return streak;
  }, [loggedDates]);

  // Save notification settings to Firebase
  const saveNotificationSettings = async (newSettings: typeof notificationSettings) => {
    if (!user) return;
    
    setSavingSettings(true);
    try {
      // Always save to localStorage first as immediate backup
      localStorage.setItem(`notificationSettings_${user.uid}`, JSON.stringify(newSettings));
      setNotificationSettings(newSettings);
      
      // Try to save to Firebase
      try {
        const settingsRef = doc(db, 'notificationSettings', user.uid);
        await setDoc(settingsRef, newSettings, { merge: true });
        
        toast({
          title: "Settings Saved",
          description: "Your notification preferences have been updated.",
        });
      } catch (firebaseError) {
        console.error('Error saving to Firebase:', firebaseError);
        
        // Settings are still saved locally, so this is a partial success
        toast({
          title: "Settings Saved Locally",
          description: "Your preferences are saved on this device. Cloud sync may be limited.",
          variant: "default",
        });
      }
    } catch (error) {
      console.error('Error saving notification settings:', error);
      toast({
        title: "Error",
        description: "Failed to save notification settings. Please try again.",
        variant: "destructive",
      });
    } finally {
      setSavingSettings(false);
    }
  };

  const updateNotificationSetting = (key: string, value: any) => {
    const newSettings = { ...notificationSettings, [key]: value };
    void saveNotificationSettings(newSettings);
    // Keep OneSignal segment tags in sync with Profile prefs
    void syncReminderTags({
      enabled: !!newSettings.browserNotifications,
      waterReminders: !!newSettings.hydration,
      logReminders: !!newSettings.mood,
      selfCareReminders: !!newSettings.symptoms,
      periodReminders: !!newSettings.period,
      ovulationReminders: !!newSettings.period,
      frequency: String(newSettings.frequency || 'moderate'),
    });
  };

  const handleBrowserPushToggle = async () => {
    if (!user) return;
    const turningOn = !notificationSettings.browserNotifications;
    if (turningOn) {
      if (!isOneSignalConfigured()) {
        toast({
          title: 'OneSignal not configured',
          description: 'Add VITE_ONESIGNAL_APP_ID to Vercel/build env',
          variant: 'destructive',
        });
        return;
      }
      const subId = await requestNotificationPermission(user.uid);
      if (!subId) {
        toast({
          title: 'Could not enable push',
          description: getLastPushError() || getPushSupportNote(),
          variant: 'destructive',
        });
        return;
      }
      updateNotificationSetting('browserNotifications', true);
      toast({
        title: 'Browser push on',
        description: 'OneSignal subscribed for this device.',
      });
    } else {
      await unsubscribeFromPushNotifications(user.uid);
      updateNotificationSetting('browserNotifications', false);
    }
  };

  // Load user profile data
  useEffect(() => {
    const loadProfileData = async () => {
      if (!user) return;
      
      try {
        const userDocRef = doc(db, 'users', user.uid);
        const userDoc = await getDoc(userDocRef);
        
        if (userDoc.exists()) {
          const data = userDoc.data();
          setBio(data.bio || '');
          setLocation(data.location || '');
          setWebsite(data.website || '');
          setJoinDate(data.createdAt ? new Date(data.createdAt).toLocaleDateString() : 'Recently');
        }
      } catch (error) {
        console.error('Error loading profile data:', error);
      }
    };
    
    loadProfileData();
  }, [user]);

  // Handle profile photo upload
  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;

    if (!file.type.startsWith('image/')) {
      toast({
        title: "Error",
        description: "Please upload an image file",
        variant: "destructive",
      });
      return;
    }

    setUploadingPhoto(true);
    try {
      // Upload to Firebase Storage
      const path = `profile-photos/${user.uid}/${Date.now()}_${file.name}`;
      const fileRef = storageRef(storage, path);
      await uploadBytes(fileRef, file);
      const photoURL = await getDownloadURL(fileRef);

      // Update Firebase Auth profile
      await updateProfile(user, { photoURL });

      // Update Firestore user document
      const userDocRef = doc(db, 'users', user.uid);
      await setDoc(userDocRef, { photoURL }, { merge: true });

      toast({
        title: "Success",
        description: "Profile photo updated successfully",
      });
    } catch (error) {
      console.error('Error uploading photo:', error);
      toast({
        title: "Error",
        description: "Failed to upload photo. Please try again.",
        variant: "destructive",
      });
    } finally {
      setUploadingPhoto(false);
    }
  };

  // Save profile changes
  const saveProfileChanges = async () => {
    if (!user) return;

    try {
      // Update Firebase Auth profile
      await updateProfile(user, { displayName });

      // Update Firestore user document
      const userDocRef = doc(db, 'users', user.uid);
      await setDoc(userDocRef, {
        displayName,
        bio,
        location,
        website,
        updatedAt: Date.now(),
      }, { merge: true });

      setIsEditingProfile(false);
      
      toast({
        title: "Profile Updated",
        description: "Your changes have been saved successfully",
      });
    } catch (error) {
      console.error('Error saving profile:', error);
      toast({
        title: "Error",
        description: "Failed to save profile changes",
        variant: "destructive",
      });
    }
  };

  // Fetch user connections
  const fetchConnections = async () => {
    if (!user) return;
    
    try {
      const userConnectionsRef = collection(db, 'connections');
      const q = query(userConnectionsRef, where('userId', '==', user.uid));
      const querySnapshot = await getDocs(q);
      
      if (!querySnapshot.empty) {
        const connectionData = querySnapshot.docs[0].data();
        setConnections(connectionData.connections || []);
      }
    } catch (error) {
      console.error('Error fetching connections:', error);
    }
  };

  useEffect(() => {
    fetchConnections();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- load once per user
  }, [user]);

  // Search for users
  const searchUsers = async () => {
    if (!searchQuery.trim() || !user) return;
    
    setIsSearching(true);
    try {
      const usersRef = collection(db, 'users');
      const q = query(usersRef, where('name', '>=', searchQuery), where('name', '<=', searchQuery + '\uf8ff'));
      const querySnapshot = await getDocs(q);
      
      const results = querySnapshot.docs
        .map(doc => ({ id: doc.id, ...doc.data() }))
        .filter(u => u.id !== user.uid); // Filter out current user
      
      setSearchResults(results);
    } catch (error) {
      console.error('Error searching users:', error);
      toast({
        title: "Error",
        description: "Failed to search for users",
        variant: "destructive"
      });
    } finally {
      setIsSearching(false);
    }
  };

  // Connect with user
  const connectWithUser = async (userId: string) => {
    if (!user) return;
    
    try {
      // Add to connections collection
      const userConnectionsRef = collection(db, 'connections');
      const q = query(userConnectionsRef, where('userId', '==', user.uid));
      const querySnapshot = await getDocs(q);
      
      if (querySnapshot.empty) {
        // Create new connections document
        await addDoc(collection(db, 'connections'), {
          userId: user.uid,
          connections: [userId]
        });
      } else {
        // Update existing connections
        const connectionDoc = querySnapshot.docs[0];
        await updateDoc(connectionDoc.ref, {
          connections: arrayUnion(userId)
        });
      }
      
      // Update local state
      setConnections([...connections, userId]);
      
      toast({
        title: "Success",
        description: "Connection request sent!",
      });
    } catch (error) {
      console.error('Error connecting with user:', error);
      toast({
        title: "Error",
        description: "Failed to connect with user",
        variant: "destructive"
      });
    }
  };

  // Remove connection
  const removeConnection = async (userId: string) => {
    if (!user) return;
    
    try {
      const userConnectionsRef = collection(db, 'connections');
      const q = query(userConnectionsRef, where('userId', '==', user.uid));
      const querySnapshot = await getDocs(q);
      
      if (!querySnapshot.empty) {
        const connectionDoc = querySnapshot.docs[0];
        await updateDoc(connectionDoc.ref, {
          connections: arrayRemove(userId)
        });
      }
      
      // Update local state
      setConnections(connections.filter(id => id !== userId));
      
      toast({
        title: "Success",
        description: "Connection removed",
      });
    } catch (error) {
      console.error('Error removing connection:', error);
      toast({
        title: "Error",
        description: "Failed to remove connection",
        variant: "destructive"
      });
    }
  };

  // Download user data (versioned)
  const downloadUserData = async () => {
    if (!user) return;
    try {
      const entriesRef = collection(db, 'periodEntries');
      const q = query(entriesRef, where('userId', '==', user.uid));
      const querySnapshot = await getDocs(q);
      const entries = querySnapshot.docs.map((d) => ({ id: d.id, ...d.data() })) as any[];
      const prefs = await loadUserPreferences(user.uid);
      let profile: Record<string, unknown> | undefined;
      try {
        const snap = await getDoc(doc(db, 'users', user.uid));
        if (snap.exists()) profile = snap.data() as Record<string, unknown>;
      } catch {
        /* optional */
      }
      const userData = buildExportPayload({
        uid: user.uid,
        email: user.email,
        displayName: user.displayName,
        entries,
        preferences: prefs,
        profile,
      });
      const dataStr = JSON.stringify(userData, null, 2);
      const dataUri = 'data:application/json;charset=utf-8,' + encodeURIComponent(dataStr);
      const linkElement = document.createElement('a');
      linkElement.setAttribute('href', dataUri);
      linkElement.setAttribute(
        'download',
        `SyncCycle_export_v${EXPORT_VERSION}_${new Date().toISOString().slice(0, 10)}.json`,
      );
      linkElement.click();
      toast({
        title: 'Success',
        description: `Version ${EXPORT_VERSION} JSON downloaded`,
      });
    } catch (error) {
      console.error('Error downloading user data:', error);
      toast({
        title: 'Error',
        description: 'Failed to download your data',
        variant: 'destructive',
      });
    }
  };

  const firstName =
    (user?.displayName || displayName || '').trim().split(/\s+/)[0] || 'there';
  const initial =
    user?.displayName?.charAt(0) || user?.email?.charAt(0) || 'U';

  return (
    <Page>
      <PageHeader
        eyebrow="Profile"
        title="Your space"
        lede="Identity, quiet reminders, and the people you share with."
        aside={<ThemeQuickToggle />}
      />

      {/* Hero identity */}
      <SoftCard wash className="rise mb-5 overflow-hidden !p-5">
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => photoInputRef.current?.click()}
            disabled={uploadingPhoto}
            aria-label="Change profile photo"
            className="quiet-ring group relative h-[4.5rem] w-[4.5rem] shrink-0 overflow-hidden rounded-[1.35rem] bg-card/80 shadow-card transition-transform active:scale-[0.98]"
          >
            {user?.photoURL ? (
              <img src={user.photoURL} alt="" className="h-full w-full object-cover" />
            ) : (
              <span className="display flex h-full w-full items-center justify-center text-[1.6rem] text-primary">
                {initial}
              </span>
            )}
            <span className="absolute inset-0 flex items-center justify-center bg-charcoal/45 opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-focus-visible:opacity-100">
              {uploadingPhoto ? (
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
              ) : (
                <Camera className="h-4 w-4 text-white" strokeWidth={1.75} />
              )}
            </span>
          </button>
          <input
            ref={photoInputRef}
            type="file"
            accept="image/*"
            hidden
            onChange={handlePhotoUpload}
          />
          <div className="min-w-0 flex-1">
            <p className="text-[0.7rem] font-bold uppercase tracking-wider text-muted-foreground">
              Hey
            </p>
            <h2 className="display mt-0.5 truncate text-[1.65rem] text-foreground">
              {firstName}
            </h2>
            {bio ? (
              <p className="mt-1 line-clamp-2 text-[0.8125rem] leading-relaxed text-muted-foreground">
                {bio}
              </p>
            ) : user?.email ? (
              <p className="mt-1 truncate text-[0.8125rem] text-muted-foreground">{user.email}</p>
            ) : null}
          </div>
        </div>

        {(location || website || joinDate) && (
          <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1.5 text-[0.75rem] font-medium text-muted-foreground">
            {location ? (
              <span className="inline-flex max-w-full items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 shrink-0 text-primary" strokeWidth={1.75} />
                <span className="truncate">{location}</span>
              </span>
            ) : null}
            {website ? (
              <a
                href={website}
                target="_blank"
                rel="noopener noreferrer"
                className="quiet-ring inline-flex max-w-full items-center gap-1.5 hover:text-foreground"
              >
                <LinkIcon className="h-3.5 w-3.5 shrink-0 text-lavender" strokeWidth={1.75} />
                <span className="truncate">{website.replace(/^https?:\/\//, '')}</span>
              </a>
            ) : null}
            {joinDate ? <span className="text-muted-foreground/80">Joined {joinDate}</span> : null}
          </div>
        )}

        <div className="mt-4">
          {!isEditingProfile ? (
            <PillButton
              variant="ghost"
              className="h-11 w-full bg-card/70"
              onClick={() => setIsEditingProfile(true)}
            >
              Edit details
            </PillButton>
          ) : (
            <div className="flex gap-2">
              <PillButton className="h-11 flex-1" onClick={saveProfileChanges}>
                Save
              </PillButton>
              <PillButton
                variant="ghost"
                className="h-11 flex-1 bg-card/70"
                onClick={() => setIsEditingProfile(false)}
              >
                Cancel
              </PillButton>
            </div>
          )}
        </div>
      </SoftCard>

      {/* Edit form — one job: details */}
      <div
        className={cn(
          'grid transition-all duration-500 ease-quiet',
          isEditingProfile ? 'mb-5 grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0',
        )}
      >
        <div className="overflow-hidden">
          <SoftCard className="rise space-y-4 !p-4">
            <TextField label="Display name" value={displayName} onChange={setDisplayName} />
            <TextField label="Location" value={location} onChange={setLocation} />
            <TextField label="Website" value={website} onChange={setWebsite} />
            <TextField label="Bio" value={bio} onChange={setBio} />
          </SoftCard>
        </div>
      </div>

      {/* Rhythm */}
      <section className="rise mb-8">
        <SectionLabel>Your rhythm</SectionLabel>
        <div className="grid grid-cols-3 gap-2.5">
          <Stat value={loggingStreak} label="day streak" />
          <Stat value={loggedDates.length} label="days logged" />
          <Stat value={connections.length} label="connections" />
        </div>
      </section>

      {/* Notifications */}
      <section className="rise mb-8">
        <SectionLabel right={savingSettings ? 'saving…' : undefined}>
          Notifications
        </SectionLabel>
        <SoftCard className="!overflow-hidden !p-0">
          <ul>
            <li className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 border-b border-border/60 px-4 py-4">
              <span className="min-w-0">
                <span className="block text-[0.9rem] font-bold">Browser push</span>
                <span className="mt-0.5 block text-[0.72rem] leading-snug text-muted-foreground">
                  OneSignal — Android Chrome PWA / iOS Home Screen 16.4+. {getPushSupportNote()}
                </span>
              </span>
              <Toggle
                on={notificationSettings.browserNotifications}
                onToggle={() => void handleBrowserPushToggle()}
              />
            </li>
            {(
              [
                ['period', 'Period reminders', 'Two days before predicted start'],
                ['hydration', 'Hydration', 'Gentle nudges through the day'],
                ['mood', 'Mood check-ins', 'Quiet prompt to note how you feel'],
                ['symptoms', 'Relief tips', 'Suggestions when symptoms logged'],
                ['connections', 'Connections', 'When someone connects with you'],
              ] as const
            ).map(([key, title, note], i, arr) => (
              <li
                key={key}
                className={cn(
                  'grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 px-4 py-4',
                  i < arr.length - 1 && 'border-b border-border/60',
                )}
              >
                <span className="min-w-0">
                  <span className="block text-[0.9rem] font-bold">{title}</span>
                  <span className="mt-0.5 block text-[0.72rem] leading-snug text-muted-foreground">
                    {note}
                  </span>
                </span>
                <Toggle
                  on={notificationSettings[key]}
                  onToggle={() => updateNotificationSetting(key, !notificationSettings[key])}
                />
              </li>
            ))}
          </ul>
        </SoftCard>

        <SoftCard className="mt-3 !bg-peach-soft/70 !p-4 border-transparent">
          <p className="text-[0.8125rem] font-bold">How often</p>
          <div className="mt-3 grid grid-cols-3 gap-2">
            {(['low', 'moderate', 'high'] as const).map((freq) => {
              const active = notificationSettings.frequency === freq;
              return (
                <button
                  key={freq}
                  type="button"
                  onClick={() => updateNotificationSetting('frequency', freq)}
                  aria-pressed={active}
                  className={cn(
                    'quiet-ring rounded-2xl px-2 py-3 text-[0.75rem] font-bold capitalize transition-all active:scale-[0.97]',
                    active
                      ? 'bg-primary text-primary-foreground shadow-card'
                      : 'bg-card/70 text-muted-foreground hover:text-foreground',
                  )}
                >
                  {freq}
                </button>
              );
            })}
          </div>
          <p className="mt-3 text-[0.7rem] leading-relaxed text-muted-foreground">
            Low · once daily · Moderate · a few times · High · real-time
          </p>
        </SoftCard>

        <SoftCard className="mt-3 !bg-lavender-soft/50 !p-4 border-transparent">
          <p className="text-[0.8125rem] font-bold">Quiet hours</p>
          <div className="mt-3 grid grid-cols-2 gap-3">
            <label className="block">
              <span className="mb-1.5 block text-[0.7rem] font-bold uppercase tracking-wider text-muted-foreground">
                Start
              </span>
              <input
                type="time"
                value={notificationSettings.quietHours.start}
                onChange={(e) =>
                  updateNotificationSetting('quietHours', {
                    ...notificationSettings.quietHours,
                    start: e.target.value,
                  })
                }
                className="quiet-ring h-12 w-full rounded-2xl border border-border/60 bg-card px-3 text-[0.9rem] font-semibold text-foreground"
              />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-[0.7rem] font-bold uppercase tracking-wider text-muted-foreground">
                End
              </span>
              <input
                type="time"
                value={notificationSettings.quietHours.end}
                onChange={(e) =>
                  updateNotificationSetting('quietHours', {
                    ...notificationSettings.quietHours,
                    end: e.target.value,
                  })
                }
                className="quiet-ring h-12 w-full rounded-2xl border border-border/60 bg-card px-3 text-[0.9rem] font-semibold text-foreground"
              />
            </label>
          </div>
        </SoftCard>
      </section>

      {/* Connections */}
      <section className="rise mb-8">
        <SectionLabel>Connections</SectionLabel>
        <SoftCard className="!p-4">
          <div className="flex gap-2">
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') searchUsers();
              }}
              placeholder="Search people…"
              className="quiet-ring h-12 min-w-0 flex-1 rounded-2xl border border-border/60 bg-surface px-4 text-[0.9rem] placeholder:text-muted-foreground/70"
            />
            <button
              type="button"
              onClick={searchUsers}
              disabled={isSearching}
              aria-label="Search users"
              className="quiet-ring inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-coral-soft text-primary transition-transform active:scale-[0.97] disabled:opacity-50"
            >
              <Search className="h-4 w-4" strokeWidth={2} />
            </button>
          </div>

          {searchResults.length > 0 ? (
            <ul className="mt-4 space-y-2">
              {searchResults.map((result) => (
                <li
                  key={result.id}
                  className="flex items-center gap-3 rounded-2xl bg-surface px-3 py-3"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-lavender-soft text-[0.8125rem] font-extrabold text-lavender">
                    {(result.name || result.email || '?').charAt(0).toUpperCase()}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[0.875rem] font-bold">
                      {result.name || result.email}
                    </span>
                    <span className="block truncate text-[0.7rem] text-muted-foreground">
                      {result.email}
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={() => connectWithUser(result.id)}
                    disabled={connections.includes(result.id)}
                    className={cn(
                      'quiet-ring inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-[0.75rem] font-bold transition-all active:scale-[0.97] disabled:opacity-50',
                      connections.includes(result.id)
                        ? 'bg-surface-strong text-muted-foreground'
                        : 'bg-primary text-primary-foreground shadow-card',
                    )}
                  >
                    <UserPlus className="h-3.5 w-3.5" strokeWidth={2} />
                    {connections.includes(result.id) ? 'Added' : 'Add'}
                  </button>
                </li>
              ))}
            </ul>
          ) : null}

          <div className="mt-5">
            <p className="mb-2 text-[0.7rem] font-bold uppercase tracking-wider text-muted-foreground">
              Your people
            </p>
            {connections.length === 0 ? (
              <p className="rounded-2xl bg-blush/60 px-3 py-4 text-[0.8125rem] leading-relaxed text-muted-foreground">
                No connections yet. Search above to find someone.
              </p>
            ) : (
              <ul className="space-y-2">
                {connections.map((connectionId) => (
                  <li
                    key={connectionId}
                    className="flex items-center justify-between gap-3 rounded-2xl bg-surface px-3 py-3"
                  >
                    <span className="truncate text-[0.875rem] font-semibold">
                      User {connectionId.slice(0, 6)}…
                    </span>
                    <button
                      type="button"
                      onClick={() => removeConnection(connectionId)}
                      className="quiet-ring shrink-0 text-[0.75rem] font-bold text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
                    >
                      Remove
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </SoftCard>
      </section>

      {/* Settings hub — nested Phase 1 features */}
      {onNavigate ? (
        <section className="rise mb-5">
          <SectionLabel>Settings</SectionLabel>
          <SoftCard className="!p-2">
            <SettingsRow
              icon={Shield}
              label="Data & Privacy"
              hint="Export, import, delete"
              onClick={() => onNavigate('data-privacy')}
            />
            <SettingsRow
              icon={Lock}
              label="App Lock"
              hint="PIN + biometric"
              onClick={() => onNavigate('app-lock')}
            />
            <SettingsRow
              icon={Moon}
              label="Appearance"
              hint="Light / Dark / System"
              onClick={() => onNavigate('appearance')}
            />
            <SettingsRow
              icon={Bell}
              label="Reminders"
              hint="OneSignal push + optional foreground timers"
              onClick={() => onNavigate('notifications')}
            />
            <SettingsRow
              icon={HelpCircle}
              label="Help & FAQ"
              hint="Search answers"
              onClick={() => onNavigate('help')}
              last
            />
          </SoftCard>
        </section>
      ) : null}

      {/* Quick export */}
      <SoftCard className="rise mb-2 !flex !flex-col !gap-4 !p-4 sm:!flex-row sm:!items-center sm:!justify-between">
        <div className="min-w-0">
          <p className="text-[0.9rem] font-bold">Your data</p>
          <p className="mt-1 text-[0.75rem] leading-relaxed text-muted-foreground">
            Quick export (v{EXPORT_VERSION}). Full import/delete in Data & Privacy.
          </p>
        </div>
        <PillButton onClick={downloadUserData} className="h-11 w-full sm:w-auto">
          <Download className="mr-2 h-4 w-4" strokeWidth={1.75} />
          Export
        </PillButton>
      </SoftCard>
    </Page>
  );
};

function SettingsRow({
  icon: Icon,
  label,
  hint,
  onClick,
  last,
}: {
  icon: typeof Shield;
  label: string;
  hint: string;
  onClick: () => void;
  last?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'quiet-ring flex w-full items-center gap-3 rounded-2xl px-3 py-3 text-left transition-colors hover:bg-surface',
        !last && 'border-b border-hairline',
      )}
    >
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-coral-soft text-primary">
        <Icon className="h-4 w-4" strokeWidth={1.75} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[0.875rem] font-bold">{label}</span>
        <span className="block text-[0.7rem] text-muted-foreground">{hint}</span>
      </span>
      <ChevronRight className="h-4 w-4 text-muted-foreground" />
    </button>
  );
}

function TextField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[0.7rem] font-bold uppercase tracking-wider text-muted-foreground">
        {label}
      </span>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="quiet-ring h-12 w-full rounded-2xl border border-border/60 bg-surface px-4 text-[0.9rem] transition-colors focus:border-primary/40"
      />
    </label>
  );
}

function Toggle({ on, onToggle }: { on: boolean; onToggle: () => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      onClick={onToggle}
      className={cn(
        'quiet-ring relative h-7 w-12 shrink-0 rounded-full transition-colors duration-300',
        on ? 'bg-primary' : 'bg-border',
      )}
    >
      <span
        className={cn(
          'absolute top-0.5 h-6 w-6 rounded-full bg-card shadow transition-all duration-300 ease-quiet',
          on ? 'left-5' : 'left-0.5',
        )}
      />
    </button>
  );
}

export default Profile;
