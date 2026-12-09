import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  deleteApp,
  getApp,
  getApps,
  initializeApp,
  type FirebaseApp,
} from 'firebase/app';
import * as FirebaseAuth from 'firebase/auth';
import {
  getFirestore,
  initializeFirestore,
  memoryLocalCache,
  type Firestore,
} from 'firebase/firestore';

export const firebaseConfig = {
  apiKey:
    process.env.EXPO_PUBLIC_FIREBASE_API_KEY ??
    'AIzaSyDJXyBAS93xXBGspICbqn8rQKHiunDXaog',
  authDomain:
    process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN ??
    'sakhicare-a5f11.firebaseapp.com',
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID ?? 'sakhicare-a5f11',
  storageBucket:
    process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET ??
    'sakhicare-a5f11.firebasestorage.app',
  messagingSenderId:
    process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID ?? '929068375383',
  appId:
    process.env.EXPO_PUBLIC_FIREBASE_APP_ID ??
    '1:929068375383:web:945d8db3b153d047a2f212',
  measurementId:
    process.env.EXPO_PUBLIC_FIREBASE_MEASUREMENT_ID ?? 'G-GP0XWWD66M',
};

/**
 * Recursively strips `undefined` properties before Cloud Firestore `setDoc()`.
 */
export function stripUndefined<T>(value: T): T {
  if (Array.isArray(value)) {
    return value
      .filter((item) => item !== undefined)
      .map((item) => stripUndefined(item)) as unknown as T;
  }
  if (value !== null && typeof value === 'object') {
    const cleaned: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        cleaned[k] = stripUndefined(v);
      }
    }
    return cleaned as T;
  }
  return value;
}

const PROVISIONER_APP_NAME = 'StudentProvisioner';

let authInstance: FirebaseAuth.Auth | null = null;
let firestoreInstance: Firestore | null = null;

export function getFirebaseApp(): FirebaseApp {
  if (getApps().length > 0) {
    return getApp();
  }
  return initializeApp(firebaseConfig);
}

/**
 * Initializes Firebase Auth using React Native AsyncStorage persistence when
 * running in Metro/RN, falling back safely in web/test environments.
 */
export function getFirebaseAuth(): FirebaseAuth.Auth {
  if (authInstance) return authInstance;
  const app = getFirebaseApp();
  try {
    const getRNPersistence = (
      FirebaseAuth as unknown as {
        getReactNativePersistence?: (
          storage: typeof AsyncStorage,
        ) => FirebaseAuth.Persistence;
      }
    ).getReactNativePersistence;

    if (typeof getRNPersistence === 'function') {
      authInstance = FirebaseAuth.initializeAuth(app, {
        persistence: getRNPersistence(AsyncStorage),
      });
      return authInstance;
    }
  } catch {
    // Already initialized (hot reload) or unsupported persistence
  }
  authInstance = FirebaseAuth.getAuth(app);
  return authInstance;
}

/**
 * Initializes Cloud Firestore with memory-only cache so local encrypted SQLite
 * remains the single offline source of truth (avoids double-caching clinical PHI).
 */
export function getFirebaseDb(): Firestore {
  if (firestoreInstance) return firestoreInstance;
  const app = getFirebaseApp();
  try {
    firestoreInstance = initializeFirestore(app, {
      localCache: memoryLocalCache(),
    });
  } catch {
    firestoreInstance = getFirestore(app);
  }
  return firestoreInstance;
}

/**
 * Secondary named Firebase App so Teachers can create Student Auth accounts
 * without signing out their own active Firebase session.
 */
export function getProvisionerInstances(): {
  app: FirebaseApp;
  auth: FirebaseAuth.Auth;
  db: Firestore;
} {
  const existing = getApps().find((a) => a.name === PROVISIONER_APP_NAME);
  const app = existing ?? initializeApp(firebaseConfig, PROVISIONER_APP_NAME);
  const auth = FirebaseAuth.getAuth(app);
  const db = getFirestore(app);
  return { app, auth, db };
}

export async function disposeProvisionerApp(app: FirebaseApp): Promise<void> {
  try {
    await deleteApp(app);
  } catch {
    // Ignore cleanup errors if already deleted or mocked
  }
}
