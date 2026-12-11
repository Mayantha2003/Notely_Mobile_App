import {
  collection,
  getDocs,
  query,
  Timestamp,
  where,
  writeBatch,
} from 'firebase/firestore';

import { requireFirestore } from './firebase';
import type { ExpirationMinutes } from '../types/note';

const cleanupOperations = new Map<string, Promise<number>>();
const FIRESTORE_BATCH_LIMIT = 450;

export function getExpirationDate(
  minutes: ExpirationMinutes | null,
  startTime = Date.now(),
) {
  return minutes === null
    ? null
    : new Date(startTime + minutes * 60_000).toISOString();
}

export function isExpiredAt(expiresAt: string | null, now = Date.now()) {
  if (expiresAt === null) {
    return false;
  }

  const expirationTime = Date.parse(expiresAt);
  return Number.isFinite(expirationTime) && expirationTime <= now;
}

async function deleteExpiredNotes(userId: string) {
  const database = requireFirestore();
  const userNotes = query(
    collection(database, 'notes'),
    where('userId', '==', userId),
  );
  const snapshot = await getDocs(userNotes);
  const now = Date.now();
  const expiredNotes = snapshot.docs.filter(noteSnapshot => {
    const expiresAt: unknown = noteSnapshot.data().expiresAt;
    return expiresAt instanceof Timestamp && expiresAt.toMillis() <= now;
  });

  for (let index = 0; index < expiredNotes.length; index += FIRESTORE_BATCH_LIMIT) {
    const batch = writeBatch(database);
    expiredNotes
      .slice(index, index + FIRESTORE_BATCH_LIMIT)
      .forEach(noteSnapshot => batch.delete(noteSnapshot.ref));
    await batch.commit();
  }

  return expiredNotes.length;
}

export function deleteExpiredUserNotes(userId: string) {
  const existingOperation = cleanupOperations.get(userId);
  if (existingOperation) {
    return existingOperation;
  }

  const operation = deleteExpiredNotes(userId);
  cleanupOperations.set(userId, operation);
  void operation.then(
    () => {
      if (cleanupOperations.get(userId) === operation) {
        cleanupOperations.delete(userId);
      }
    },
    () => {
      if (cleanupOperations.get(userId) === operation) {
        cleanupOperations.delete(userId);
      }
    },
  );
  return operation;
}
