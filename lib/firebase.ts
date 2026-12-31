'use client';

import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import {
  Firestore,
  doc,
  getDocFromServer,
  getFirestore,
  initializeFirestore,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
const databaseId = firebaseConfig.firestoreDatabaseId;

function createFirestoreInstance(): Firestore {
  try {
    if (typeof window !== 'undefined') {
      return initializeFirestore(
        app,
        {
          experimentalForceLongPolling: true,
          ignoreUndefinedProperties: true,
        },
        databaseId
      );
    }
  } catch {
    // Already initialized (e.g. Fast Refresh / module re-evaluation)
  }
  return getFirestore(app, databaseId);
}

export const db = createFirestoreInstance();
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

let connectionTested = false;

export async function testConnection(): Promise<boolean> {
  if (typeof window === 'undefined' || connectionTested) return false;
  connectionTested = true;
  if (!firebaseConfig?.projectId || !databaseId) {
    console.warn('Configuration Firebase incomplète.');
    return false;
  }
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return true;
  } catch (error) {
    const code =
      typeof error === 'object' && error !== null && 'code' in error
        ? String((error as { code?: unknown }).code)
        : '';
    // permission-denied confirms the Firestore backend responded normally
    if (code === 'permission-denied') {
      return true;
    }
    if (
      code === 'unavailable' ||
      (error instanceof Error &&
        error.message.includes('the client is offline'))
    ) {
      console.warn(
        'Connexion Firestore indisponible momentanément. Mode local actif.'
      );
      return false;
    }
    return false;
  }
}
