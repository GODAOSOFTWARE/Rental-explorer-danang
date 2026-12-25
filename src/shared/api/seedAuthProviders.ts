import { doc, serverTimestamp, setDoc, type Firestore } from 'firebase/firestore';

export type AuthProviderId =
  | 'email'
  | 'google'
  | 'apple'
  | 'telegram'
  | 'phone'
  | 'yandex'
  | 'vk';

export interface AuthProviderSeedDoc {
  id: AuthProviderId;
  name: string;
  isEnabled: boolean;
  sortOrder: number;
}

/**
 * Canonical catalog of sign-in / registration providers for `/authProviders/{providerId}`.
 * Stores UI toggle metadata only — never passwords, secrets, or OAuth tokens.
 */
export const DEFAULT_AUTH_PROVIDERS: AuthProviderSeedDoc[] = [
  { id: 'email', name: 'Email & Password', isEnabled: true, sortOrder: 1 },
  { id: 'google', name: 'Google', isEnabled: true, sortOrder: 2 },
  { id: 'apple', name: 'Apple ID', isEnabled: true, sortOrder: 3 },
  { id: 'telegram', name: 'Telegram', isEnabled: true, sortOrder: 4 },
  { id: 'phone', name: 'Phone / SMS', isEnabled: true, sortOrder: 5 },
  { id: 'yandex', name: 'Yandex ID', isEnabled: true, sortOrder: 6 },
  { id: 'vk', name: 'VK ID', isEnabled: true, sortOrder: 7 },
];

/**
 * Explicitly seeds `/authProviders/{providerId}` when invoked by an admin action.
 * Never call automatically on page mount to avoid unnecessary Firestore writes.
 */
export async function seedAuthProviders(db: Firestore): Promise<number> {
  let written = 0;
  for (const item of DEFAULT_AUTH_PROVIDERS) {
    await setDoc(
      doc(db, 'authProviders', item.id),
      {
        id: item.id,
        name: item.name,
        isEnabled: item.isEnabled,
        sortOrder: item.sortOrder,
        updatedAt: serverTimestamp(),
      },
      { merge: true },
    );
    written += 1;
  }
  return written;
}
