import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getDatabase } from 'firebase/database';
import { getStorage } from 'firebase/storage';

/**
 * Firebase web config from env (preferred).
 * Fallbacks keep local/dev working until `.env.local` is set — see `.env.example`.
 * Push = OneSignal (free). Firebase Messaging / FCM not used for web push.
 */
export const firebaseConfig = {
  apiKey:
    import.meta.env.VITE_FIREBASE_API_KEY ||
    'AIzaSyBjGEuLSpruUucknYXyHEeqbXi8ihr2EOc',
  authDomain:
    import.meta.env.VITE_FIREBASE_AUTH_DOMAIN ||
    'period-tracker-e6144.firebaseapp.com',
  databaseURL:
    import.meta.env.VITE_FIREBASE_DATABASE_URL ||
    'https://period-tracker-e6144-default-rtdb.firebaseio.com',
  projectId:
    import.meta.env.VITE_FIREBASE_PROJECT_ID || 'period-tracker-e6144',
  storageBucket:
    import.meta.env.VITE_FIREBASE_STORAGE_BUCKET ||
    'period-tracker-e6144.firebasestorage.app',
  messagingSenderId:
    import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '55556853672',
  appId:
    import.meta.env.VITE_FIREBASE_APP_ID ||
    '1:55556853672:web:269c2afa226159f508579d',
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const realtimeDb = getDatabase(app);
export const storage = getStorage(app);
export const googleProvider = new GoogleAuthProvider();

/** @deprecated Web push uses OneSignal — FCM messaging client removed. */
export const messaging = null;
