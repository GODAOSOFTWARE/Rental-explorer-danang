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
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
  testFirestoreConnection,
} from '@/src/shared/lib/firebase/client';
import type { CharacterDraft, CharacterProfile } from '@/src/entities/character/model/types';
import type { AppLanguage } from '@/src/shared/lib/i18n/translations';

const ADMIN_EMAIL = 'medvedev.vue@gmail.com';

interface FirebaseAuthContextValue {
  authReady: boolean;
  user: User | null;
  isAdmin: boolean;
  myCharacter: CharacterProfile | null;
  myPhone: string;
  savedCharacters: CharacterProfile[];
  authError: string | null;
  signInGoogle: () => Promise<void>;
  signInEmail: (email: string, password: string) => Promise<void>;
  registerEmail: (name: string, email: string, password: string) => Promise<void>;
  resetPasswordEmail: (email: string) => Promise<void>;
  signOutUser: () => Promise<void>;
  saveCharacter: (draft: CharacterDraft, language: AppLanguage) => Promise<void>;
}

const FirebaseAuthContext = createContext<FirebaseAuthContextValue | null>(null);

export function FirebaseAuthProvider({ children }: { children: ReactNode }) {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [myCharacter, setMyCharacter] = useState<CharacterProfile | null>(null);
  const [myPhone, setMyPhone] = useState('');
  const [savedCharacters, setSavedCharacters] = useState<CharacterProfile[]>([]);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    void testFirestoreConnection();
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });
    return () => unsub();
  }, []);

  const isAdmin = useMemo(() => {
    return Boolean(user?.emailVerified && user.email === ADMIN_EMAIL);
  }, [user]);

  useEffect(() => {
    if (!authReady || !user?.uid) {
      setMyCharacter(null);
      setMyPhone('');
      setSavedCharacters([]);
      return;
    }

    // Read own character doc
    const charDocRef = doc(db, 'characters', user.uid);
    const unsubMyChar = onSnapshot(
      charDocRef,
      (snap) => {
        if (snap.exists()) {
          const data = snap.data() as CharacterProfile;
          setMyCharacter(data);
        } else {
          setMyCharacter(null);
        }
      },
      (err) => {
        console.warn('Character listener warning:', err.message);
      },
    );

    // Read own private phone if verified
    if (user.emailVerified) {
      getDoc(doc(db, 'userPrivate', user.uid))
        .then((snap) => {
          if (snap.exists()) {
            const p = snap.data() as { phone?: string };
            setMyPhone(p.phone ?? '');
          }
        })
        .catch(() => {
          // ignore if not created yet
        });
    }

    // Bounded list query matching Firestore rules (own doc for users, up to 20 for admin)
    const dirQuery = isAdmin
      ? query(collection(db, 'characters'), limit(20))
      : query(collection(db, 'characters'), where('uid', '==', user.uid), limit(5));

    const unsubDir = onSnapshot(
      dirQuery,
      (snap) => {
        const list: CharacterProfile[] = [];
        snap.forEach((d) => {
          list.push(d.data() as CharacterProfile);
        });
        setSavedCharacters(list);
      },
      (err) => {
        console.warn('Character directory warning:', err.message);
      },
    );

    return () => {
      unsubMyChar();
      unsubDir();
    };
  }, [authReady, user?.uid, user?.emailVerified, isAdmin]);

  const signInGoogle = useCallback(async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Sign-in failed';
      setAuthError(msg);
      throw err;
    }
  }, []);

  const signInEmail = useCallback(async (email: string, password: string) => {
    setAuthError(null);
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Email sign-in failed';
      setAuthError(msg);
      throw err;
    }
  }, []);

  const registerEmail = useCallback(async (name: string, email: string, password: string) => {
    setAuthError(null);
    try {
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
      const safeName = name.trim().slice(0, 80);
      if (safeName) {
        await updateProfile(cred.user, { displayName: safeName }).catch(() => undefined);
      }
      await sendEmailVerification(cred.user).catch(() => undefined);
      setUser({ ...cred.user, displayName: safeName || cred.user.displayName } as User);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Registration failed';
      setAuthError(msg);
      throw err;
    }
  }, []);

  const resetPasswordEmail = useCallback(async (email: string) => {
    setAuthError(null);
    try {
      await sendPasswordResetEmail(auth, email.trim());
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Password reset failed';
      setAuthError(msg);
      throw err;
    }
  }, []);

  const signOutUser = useCallback(async () => {
    await signOut(auth);
  }, []);

  const saveCharacter = useCallback(
    async (draft: CharacterDraft, language: AppLanguage) => {
      if (!user?.uid) {
        throw new Error('Authentication required');
      }
      const charPath = `characters/${user.uid}`;
      const privPath = `userPrivate/${user.uid}`;

      const safeName = draft.displayName.trim().slice(0, 80) || user.displayName?.slice(0, 80) || 'Guest';
      const safeNat = draft.nationality.trim().slice(0, 60) || 'Vietnam';
      const safeApt = draft.apartmentCode.trim().slice(0, 16) || '201';
      const safePhone = draft.phone.trim().slice(0, 40);

      try {
        await setDoc(doc(db, 'characters', user.uid), {
          uid: user.uid,
          displayName: safeName,
          nationality: safeNat,
          apartmentCode: safeApt,
          skinTone: draft.skinTone,
          hairColor: draft.hairColor,
          outfitColor: draft.outfitColor,
          hairStyle: draft.hairStyle,
          accessory: draft.accessory,
          language,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, charPath);
      }

      if (user.emailVerified && user.email) {
        try {
          await setDoc(doc(db, 'userPrivate', user.uid), {
            uid: user.uid,
            email: user.email,
            phone: safePhone,
            updatedAt: serverTimestamp(),
          });
          setMyPhone(safePhone);
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, privPath);
        }
      }
    },
    [user],
  );

  const value = useMemo<FirebaseAuthContextValue>(
    () => ({
      authReady,
      user,
      isAdmin,
      myCharacter,
      myPhone,
      savedCharacters,
      authError,
      signInGoogle,
      signInEmail,
      registerEmail,
      resetPasswordEmail,
      signOutUser,
      saveCharacter,
    }),
    [
      authReady,
      user,
      isAdmin,
      myCharacter,
      myPhone,
      savedCharacters,
      authError,
      signInGoogle,
      signInEmail,
      registerEmail,
      resetPasswordEmail,
      signOutUser,
      saveCharacter,
    ],
  );

  return <FirebaseAuthContext.Provider value={value}>{children}</FirebaseAuthContext.Provider>;
}

export function useFirebaseAuth(): FirebaseAuthContextValue {
  const ctx = useContext(FirebaseAuthContext);
  if (!ctx) throw new Error('useFirebaseAuth must be used inside FirebaseAuthProvider');
  return ctx;
}
