/**
 * Автотесты безопасности (Security Audit Suite):
 * - SEC-1: Защита профиля от mass-assignment в Rust (`backend/src/security/profile_guard.rs`)
 * - SEC-2: Защищённые cookie (`HttpOnly; SameSite=Lax`) и HTTP-заголовки (`no-store`, `nosniff`, `DENY`)
 * - SEC-3: Обязательная авторизация на приватных маршрутах Rust Auth (`401 Unauthorized`)
 * - SEC-4: OWASP Argon2id + `subtle::ConstantTimeEq` + IP brute-force лимитер (`429`) в Rust Admin
 * - SEC-5: Нулевая утечка секретов в OAuth DTO и запрет `v-html` / `dangerouslySetInnerHTML` / `eval(`
 * - SEC-6: Безопасные правила Firestore, env-only Firebase конфиг, `.gitignore` (`.aistudio/`, `artifacts/`, `firebase-applet-config.json`) и ноль `AIzaSy` ключей
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

function walkFiles(dir: string, exts: string[]): string[] {
  const out: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'target' || entry.name === 'node_modules') continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...walkFiles(full, exts));
    } else if (exts.some((ext) => entry.name.endsWith(ext))) {
      out.push(full);
    }
  }
  return out;
}

test('SEC-1: Rust profile_guard enforces strict mass-assignment whitelist and length truncation', () => {
  const guard = fs.readFileSync(path.resolve('backend/src/security/profile_guard.rs'), 'utf8');
  assert.match(guard, /ALLOWED_PROFILE_FIELDS/);
  assert.match(guard, /MAX_PROFILE_FIELD_LEN:\s*usize\s*=\s*500/);
  assert.equal(guard.includes('"role"'), true); // only inside unit test assertion
  const prod = guard.split('#[cfg(test)]')[0];
  assert.equal(prod.includes('"role"'), false);
  assert.equal(prod.includes('"isAdmin"'), false);
  assert.equal(prod.includes('"uid"'), false);
});

test('SEC-2: Rust cookies & Tower-HTTP enforce HttpOnly, SameSite=Lax, no-store, nosniff, and X-Frame-Options DENY', () => {
  const cookies = fs.readFileSync(path.resolve('backend/src/http/cookies.rs'), 'utf8');
  assert.match(cookies, /HttpOnly/);
  assert.match(cookies, /SameSite=Lax/);
  assert.match(cookies, /Path=\//);
  assert.match(cookies, /; Secure/);

  const response = fs.readFileSync(path.resolve('backend/src/http/response.rs'), 'utf8');
  assert.match(response, /CACHE_CONTROL/);
  assert.match(response, /no-store/);
  assert.match(response, /X_CONTENT_TYPE_OPTIONS/);
  assert.match(response, /nosniff/);

  const app = fs.readFileSync(path.resolve('backend/src/app.rs'), 'utf8');
  assert.match(app, /X_FRAME_OPTIONS/);
  assert.match(app, /DENY/);
  assert.match(app, /DefaultBodyLimit::max/);
  assert.match(app, /TimeoutLayer::new/);
});

test('SEC-3: Rust Auth controllers protect private profile and linked provider routes with 401 Unauthorized', () => {
  const authCtrl = fs.readFileSync(path.resolve('backend/src/modules/auth/controllers.rs'), 'utf8');
  const unauthorizedChecks = authCtrl.match(/ApiError::Unauthorized/g) || [];
  assert.ok(unauthorizedChecks.length >= 4, 'All 4 private auth routes must enforce 401 Unauthorized');
  assert.match(authCtrl, /validate_profile_update/);
});

test('SEC-4: Rust Admin uses OWASP Argon2id, subtle::ConstantTimeEq, timing-attack dummy verify, and IP 429 rate limiter', () => {
  const crypto = fs.readFileSync(path.resolve('backend/src/security/crypto.rs'), 'utf8');
  assert.match(crypto, /use argon2::Argon2/);
  assert.match(crypto, /use subtle::ConstantTimeEq/);
  assert.match(crypto, /ct_eq/);
  assert.match(crypto, /dummy_password_check/);

  const rateLimit = fs.readFileSync(path.resolve('backend/src/security/rate_limit.rs'), 'utf8');
  assert.match(rateLimit, /MAX_ADMIN_LOGIN_ATTEMPTS:\s*u32\s*=\s*10/);

  const adminCtrl = fs.readFileSync(path.resolve('backend/src/modules/admin/controllers.rs'), 'utf8');
  assert.match(adminCtrl, /ApiError::TooManyRequests/);
  assert.match(adminCtrl, /validate_bootstrap/);
});

test('SEC-5: Zero secret leaks in Rust AuthProvidersResource and zero unsafe HTML injection in frontend/engine', () => {
  const providersRes = fs.readFileSync(path.resolve('backend/src/modules/auth/resources.rs'), 'utf8');
  assert.equal(providersRes.includes('yandex_client_secret:'), false);
  assert.equal(providersRes.includes('telegram_bot_token:'), false);

  const files = [
    ...walkFiles(path.resolve('frontend'), ['.ts', '.vue']),
    ...walkFiles(path.resolve('engine'), ['.ts']),
  ];
  for (const file of files) {
    const src = fs.readFileSync(file, 'utf8');
    assert.equal(src.includes('v-html'), false, `Unsafe v-html found in ${file}`);
    assert.equal(src.includes('dangerouslySetInnerHTML'), false, `Unsafe innerHTML found in ${file}`);
    assert.equal(src.includes('eval('), false, `Unsafe eval() found in ${file}`);
  }
});

test('SEC-6: Firestore default-deny rules, env-only Firebase config, hardened .gitignore, and zero leaked Google API keys', () => {
  const rules = fs.readFileSync(path.resolve('firestore.rules'), 'utf8');
  assert.match(rules, /match \/\{document=\*\*\}\s*\{\s*allow read, write: if false;/);
  assert.equal(/allow read, write:\s*if true\s*;/.test(rules), false, 'Wildcard open Firestore rule detected');

  assert.equal(
    fs.existsSync(path.resolve('firebase-applet-config.json')),
    false,
    'firebase-applet-config.json must not be tracked in repository',
  );

  const fbClient = fs.readFileSync(path.resolve('frontend/lib/firebase.ts'), 'utf8');
  assert.match(fbClient, /getFirestore\([^)]*firestoreDatabaseId/);
  assert.match(fbClient, /VITE_FIREBASE_API_KEY/);
  assert.equal(
    /^\s*import\s+.*firebase-applet-config/m.test(fbClient),
    false,
    'Static import of firebase-applet-config.json is forbidden',
  );

  const gitignore = fs.readFileSync(path.resolve('.gitignore'), 'utf8');
  assert.match(gitignore, /^firebase-applet-config\.json$/m);
  assert.match(gitignore, /^!\.env\.example$/m);
  assert.match(gitignore, /^!firebase-applet-config\.example\.json$/m);
  assert.match(gitignore, /^\.aistudio\/$/m);
  assert.match(gitignore, /^artifacts\/$/m);

  const trackedFiles = [
    ...walkFiles(path.resolve('frontend'), ['.ts', '.vue']),
    ...walkFiles(path.resolve('engine'), ['.ts']),
    ...walkFiles(path.resolve('backend'), ['.rs', '.toml', '.yaml']),
    path.resolve('.env.example'),
    path.resolve('firebase-applet-config.example.json'),
  ];
  for (const file of trackedFiles) {
    const src = fs.readFileSync(file, 'utf8');
    assert.equal(/AIzaSy[0-9A-Za-z_-]{20,}/.test(src), false, `Hardcoded Google API key found in ${file}`);
  }
});

test('Auth Hygiene: VK, Instagram, and Threads are completely removed from UI, Rust backend, schemas, and .env.example', () => {
  const checkedFiles = [
    '.env.example',
    'frontend/modules/auth/AuthModal.vue',
    'frontend/stores/useAccountStore.ts',
    'frontend/entities/organization.ts',
    'backend/src/config/env.rs',
    'backend/src/modules/auth/resources.rs',
    'backend/src/modules/auth/services.rs',
    'firestore.rules',
    'firebase-blueprint.json',
    'vite.config.ts',
  ];
  for (const rel of checkedFiles) {
    const src = fs.readFileSync(path.resolve(rel), 'utf8');
    assert.equal(/\bvk\b|VK_CLIENT_|instagram|INSTAGRAM_CLIENT_|threads|THREADS_CLIENT_/i.test(src), false, `Found removed provider in ${rel}`);
  }
});
