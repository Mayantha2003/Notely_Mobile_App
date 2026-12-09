import { doc, serverTimestamp, setDoc } from 'firebase/firestore';

import { requireFirestore } from './firebase';
import type { UserProfile } from '../types/user';

type NewUserProfile = Omit<UserProfile, 'createdAt'>;

export async function createUserProfile(profile: NewUserProfile) {
  const database = requireFirestore();

  await setDoc(doc(database, 'users', profile.uid), {
    ...profile,
    createdAt: serverTimestamp(),
  });
}
