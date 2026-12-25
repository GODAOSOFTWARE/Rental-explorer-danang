import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import { useFirebaseAuth } from '@/src/app/providers/FirebaseAuthProvider';
import { db, handleFirestoreError, OperationType } from '@/src/shared/lib/firebase/client';

export type AuthProviderKind =
  | 'email'
  | 'google'
  | 'yandex'
  | 'vk'
  | 'telegram'
  | 'facebook'
  | 'instagram'
  | 'threads';

export type SocialLinkProvider = 'instagram' | 'threads' | 'facebook' | 'vk' | 'yandex' | 'telegram';
export type GenderKind = 'male' | 'female';
export type VisaTypeKind =
  | 'evisa_90'
  | 'visa_free_45'
  | 'business_dn'
  | 'trc'
  | 'work_ld'
  | 'citizen_vn'
  | 'other';

export interface UnifiedAccountUser {
  uid: string;
  provider: AuthProviderKind;
  displayName: string;
  email?: string;
  phone?: string;
  username?: string;
  avatarUrl?: string;
  emailVerified: boolean;
}

export interface EuIdProviderItem {
  id: string;
  name: string;
  region: string;
  status: 'in_development';
  description: string;
}

export interface ExternalProviderStatus {
  yandex: boolean;
  vk: boolean;
  telegram: boolean;
  facebook: boolean;
  instagram: boolean;
  threads: boolean;
  telegramBotUsername: string | null;
  euIds: EuIdProviderItem[];
  callbacks: {
    yandex: string;
    vk: string;
    facebook: string;
    instagram: string;
    threads: string;
    telegramWebhook: string;
  };
}

export interface LinkedSocialRecord {
  provider: SocialLinkProvider;
  externalId: string;
  displayName?: string;
  username?: string;
  avatarUrl?: string;
  linkedAtMs: number;
  verifiedViaOAuth: boolean;
}

export interface ProfileOverrides {
  displayName?: string;
  city?: string;
  phone?: string;
  gender?: GenderKind;
  visaType?: VisaTypeKind;
  birthDate?: string;
  telegram?: string;
  preferredCurrency?: 'rub' | 'vnd' | 'usd';
  note?: string;
  socials?: Partial<Record<'instagram' | 'threads' | 'facebook' | 'vk' | 'telegram', string>>;
}

interface AccountContextValue {
  accountReady: boolean;
  account: UnifiedAccountUser | null;
  profile: ProfileOverrides;
  linkedProviders: LinkedSocialRecord[];
  favorites: string[];
  providers: ExternalProviderStatus;
  refreshExternalSession: () => Promise<UnifiedAccountUser | null>;
  refreshLinkedProviders: () => Promise<void>;
  updateProfile: (patch: Partial<ProfileOverrides>) => Promise<void>;
  linkSocialProvider: (record: {
    provider: SocialLinkProvider;
    externalId: string;
    displayName?: string;
    username?: string;
    avatarUrl?: string;
    verifiedViaOAuth?: boolean;
  }) => Promise<void>;
  unlinkSocialProvider: (provider: SocialLinkProvider) => Promise<void>;
  toggleFavorite: (apartmentId: string) => void;
  isFavorite: (apartmentId: string) => boolean;
  signOutAll: () => Promise<void>;
  authModalOpen: boolean;
  authModalTab: 'login' | 'register' | 'reset';
  openAuthModal: (tab?: 'login' | 'register' | 'reset') => void;
  closeAuthModal: () => void;
}

export const DEFAULT_EU_IDS: EuIdProviderItem[] = [
  {
    id: 'eidas_wallet',
    name: 'eIDAS EU Digital Wallet',
    region: 'Евросоюз (27 стран)',
    status: 'in_development',
    description: 'Единый европейский цифровой кошелёк личности для быстрой верификации аренды.',
  },
  {
    id: 'bankid',
    name: 'BankID',
    region: 'Швеция / Норвегия',
    status: 'in_development',
    description: 'Банковский цифровой ID Скандинавии для подписания договоров.',
  },
  {
    id: 'franceconnect',
    name: 'FranceConnect',
    region: 'Франция',
    status: 'in_development',
    description: 'Государственный единый вход Франции с подтверждённым профилем.',
  },
  {
    id: 'bundid',
    name: 'BundID (eID)',
    region: 'Германия',
    status: 'in_development',
    description: 'Немецкий федеральный цифровой идентификатор резидента.',
  },
  {
    id: 'spid_cie',
    name: 'SPID / CIE ID',
    region: 'Италия',
    status: 'in_development',
    description: 'Итальянская электронная ID-карта и система SPID.',
  },
  {
    id: 'digid',
    name: 'DigiD',
    region: 'Нидерланды',
    status: 'in_development',
    description: 'Нидерландский персональный цифровой идентификатор.',
  },
  {
    id: 'itsme',
    name: 'itsme®',
    region: 'Бельгия / ЕС',
    status: 'in_development',
    description: 'Европейский мобильный ID для верификации личности и KYC.',
  },
];

const DEFAULT_PROVIDERS: ExternalProviderStatus = {
  yandex: false,
  vk: false,
  telegram: false,
  facebook: false,
  instagram: false,
  threads: false,
  telegramBotUsername: null,
  euIds: DEFAULT_EU_IDS,
  callbacks: {
    yandex: '',
    vk: '',
    facebook: '',
    instagram: '',
    threads: '',
    telegramWebhook: '',
  },
};

const FAV_PREFIX = 'le_am_favorites_v1_';
const PROFILE_PREFIX = 'le_am_profile_v1_';
const LINKED_PREFIX = 'le_am_linked_v1_';

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function saveJson<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

const AccountContext = createContext<AccountContextValue | null>(null);

export function AccountProvider({ children }: { children: ReactNode }) {
  const { authReady, user: firebaseUser, myPhone, signOutUser } = useFirebaseAuth();

  const [externalReady, setExternalReady] = useState(false);
  const [externalUser, setExternalUser] = useState<UnifiedAccountUser | null>(null);
  const [providers, setProviders] = useState<ExternalProviderStatus>(DEFAULT_PROVIDERS);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalTab, setAuthModalTab] = useState<'login' | 'register' | 'reset'>('login');

  const [profile, setProfile] = useState<ProfileOverrides>({});
  const [linkedProviders, setLinkedProviders] = useState<LinkedSocialRecord[]>([]);
  const [favorites, setFavorites] = useState<string[]>(() =>
    loadJson<string[]>(`${FAV_PREFIX}guest`, []),
  );

  const refreshExternalSession = useCallback(async (): Promise<UnifiedAccountUser | null> => {
    try {
      const resp = await fetch('/api/auth/session', { credentials: 'include' });
      if (!resp.ok) {
        setExternalUser(null);
        return null;
      }
      const data = (await resp.json()) as {
        authenticated?: boolean;
        user?: {
          uid: string;
          provider: 'yandex' | 'vk' | 'telegram' | 'facebook' | 'instagram' | 'threads';
          displayName: string;
          email?: string;
          phone?: string;
          username?: string;
          avatarUrl?: string;
        } | null;
      };
      if (data.authenticated && data.user) {
        const mapped: UnifiedAccountUser = {
          uid: data.user.uid,
          provider: data.user.provider,
          displayName: data.user.displayName,
          email: data.user.email,
          phone: data.user.phone,
          username: data.user.username,
          avatarUrl: data.user.avatarUrl,
          emailVerified: Boolean(data.user.email),
        };
        setExternalUser(mapped);
        return mapped;
      }
      setExternalUser(null);
      return null;
    } catch {
      setExternalUser(null);
      return null;
    } finally {
      setExternalReady(true);
    }
  }, []);

  useEffect(() => {
    void refreshExternalSession();
    fetch('/api/auth/providers', { credentials: 'include' })
      .then((r) => (r.ok ? r.json() : null))
      .then((data: Partial<ExternalProviderStatus> | null) => {
        if (!data) return;
        setProviders({
          ...DEFAULT_PROVIDERS,
          ...data,
          euIds: data.euIds && data.euIds.length > 0 ? data.euIds : DEFAULT_EU_IDS,
          callbacks: {
            ...DEFAULT_PROVIDERS.callbacks,
            ...(data.callbacks ?? {}),
          },
        });
      })
      .catch(() => {
        // Ignore when backend isn't reachable
      });
  }, [refreshExternalSession]);

  const account: UnifiedAccountUser | null = useMemo(() => {
    if (firebaseUser) {
      const isGoogle = firebaseUser.providerData.some((p) => p.providerId === 'google.com');
      return {
        uid: firebaseUser.uid,
        provider: isGoogle ? 'google' : 'email',
        displayName:
          profile.displayName ||
          firebaseUser.displayName ||
          firebaseUser.email?.split('@')[0] ||
          'Guest',
        email: firebaseUser.email ?? undefined,
        phone: profile.phone || myPhone || firebaseUser.phoneNumber || undefined,
        avatarUrl: firebaseUser.photoURL ?? undefined,
        emailVerified: firebaseUser.emailVerified,
      };
    }
    if (externalUser) {
      return {
        ...externalUser,
        displayName: profile.displayName || externalUser.displayName,
        phone: profile.phone || externalUser.phone,
      };
    }
    return null;
  }, [firebaseUser, externalUser, profile.displayName, profile.phone, myPhone]);

  const storageScope = account?.uid ?? 'guest';

  // Load profile + linked social accounts from local cache, then hydrate from Firestore or Rust backend
  const refreshLinkedProviders = useCallback(async () => {
    const scope = firebaseUser?.uid ?? externalUser?.uid ?? 'guest';
    if (firebaseUser?.uid) {
      try {
        const snap = await getDocs(collection(db, 'users', firebaseUser.uid, 'linkedProviders'));
        const rows: LinkedSocialRecord[] = snap.docs.map((d) => {
          const data = d.data() as Record<string, unknown>;
          return {
            provider: (data.provider as SocialLinkProvider) ?? (d.id as SocialLinkProvider),
            externalId: String(data.externalId ?? d.id),
            displayName: typeof data.displayName === 'string' ? data.displayName : undefined,
            username: typeof data.username === 'string' ? data.username : undefined,
            avatarUrl: typeof data.avatarUrl === 'string' ? data.avatarUrl : undefined,
            linkedAtMs:
              typeof data.linkedAtMs === 'number'
                ? data.linkedAtMs
                : Date.now(),
            verifiedViaOAuth: Boolean(data.verifiedViaOAuth),
          };
        });
        setLinkedProviders(rows);
        saveJson(`${LINKED_PREFIX}${scope}`, rows);
      } catch (err) {
        handleFirestoreError(err, OperationType.LIST, `users/${firebaseUser.uid}/linkedProviders`);
      }
      return;
    }

    if (externalUser) {
      try {
        const resp = await fetch('/api/auth/linked', { credentials: 'include' });
        if (resp.ok) {
          const data = (await resp.json()) as { linked?: LinkedSocialRecord[] };
          if (Array.isArray(data.linked)) {
            setLinkedProviders(data.linked);
            saveJson(`${LINKED_PREFIX}${scope}`, data.linked);
          }
        }
      } catch {
        // Fallback to local cache already loaded
      }
    }
  }, [firebaseUser?.uid, externalUser]);

  useEffect(() => {
    const loadedProfile = loadJson<ProfileOverrides>(`${PROFILE_PREFIX}${storageScope}`, {});
    setProfile(loadedProfile);
    const loadedLinked = loadJson<LinkedSocialRecord[]>(`${LINKED_PREFIX}${storageScope}`, []);
    setLinkedProviders(loadedLinked);

    const loadedFavs = loadJson<string[]>(`${FAV_PREFIX}${storageScope}`, []);
    if (loadedFavs.length === 0 && storageScope !== 'guest') {
      const guestFavs = loadJson<string[]>(`${FAV_PREFIX}guest`, []);
      if (guestFavs.length > 0) {
        setFavorites(guestFavs);
        saveJson(`${FAV_PREFIX}${storageScope}`, guestFavs);
      } else {
        setFavorites(loadedFavs);
      }
    } else {
      setFavorites(loadedFavs);
    }

    let cancelled = false;

    const hydrateRemote = async () => {
      if (firebaseUser?.uid) {
        try {
          const privRef = doc(db, 'userPrivate', firebaseUser.uid);
          const snap = await getDoc(privRef);
          if (!cancelled && snap.exists()) {
            const data = snap.data() as Record<string, unknown>;
            const remoteProfile: ProfileOverrides = {
              displayName: typeof data.displayName === 'string' ? data.displayName : undefined,
              city: typeof data.city === 'string' ? data.city : undefined,
              phone: typeof data.phone === 'string' ? data.phone : undefined,
              gender: data.gender === 'female' || data.gender === 'male' ? data.gender : undefined,
              visaType: typeof data.visaType === 'string' ? (data.visaType as VisaTypeKind) : undefined,
              birthDate: typeof data.birthDate === 'string' ? data.birthDate : undefined,
              telegram: typeof data.telegram === 'string' ? data.telegram : undefined,
              preferredCurrency:
                data.preferredCurrency === 'rub' ||
                data.preferredCurrency === 'vnd' ||
                data.preferredCurrency === 'usd'
                  ? data.preferredCurrency
                  : undefined,
              note: typeof data.note === 'string' ? data.note : undefined,
              socials:
                data.socials && typeof data.socials === 'object'
                  ? (data.socials as ProfileOverrides['socials'])
                  : undefined,
            };
            const merged = { ...loadedProfile, ...Object.fromEntries(Object.entries(remoteProfile).filter(([, v]) => v !== undefined)) };
            setProfile(merged);
            saveJson(`${PROFILE_PREFIX}${storageScope}`, merged);
          }
        } catch (err) {
          handleFirestoreError(err, OperationType.GET, `userPrivate/${firebaseUser.uid}`);
        }
        if (!cancelled) {
          await refreshLinkedProviders();
        }
      } else if (externalUser) {
        try {
          const resp = await fetch('/api/auth/profile', { credentials: 'include' });
          if (!cancelled && resp.ok) {
            const data = (await resp.json()) as {
              profile?: ProfileOverrides;
              linked?: LinkedSocialRecord[];
            };
            if (data.profile) {
              const merged = { ...loadedProfile, ...data.profile };
              setProfile(merged);
              saveJson(`${PROFILE_PREFIX}${storageScope}`, merged);
            }
            if (Array.isArray(data.linked)) {
              setLinkedProviders(data.linked);
              saveJson(`${LINKED_PREFIX}${storageScope}`, data.linked);
            }
          }
        } catch {
          // Keep cached state when backend offline
        }
      }
    };

    void hydrateRemote();
    return () => {
      cancelled = true;
    };
  }, [storageScope, firebaseUser?.uid, externalUser, refreshLinkedProviders]);

  const updateProfile = useCallback(
    async (patch: Partial<ProfileOverrides>) => {
      let merged: ProfileOverrides = {};
      setProfile((prev) => {
        merged = {
          ...prev,
          ...patch,
          socials: patch.socials ? { ...(prev.socials ?? {}), ...patch.socials } : prev.socials,
        };
        saveJson(`${PROFILE_PREFIX}${storageScope}`, merged);
        return merged;
      });

      // Persist to Firestore `userPrivate/{uid}` for Firebase users
      if (firebaseUser?.uid && firebaseUser.emailVerified) {
        try {
          const payload: Record<string, unknown> = {
            uid: firebaseUser.uid,
            updatedAt: serverTimestamp(),
          };
          if (firebaseUser.email) payload.email = firebaseUser.email;
          if (merged.displayName !== undefined) payload.displayName = merged.displayName;
          if (merged.city !== undefined) payload.city = merged.city;
          if (merged.phone !== undefined) payload.phone = merged.phone;
          if (merged.gender !== undefined) payload.gender = merged.gender;
          if (merged.visaType !== undefined) payload.visaType = merged.visaType;
          if (merged.birthDate !== undefined) payload.birthDate = merged.birthDate;
          if (merged.telegram !== undefined) payload.telegram = merged.telegram;
          if (merged.preferredCurrency !== undefined) payload.preferredCurrency = merged.preferredCurrency;
          if (merged.note !== undefined) payload.note = merged.note;
          if (merged.socials !== undefined) payload.socials = merged.socials;

          await setDoc(doc(db, 'userPrivate', firebaseUser.uid), payload, { merge: true });
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, `userPrivate/${firebaseUser.uid}`);
        }
      }

      // Persist to Rust Backend `/api/auth/profile` for OAuth session users
      if (externalUser) {
        try {
          await fetch('/api/auth/profile', {
            method: 'PUT',
            credentials: 'include',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(merged),
          });
        } catch {
          // Cached locally
        }
      }
    },
    [storageScope, firebaseUser, externalUser],
  );

  const linkSocialProvider = useCallback(
    async (record: {
      provider: SocialLinkProvider;
      externalId: string;
      displayName?: string;
      username?: string;
      avatarUrl?: string;
      verifiedViaOAuth?: boolean;
    }) => {
      const nextItem: LinkedSocialRecord = {
        provider: record.provider,
        externalId: record.externalId,
        displayName: record.displayName,
        username: record.username,
        avatarUrl: record.avatarUrl,
        linkedAtMs: Date.now(),
        verifiedViaOAuth: Boolean(record.verifiedViaOAuth),
      };

      setLinkedProviders((prev) => {
        const next = [nextItem, ...prev.filter((item) => item.provider !== record.provider)];
        saveJson(`${LINKED_PREFIX}${storageScope}`, next);
        return next;
      });

      if (firebaseUser?.uid && firebaseUser.emailVerified) {
        try {
          const docPayload: Record<string, unknown> = {
            provider: record.provider,
            externalId: record.externalId,
            linkedAt: serverTimestamp(),
            verifiedViaOAuth: Boolean(record.verifiedViaOAuth),
          };
          if (record.displayName) docPayload.displayName = record.displayName;
          if (record.username) docPayload.username = record.username;

          await setDoc(
            doc(db, 'users', firebaseUser.uid, 'linkedProviders', record.provider),
            docPayload,
            { merge: true },
          );
        } catch (err) {
          handleFirestoreError(
            err,
            OperationType.WRITE,
            `users/${firebaseUser.uid}/linkedProviders/${record.provider}`,
          );
        }
      }
    },
    [storageScope, firebaseUser],
  );

  const unlinkSocialProvider = useCallback(
    async (provider: SocialLinkProvider) => {
      setLinkedProviders((prev) => {
        const next = prev.filter((item) => item.provider !== provider);
        saveJson(`${LINKED_PREFIX}${storageScope}`, next);
        return next;
      });

      if (firebaseUser?.uid && firebaseUser.emailVerified) {
        try {
          await deleteDoc(doc(db, 'users', firebaseUser.uid, 'linkedProviders', provider));
        } catch (err) {
          handleFirestoreError(
            err,
            OperationType.DELETE,
            `users/${firebaseUser.uid}/linkedProviders/${provider}`,
          );
        }
      }

      if (externalUser) {
        try {
          await fetch(`/api/auth/linked/${encodeURIComponent(provider)}`, {
            method: 'DELETE',
            credentials: 'include',
          });
        } catch {
          // Local state already updated
        }
      }
    },
    [storageScope, firebaseUser, externalUser],
  );

  const toggleFavorite = useCallback(
    (apartmentId: string) => {
      setFavorites((prev) => {
        const exists = prev.includes(apartmentId);
        const next = exists ? prev.filter((id) => id !== apartmentId) : [apartmentId, ...prev];
        saveJson(`${FAV_PREFIX}${storageScope}`, next);
        return next;
      });
    },
    [storageScope],
  );

  const isFavorite = useCallback(
    (apartmentId: string) => favorites.includes(apartmentId),
    [favorites],
  );

  const signOutAll = useCallback(async () => {
    if (firebaseUser) {
      await signOutUser().catch(() => undefined);
    }
    if (externalUser) {
      await fetch('/api/auth/logout', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
      }).catch(() => undefined);
      setExternalUser(null);
    }
  }, [firebaseUser, externalUser, signOutUser]);

  const openAuthModal = useCallback((tab: 'login' | 'register' | 'reset' = 'login') => {
    setAuthModalTab(tab);
    setAuthModalOpen(true);
  }, []);

  const closeAuthModal = useCallback(() => {
    setAuthModalOpen(false);
  }, []);

  const value = useMemo<AccountContextValue>(
    () => ({
      accountReady: authReady && externalReady,
      account,
      profile,
      linkedProviders,
      favorites,
      providers,
      refreshExternalSession,
      refreshLinkedProviders,
      updateProfile,
      linkSocialProvider,
      unlinkSocialProvider,
      toggleFavorite,
      isFavorite,
      signOutAll,
      authModalOpen,
      authModalTab,
      openAuthModal,
      closeAuthModal,
    }),
    [
      authReady,
      externalReady,
      account,
      profile,
      linkedProviders,
      favorites,
      providers,
      refreshExternalSession,
      refreshLinkedProviders,
      updateProfile,
      linkSocialProvider,
      unlinkSocialProvider,
      toggleFavorite,
      isFavorite,
      signOutAll,
      authModalOpen,
      authModalTab,
      openAuthModal,
      closeAuthModal,
    ],
  );

  return <AccountContext.Provider value={value}>{children}</AccountContext.Provider>;
}

export function useAccount(): AccountContextValue {
  const ctx = useContext(AccountContext);
  if (!ctx) throw new Error('useAccount must be used inside AccountProvider');
  return ctx;
}
