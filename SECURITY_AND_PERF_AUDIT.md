# Аудит безопасности, веса бандла и зрелости архитектуры

Снимок состояния: **2026-12-26**.  
Стек: **Node.js 22 + TypeScript** (`backend/`), **Independent 3D/Geo Engine** (`engine/`), **Vue 3.5 + vue-i18n v11 + Tailwind CSS v4 `*Classes.ts`** (`frontend/`).

Парный справочник команд: `COMMANDS.md`.  
Документация слоёв: `README.md`, `backend/README.md`, `engine/README.md`, `frontend/README.md`, `frontend/modules/README.md`, `frontend/base/README.md`, `tests/README.md`.

---

## 0. Инварианты (что нельзя ломать при доработках)

| Нельзя | Почему |
| --- | --- |
| Удалять или сливать `*Classes.ts` в инлайн-шаблоны | Канон Lego Tailwind v4: классы живут в типизированных TS-словарях поверх токенов `frontend/base/themeStore.ts`. Автоматически проверяется `tests/frontend-classes-i18n.test.ts`. |
| Поднимать второй дублирующий бэкенд рядом с `backend/server.ts` | В рантайме один порт `3000` и один источник правды (`backend/server.ts`). Несборный Rust-дубль удалён. |
| Импортировать `vue` или `frontend/` внутрь `engine/` | Движок обязан оставаться фреймворк-независимым и тестируемым в чистом Node.js (`tests/engine.test.ts`). |
| Подключать `SatelliteDistrictMap` / `ExplorerPage` / `FirstPersonTourModal` синхронно в `App.vue` | Утяжелит первый экран на ~3.4 МБ (`vendor-three` + `vendor-maplibre` + `engine`). Обязателен `defineAsyncComponent`. |
| Убирать `sanitizeProfileUpdate()` или `checkAdminLoginRateLimit()` в `backend/server.ts` | Закрывает mass-assignment (`role`/`baseRole`/`uid`) и перебор паролей админки (`429`). |
| Убирать `firestoreDatabaseId` из `getFirestore(app, ...)` | Именованная база Firestore перестанет отвечать без явного ID. |

---

## 1. Оптимизация веса бандла (реальные замеры `dist/assets/`)

Сборка: `vite build` (`target: 'es2022'`, `cssMinify: true`, `sourcemap: false`, `manualChunks` + `defineAsyncComponent`).

### 1.1 Стартовые чанки (загружаются на первом экране Главной)

| Чанк | Реальный размер (raw) | Роль |
| --- | --- | --- |
| `index-*.js` | **169 KB** | Точка входа Vue 3, HomePortalPage, TopBar, модалки, сторы |
| `vendor-vue-*.js` | **153 KB** | `vue` 3.5 + `vue-i18n` v11 |
| `vendor-icons-*.js` | **184 KB** | Иконки `lucide-vue-next` |
| `index-*.css` | **60 KB** | Сжатый Tailwind CSS v4 + CSS-переменные 4 тем |
| `vendor-firebase-*.js` | **1.4 MB** | Firebase Auth + Firestore SDK (изолирован в отдельный долгоживущий кэш-чанк `immutable`) |

### 1.2 Ленивые чанки (НЕ грузятся при открытии Главной — только по клику)

| Чанк | Реальный размер (raw) | Когда подгружается |
| --- | --- | --- |
| `vendor-three-*.js` | **1.9 MB** | Только при открытии 3D-дома (`ExplorerPage`) или 3D FPS-тура |
| `vendor-maplibre-*.js` + `.css` | **1.2 MB + 70 KB** | Только при открытии 3D-карты Дананга (`SatelliteDistrictMap`) |
| `engine-*.js` | **305 KB** | Только при входе в 3D-карту или 3D-сцену |
| `SatelliteDistrictMap-*.js` | **32 KB** | Маршрут `map` |
| `FirstPersonTourModal-*.js` | **32 KB** | Кнопка `3D FPS Tour` |
| `AccountPage-*.js` | **9.1 KB** | Маршрут `account` |
| `AdminConsolePage-*.js` | **8.9 KB** | Маршрут `admin` |
| `ExplorerPage-*.js` | **8.0 KB** | Маршрут `building` |

**Итог по весу:** с первого экрана убрано **~3.5 МБ** тяжёлого 3D/картографического кода (`Three.js` + `MapLibre GL` + `engine` + ленивые страницы). В production `backend/server.ts` отдаёт `/assets/*` с `Cache-Control: public, max-age=31536000, immutable`.

---

## 2. Аудит безопасности (Security Checklist & Findings)

| ID | Уровень | Проверка / Закрытая уязвимость | Реализация | Автотест |
| --- | --- | --- | --- | --- |
| **SEC-1** | Medium | Mass-assignment и подмена ролей в `PUT /api/auth/profile` | Введена `sanitizeProfileUpdate()` с белым списком `ALLOWED_PROFILE_FIELDS` и лимитом 500 символов; `role`, `baseRole`, `isAdmin`, `uid`, `__proto__` отбрасываются | `tests/security.test.ts` ✓ |
| **SEC-2** | Medium | Флаги cookie и security-заголовки HTTP | `buildCookie()` всегда ставит `HttpOnly`, `Path=/`, `Max-Age=0` при выходе, `Secure; SameSite=None` на HTTPS; `sendJson()` добавляет `Cache-Control: no-store`, `X-Content-Type-Options: nosniff`, `Referrer-Policy` | `tests/security.test.ts` ✓ |
| **SEC-3** | High | Доступ к приватному профилю и отвязке провайдеров без сессии | `PUT /api/auth/profile` и `DELETE /api/auth/linked/:provider` строго возвращают `401 Not authenticated` без валидной `leam_session` | `tests/security.test.ts` ✓ |
| **SEC-4** | High | Перебор пароля админки (brute-force) и слабый bootstrap | `POST /api/admin/bootstrap` отклоняет слабые логин/пароль (`400`), хэширует через `scrypt` + 16-байтную соль; `POST /api/admin/login` использует `timingSafeEqual` + `checkAdminLoginRateLimit` (10 ошибок / 5 мин → `429`) | `tests/security.test.ts` ✓ |
| **SEC-5** | High | Утечка секретов, XSS (`v-html` / `innerHTML` / `eval`) | `getAuthProvidersPayload()` отдаёт только булевы флаги; статический обход `frontend/` и `engine/` подтверждает 0 вхождений `v-html`, `dangerouslySetInnerHTML`, `eval(` | `tests/security.test.ts` ✓ |
| **SEC-6** | High | Безопасность БД Firestore и явная именованная БД | `firestore.rules` начинается с глобального default-deny (`allow read, write: if false;`), без открытых wildcard-правил; `frontend/lib/firebase.ts` передаёт `firebaseConfig.firestoreDatabaseId` | `tests/security.test.ts` ✓ |
| **SEC-7** | Medium | Path traversal при раздаче статики `dist/` и DoS по телу запроса | `serveStaticFile()` проверяет строгое вхождение `candidate.startsWith(DIST_DIR + path.sep)`; `readJsonBody()` обрывает тело `> 1 МБ` | `backend/server.ts` ✓ |

---

## 3. Итоги прогона тестов и проверок

Команды проверки: `npm test`, `npm run lint`, `npm run build`.

| Набор | Статус | Что покрывает |
| --- | --- | --- |
| `tests/backend.test.ts` | **4 / 4 ✓** | `getEngineConfig` (12 биомов + LOD), `getAuthProvidersPayload`, `handleApi` (`200`/`404`), `scrypt` + `safeEqual` |
| `tests/engine.test.ts` | **4 / 4 ✓** | 12 GTA-биомов, WGS84 ВПП DAD (`35R/17L`, `35L/17R`) + ССО огни, метрическая сетка (`2 км` → `1 м`), `AltitudeLodController` |
| `tests/frontend-classes-i18n.test.ts` | **3 / 3 ✓** | Все 11 `*Classes.ts` словарей, паритет ключей `vue-i18n` (RU/EN/VI), валюты |
| `tests/security.test.ts` | **6 / 6 ✓** | `SEC-1` … `SEC-6` (mass-assignment, cookies/headers, 401 guards, rate-limit 429, XSS/secrets, Firestore rules) |
| `npm run lint` (`tsc --noEmit`) | **0 ошибок ✓** | Полная типизация `backend/`, `engine/`, `frontend/`, `tests/` |
| `npm run build` (`vite build`) | **PASS ✓** | Production Vue 3 + Tailwind v4 + code-splitting сборка в `dist/` |
| **Итого автотестов** | **17 / 17 ✓** | 100% зелёный прогон |
