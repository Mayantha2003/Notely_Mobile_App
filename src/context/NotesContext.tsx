import React, {
  createContext,
  useContext,
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

import { useAuth } from './AuthContext';
import {
  createUserNote,
  deleteUserNote,
  subscribeToUserNotes,
  updateUserNote,
  updateUserNotePin,
} from '../services/noteService';
import { reconcileNoteReminders } from '../services/reminderService';
import type { Note, NoteDraft } from '../types/note';
import { getFirebaseErrorMessage } from '../utils/firebaseErrors';

type NotesContextValue = {
  notes: Note[];
  loading: boolean;
  saving: boolean;
  error: string | null;
  clearError: () => void;
  saveNote: (noteId: string | undefined, draft: NoteDraft) => Promise<boolean>;
  deleteNote: (noteId: string) => Promise<boolean>;
  togglePinned: (noteId: string) => Promise<boolean>;
};

const NotesContext = createContext<NotesContextValue | undefined>(undefined);

type NotesState = {
  userId: string | null;
  notes: Note[];
  loading: boolean;
  error: string | null;
};

const EMPTY_NOTES: Note[] = [];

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
  const [saving, setSaving] = useState(false);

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

    return subscribeToUserNotes(
      userId,
      nextNotes => {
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
        setNotesState(current => ({
          userId,
          notes: current.userId === userId ? current.notes : [],
          loading: false,
          error: getFirebaseErrorMessage(listenerError),
        }));
      },
    );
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
    (noteId: string) => runMutation(() => deleteUserNote(noteId)),
    [runMutation],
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

  const hasCurrentNotes = Boolean(userId) && notesState.userId === userId;
  const notes = useMemo(
    () => (hasCurrentNotes ? notesState.notes : EMPTY_NOTES),
    [hasCurrentNotes, notesState.notes],
  );
  const loading =
    authLoading ||
    (Boolean(userId) &&
      (!hasCurrentNotes || notesState.loading));
  const error = hasCurrentNotes ? notesState.error : null;
  const value = useMemo(
    () => ({
      notes,
      loading,
      saving,
      error,
      clearError,
      saveNote,
      deleteNote,
      togglePinned,
    }),
    [
      notes,
      loading,
      saving,
      error,
      clearError,
      saveNote,
      deleteNote,
      togglePinned,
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
