import type { NoteCategory, NoteColor } from '../constants/theme';
import type { FieldValue, Timestamp } from 'firebase/firestore';

export type ExpirationMinutes = 5 | 10 | 15;

export type Note = {
  id: string;
  userId: string;
  title: string;
  content: string;
  category: NoteCategory;
  color: NoteColor;
  isPinned: boolean;
  reminderEnabled: boolean;
  reminderAt: string | null;
  expirationMinutes: ExpirationMinutes | null;
  expiresAt: string | null;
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
  reminderAt: Timestamp | null;
  expirationMinutes: ExpirationMinutes | null;
  expiresAt: Timestamp | null;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export type FirestoreNoteWrite = Omit<
  FirestoreNoteDocument,
  'createdAt' | 'updatedAt' | 'reminderAt'
> & {
  reminderAt: Timestamp | null;
  createdAt: FieldValue;
  updatedAt: FieldValue;
};
