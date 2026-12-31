'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  User,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { auth, db, googleProvider, testConnection } from '@/lib/firebase';
import { ADMIN_EMAIL } from '@/lib/nodomTypes';
import { handleFirestoreError, OperationType } from '@/lib/firestoreErrors';

interface FirebaseContextValue {
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  authBusy: boolean;
  authError: string | null;
  signInWithGoogle: () => Promise<void>;
  logOut: () => Promise<void>;
}

const FirebaseContext = createContext<FirebaseContextValue>({
  user: null,
  authReady: false,
  isAdmin: false,
  authBusy: false,
  authError: null,
  signInWithGoogle: async () => {},
  logOut: async () => {},
});

export function FirebaseProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    void testConnection();
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (!nextUser) {
        setIsAdmin(false);
        setAuthReady(true);
        return;
      }

      const emailMatch =
        Boolean(nextUser.emailVerified) &&
        nextUser.email?.toLowerCase() === ADMIN_EMAIL;

      let adminFlag = emailMatch;
      try {
        if (!adminFlag) {
          const adminSnap = await getDoc(doc(db, 'admins', nextUser.uid));
          adminFlag = adminSnap.exists();
        }
      } catch {
        adminFlag = emailMatch;
      }
      setIsAdmin(adminFlag);
      setAuthReady(true);

      // Ensure user public & private profile docs exist cleanly
      if (nextUser.emailVerified) {
        try {
          const pubRef = doc(db, 'users', nextUser.uid);
          const pubSnap = await getDoc(pubRef);
          if (!pubSnap.exists()) {
            const safeName = (
              nextUser.displayName ||
              nextUser.email?.split('@')[0] ||
              'Utilisateur NODOM'
            ).slice(0, 80);
            await setDoc(pubRef, {
              uid: nextUser.uid,
              displayName: safeName,
              role: 'client',
              region: 'Dakar',
              city: 'Dakar',
              avatarUrl: (nextUser.photoURL || '').slice(0, 500),
              verified: false,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
          const privRef = doc(db, 'users', nextUser.uid, 'private', 'info');
          const privSnap = await getDoc(privRef);
          if (!privSnap.exists() && nextUser.email) {
            await setDoc(privRef, {
              uid: nextUser.uid,
              email: nextUser.email.slice(0, 160),
              phone: '',
              address: '',
              updatedAt: serverTimestamp(),
            });
          }
        } catch (err) {
          console.warn('Synchronisation profil ignorée:', err);
        }
      }
    });
    return () => unsubscribe();
  }, []);

  const signInWithGoogle = async () => {
    setAuthBusy(true);
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : 'Connexion Google impossible.';
      if (!msg.includes('popup-closed-by-user')) {
        setAuthError('Connexion interrompue. Veuillez réessayer.');
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const logOut = async () => {
    setAuthBusy(true);
    try {
      await signOut(auth);
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, 'auth/signOut');
    } finally {
      setAuthBusy(false);
    }
  };

  return (
    <FirebaseContext.Provider
      value={{
        user,
        authReady,
        isAdmin,
        authBusy,
        authError,
        signInWithGoogle,
        logOut,
      }}
    >
      {children}
    </FirebaseContext.Provider>
  );
}

export function useFirebase() {
  return useContext(FirebaseContext);
}
