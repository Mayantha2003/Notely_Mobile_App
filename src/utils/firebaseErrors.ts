export class FirebaseConfigurationError extends Error {
  readonly code = 'app/firebase-not-configured';

  constructor() {
    super('Firebase is not configured. Add the required values to your .env file.');
    this.name = 'FirebaseConfigurationError';
  }
}

export class FirebaseOperationError extends Error {
  constructor(
    readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = 'FirebaseOperationError';
  }
}

function getErrorCode(error: unknown) {
  if (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    typeof error.code === 'string'
  ) {
    return error.code;
  }

  return '';
}

const errorMessages: Record<string, string> = {
  'app/firebase-not-configured':
    'Firebase is not configured. Add the required values to the project’s .env file and restart Expo.',
  'auth/invalid-email': 'Enter a valid email address.',
  'auth/invalid-credential': 'That email and password combination is not recognized.',
  'auth/user-disabled': 'This account has been disabled. Contact support for help.',
  'auth/email-already-in-use': 'An account with this email already exists. Try signing in.',
  'auth/weak-password': 'Choose a stronger password with at least 8 characters.',
  'auth/too-many-requests': 'Too many attempts. Please wait a moment and try again.',
  'auth/network-request-failed': 'Could not connect. Check your internet connection and try again.',
  'auth/operation-not-allowed':
    'Email and password sign-in is not enabled for this Firebase project.',
  'firestore/permission-denied':
    'Firebase denied this request. Check that Firestore is enabled and its security rules are deployed.',
  'firestore/unavailable':
    'Notely could not reach Cloud Firestore. Check your connection and try again.',
  'permission-denied':
    'Firebase denied this request. Check that Firestore is enabled and its security rules are deployed.',
  unavailable:
    'Notely could not reach Cloud Firestore. Check your connection and try again.',
  unauthenticated: 'Your session has ended. Sign in again to continue.',
  'failed-precondition':
    'Firestore could not complete this request. Check that the database is enabled for this project.',
  'not-found': 'This note could not be found. Refresh your notes and try again.',
  'categories/invalid-name':
    'Category names must contain between 1 and 40 characters.',
  'categories/duplicate-name':
    'A category with this name already exists.',
  'categories/invalid-document':
    'A saved category has an invalid format. Contact support before editing it.',
  'profile/save-failed':
    'Your account was created, but its profile could not be saved. Check Firestore setup and rules, then sign in.',
  'profile/sign-out-failed':
    'Your account was created, but profile setup failed and sign-out could not complete. Please restart the app.',
  'notes/invalid-document':
    'A note in your Firestore account has an invalid format. Contact support before editing it.',
};

export function getFirebaseErrorMessage(error: unknown) {
  const code = getErrorCode(error);

  if (code && errorMessages[code]) {
    return errorMessages[code];
  }

  if (code.startsWith('auth/')) {
    return 'Notely could not authenticate your request. Please check your details and try again.';
  }

  if (code.startsWith('firestore/')) {
    return 'Notely could not save or load your notes. Check your connection and Firebase setup.';
  }

  return 'Something went wrong. Please try again.';
}
