import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAnalytics, isSupported } from 'firebase/analytics';
import { getFirestore, Firestore } from 'firebase/firestore';
import { getAuth, Auth } from 'firebase/auth';
import { getStorage, FirebaseStorage } from 'firebase/storage';

interface FirebaseConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket: string;
  messagingSenderId: string;
  appId: string;
  measurementId?: string;
}

// Initialize Firebase (no validation yet)
let appInstance = getApps().length > 0 ? getApp() : null;
let initialized = false;

// Services
let dbInstance: Firestore | null = null;
let authInstance: Auth | null = null;
let storageInstance: FirebaseStorage | null = null;

function initializeFirebase(): boolean {
  if (initialized) return !!appInstance;

  const requiredVars = [
    'NEXT_PUBLIC_FIREBASE_API_KEY',
    'NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN',
    'NEXT_PUBLIC_FIREBASE_PROJECT_ID',
    'NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET',
    'NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID',
    'NEXT_PUBLIC_FIREBASE_APP_ID',
  ] as const;

  const missing = requiredVars.filter(varName => !process.env[varName]);

  if (missing.length > 0) {
    const missingList = missing.join(', ');
    console.warn(
      ' Firebase not fully configured. Missing: ' + missingList + '. ' +
      'Check your .env.local file.'
    );
    initialized = true;
    return false;
  }

  try {
    const config: FirebaseConfig = {
      apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY!,
      authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN!,
      projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID!,
      storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET!,
      messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID!,
      appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID!,
      measurementId: process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID,
    };

    appInstance = getApps().length > 0 ? getApp() : initializeApp(config);
    console.log(' Firebase initialized successfully');
    initialized = true;
    return true;
  } catch (error) {
    console.error(' Firebase initialization failed:', error);
    initialized = true;
    return false;
  }
}

export function getFirestoreDb(): Firestore | null {
  if (!initializeFirebase()) return null;
  if (!dbInstance && appInstance) {
    try {
      dbInstance = getFirestore(appInstance);
    } catch (error) {
      console.error('Failed to get Firestore:', error);
    }
  }
  return dbInstance;
}

export function getAuthInstance(): Auth | null {
  if (!initializeFirebase()) return null;
  if (!authInstance && appInstance) {
    try {
      authInstance = getAuth(appInstance);
    } catch (error) {
      console.error('Failed to get Auth:', error);
    }
  }
  return authInstance;
}

export function getStorageInstance(): FirebaseStorage | null {
  if (!initializeFirebase()) return null;
  if (!storageInstance && appInstance) {
    try {
      storageInstance = getStorage(appInstance);
    } catch (error) {
      console.error('Failed to get Storage:', error);
    }
  }
  return storageInstance;
}

// Backward compatibility - try to initialize but don't throw
export const dbExport = (() => {
  try {
    return getFirestoreDb();
  } catch {
    return null;
  }
})();

export const authExport = (() => {
  try {
    return getAuthInstance();
  } catch {
    return null;
  }
})();

export const firebaseStorageExport = (() => {
  try {
    return getStorageInstance();
  } catch {
    return null;
  }
})();

// Analytics
if (typeof window !== 'undefined' && appInstance) {
  isSupported().then((supported) => {
    if (supported) {
      try {
        getAnalytics(appInstance!);
      } catch (error) {
        console.warn('Firebase Analytics not available');
      }
    }
  });
}

export { appInstance as app };
export { dbExport as db };
export { authExport as auth };
export { firebaseStorageExport as firebaseStorage };
