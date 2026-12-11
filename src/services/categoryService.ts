import {
  collection,
  doc,
  onSnapshot,
  runTransaction,
  serverTimestamp,
  type Unsubscribe,
} from 'firebase/firestore';

import { noteCategories } from '../constants/theme';
import { requireFirestore } from './firebase';
import { FirebaseOperationError } from '../utils/firebaseErrors';

export const MAX_CATEGORY_NAME_LENGTH = 40;

export function normalizeCategoryName(value: string) {
  return value.trim().replace(/\s+/g, ' ');
}

function getCategoryDocumentId(name: string) {
  return encodeURIComponent(name.toLowerCase());
}

export function subscribeToUserCategories(
  userId: string,
  onCategories: (categories: string[]) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  const database = requireFirestore();
  const userCategories = collection(database, 'users', userId, 'categories');

  return onSnapshot(
    userCategories,
    snapshot => {
      try {
        const categories = snapshot.docs
          .map(categorySnapshot => {
            const name: unknown = categorySnapshot.data().name;
            if (
              typeof name !== 'string' ||
              name !== normalizeCategoryName(name) ||
              name.length === 0 ||
              name.length > MAX_CATEGORY_NAME_LENGTH
            ) {
              throw new FirebaseOperationError(
                'categories/invalid-document',
                `Category ${categorySnapshot.id} is not valid.`,
              );
            }

            return name;
          })
          .sort((first, second) =>
            first.localeCompare(second, undefined, { sensitivity: 'base' }),
          );
        onCategories(categories);
      } catch (error) {
        onError(
          error instanceof Error
            ? error
            : new Error('Unable to read categories from Cloud Firestore.'),
        );
      }
    },
    onError,
  );
}

export async function createUserCategory(userId: string, value: string) {
  const name = normalizeCategoryName(value);
  if (name.length === 0 || name.length > MAX_CATEGORY_NAME_LENGTH) {
    throw new FirebaseOperationError(
      'categories/invalid-name',
      'Category names must contain between 1 and 40 characters.',
    );
  }

  const normalizedName = name.toLowerCase();
  if (
    noteCategories.some(category => category.toLowerCase() === normalizedName)
  ) {
    throw new FirebaseOperationError(
      'categories/duplicate-name',
      'A category with this name already exists.',
    );
  }

  const database = requireFirestore();
  const categoryRef = doc(
    database,
    'users',
    userId,
    'categories',
    getCategoryDocumentId(name),
  );

  await runTransaction(database, async transaction => {
    const existingCategory = await transaction.get(categoryRef);
    if (existingCategory.exists()) {
      throw new FirebaseOperationError(
        'categories/duplicate-name',
        'A category with this name already exists.',
      );
    }

    transaction.set(categoryRef, {
      name,
      createdAt: serverTimestamp(),
    });
  });
}
