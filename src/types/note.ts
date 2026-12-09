import type { NoteCategory, NoteColor } from '../constants/theme';

export type Note = {
  id: string;
  title: string;
  content: string;
  category: NoteCategory;
  color: NoteColor;
  isPinned: boolean;
  reminderEnabled: boolean;
  updatedAt: string;
};

export type NoteDraft = Omit<Note, 'id' | 'updatedAt'>;
