import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  serverTimestamp,
  Timestamp,
  updateDoc,
  where,
  type DocumentData,
  type Unsubscribe,
} from 'firebase/firestore';

import { noteCategories, noteColors } from '../constants/theme';
import type { NoteCategory, NoteColor } from '../constants/theme';
import { requireFirestore } from './firebase';
import type { FirestoreNoteWrite, Note, NoteDraft } from '../types/note';
import { FirebaseOperationError } from '../utils/firebaseErrors';

function isNoteCategory(value: unknown): value is NoteCategory {
  return noteCategories.some(category => category === value);
}

function isNoteColor(value: unknown): value is NoteColor {
  return Object.keys(noteColors).some(color => color === value);
}

function toNote(id: string, data: DocumentData, expectedUserId: string): Note {
  if (
    data.userId !== expectedUserId ||
    typeof data.title !== 'string' ||
    typeof data.content !== 'string' ||
    !isNoteCategory(data.category) ||
    !isNoteColor(data.color) ||
    typeof data.isPinned !== 'boolean' ||
    typeof data.reminderEnabled !== 'boolean' ||
    (data.reminderAt !== undefined &&
      data.reminderAt !== null &&
      !(data.reminderAt instanceof Timestamp)) ||
    !(data.createdAt instanceof Timestamp) ||
    !(data.updatedAt instanceof Timestamp)
  ) {
    throw new FirebaseOperationError(
      'notes/invalid-document',
      `Note ${id} is not a valid Notely note.`,
    );
  }

  return {
    id,
    userId: data.userId,
    title: data.title,
    content: data.content,
    category: data.category,
    color: data.color,
    isPinned: data.isPinned,
    reminderEnabled: data.reminderEnabled,
    reminderAt:
      data.reminderAt instanceof Timestamp
        ? data.reminderAt.toDate().toISOString()
        : null,
    createdAt: data.createdAt.toDate().toISOString(),
    updatedAt: data.updatedAt.toDate().toISOString(),
  };
}

export function subscribeToUserNotes(
  userId: string,
  onNotes: (notes: Note[]) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  const database = requireFirestore();
  const userNotesQuery = query(
    collection(database, 'notes'),
    where('userId', '==', userId),
  );

  return onSnapshot(
    userNotesQuery,
    snapshot => {
      try {
        const notes = snapshot.docs
          .map(noteSnapshot =>
            toNote(
              noteSnapshot.id,
              noteSnapshot.data({ serverTimestamps: 'estimate' }),
              userId,
            ),
          )
          .sort((first, second) =>
            second.updatedAt.localeCompare(first.updatedAt),
          );
        onNotes(notes);
      } catch (error) {
        onError(
          error instanceof Error
            ? error
            : new Error('Unable to read notes from Cloud Firestore.'),
        );
      }
    },
    onError,
  );
}

export async function createUserNote(userId: string, draft: NoteDraft) {
  const database = requireFirestore();
  const timestamp = serverTimestamp();
  const note: FirestoreNoteWrite = {
    userId,
    ...draft,
    reminderAt: draft.reminderAt ? Timestamp.fromDate(new Date(draft.reminderAt)) : null,
    createdAt: timestamp,
    updatedAt: timestamp,
  };

  await addDoc(collection(database, 'notes'), note);
}

export async function updateUserNote(
  userId: string,
  noteId: string,
  draft: NoteDraft,
) {
  const database = requireFirestore();

  await updateDoc(doc(database, 'notes', noteId), {
    userId,
    ...draft,
    reminderAt: draft.reminderAt ? Timestamp.fromDate(new Date(draft.reminderAt)) : null,
    updatedAt: serverTimestamp(),
  });
}

export async function updateUserNotePin(
  userId: string,
  noteId: string,
  isPinned: boolean,
) {
  const database = requireFirestore();

  await updateDoc(doc(database, 'notes', noteId), {
    userId,
    isPinned,
    updatedAt: serverTimestamp(),
  });
}

export async function deleteUserNote(noteId: string) {
  const database = requireFirestore();

  await deleteDoc(doc(database, 'notes', noteId));
}
