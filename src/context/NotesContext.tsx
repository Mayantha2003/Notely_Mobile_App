import React, {
  createContext,
  useContext,
  useState,
  type ReactNode,
} from 'react';

import type { Note, NoteDraft } from '../types/note';

type NotesContextValue = {
  notes: Note[];
  saveNote: (noteId: string | undefined, draft: NoteDraft) => void;
  togglePinned: (noteId: string) => void;
};

const NotesContext = createContext<NotesContextValue | undefined>(undefined);

type NotesProviderProps = {
  children: ReactNode;
};

export function NotesProvider({ children }: NotesProviderProps) {
  const [notes, setNotes] = useState<Note[]>([]);

  const saveNote = (noteId: string | undefined, draft: NoteDraft) => {
    const updatedAt = new Date().toISOString();

    if (noteId) {
      setNotes(currentNotes =>
        currentNotes.map(note =>
          note.id === noteId ? { ...note, ...draft, updatedAt } : note,
        ),
      );
      return;
    }

    setNotes(currentNotes => [
      {
        ...draft,
        id: `${Date.now()}`,
        updatedAt,
      },
      ...currentNotes,
    ]);
  };

  const togglePinned = (noteId: string) => {
    setNotes(currentNotes =>
      currentNotes.map(note =>
        note.id === noteId
          ? { ...note, isPinned: !note.isPinned }
          : note,
      ),
    );
  };

  return (
    <NotesContext.Provider value={{ notes, saveNote, togglePinned }}>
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
