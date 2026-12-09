import type { NoteCategory, NoteColor } from '../constants/theme';
import type { FieldValue, Timestamp } from 'firebase/firestore';

export type Note = {
  id: string;
  userId: string;
  title: string;
  content: string;
  category: NoteCategory;
  color: NoteColor;
  isPinned: boolean;
  reminderEnabled: boolean;
  createdAt: string;
  updatedAt: string;
};

export type NoteDraft = Omit<Note, 'id' | 'userId' | 'createdAt' | 'updatedAt'>;

export interface FirestoreNoteDocument {
  userId: string;
  title: string;
  content: string;
  category: NoteCategory;
  color: NoteColor;
  isPinned: boolean;
  reminderEnabled: boolean;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export type FirestoreNoteWrite = Omit<
  FirestoreNoteDocument,
  'createdAt' | 'updatedAt'
> & {
  createdAt: FieldValue;
  updatedAt: FieldValue;
};
