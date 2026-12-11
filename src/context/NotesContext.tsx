import React, {
  createContext,
  useContext,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { AppState } from 'react-native';

import { useAuth } from './AuthContext';
import { noteCategories } from '../constants/theme';
import type { NoteCategory } from '../constants/theme';
import {
  createUserNote,
  deleteUserNote,
  subscribeToUserNotes,
  updateUserNote,
  updateUserNotePin,
} from '../services/noteService';
import {
  createUserCategory,
  normalizeCategoryName,
  subscribeToUserCategories,
} from '../services/categoryService';
import {
  deleteExpiredUserNotes,
  isExpiredAt,
} from '../services/expirationService';
import { reconcileNoteReminders } from '../services/reminderService';
import type { Note, NoteDraft } from '../types/note';
import { getFirebaseErrorMessage } from '../utils/firebaseErrors';

type NotesContextValue = {
  notes: Note[];
  categories: NoteCategory[];
  categoriesLoading: boolean;
  categoriesError: string | null;
  loading: boolean;
  saving: boolean;
  error: string | null;
  clearError: () => void;
  saveNote: (noteId: string | undefined, draft: NoteDraft) => Promise<boolean>;
  deleteNote: (noteId: string) => Promise<boolean>;
  togglePinned: (noteId: string) => Promise<boolean>;
  addCategory: (name: string) => Promise<boolean>;
};

const NotesContext = createContext<NotesContextValue | undefined>(undefined);

type NotesState = {
  userId: string | null;
  notes: Note[];
  loading: boolean;
  error: string | null;
};

type CategoriesState = {
  userId: string | null;
  categories: NoteCategory[];
  loading: boolean;
  error: string | null;
};

const EMPTY_NOTES: Note[] = [];
const EMPTY_CATEGORIES: NoteCategory[] = [];

type NotesProviderProps = {
  children: ReactNode;
};

export function NotesProvider({ children }: NotesProviderProps) {
  const { user, loading: authLoading } = useAuth();
  const userId = user?.uid ?? null;
  const [notesState, setNotesState] = useState<NotesState>({
    userId: null,
    notes: [],
    loading: false,
    error: null,
  });
  const [categoriesState, setCategoriesState] = useState<CategoriesState>({
    userId: null,
    categories: [],
    loading: false,
    error: null,
  });
  const [saving, setSaving] = useState(false);
  const notesStateRef = useRef(notesState);
  notesStateRef.current = notesState;

  useEffect(() => {
    if (authLoading) {
      return;
    }

    void reconcileNoteReminders([]).catch(reminderError => {
      setNotesState(current => ({
        ...current,
        error:
          reminderError instanceof Error
            ? reminderError.message
            : 'Could not clear local note reminders.',
      }));
    });
  }, [authLoading, userId]);

  useEffect(() => {
    if (authLoading || !userId) {
      return;
    }

    let active = true;
    const checkExpiredNotes = () => {
      const current = notesStateRef.current;
      if (current.userId === userId) {
        const now = Date.now();
        if (current.notes.some(note => isExpiredAt(note.expiresAt, now))) {
          setNotesState(state =>
            state.userId === userId
              ? {
                  ...state,
                  notes: state.notes.filter(
                    note => !isExpiredAt(note.expiresAt, now),
                  ),
                }
              : state,
          );
        }
      }

      void deleteExpiredUserNotes(userId).catch(expirationError => {
        if (!active) {
          return;
        }

        setNotesState(current => ({
          userId,
          notes: current.userId === userId ? current.notes : [],
          loading: current.userId === userId ? current.loading : true,
          error: getFirebaseErrorMessage(expirationError),
        }));
      });
    };

    checkExpiredNotes();
    const appStateSubscription = AppState.addEventListener(
      'change',
      nextAppState => {
        if (nextAppState === 'active') {
          checkExpiredNotes();
        }
      },
    );
    const unsubscribe = subscribeToUserNotes(
      userId,
      nextNotes => {
        if (!active) {
          return;
        }
        setNotesState({
          userId,
          notes: nextNotes,
          loading: false,
          error: null,
        });
        void reconcileNoteReminders(nextNotes).catch(reminderError => {
          setNotesState(current => ({
            ...current,
            error:
              reminderError instanceof Error
                ? reminderError.message
                : 'Could not synchronize local note reminders.',
          }));
        });
      },
      listenerError => {
        if (!active) {
          return;
        }
        setNotesState(current => ({
          userId,
          notes: current.userId === userId ? current.notes : [],
          loading: false,
          error: getFirebaseErrorMessage(listenerError),
        }));
      },
    );

    return () => {
      active = false;
      appStateSubscription.remove();
      unsubscribe();
    };
  }, [authLoading, userId]);

  useEffect(() => {
    if (authLoading || !userId) {
      return;
    }

    let active = true;
    setCategoriesState({ userId, categories: [], loading: true, error: null });

    const unsubscribe = subscribeToUserCategories(
      userId,
      categories => {
        if (active) {
          setCategoriesState({ userId, categories, loading: false, error: null });
        }
      },
      categoryError => {
        if (!active) {
          return;
        }

        setCategoriesState({
          userId,
          categories: [],
          loading: false,
          error: getFirebaseErrorMessage(categoryError),
        });
      },
    );

    return () => {
      active = false;
      unsubscribe();
    };
  }, [authLoading, userId]);

  const clearError = useCallback(() => {
    setNotesState(current =>
      current.userId === userId ? { ...current, error: null } : current,
    );
  }, [userId]);

  const runMutation = useCallback(
    async (operation: (ownerId: string) => Promise<void>) => {
      if (!userId) {
        return false;
      }

      setSaving(true);
      clearError();

      try {
        await operation(userId);
        return true;
      } catch (mutationError) {
        setNotesState(current => ({
          userId,
          notes: current.userId === userId ? current.notes : [],
          loading: current.userId === userId ? current.loading : true,
          error: getFirebaseErrorMessage(mutationError),
        }));
        return false;
      } finally {
        setSaving(false);
      }
    },
    [clearError, userId],
  );

  const saveNote = useCallback(
    (noteId: string | undefined, draft: NoteDraft) =>
      runMutation(ownerId =>
        noteId
          ? updateUserNote(ownerId, noteId, draft)
          : createUserNote(ownerId, draft),
      ),
    [runMutation],
  );

  const deleteNote = useCallback(
    async (noteId: string) => {
      const deleted = await runMutation(ownerId =>
        deleteUserNote(ownerId, noteId),
      );
      if (deleted) {
        setNotesState(current =>
          current.userId === userId
            ? {
                ...current,
                notes: current.notes.filter(note => note.id !== noteId),
              }
            : current,
        );
      }
      return deleted;
    },
    [runMutation, userId],
  );

  const hasCurrentNotes = Boolean(userId) && notesState.userId === userId;
  const notes = useMemo(
    () => (hasCurrentNotes ? notesState.notes : EMPTY_NOTES),
    [hasCurrentNotes, notesState.notes],
  );
  const hasCurrentCategories =
    Boolean(userId) && categoriesState.userId === userId;
  const categories = useMemo(() => {
    const customCategories = hasCurrentCategories
      ? categoriesState.categories
      : EMPTY_CATEGORIES;
    const seen = new Set(noteCategories.map(category => category.toLowerCase()));
    return [
      ...noteCategories,
      ...customCategories.filter(category => {
        const normalized = category.toLowerCase();
        if (seen.has(normalized)) {
          return false;
        }
        seen.add(normalized);
        return true;
      }),
    ];
  }, [categoriesState.categories, hasCurrentCategories]);
  const categoriesLoading =
    Boolean(userId) &&
    (!hasCurrentCategories || categoriesState.loading);
  const categoriesError = hasCurrentCategories
    ? categoriesState.error
    : null;

  const addCategory = useCallback(
    (value: string) => {
      const name = normalizeCategoryName(value);
      if (
        categories.some(
          category => category.toLowerCase() === name.toLowerCase(),
        )
      ) {
        setNotesState(current => ({
          ...current,
          userId,
          notes: current.userId === userId ? current.notes : [],
          loading: current.userId === userId ? current.loading : true,
          error: 'A category with this name already exists.',
        }));
        return Promise.resolve(false);
      }

      return runMutation(ownerId => createUserCategory(ownerId, name));
    },
    [categories, runMutation, userId],
  );

  const togglePinned = useCallback(
    (noteId: string) => {
      const currentNote = notesState.notes.find(note => note.id === noteId);

      if (!currentNote) {
        setNotesState(current => ({
          ...current,
          error: 'This note is no longer available. Refresh your notes and try again.',
        }));
        return Promise.resolve(false);
      }

      return runMutation(ownerId =>
        updateUserNotePin(ownerId, noteId, !currentNote.isPinned),
      );
    },
    [notesState.notes, runMutation],
  );

  const loading =
    authLoading ||
    (Boolean(userId) &&
      (!hasCurrentNotes || notesState.loading));
  const error = hasCurrentNotes ? notesState.error : null;

  useEffect(() => {
    if (!userId || !hasCurrentNotes) {
      return;
    }

    const nextExpiration = notes.reduce<number | null>((nearest, note) => {
      if (!note.expiresAt) {
        return nearest;
      }

      const expirationTime = Date.parse(note.expiresAt);
      if (!Number.isFinite(expirationTime)) {
        return nearest;
      }

      return nearest === null || expirationTime < nearest
        ? expirationTime
        : nearest;
    }, null);

    if (nextExpiration === null) {
      return;
    }

    let active = true;
    const timer = setTimeout(() => {
      const now = Date.now();
      setNotesState(current =>
        current.userId === userId
          ? {
              ...current,
              notes: current.notes.filter(
                note => !isExpiredAt(note.expiresAt, now),
              ),
            }
          : current,
      );
      void deleteExpiredUserNotes(userId).catch(expirationError => {
        if (!active) {
          return;
        }

        setNotesState(current => ({
          userId,
          notes: current.userId === userId ? current.notes : [],
          loading: current.userId === userId ? current.loading : true,
          error: getFirebaseErrorMessage(expirationError),
        }));
      });
    }, Math.max(0, nextExpiration - Date.now()));

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [hasCurrentNotes, notes, userId]);

  const value = useMemo(
    () => ({
      notes,
      categories,
      categoriesLoading,
      categoriesError,
      loading,
      saving,
      error,
      clearError,
      saveNote,
      deleteNote,
      togglePinned,
      addCategory,
    }),
    [
      notes,
      categories,
      categoriesLoading,
      categoriesError,
      loading,
      saving,
      error,
      clearError,
      saveNote,
      deleteNote,
      togglePinned,
      addCategory,
    ],
  );

  return (
    <NotesContext.Provider value={value}>
      {children}
    </NotesContext.Provider>
  );
}

export function useNotes() {
  const context = useContext(NotesContext);

  if (!context) {
    throw new Error('useNotes must be used inside NotesProvider');
  }

  return context;
}
