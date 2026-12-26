import tailwindcss from '@tailwindcss/vite';
import vue from '@vitejs/plugin-vue';
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import https from 'node:https';
import type { IncomingMessage, ServerResponse } from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig, type Connect, type Plugin } from 'vite';

const rootDir = path.dirname(fileURLToPath(import.meta.url));

const STATE_COOKIE_NAME = 'oauth_state_nonce';
const SESSION_COOKIE_NAME = 'leam_session';
const STATE_TTL_MS = 10 * 60 * 1000;
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const MAX_PENDING_STATES = 1000;
const MAX_SESSIONS = 5000;

interface OAuthSessionUser {
  uid: string;
  provider: 'yandex' | 'facebook' | 'telegram';
  providerUserId: string;
  displayName: string;
  username?: string;
  email?: string;
  avatarUrl?: string;
}

interface PendingStateEntry {
  provider: 'yandex' | 'facebook';
  nonceHash: string;
  expiresAt: number;
}

interface PendingTelegramEntry {
  expiresAt: number;
}

interface SessionEntry {
  user: OAuthSessionUser;
  expiresAt: number;
}

const globalStore = globalThis as typeof globalThis & {
  __oauthPendingStates?: Map<string, PendingStateEntry>;
  __oauthSessions?: Map<string, SessionEntry>;
  __tgPendingLogins?: Map<string, PendingTelegramEntry>;
};

const pendingStates = (globalStore.__oauthPendingStates ??= new Map());
const sessions = (globalStore.__oauthSessions ??= new Map());
const tgPendingLogins = (globalStore.__tgPendingLogins ??= new Map());

function readEnv(key: string): string {
  return (process.env[key] || '').trim();
}

function getAppUrl(): string {
  const raw = readEnv('APP_URL') || 'http://localhost:3000';
  return raw.replace(/\/+$/, '');
}

function getExpectedOrigin(): string {
  try {
    return new URL(getAppUrl()).origin;
  } catch {
    return 'http://localhost:3000';
  }
}

function isHttpsAppUrl(): boolean {
  return getAppUrl().startsWith('https://');
}

function isAllowedRequestOrigin(originHeader: string | undefined): boolean {
  if (!originHeader) return false;
  return originHeader === getExpectedOrigin();
}

function getRedirectUri(provider: 'yandex' | 'facebook'): string {
  return `${getAppUrl()}/auth/callback/${provider}`;
}

function sha256Hex(value: string): string {
  return crypto.createHash('sha256').update(value, 'utf8').digest('hex');
}

function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  if (!cookieHeader) return out;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key) {
      try {
        out[key] = decodeURIComponent(val);
      } catch {
        out[key] = val;
      }
    }
  }
  return out;
}

function buildCookieHeader(name: string, value: string, cookiePath: string, maxAgeSec: number): string {
  const attrs = [
    `${name}=${encodeURIComponent(value)}`,
    `Path=${cookiePath}`,
    'HttpOnly',
    `Max-Age=${maxAgeSec}`,
  ];
  if (isHttpsAppUrl()) {
    attrs.push('Secure', 'SameSite=None');
  } else {
    attrs.push('SameSite=Lax');
  }
  return attrs.join('; ');
}

function createOAuthState(provider: 'yandex' | 'facebook'): { state: string; nonce: string } {
  const now = Date.now();
  for (const [k, v] of pendingStates.entries()) {
    if (v.expiresAt <= now) pendingStates.delete(k);
  }
  while (pendingStates.size >= MAX_PENDING_STATES) {
    const oldest = pendingStates.keys().next().value;
    if (!oldest) break;
    pendingStates.delete(oldest);
  }
  const state = crypto.randomBytes(32).toString('hex');
  const nonce = crypto.randomBytes(32).toString('hex');
  pendingStates.set(state, {
    provider,
    nonceHash: sha256Hex(nonce),
    expiresAt: now + STATE_TTL_MS,
  });
  return { state, nonce };
}

function consumeOAuthState(
  expectedProvider: 'yandex' | 'facebook',
  incomingState: string | undefined,
  cookieNonce: string | undefined,
): boolean {
  if (!incomingState || !cookieNonce) return false;
  const entry = pendingStates.get(incomingState);
  if (!entry) return false;
  pendingStates.delete(incomingState);
  if (entry.expiresAt <= Date.now() || entry.provider !== expectedProvider) return false;

  const expectedBuf = Buffer.from(entry.nonceHash, 'utf8');
  const actualBuf = Buffer.from(sha256Hex(cookieNonce), 'utf8');
  return expectedBuf.length === actualBuf.length && crypto.timingSafeEqual(expectedBuf, actualBuf);
}

function saveSession(user: OAuthSessionUser): string {
  const now = Date.now();
  for (const [k, v] of sessions.entries()) {
    if (v.expiresAt <= now) sessions.delete(k);
  }
  while (sessions.size >= MAX_SESSIONS) {
    const oldest = sessions.keys().next().value;
    if (!oldest) break;
    sessions.delete(oldest);
  }
  const sid = crypto.randomBytes(32).toString('hex');
  sessions.set(sid, { user, expiresAt: now + SESSION_TTL_MS });
  return sid;
}

function getSessionUser(req: IncomingMessage): OAuthSessionUser | null {
  const cookies = parseCookies(req.headers.cookie);
  const sid = cookies[SESSION_COOKIE_NAME];
  if (!sid) return null;
  const entry = sessions.get(sid);
  if (!entry) return null;
  if (entry.expiresAt <= Date.now()) {
    sessions.delete(sid);
    return null;
  }
  return entry.user;
}

function sendJson(
  res: ServerResponse,
  status: number,
  payload: unknown,
  extraHeaders?: Record<string, string | string[]>,
): void {
  if (res.headersSent) return;
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    'Content-Length': String(Buffer.byteLength(body)),
    ...extraHeaders,
  });
  res.end(body);
}

function renderOAuthCallbackHtml(success: boolean, errorMessage?: string): string {
  const payload = success
    ? { type: 'OAUTH_AUTH_SUCCESS' }
    : { type: 'OAUTH_AUTH_ERROR', error: errorMessage || 'Ошибка авторизации' };
  const safeJson = JSON.stringify(payload).replace(/</g, '\\u003c');
  const statusText = success
    ? 'Авторизация прошла успешно. Окно закроется автоматически.'
    : 'Не удалось завершить вход. Закройте это окно и попробуйте снова.';

  return `<!doctype html>
<html lang="ru">
  <head><meta charset="utf-8" /><title>OAuth Callback</title></head>
  <body style="font-family:system-ui,sans-serif;background:#0f141e;color:#e5e7eb;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0;padding:24px;text-align:center;">
    <script>
      (function () {
        var msg = ${safeJson};
        if (window.opener) {
          window.opener.postMessage(msg, window.location.origin);
          window.close();
        } else {
          window.location.href = '/';
        }
      })();
    </script>
    <p>${statusText}</p>
  </body>
</html>`;
}

function sendHtml(
  res: ServerResponse,
  status: number,
  html: string,
  extraHeaders?: Record<string, string | string[]>,
): void {
  if (res.headersSent) return;
  res.writeHead(status, {
    'Content-Type': 'text/html; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    'Content-Length': String(Buffer.byteLength(html)),
    ...extraHeaders,
  });
  res.end(html);
}

async function exchangeYandexCode(code: string): Promise<OAuthSessionUser> {
  const clientId = readEnv('YANDEX_CLIENT_ID');
  const clientSecret = readEnv('YANDEX_CLIENT_SECRET');
  const tokenResp = await fetch('https://oauth.yandex.ru/token', {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams({
      grant_type: 'authorization_code',
      code,
      client_id: clientId,
      client_secret: clientSecret,
    }),
  });
  const tokenData = (await tokenResp.json()) as {
    access_token?: string;
    error_description?: string;
    error?: string;
  };
  if (!tokenResp.ok || !tokenData.access_token) {
    throw new Error(tokenData.error_description || tokenData.error || 'Yandex token exchange failed');
  }

  const profileResp = await fetch('https://login.yandex.ru/info?format=json', {
    headers: {
      Authorization: `OAuth ${tokenData.access_token}`,
      Accept: 'application/json',
    },
  });
  const profile = (await profileResp.json()) as {
    id?: string;
    login?: string;
    display_name?: string;
    real_name?: string;
    default_email?: string;
    default_avatar_id?: string;
    is_avatar_empty?: boolean;
  };
  if (!profileResp.ok || !profile.id) {
    throw new Error('Failed to load Yandex profile');
  }

  return {
    uid: `yandex_${profile.id}`,
    provider: 'yandex',
    providerUserId: String(profile.id),
    displayName: profile.display_name || profile.real_name || profile.login || 'Yandex Resident',
    username: profile.login,
    email: profile.default_email || '',
    avatarUrl:
      profile.default_avatar_id && !profile.is_avatar_empty
        ? `https://avatars.yandex.net/get-yapic/${profile.default_avatar_id}/islands-200`
        : undefined,
  };
}

async function exchangeFacebookCode(code: string): Promise<OAuthSessionUser> {
  const clientId = readEnv('FACEBOOK_CLIENT_ID');
  const clientSecret = readEnv('FACEBOOK_CLIENT_SECRET');
  const tokenResp = await fetch('https://graph.facebook.com/v20.0/oauth/access_token', {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      redirect_uri: getRedirectUri('facebook'),
      code,
    }),
  });
  const tokenData = (await tokenResp.json()) as {
    access_token?: string;
    error?: { message?: string };
  };
  if (!tokenResp.ok || !tokenData.access_token) {
    throw new Error(tokenData.error?.message || 'Facebook token exchange failed');
  }

  const profileResp = await fetch(
    'https://graph.facebook.com/me?fields=id,name,email,picture.type(large)',
    {
      headers: {
        Authorization: `Bearer ${tokenData.access_token}`,
        Accept: 'application/json',
      },
    },
  );
  const profile = (await profileResp.json()) as {
    id?: string;
    name?: string;
    email?: string;
    picture?: { data?: { url?: string } };
  };
  if (!profileResp.ok || !profile.id) {
    throw new Error('Failed to load Facebook profile');
  }

  return {
    uid: `facebook_${profile.id}`,
    provider: 'facebook',
    providerUserId: String(profile.id),
    displayName: profile.name || 'Facebook Resident',
    email: profile.email || '',
    avatarUrl: profile.picture?.data?.url,
  };
}

async function handleOAuthCallback(
  provider: 'yandex' | 'facebook',
  req: IncomingMessage,
  res: ServerResponse,
): Promise<void> {
  const parsed = new URL(req.url || '/', 'http://localhost');
  const error = parsed.searchParams.get('error') || undefined;
  const code = parsed.searchParams.get('code') || undefined;
  const state = parsed.searchParams.get('state') || undefined;
  const cookies = parseCookies(req.headers.cookie);
  const stateNonce = cookies[STATE_COOKIE_NAME];

  const clearStateCookie = buildCookieHeader(STATE_COOKIE_NAME, '', '/auth/callback', 0);

  if (error || !code || !consumeOAuthState(provider, state, stateNonce)) {
    sendHtml(
      res,
      400,
      renderOAuthCallbackHtml(false, error || 'Сессия входа устарела или не прошла проверку CSRF.'),
      { 'Set-Cookie': clearStateCookie },
    );
    return;
  }

  try {
    const user =
      provider === 'yandex' ? await exchangeYandexCode(code) : await exchangeFacebookCode(code);
    const sid = saveSession(user);
    const sessionCookie = buildCookieHeader(
      SESSION_COOKIE_NAME,
      sid,
      '/',
      Math.floor(SESSION_TTL_MS / 1000),
    );
    sendHtml(res, 200, renderOAuthCallbackHtml(true), {
      'Set-Cookie': [clearStateCookie, sessionCookie],
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Ошибка обмена кода авторизации';
    sendHtml(res, 500, renderOAuthCallbackHtml(false, msg), {
      'Set-Cookie': clearStateCookie,
    });
  }
}

async function handleOfflineRustApi(req: IncomingMessage, res: ServerResponse): Promise<void> {
  const parsed = new URL(req.url || '/', 'http://localhost');
  const pathname = parsed.pathname.replace(/\/+$/, '') || '/';
  const method = (req.method || 'GET').toUpperCase();

  if (method === 'GET' && pathname === '/auth/callback/yandex') {
    await handleOAuthCallback('yandex', req, res);
    return;
  }

  if (method === 'GET' && pathname === '/auth/callback/facebook') {
    await handleOAuthCallback('facebook', req, res);
    return;
  }

  if (method === 'GET' && pathname === '/api/health') {
    sendJson(res, 200, {
      status: 'ok',
      mode: 'preview',
      engine: 'rust-loco-axum (preview bridge)',
    });
    return;
  }

  if (method === 'GET' && pathname === '/api/auth/providers') {
    const yandex = Boolean(readEnv('YANDEX_CLIENT_ID') && readEnv('YANDEX_CLIENT_SECRET'));
    const facebook = Boolean(readEnv('FACEBOOK_CLIENT_ID') && readEnv('FACEBOOK_CLIENT_SECRET'));
    const telegram = Boolean(readEnv('TELEGRAM_BOT_USERNAME') && readEnv('TELEGRAM_BOT_TOKEN'));
    sendJson(res, 200, {
      providers: [
        { id: 'google', name: 'Google ID', isEnabled: true, sortOrder: 1, configured: true, authFlow: 'firebase_oauth' },
        { id: 'facebook', name: 'Facebook', isEnabled: true, sortOrder: 2, configured: facebook, authFlow: 'oauth2' },
        { id: 'yandex', name: 'Яндекс ID', isEnabled: true, sortOrder: 3, configured: yandex, authFlow: 'oauth2' },
        { id: 'telegram', name: 'Telegram', isEnabled: true, sortOrder: 4, configured: telegram, authFlow: 'bot_deeplink_hmac' },
      ],
      euIds: [
        { id: 'eidas', name: 'eIDAS EU Digital Wallet', region: 'European Union', status: 'in_development' },
        { id: 'bankid', name: 'BankID', region: 'Sweden · Norway', status: 'in_development' },
        { id: 'franceconnect', name: 'FranceConnect', region: 'France', status: 'in_development' },
        { id: 'bundid', name: 'BundID', region: 'Germany', status: 'in_development' },
        { id: 'spid', name: 'SPID / CIE ID', region: 'Italy', status: 'in_development' },
        { id: 'digid', name: 'DigiD', region: 'Netherlands', status: 'in_development' },
        { id: 'itsme', name: 'itsme®', region: 'Belgium · EU', status: 'in_development' },
      ],
      yandex,
      facebook,
      telegram,
      telegramBotUsername: readEnv('TELEGRAM_BOT_USERNAME').replace(/^@/, ''),
    });
    return;
  }

  if (method === 'GET' && pathname === '/api/auth/url/yandex') {
    const clientId = readEnv('YANDEX_CLIENT_ID');
    const clientSecret = readEnv('YANDEX_CLIENT_SECRET');
    if (!clientId || !clientSecret) {
      sendJson(res, 400, {
        error: 'Добавьте YANDEX_CLIENT_ID и YANDEX_CLIENT_SECRET в Settings > Secrets.',
      });
      return;
    }
    const { state, nonce } = createOAuthState('yandex');
    const params = new URLSearchParams({
      response_type: 'code',
      client_id: clientId,
      redirect_uri: getRedirectUri('yandex'),
      state,
    });
    sendJson(
      res,
      200,
      { url: `https://oauth.yandex.ru/authorize?${params.toString()}` },
      { 'Set-Cookie': buildCookieHeader(STATE_COOKIE_NAME, nonce, '/auth/callback', 600) },
    );
    return;
  }

  if (method === 'GET' && pathname === '/api/auth/url/facebook') {
    const clientId = readEnv('FACEBOOK_CLIENT_ID');
    const clientSecret = readEnv('FACEBOOK_CLIENT_SECRET');
    if (!clientId || !clientSecret) {
      sendJson(res, 400, {
        error: 'Добавьте FACEBOOK_CLIENT_ID и FACEBOOK_CLIENT_SECRET в Settings > Secrets.',
      });
      return;
    }
    const { state, nonce } = createOAuthState('facebook');
    const params = new URLSearchParams({
      client_id: clientId,
      redirect_uri: getRedirectUri('facebook'),
      state,
      scope: 'public_profile,email',
    });
    sendJson(
      res,
      200,
      { url: `https://www.facebook.com/v20.0/dialog/oauth?${params.toString()}` },
      { 'Set-Cookie': buildCookieHeader(STATE_COOKIE_NAME, nonce, '/auth/callback', 600) },
    );
    return;
  }

  if (method === 'POST' && pathname === '/api/auth/telegram/start') {
    if (isHttpsAppUrl() && !isAllowedRequestOrigin(req.headers.origin)) {
      sendJson(res, 403, { error: 'Forbidden origin' });
      return;
    }
    const bot = readEnv('TELEGRAM_BOT_USERNAME').replace(/^@/, '');
    const botToken = readEnv('TELEGRAM_BOT_TOKEN');
    if (!bot || !botToken) {
      sendJson(res, 400, {
        error: 'Добавьте TELEGRAM_BOT_USERNAME и TELEGRAM_BOT_TOKEN в Settings > Secrets.',
      });
      return;
    }
    const now = Date.now();
    for (const [k, v] of tgPendingLogins.entries()) {
      if (v.expiresAt <= now) tgPendingLogins.delete(k);
    }
    while (tgPendingLogins.size >= MAX_PENDING_STATES) {
      const oldest = tgPendingLogins.keys().next().value;
      if (!oldest) break;
      tgPendingLogins.delete(oldest);
    }
    const token = crypto.randomBytes(16).toString('hex');
    tgPendingLogins.set(token, { expiresAt: now + STATE_TTL_MS });
    sendJson(res, 200, {
      token,
      deepLink: `https://t.me/${encodeURIComponent(bot)}?start=login_${token}`,
    });
    return;
  }

  if (method === 'GET' && pathname === '/api/auth/telegram/status') {
    const token = parsed.searchParams.get('token') || '';
    const entry = tgPendingLogins.get(token);
    if (!entry || entry.expiresAt <= Date.now()) {
      tgPendingLogins.delete(token);
      sendJson(res, 200, { authenticated: false, expired: true });
      return;
    }
    const botToken = readEnv('TELEGRAM_BOT_TOKEN');
    if (!botToken) {
      sendJson(res, 200, { authenticated: false });
      return;
    }
    try {
      const tgResp = await fetch(
        `https://api.telegram.org/bot${botToken}/getUpdates?limit=50&allowed_updates=%5B%22message%22%5D`,
      );
      if (tgResp.ok) {
        const tgData = (await tgResp.json()) as {
          ok?: boolean;
          result?: Array<{
            message?: {
              text?: string;
              from?: { id: number; first_name?: string; last_name?: string; username?: string };
            };
          }>;
        };
        const expectedCmd = `/start login_${token}`;
        const matched = tgData.result?.find(
          (upd) => upd.message?.text?.trim() === expectedCmd && upd.message?.from?.id,
        );
        if (matched?.message?.from) {
          tgPendingLogins.delete(token);
          const from = matched.message.from;
          const fullName = [from.first_name, from.last_name].filter(Boolean).join(' ').trim();
          const user: OAuthSessionUser = {
            uid: `telegram_${from.id}`,
            provider: 'telegram',
            providerUserId: String(from.id),
            displayName: fullName || from.username || `Telegram #${from.id}`,
            username: from.username,
            email: '',
          };
          const sid = saveSession(user);
          const sessionCookie = buildCookieHeader(
            SESSION_COOKIE_NAME,
            sid,
            '/',
            Math.floor(SESSION_TTL_MS / 1000),
          );
          sendJson(
            res,
            200,
            { authenticated: true, user },
            { 'Set-Cookie': sessionCookie },
          );
          return;
        }
      }
    } catch {
      // Transient Telegram polling error; keep waiting
    }
    sendJson(res, 200, { authenticated: false });
    return;
  }

  if (method === 'GET' && pathname === '/api/auth/me') {
    sendJson(res, 200, { user: getSessionUser(req) });
    return;
  }

  if (method === 'POST' && pathname === '/api/auth/logout') {
    if (isHttpsAppUrl() && !isAllowedRequestOrigin(req.headers.origin)) {
      sendJson(res, 403, { error: 'Forbidden origin' });
      return;
    }
    const cookies = parseCookies(req.headers.cookie);
    const sid = cookies[SESSION_COOKIE_NAME];
    if (sid) sessions.delete(sid);
    sendJson(
      res,
      200,
      { ok: true },
      { 'Set-Cookie': buildCookieHeader(SESSION_COOKIE_NAME, '', '/', 0) },
    );
    return;
  }

  if (method === 'GET' && pathname === '/api/v1/engine/config') {
    sendJson(res, 200, {
      version: '2026.04',
      source: 'preview-standby (local engine tables)',
      lodProfile: {
        farZoom: 11.2,
        midZoom: 13.0,
        nearZoom: 14.3,
        groundZoom: 15.8,
        zoneFarOpacity: 0.34,
        zoneMidOpacity: 0.22,
        zoneNearOpacity: 0.1,
        zoneGroundOpacity: 0.03,
        selectedFarOpacity: 0.48,
        selectedGroundOpacity: 0.06,
        biomeFadeStartZoom: 11.4,
        biomeFadeEndZoom: 15.6,
      },
      biomes: [],
      districtZones: [],
    });
    return;
  }

  sendJson(res, 404, {
    error: `Маршрут ${pathname} не найден в preview-режиме (локально запустите Rust-бэкенд: npm run rust:dev).`,
  });
}

function attachRustApiBridge(middlewares: Connect.Server): void {
  const targetUrl = new URL(readEnv('VITE_RUST_API_URL') || 'http://127.0.0.1:5150');
  const client = targetUrl.protocol === 'https:' ? https : http;

  middlewares.use((req, res, next) => {
    const url = req.url || '';
    const isBridgeRoute =
      url.startsWith('/api/') ||
      url.startsWith('/auth/callback/yandex') ||
      url.startsWith('/auth/callback/facebook');

    if (!isBridgeRoute) {
      next();
      return;
    }

    const headers = { ...req.headers, host: targetUrl.host };
    let fallbackTriggered = false;
    const triggerFallback = (): void => {
      if (fallbackTriggered) return;
      fallbackTriggered = true;
      void handleOfflineRustApi(req, res);
    };

    const proxyReq = client.request(
      {
        protocol: targetUrl.protocol,
        hostname: targetUrl.hostname,
        port: targetUrl.port || (targetUrl.protocol === 'https:' ? 443 : 80),
        method: req.method,
        path: url,
        headers,
        timeout: 1200,
      },
      (proxyRes) => {
        if (!res.headersSent) {
          res.writeHead(proxyRes.statusCode || 502, proxyRes.headers);
        }
        proxyRes.pipe(res);
      },
    );

    proxyReq.on('timeout', () => {
      proxyReq.destroy();
      triggerFallback();
    });

    proxyReq.on('error', () => {
      triggerFallback();
    });

    if (req.method && ['GET', 'HEAD'].includes(req.method.toUpperCase())) {
      proxyReq.end();
    } else {
      req.pipe(proxyReq);
    }
  });
}

function rustApiDevBridgePlugin(): Plugin {
  return {
    name: 'rust-api-dev-bridge',
    configureServer(server): void {
      attachRustApiBridge(server.middlewares);
    },
    configurePreviewServer(server): void {
      attachRustApiBridge(server.middlewares);
    },
  };
}

export default defineConfig(() => {
  return {
    plugins: [
      vue(),
      tailwindcss(),
      rustApiDevBridgePlugin(),
      {
        name: 'copy-unbundled-frontend-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) return;
          const distDir = path.resolve(rootDir, 'dist');
          const frontendAssets = path.resolve(rootDir, 'frontend/assets');
          const distAssets = path.resolve(distDir, 'frontend/assets');
          if (fs.existsSync(distDir) && fs.existsSync(frontendAssets)) {
            fs.cpSync(frontendAssets, distAssets, { recursive: true, force: true });
          }
        },
      },
      {
        name: 'sync-maplibre-worker',
        buildStart(): void {
          const src = path.resolve(rootDir, 'node_modules/maplibre-gl/dist/maplibre-gl-worker.mjs');
          const publicDir = path.resolve(rootDir, 'public');
          const dest = path.resolve(publicDir, 'maplibre-gl-worker.js');
          if (fs.existsSync(src)) {
            fs.mkdirSync(publicDir, { recursive: true });
            const content = fs.readFileSync(src, 'utf8').replace(/\n?\/\/# sourceMappingURL=.*$/m, '');
            fs.writeFileSync(dest, content, 'utf8');
          }
        },
      },
    ],
    optimizeDeps: {
      include: ['vue', 'vue-i18n', 'lucide-vue-next'],
    },
    resolve: {
      dedupe: ['vue'],
      alias: {
        '@': rootDir,
        '@engine': path.resolve(rootDir, 'engine'),
        '@frontend': path.resolve(rootDir, 'frontend'),
      },
    },
    build: {
      target: 'es2022',
      sourcemap: false,
      cssMinify: true,
      chunkSizeWarningLimit: 900,
      rollupOptions: {
        output: {
          manualChunks(id: string): string | undefined {
            if (id.includes('node_modules/maplibre-gl')) return 'vendor-maplibre';
            if (id.includes('node_modules/three')) return 'vendor-three';
            if (id.includes('node_modules/firebase')) return 'vendor-firebase';
            if (id.includes('node_modules/vue') || id.includes('node_modules/vue-i18n') || id.includes('node_modules/@intlify')) {
              return 'vendor-vue';
            }
            if (id.includes('node_modules/lucide-vue-next')) return 'vendor-icons';
            return undefined;
          },
        },
      },
    },
    server: {
      hmr: process.env.DISABLE_HMR !== 'true',
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
    preview: {
      host: true,
      allowedHosts: [
        'rental-explorer-danang.ai.studio',
        '.ai.studio',
      ],
    },
  };
});
