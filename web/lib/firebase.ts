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

class FirebaseInitializationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'FirebaseInitializationError';
  }
}

// Services
let dbInstance: Firestore | null = null;
let authInstance: Auth | null = null;
let storageInstance: FirebaseStorage | null = null;
let initialized = false;
let firebaseConfigAvailable = false;

/**
 * Get Firebase config directly with detailed logging
 */
function getFirebaseConfigOrNull(): FirebaseConfig | null {
  try {
    // Direct references - Next.js should replace these at build time
    const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
    const authDomain = process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN;
    const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
    const storageBucket = process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET;
    const messagingSenderId = process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID;
    const appId = process.env.NEXT_PUBLIC_FIREBASE_APP_ID;
    const measurementId = process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID;

    // DEBUG: Log what we actually got
    if (typeof window !== 'undefined') {
      console.log('[Firebase] Environment Variables Received:');
      console.log('  apiKey:', apiKey ? `${apiKey.substring(0, 10)}...` : 'UNDEFINED');
      console.log('  authDomain:', authDomain);
      console.log('  projectId:', projectId);
      console.log('  storageBucket:', storageBucket);
      console.log('  messagingSenderId:', messagingSenderId);
      console.log('  appId:', appId);
      console.log('  measurementId:', measurementId);
    }

    // Validate all required fields exist and are not placeholders
    const requiredFields = [
      { name: 'apiKey', value: apiKey },
      { name: 'authDomain', value: authDomain },
      { name: 'projectId', value: projectId },
      { name: 'storageBucket', value: storageBucket },
      { name: 'messagingSenderId', value: messagingSenderId },
      { name: 'appId', value: appId },
    ];

    for (const field of requiredFields) {
      // Check: not empty
      if (!field.value || field.value.trim() === '') {
        if (typeof window !== 'undefined') {
          console.log(`[Firebase] FAILED: ${field.name} is empty`);
        }
        return null;
      }
      // Check: not a placeholder from .env.example
      if (field.value.includes('YOUR_') || field.value.includes('_HERE') || field.value === 'PLACEHOLDER') {
        if (typeof window !== 'undefined') {
          console.log(`[Firebase] FAILED: ${field.name} is a placeholder: ${field.value}`);
        }
        return null;
      }
    }

    if (typeof window !== 'undefined') {
      console.log('[Firebase] All variables validated successfully');
    }

    return {
      apiKey,
      authDomain,
      projectId,
      storageBucket,
      messagingSenderId,
      appId,
      measurementId,
    };
  } catch (error) {
    if (typeof window !== 'undefined') {
      console.error('[Firebase] Error in getFirebaseConfigOrNull:', error);
    }
    return null;
  }
}

/**
 * Initializes Firebase app and services
 */
function initializeFirebase(): boolean {
  if (initialized) {
    return firebaseConfigAvailable;
  }

  if (typeof window !== 'undefined') {
    console.log('[Firebase] Starting initialization...');
  }

  try {
    // Check if Firebase app already exists
    if (getApps().length > 0) {
      const app = getApp();
      dbInstance = getFirestore(app);
      authInstance = getAuth(app);
      storageInstance = getStorage(app);
      initialized = true;
      firebaseConfigAvailable = true;
      if (typeof window !== 'undefined') {
        console.log('[Firebase] Using existing Firebase app');
      }
      return true;
    }

    // Get and validate Firebase config
    const firebaseConfig = getFirebaseConfigOrNull();
    if (!firebaseConfig) {
      initialized = true;
      firebaseConfigAvailable = false;
      if (typeof window !== 'undefined') {
        console.warn('[Firebase] Configuration validation failed - Firebase will not be available');
      }
      return false;
    }

    // Initialize Firebase
    if (typeof window !== 'undefined') {
      console.log('[Firebase] Initializing with config...');
    }
    const app = initializeApp(firebaseConfig);
    dbInstance = getFirestore(app);
    authInstance = getAuth(app);
    storageInstance = getStorage(app);

    // Initialize Analytics only in browser
    if (typeof window !== 'undefined') {
      isSupported().then(supported => {
        if (supported) {
          getAnalytics(app);
        }
      });
    }

    initialized = true;
    firebaseConfigAvailable = true;
    if (typeof window !== 'undefined') {
      console.log('[Firebase] Successfully initialized');
    }
    return true;
  } catch (error) {
    initialized = true;
    firebaseConfigAvailable = false;
    if (typeof window !== 'undefined') {
      console.error('[Firebase] Initialization error:', error);
    }
    return false;
  }
}

export function getFirestoreDb(): Firestore | null {
  if (!dbInstance && !initialized) {
    initializeFirebase();
  }
  return dbInstance || null;
}

export function getAuthInstance(): Auth | null {
  if (!authInstance && !initialized) {
    initializeFirebase();
  }
  return authInstance || null;
}

export function getStorageInstance(): FirebaseStorage | null {
  if (!storageInstance && !initialized) {
    initializeFirebase();
  }
  return storageInstance || null;
}

export function isFirebaseAvailable(): boolean {
  if (typeof window !== 'undefined') {
    console.log('[Firebase] isFirebaseAvailable() called, initialized:', initialized);
  }
  if (!initialized) {
    initializeFirebase();
  }
  if (typeof window !== 'undefined') {
    console.log('[Firebase] isFirebaseAvailable() returning:', firebaseConfigAvailable);
  }
  return firebaseConfigAvailable;
}

export const db = new Proxy({}, {
  get() {
    const instance = getFirestoreDb();
    if (!instance) {
      throw new FirebaseInitializationError('Firestore not available. Firebase credentials not configured.');
    }
    return instance;
  },
}) as Firestore;

export const auth = new Proxy({}, {
  get() {
    const instance = getAuthInstance();
    if (!instance) {
      throw new FirebaseInitializationError('Auth not available. Firebase credentials not configured.');
    }
    return instance;
  },
}) as Auth;

export { FirebaseInitializationError };