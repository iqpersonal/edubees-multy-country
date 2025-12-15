import { initializeApp, getApps, getApp, FirebaseApp } from 'firebase/app';
import { getAnalytics, isSupported, Analytics } from 'firebase/analytics';
import { getFirestore, Firestore } from 'firebase/firestore';
import { getAuth, Auth } from 'firebase/auth';
import { getStorage, Storage } from 'firebase/storage';

// Type-safe Firebase configuration interface
interface FirebaseConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket: string;
  messagingSenderId: string;
  appId: string;
  measurementId?: string;
}

/**
 * Validates Firebase configuration against required environment variables.
 * Throws an error if any required configuration is missing.
 * 
 * @throws {Error} If required Firebase environment variables are missing
 * @returns {FirebaseConfig} Validated Firebase configuration object
 */
function validateFirebaseConfig(): FirebaseConfig {
  const requiredVars = [
    'NEXT_PUBLIC_FIREBASE_API_KEY',
    'NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN',
    'NEXT_PUBLIC_FIREBASE_PROJECT_ID',
    'NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET',
    'NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID',
    'NEXT_PUBLIC_FIREBASE_APP_ID',
  ] as const;

  const missing: string[] = [];

  for (const varName of requiredVars) {
    if (!process.env[varName]) {
      missing.push(varName);
    }
  }

  if (missing.length > 0) {
    const errorMessage = `Firebase configuration incomplete. Missing environment variables: ${missing.join(", ")}. Please check your .env.local file.`;
    console.error(errorMessage);
    throw new Error(errorMessage);
  }

  const config: FirebaseConfig = {
    apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY!,
    authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN!,
    projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID!,
    storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET!,
    messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID!,
    appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID!,
    measurementId: process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID,
  };

  return config;
}

// Validate configuration at module load time (fails fast)
const firebaseConfig = validateFirebaseConfig();

// Initialize Firebase app
const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();

// Lazy-loading getters for Firebase services
let dbInstance: Firestore | null = null;

/**
 * Get Firestore database instance (lazy-loaded).
 * 
 * @throws {Error} If Firestore initialization fails
 * @returns {Firestore} Firestore database instance
 */
export function getFirestoreDb(): Firestore {
  if (!dbInstance) {
    try {
      dbInstance = getFirestore(app);
    } catch (error) {
      const errorMessage = 'Failed to initialize Firestore';
      console.error(errorMessage, error);
      throw new Error(errorMessage);
    }
  }
  return dbInstance;
}

let authInstance: Auth | null = null;

/**
 * Get Firebase Authentication instance (lazy-loaded).
 * 
 * @throws {Error} If Auth initialization fails
 * @returns {Auth} Firebase Auth instance
 */
export function getAuthInstance(): Auth {
  if (!authInstance) {
    try {
      authInstance = getAuth(app);
    } catch (error) {
      const errorMessage = 'Failed to initialize Firebase Auth';
      console.error(errorMessage, error);
      throw new Error(errorMessage);
    }
  }
  return authInstance;
}

let storageInstance: Storage | null = null;

/**
 * Get Firebase Storage instance (lazy-loaded).
 * 
 * @throws {Error} If Storage initialization fails
 * @returns {Storage} Firebase Storage instance
 */
export function getStorageInstance(): Storage {
  if (!storageInstance) {
    try {
      storageInstance = getStorage(app);
    } catch (error) {
      const errorMessage = 'Failed to initialize Firebase Storage';
      console.error(errorMessage, error);
      throw new Error(errorMessage);
    }
  }
  return storageInstance;
}

// Initialize Analytics if supported and in browser environment
let analyticsInstance: Analytics | null = null;

async function initializeAnalytics(): Promise<Analytics | null> {
  if (typeof window === 'undefined') {
    return null;
  }

  try {
    if (await isSupported()) {
      if (!analyticsInstance) {
        analyticsInstance = getAnalytics(app);
      }
      return analyticsInstance;
    }
  } catch (error) {
    console.warn('Firebase Analytics not supported or initialization failed', error);
  }

  return null;
}

// Initialize analytics on module load (non-blocking)
if (typeof window !== 'undefined') {
  initializeAnalytics().catch((error) => {
    console.warn('Analytics initialization error:', error);
  });
}

// Export app instance
export { app };

// Backward compatibility exports (lazy-loaded)
export const db = new Proxy({} as Firestore, {
  get: (target, prop) => {
    return Reflect.get(getFirestoreDb(), prop);
  },
}) as Firestore;

export const auth = new Proxy({} as Auth, {
  get: (target, prop) => {
    return Reflect.get(getAuthInstance(), prop);
  },
}) as Auth;

export const analytics = new Proxy({} as Analytics | null, {
  get: (target, prop) => {
    return analyticsInstance ? Reflect.get(analyticsInstance, prop) : undefined;
  },
}) as Analytics | null;

// Export types and utilities
export type { FirebaseConfig };
export { validateFirebaseConfig };

