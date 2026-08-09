import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import {
  User,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
} from 'firebase/auth';
import { auth, googleProvider } from '@/config/firebase';
import { doc, setDoc, getDoc } from 'firebase/firestore';
import { db } from '@/config/firebase';
import {
  ensureOneSignalForUser,
  unlinkExternalUserId,
} from '@/services/oneSignalService';

interface AuthContextType {
  user: User | null;
  isAdmin: boolean;
  loading: boolean;
  /** Prior `users/{uid}.lastLogin` before this session wrote a new one. Null = first session / unknown. */
  previousLastLogin: string | null;
  signInWithGoogle: () => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signUpWithEmail: (email: string, password: string, name: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [previousLastLogin, setPreviousLastLogin] = useState<string | null>(null);
  const capturedLoginRef = useRef(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (nextUser) {
        const userRef = doc(db, 'users', nextUser.uid);
        const userDoc = await getDoc(userRef);

        if (!capturedLoginRef.current) {
          const prev = userDoc.exists() ? userDoc.data()?.lastLogin : null;
          setPreviousLastLogin(typeof prev === 'string' && prev ? prev : null);
          capturedLoginRef.current = true;
          try {
            await setDoc(
              userRef,
              {
                email: nextUser.email,
                name: nextUser.displayName || nextUser.email?.split('@')[0] || 'User',
                photoURL: nextUser.photoURL || '',
                lastLogin: new Date().toISOString(),
              },
              { merge: true },
            );
          } catch (e) {
            console.warn('Could not update lastLogin', e);
          }
        }

        if (userDoc.exists()) {
          setIsAdmin(userDoc.data().isAdmin || false);
        } else {
          await setDoc(
            userRef,
            {
              email: nextUser.email,
              name: nextUser.displayName || nextUser.email?.split('@')[0] || 'User',
              isAdmin: false,
              chatAccess: false,
              createdAt: new Date(),
              lastLogin: new Date().toISOString(),
            },
            { merge: true },
          );
          setIsAdmin(false);
          setPreviousLastLogin(null);
        }
        // OneSignal: init + External User Id = Firebase uid (subscribe when user enables push)
        void ensureOneSignalForUser(nextUser.uid);
      } else {
        void unlinkExternalUserId();
        setIsAdmin(false);
        setPreviousLastLogin(null);
        capturedLoginRef.current = false;
      }
      setLoading(false);
    });

    return unsubscribe;
  }, []);

  const signInWithGoogle = async () => {
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const u = result.user;
      await setDoc(
        doc(db, 'users', u.uid),
        {
          email: u.email,
          name: u.displayName || u.email?.split('@')[0] || 'User',
          photoURL: u.photoURL || '',
        },
        { merge: true },
      );
    } catch (error) {
      console.error('Error signing in with Google:', error);
      throw error;
    }
  };

  const signInWithEmail = async (email: string, password: string) => {
    try {
      const result = await signInWithEmailAndPassword(auth, email, password);
      const u = result.user;
      await setDoc(
        doc(db, 'users', u.uid),
        {
          email: u.email,
          name: u.displayName || u.email?.split('@')[0] || 'User',
          photoURL: u.photoURL || '',
        },
        { merge: true },
      );
    } catch (error) {
      console.error('Error signing in with email:', error);
      throw error;
    }
  };

  const signUpWithEmail = async (email: string, password: string, name: string) => {
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const u = userCredential.user;
      await setDoc(
        doc(db, 'users', u.uid),
        {
          email: email,
          name: name,
          photoURL: u.photoURL || '',
          isAdmin: false,
          chatAccess: false,
          createdAt: new Date(),
        },
        { merge: true },
      );
    } catch (error) {
      console.error('Error signing up with email:', error);
      throw error;
    }
  };

  const logout = async () => {
    try {
      await unlinkExternalUserId();
      await signOut(auth);
    } catch (error) {
      console.error('Error signing out:', error);
    }
  };

  const value = {
    user,
    isAdmin,
    loading,
    previousLastLogin,
    signInWithGoogle,
    signInWithEmail,
    signUpWithEmail,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
