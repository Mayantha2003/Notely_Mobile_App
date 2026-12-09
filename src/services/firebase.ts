import AsyncStorage from '@react-native-async-storage/async-storage';
import { getApps, initializeApp, type FirebaseOptions } from 'firebase/app';
import * as FirebaseAuth from 'firebase/auth';
import { getFirestore, type Firestore } from 'firebase/firestore';
import { Platform } from 'react-native';

import { FirebaseConfigurationError } from '../utils/firebaseErrors';

export const firebaseConfig: FirebaseOptions = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
};

const requiredConfig = [
  ['EXPO_PUBLIC_FIREBASE_API_KEY', firebaseConfig.apiKey],
  ['EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN', firebaseConfig.authDomain],
  ['EXPO_PUBLIC_FIREBASE_PROJECT_ID', firebaseConfig.projectId],
  ['EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET', firebaseConfig.storageBucket],
  ['EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID', firebaseConfig.messagingSenderId],
  ['EXPO_PUBLIC_FIREBASE_APP_ID', firebaseConfig.appId],
] as const;

export const missingFirebaseConfig = requiredConfig
  .filter(([, value]) => !value?.trim())
  .map(([name]) => name);

export const firebaseConfigured = missingFirebaseConfig.length === 0;
export const firebaseSetupMessage = firebaseConfigured
  ? null
  : `Add these variables to a root .env file, then restart Expo:\n${missingFirebaseConfig.join('\n')}`;

const existingApp = getApps().find(candidate => candidate.name === '[DEFAULT]');

export const firebaseApp = firebaseConfigured
  ? existingApp ?? initializeApp(firebaseConfig)
  : null;

type ReactNativeAuthModule = typeof FirebaseAuth & {
  getReactNativePersistence: (
    storage: typeof AsyncStorage,
  ) => FirebaseAuth.Persistence;
};

function isAlreadyInitialized(error: unknown) {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    error.code === 'auth/already-initialized'
  );
}

function initializePersistentAuth(): FirebaseAuth.Auth | null {
  if (!firebaseApp) {
    return null;
  }

  if (Platform.OS === 'web') {
    return FirebaseAuth.getAuth(firebaseApp);
  }

  try {
    // The React Native entry exports this helper at runtime, but the root type declaration omits it.
    const nativeAuth = FirebaseAuth as ReactNativeAuthModule;
    return FirebaseAuth.initializeAuth(firebaseApp, {
      persistence: nativeAuth.getReactNativePersistence(AsyncStorage),
    });
  } catch (error) {
    if (isAlreadyInitialized(error)) {
      return FirebaseAuth.getAuth(firebaseApp);
    }

    throw error;
  }
}

export const auth = initializePersistentAuth();
export const firestoreDb: Firestore | null = firebaseApp
  ? getFirestore(firebaseApp)
  : null;

export function requireFirebaseAuth() {
  if (!auth) {
    throw new FirebaseConfigurationError();
  }

  return auth;
}

export function requireFirestore() {
  if (!firestoreDb) {
    throw new FirebaseConfigurationError();
  }

  return firestoreDb;
}
