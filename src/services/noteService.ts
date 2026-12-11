import {
  addDoc,
  collection,
  doc,
  onSnapshot,
  query,
  runTransaction,
  serverTimestamp,
  Timestamp,
  updateDoc,
  where,
  type DocumentData,
  type Unsubscribe,
} from 'firebase/firestore';

import { noteColors } from '../constants/theme';
import type { NoteCategory, NoteColor } from '../constants/theme';
import { requireFirestore } from './firebase';
import type {
  ExpirationMinutes,
  FirestoreNoteWrite,
  Note,
  NoteDraft,
} from '../types/note';
import { isExpiredAt } from './expirationService';
import { FirebaseOperationError } from '../utils/firebaseErrors';

function isNoteCategory(value: unknown): value is NoteCategory {
  return (
    typeof value === 'string' &&
    value.trim().length > 0 &&
    value.length <= 40
  );
}

function isNoteColor(value: unknown): value is NoteColor {
  return Object.keys(noteColors).some(color => color === value);
}

function isExpirationMinutes(value: unknown): value is ExpirationMinutes {
  return value === 5 || value === 10 || value === 15;
}

function toNote(id: string, data: DocumentData, expectedUserId: string): Note {
  const expiresAt =
    data.expiresAt instanceof Timestamp
      ? data.expiresAt.toDate().toISOString()
      : null;
  const expirationMinutes = isExpirationMinutes(data.expirationMinutes)
    ? data.expirationMinutes
    : null;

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
    (data.expiresAt !== undefined &&
      data.expiresAt !== null &&
      !(data.expiresAt instanceof Timestamp)) ||
    (data.expirationMinutes !== undefined &&
      data.expirationMinutes !== null &&
      !isExpirationMinutes(data.expirationMinutes)) ||
    (expiresAt === null) !== (expirationMinutes === null) ||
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
    expirationMinutes,
    expiresAt,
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
          .filter(note => !isExpiredAt(note.expiresAt))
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
    expiresAt: draft.expiresAt ? Timestamp.fromDate(new Date(draft.expiresAt)) : null,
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
    expiresAt: draft.expiresAt ? Timestamp.fromDate(new Date(draft.expiresAt)) : null,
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

export async function deleteUserNote(userId: string, noteId: string) {
  const database = requireFirestore();
  const noteReference = doc(database, 'notes', noteId);

  await runTransaction(database, async transaction => {
    const noteSnapshot = await transaction.get(noteReference);
    if (!noteSnapshot.exists()) {
      throw new FirebaseOperationError(
        'not-found',
        'The note to delete does not exist.',
      );
    }

    if (noteSnapshot.data().userId !== userId) {
      throw new FirebaseOperationError(
        'permission-denied',
        'Cannot delete a note owned by another user.',
      );
    }

    transaction.delete(noteReference);
  });
}
