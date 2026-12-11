import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  type User,
} from 'firebase/auth';

import { auth, firebaseConfigured, requireFirebaseAuth } from '../services/firebase';
import { createUserProfile } from '../services/userService';
import { FirebaseOperationError, getFirebaseErrorMessage } from '../utils/firebaseErrors';

type AuthContextValue = {
  user: User | null;
  loading: boolean;
  error: string | null;
  clearError: () => void;
  login: (email: string, password: string) => Promise<boolean>;
  register: (fullName: string, email: string, password: string) => Promise<boolean>;
  logout: () => Promise<boolean>;
  resetPassword: (email: string) => Promise<boolean>;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

type AuthProviderProps = {
  children: ReactNode;
};

export function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(firebaseConfigured);
  const [error, setError] = useState<string | null>(null);
  const registrationInProgress = useRef(false);

  useEffect(() => {
    if (!auth) {
      return;
    }

    return onAuthStateChanged(
      auth,
      nextUser => {
        if (!registrationInProgress.current) {
          setUser(nextUser);
        }
        setLoading(false);
      },
      authError => {
        setUser(null);
        setError(getFirebaseErrorMessage(authError));
        setLoading(false);
      },
    );
  }, []);

  const runAction = useCallback(async (action: () => Promise<void>) => {
    setError(null);

    try {
      await action();
      return true;
    } catch (actionError) {
      setError(getFirebaseErrorMessage(actionError));
      return false;
    }
  }, []);

  const login = useCallback(
    (email: string, password: string) =>
      runAction(async () => {
        await signInWithEmailAndPassword(
          requireFirebaseAuth(),
          email.trim(),
          password,
        );
      }),
    [runAction],
  );

  const register = useCallback(
    async (fullName: string, email: string, password: string) => {
      registrationInProgress.current = true;

      const succeeded = await runAction(async () => {
        const authInstance = requireFirebaseAuth();
        const credential = await createUserWithEmailAndPassword(
          authInstance,
          email.trim(),
          password,
        );

        try {
          await createUserProfile({
            uid: credential.user.uid,
            fullName: fullName.trim(),
            email: credential.user.email ?? email.trim(),
          });
        } catch (profileError) {
          try {
            await signOut(authInstance);
          } catch (signOutError) {
            throw new FirebaseOperationError(
              'profile/sign-out-failed',
              getFirebaseErrorMessage(signOutError),
            );
          }

          throw new FirebaseOperationError(
            'profile/save-failed',
            getFirebaseErrorMessage(profileError),
          );
        }
      });

      registrationInProgress.current = false;
      if (auth) {
        setUser(auth.currentUser);
      }

      return succeeded;
    },
    [runAction],
  );

  const logout = useCallback(
    () => runAction(() => signOut(requireFirebaseAuth())),
    [runAction],
  );

  const resetPassword = useCallback(
    (email: string) =>
      runAction(() =>
        sendPasswordResetEmail(requireFirebaseAuth(), email.trim()),
      ),
    [runAction],
  );

  const clearError = useCallback(() => setError(null), []);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        error,
        clearError,
        login,
        register,
        logout,
        resetPassword,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error('useAuth must be used inside AuthProvider');
  }

  return context;
}
