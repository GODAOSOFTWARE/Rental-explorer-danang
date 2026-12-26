import { computed, ref } from 'vue';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User as FirebaseUser,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  isFirebaseConfigured,
  OperationType,
  testFirestoreConnection,
} from '@frontend/lib/firebase';
export interface AccountUser {
  uid: string;
  email: string;
  displayName: string;
  photoUrl?: string;
  role: 'admin' | 'user';
  authProvider: 'email' | 'google' | 'yandex' | 'telegram' | 'facebook';
  createdAt: number;
  lastLoginAt: number;
  favoriteApartmentIds: string[];
}

export interface OAuthProvidersStatus {
  yandex: boolean;
  facebook: boolean;
  telegram: boolean;
  euIds: Array<{ id: string; name: string; region: string; status: string }>;
}

const FAVORITES_KEY = 'leam_favorites_v1';

const firebaseUser = ref<FirebaseUser | null>(null);
const oauthUser = ref<AccountUser | null>(null);
const authReady = ref(false);
const authLoading = ref(false);
const authError = ref<string | null>(null);
const authModalOpen = ref(false);
const favoriteIds = ref<string[]>([]);
const providerStatus = ref<OAuthProvidersStatus>({
  yandex: false,
  facebook: false,
  telegram: false,
  euIds: [
    { id: 'eidas', name: 'eIDAS EU Digital Wallet', region: 'European Union', status: 'in_development' },
    { id: 'bankid', name: 'BankID', region: 'Sweden · Norway', status: 'in_development' },
    { id: 'franceconnect', name: 'FranceConnect', region: 'France', status: 'in_development' },
    { id: 'bundid', name: 'BundID', region: 'Germany', status: 'in_development' },
    { id: 'spid', name: 'SPID / CIE ID', region: 'Italy', status: 'in_development' },
    { id: 'digid', name: 'DigiD', region: 'Netherlands', status: 'in_development' },
    { id: 'itsme', name: 'itsme®', region: 'Belgium · EU', status: 'in_development' },
  ],
});

let initialized = false;
let activePollTimer: number | null = null;
let activeMessageCleanup: (() => void) | null = null;

function stopAuthWatchers(): void {
  if (activePollTimer !== null && typeof window !== 'undefined') {
    window.clearInterval(activePollTimer);
    activePollTimer = null;
  }
  if (activeMessageCleanup) {
    activeMessageCleanup();
    activeMessageCleanup = null;
  }
}

function loadLocalFavorites(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(FAVORITES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

function saveLocalFavorites(ids: string[]): void {
  try {
    window.localStorage.setItem(FAVORITES_KEY, JSON.stringify(ids));
  } catch {
    // ignore
  }
}

function mapServerSessionUser(raw: Record<string, unknown> | null | undefined): AccountUser | null {
  if (!raw || typeof raw.uid !== 'string') return null;
  const prov = raw.provider;
  const authProvider: AccountUser['authProvider'] =
    prov === 'yandex' || prov === 'facebook' || prov === 'telegram' || prov === 'google' || prov === 'email'
      ? prov
      : 'yandex';
  const email = typeof raw.email === 'string' ? raw.email : '';
  const displayName =
    typeof raw.displayName === 'string' && raw.displayName.trim()
      ? raw.displayName.trim()
      : typeof raw.username === 'string' && raw.username.trim()
        ? raw.username.trim()
        : 'Resident';
  return {
    uid: raw.uid,
    email,
    displayName,
    photoUrl: typeof raw.avatarUrl === 'string' ? raw.avatarUrl : undefined,
    role: email === 'medvedev.vue@gmail.com' ? 'admin' : 'user',
    authProvider,
    createdAt: Date.now(),
    lastLoginAt: Date.now(),
    favoriteApartmentIds: favoriteIds.value,
  };
}

async function refreshOAuthSession(): Promise<boolean> {
  if (typeof window === 'undefined') return false;
  try {
    const resp = await fetch('/api/auth/me', { credentials: 'include' });
    if (!resp.ok) return false;
    const data = (await resp.json()) as { user?: Record<string, unknown> | null };
    const mapped = mapServerSessionUser(data.user);
    oauthUser.value = mapped;
    return Boolean(mapped);
  } catch {
    return false;
  }
}

export function initAccountStore(): () => void {
  if (initialized || typeof window === 'undefined') return () => {};
  initialized = true;
  favoriteIds.value = loadLocalFavorites();

  if (isFirebaseConfigured) {
    void testFirestoreConnection();
  }

  void refreshOAuthSession();

  fetch('/api/auth/providers', { credentials: 'include' })
    .then((r) => (r.ok ? r.json() : null))
    .then((data) => {
      if (!data) return;
      providerStatus.value = {
        yandex: Boolean(data.yandex),
        facebook: Boolean(data.facebook),
        telegram: Boolean(data.telegram),
        euIds: Array.isArray(data.euIds) ? data.euIds : providerStatus.value.euIds,
      };
    })
    .catch(() => {
      // keep defaults
    });

  if (!auth || !isFirebaseConfigured) {
    authReady.value = true;
    return () => {};
  }

  const unsub = onAuthStateChanged(auth, async (u) => {
    firebaseUser.value = u;
    authReady.value = true;
    if (u && db && isFirebaseConfigured) {
      try {
        const refDoc = doc(db, 'users', u.uid);
        const snap = await getDoc(refDoc);
        if (snap.exists()) {
          const data = snap.data();
          if (Array.isArray(data.favoriteApartmentIds)) {
            favoriteIds.value = data.favoriteApartmentIds.filter((x: unknown): x is string => typeof x === 'string');
            saveLocalFavorites(favoriteIds.value);
          }
        }
      } catch (err) {
        console.warn('[AccountStore] Firestore profile read skipped:', err);
      }
    }
  });

  return unsub;
}

export function useAccountStore() {
  const user = computed<AccountUser | null>(() => {
    const u = firebaseUser.value;
    if (u) {
      return {
        uid: u.uid,
        email: u.email || '',
        displayName: u.displayName || u.email?.split('@')[0] || 'Resident',
        photoUrl: u.photoURL || undefined,
        role: u.email === 'medvedev.vue@gmail.com' ? ('admin' as const) : ('user' as const),
        authProvider: 'google',
        createdAt: Date.now(),
        lastLoginAt: Date.now(),
        favoriteApartmentIds: favoriteIds.value,
      };
    }
    if (oauthUser.value) {
      return {
        ...oauthUser.value,
        favoriteApartmentIds: favoriteIds.value,
      };
    }
    return null;
  });

  const isAuthenticated = computed(() => Boolean(user.value));

  function openAuthModal(): void {
    authError.value = null;
    authModalOpen.value = true;
  }

  function closeAuthModal(): void {
    stopAuthWatchers();
    authLoading.value = false;
    authModalOpen.value = false;
  }

  async function loginWithGoogle(): Promise<boolean> {
    if (!auth || !googleProvider || !isFirebaseConfigured) {
      authError.value =
        'Firebase Auth не настроен: добавьте VITE_FIREBASE_* переменные окружения (см. .env.example).';
      return false;
    }
    authLoading.value = true;
    authError.value = null;
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      if (cred.user && db && isFirebaseConfigured) {
        try {
          await setDoc(
            doc(db, 'users', cred.user.uid),
            {
              uid: cred.user.uid,
              email: cred.user.email || '',
              displayName: cred.user.displayName || 'Resident',
              photoUrl: cred.user.photoURL || null,
              authProvider: 'google',
              favoriteApartmentIds: favoriteIds.value,
              updatedAt: serverTimestamp(),
            },
            { merge: true },
          );
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, `users/${cred.user.uid}`);
        }
      }
      authModalOpen.value = false;
      return true;
    } catch (err) {
      authError.value = err instanceof Error ? err.message : 'Google sign-in failed';
      return false;
    } finally {
      authLoading.value = false;
    }
  }

  async function loginWithOAuthProvider(provider: 'yandex' | 'facebook'): Promise<boolean> {
    stopAuthWatchers();
    authLoading.value = true;
    authError.value = null;
    try {
      const resp = await fetch(`/api/auth/url/${provider}`, { credentials: 'include' });
      const data = (await resp.json()) as { url?: string; error?: string };
      if (!resp.ok || !data.url) {
        authError.value = data.error || `Провайдер ${provider.toUpperCase()} требует зарегистрированный App ID.`;
        authLoading.value = false;
        return false;
      }

      // Open the provider authorization URL directly in a popup (iframe-safe OAuth flow)
      const popup = window.open(data.url, 'oauth_popup', 'width=600,height=700');
      if (!popup) {
        authError.value = 'Браузер заблокировал всплывающее окно входа. Разрешите pop-up окна для этого сайта.';
        authLoading.value = false;
        return false;
      }

      return await new Promise<boolean>((resolve) => {
        let settled = false;
        const finish = (ok: boolean, errMsg?: string): void => {
          if (settled) return;
          settled = true;
          stopAuthWatchers();
          authLoading.value = false;
          if (ok) {
            authError.value = null;
            authModalOpen.value = false;
          } else if (errMsg) {
            authError.value = errMsg;
          }
          resolve(ok);
        };

        const handleMessage = (event: MessageEvent): void => {
          if (event.origin !== window.location.origin) return;
          if (event.source !== popup) return;
          const payload = event.data as { type?: string; error?: string } | null;
          if (payload?.type === 'OAUTH_AUTH_SUCCESS') {
            void refreshOAuthSession().then((signedIn) => {
              if (signedIn) {
                finish(true);
              } else {
                finish(false, 'Вход выполнен, но браузер заблокировал cookie сессии. Разрешите сторонние cookie.');
              }
            });
          } else if (payload?.type === 'OAUTH_AUTH_ERROR') {
            finish(false, payload.error || 'Не удалось завершить вход через провайдера.');
          }
        };

        window.addEventListener('message', handleMessage);
        activeMessageCleanup = () => window.removeEventListener('message', handleMessage);

        activePollTimer = window.setInterval(() => {
          if (!popup.closed) return;
          stopAuthWatchers();
          void refreshOAuthSession().then((signedIn) => {
            finish(signedIn);
          });
        }, 500);
      });
    } catch {
      authError.value = `Не удалось связаться с сервером авторизации ${provider.toUpperCase()}.`;
      authLoading.value = false;
      return false;
    }
  }

  async function loginWithTelegram(): Promise<boolean> {
    stopAuthWatchers();
    authLoading.value = true;
    authError.value = null;
    try {
      const resp = await fetch('/api/auth/telegram/start', { method: 'POST', credentials: 'include' });
      const data = (await resp.json()) as { token?: string; deepLink?: string; error?: string };
      if (!resp.ok || !data.deepLink || !data.token) {
        authError.value = data.error || 'Telegram Bot не настроен на сервере.';
        authLoading.value = false;
        return false;
      }

      const popup = window.open(data.deepLink, 'telegram_auth', 'width=540,height=680');
      if (!popup) {
        authError.value = 'Разрешите всплывающие окна, чтобы открыть Telegram-бота для подтверждения входа.';
        authLoading.value = false;
        return false;
      }

      const token = data.token;
      const startedAt = Date.now();
      return await new Promise<boolean>((resolve) => {
        let settled = false;
        const finish = (ok: boolean, errMsg?: string): void => {
          if (settled) return;
          settled = true;
          stopAuthWatchers();
          authLoading.value = false;
          if (ok) {
            authError.value = null;
            authModalOpen.value = false;
          } else if (errMsg) {
            authError.value = errMsg;
          }
          resolve(ok);
        };

        activePollTimer = window.setInterval(() => {
          if (Date.now() - startedAt > 120_000) {
            finish(false, 'Время ожидания подтверждения в Telegram истекло. Попробуйте снова.');
            return;
          }
          void fetch(`/api/auth/telegram/status?token=${encodeURIComponent(token)}`, {
            credentials: 'include',
          })
            .then((r) => (r.ok ? r.json() : null))
            .then((st: { authenticated?: boolean; expired?: boolean; user?: Record<string, unknown> } | null) => {
              if (!st) return;
              if (st.authenticated && st.user) {
                oauthUser.value = mapServerSessionUser(st.user);
                finish(true);
              } else if (st.expired) {
                finish(false, 'Токен входа Telegram устарел. Попробуйте снова.');
              }
            })
            .catch(() => {
              // keep polling
            });
        }, 2000);
      });
    } catch {
      authError.value = 'Не удалось запустить авторизацию через Telegram.';
      authLoading.value = false;
      return false;
    }
  }

  async function logout(): Promise<void> {
    stopAuthWatchers();
    try {
      if (auth) await signOut(auth);
      await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' }).catch(() => {});
    } finally {
      firebaseUser.value = null;
      oauthUser.value = null;
    }
  }

  async function toggleFavorite(apartmentId: string): Promise<void> {
    const next = favoriteIds.value.includes(apartmentId)
      ? favoriteIds.value.filter((id) => id !== apartmentId)
      : [...favoriteIds.value, apartmentId];
    favoriteIds.value = next;
    saveLocalFavorites(next);

    const u = firebaseUser.value;
    if (u && db && isFirebaseConfigured) {
      try {
        await setDoc(
          doc(db, 'users', u.uid),
          { favoriteApartmentIds: next, updatedAt: serverTimestamp() },
          { merge: true },
        );
      } catch (err) {
        console.warn('[AccountStore] Failed to sync favorites to Firestore:', err);
      }
    }
  }

  function isFavorite(apartmentId: string): boolean {
    return favoriteIds.value.includes(apartmentId);
  }

  return {
    user,
    authReady,
    authLoading,
    authError,
    authModalOpen,
    providerStatus,
    favoriteIds,
    isAuthenticated,
    openAuthModal,
    closeAuthModal,
    loginWithGoogle,
    loginWithOAuthProvider,
    loginWithTelegram,
    logout,
    toggleFavorite,
    isFavorite,
  };
}
