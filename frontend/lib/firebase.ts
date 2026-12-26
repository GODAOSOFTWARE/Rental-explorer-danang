/**
 * Модуль Firebase Client — инициализация Firebase Auth и Firestore через переменные окружения `VITE_*`.
 *
 * Как работает:
 * 1. Читает конфигурацию исключительно из `import.meta.env.VITE_FIREBASE_*` и `VITE_FIRESTORE_DATABASE_ID`
 *    (никаких статических импортов `firebase-applet-config.json` и хардкода ключей в коде).
 * 2. Проверяет обязательные переменные на старте: если часть переменных не задана, выводит понятное
 *    предупреждение в консоль, выставляет `isFirebaseConfigured = false` и не роняет приложение.
 * 3. При полном наборе переменных инициализирует `FirebaseApp`, `getAuth(app)` и `getFirestore(app, firestoreDatabaseId)`.
 */
import { initializeApp, type FirebaseApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, type Auth } from 'firebase/auth';
import { doc, getDocFromServer, getFirestore, type Firestore } from 'firebase/firestore';

export interface FirebaseEnvConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket: string;
  appId: string;
  firestoreDatabaseId: string;
  messagingSenderId?: string;
}

const REQUIRED_ENV_KEYS = [
  'VITE_FIREBASE_API_KEY',
  'VITE_FIREBASE_PROJECT_ID',
  'VITE_FIREBASE_APP_ID',
  'VITE_FIREBASE_AUTH_DOMAIN',
  'VITE_FIRESTORE_DATABASE_ID',
] as const;

function readEnv(key: string): string {
  const env = (import.meta as unknown as { env?: Record<string, string | undefined> }).env;
  return (env?.[key] || '').trim();
}

export const missingFirebaseEnvVars: string[] = REQUIRED_ENV_KEYS.filter((key) => !readEnv(key));

const firebaseConfig: FirebaseEnvConfig = {
  apiKey: readEnv('VITE_FIREBASE_API_KEY'),
  authDomain: readEnv('VITE_FIREBASE_AUTH_DOMAIN'),
  projectId: readEnv('VITE_FIREBASE_PROJECT_ID'),
  storageBucket: readEnv('VITE_FIREBASE_STORAGE_BUCKET'),
  appId: readEnv('VITE_FIREBASE_APP_ID'),
  firestoreDatabaseId: readEnv('VITE_FIRESTORE_DATABASE_ID'),
  messagingSenderId: readEnv('VITE_FIREBASE_MESSAGING_SENDER_ID') || undefined,
};

export const isFirebaseConfigured = missingFirebaseEnvVars.length === 0;

let app: FirebaseApp | null = null;
let dbInstance: Firestore | null = null;
let authInstance: Auth | null = null;
let googleProviderInstance: GoogleAuthProvider | null = null;

if (isFirebaseConfigured) {
  app = initializeApp({
    apiKey: firebaseConfig.apiKey,
    authDomain: firebaseConfig.authDomain,
    projectId: firebaseConfig.projectId,
    storageBucket: firebaseConfig.storageBucket || undefined,
    appId: firebaseConfig.appId,
    messagingSenderId: firebaseConfig.messagingSenderId,
  });
  dbInstance = getFirestore(app, firebaseConfig.firestoreDatabaseId);
  authInstance = getAuth(app);
  googleProviderInstance = new GoogleAuthProvider();
} else if (typeof window !== 'undefined') {
  console.warn(
    `[Firebase] Инициализация пропущена — отсутствуют переменные окружения: ${missingFirebaseEnvVars.join(', ')}. ` +
      'Задайте их в AI Studio Secrets / .env (см. .env.example).',
  );
}

export const db: Firestore | null = dbInstance;
export const auth: Auth | null = authInstance;
export const googleProvider: GoogleAuthProvider | null = googleProviderInstance;

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

/**
 * Формирует структурированный лог ошибки Firestore с контекстом текущей сессии и пробрасывает ошибку дальше.
 *
 * @param {unknown} error перехваченное исключение SDK
 * @param {OperationType} operationType тип операции (`create`, `update`, `delete`, `list`, `get`, `write`)
 * @param {string | null} path путь коллекции/документа Firestore
 * @throws {Error} сериализованный JSON-объект `FirestoreErrorInfo`
 */
export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): never {
  const currentUser = auth?.currentUser;
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: currentUser?.uid,
      email: currentUser?.email,
      emailVerified: currentUser?.emailVerified,
      isAnonymous: currentUser?.isAnonymous,
      tenantId: currentUser?.tenantId,
      providerInfo:
        currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

/**
 * Проверяет доступность сервера Firestore при наличии валидной конфигурации.
 *
 * @returns {Promise<boolean>} `true`, если соединение с Firestore активно; `false`, если SDK не настроен или офлайн
 */
export async function testFirestoreConnection(): Promise<boolean> {
  if (!db) return false;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
      return false;
    }
    return true;
  }
}
