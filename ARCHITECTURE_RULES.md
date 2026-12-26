# ARCHITECTURE_RULES — Обязательные правила проекта (Pure Rust Loco.rs/Axum MVC + 3D Engine + Vue 3)

Этот документ фиксирует **жёсткие архитектурные правила** проекта **HAVILAND · Lê Am Residence**. Любые правки и новые фичи обязаны соблюдать эти правила без исключений.

> **Главное правило бэкенда:** Серверный слой `/backend` пишется **ИСКЛЮЧИТЕЛЬНО на чистом Rust** на базе фреймворка **Loco.rs** (поверх **Axum 0.8 + Tokio + Tower-HTTP + SeaORM + Serde + Validator + Argon2id**). **Категорически запрещено** писать бэкенд на TypeScript, Node.js, Express или держать TS-файлы внутри `/backend`.

---

## 1. Трёхслойное разделение проекта

| Слой | Папка | Стек | Строгий запрет |
| --- | --- | --- | --- |
| **Backend (Pure Rust MVC)** | `/backend` | **Rust (Edition 2021)** · **Loco.rs** · **Axum 0.8** · **Tokio** · **Tower-HTTP** · **SeaORM** · **Argon2id** · **subtle** | **0 файлов `.ts`/`.js` в `/backend`**. Запрещён `unwrap()`/`expect()`/`panic!()` в HTTP-хендлерах. Запрещена бизнес-логика в роутерах и контроллерах |
| **Game & 3D Engine** | `/engine` | Независимый 3D/гео-движок Дананга (MapLibre 12 биомов, ВПП DAD, Altitude LOD, Three.js, FPS-тур, аудио) | Нулевые зависимости от Vue/React/DOM-компонентов UI |
| **Frontend (Vue 3 SPA)** | `/frontend` | Vue 3.5 (`<script setup lang="ts">`) + `vue-i18n` v11 + Tailwind CSS v4 (`*Classes.ts` Lego) | Запрещено удалять `*Classes.ts` словари и хардкодить ключи Firebase |

Подробная инженерная спецификация по Rust (стандарты разработчиков Rust API Guidelines, Loco.rs, Axum 0.8, Clippy, RustSec) зафиксирована в **[`RUST_DEVELOPER_RULES.md`](./RUST_DEVELOPER_RULES.md)**.

---

## 2. Модульный MVC на Rust Framework (Loco.rs + Axum 0.8)

Структура `/backend` воспроизводит проверенный канон `LaravelVueSPA/app/Modules/*` на идиоматичном Rust (Loco.rs + Axum 0.8):

```text
backend/
├── Cargo.toml                  # Workspace + жёсткие [lints.clippy] (unwrap_used = "deny")
├── config/
│   ├── development.yaml        # Профиль Loco.rs для локальной разработки (порт 5150)
│   ├── production.yaml         # Профиль Loco.rs для продакшена (порт 8080, раздача dist/)
│   └── test.yaml               # Изолированный профиль для cargo test
├── migration/                  # SeaORM миграции БД (аналог database/migrations в Laravel)
│   ├── Cargo.toml
│   └── src/
│       ├── lib.rs
│       ├── main.rs
│       ├── m20260101_000001_engine_biomes.rs
│       └── m20260101_000002_auth_users_profiles.rs
├── src/
│   ├── main.rs                 # CLI-точка входа Loco.rs (`cargo loco start|db|task|doctor`)
│   ├── lib.rs                  # Экспорт crate и публичного API для интеграционных тестов
│   ├── app.rs                  # Реализация `loco_rs::app::Hooks`, `AppState`, сборка роутера и Tower-HTTP
│   ├── config/env.rs           # Типизированная загрузка переменных окружения (без хардкода секретов)
│   ├── http/
│   │   ├── error.rs            # Единый enum `ApiError` (`thiserror` + `IntoResponse`)
│   │   ├── cookies.rs          # Парсинг и выпуск `HttpOnly; SameSite=Lax; Path=/` cookie
│   │   ├── response.rs         # Защищённые JSON-ответы (`Cache-Control: no-store`, `nosniff`)
│   │   └── router.rs           # Центральный сборщик `/api/*` маршрутов (синтаксис Axum 0.8 `/{param}`)
│   ├── security/
│   │   ├── crypto.rs           # OWASP Argon2id + constant-time сравнение `subtle::ConstantTimeEq`
│   │   ├── profile_guard.rs    # Белый список полей профиля (защита от mass-assignment)
│   │   └── rate_limit.rs       # IP-лимитер перебора пароля (10 попыток / 15 мин -> HTTP 429)
│   ├── tasks/                  # CLI-задачи Loco.rs (аналог Artisan-команд Laravel)
│   │   ├── seed_biomes.rs
│   │   └── doctor.rs
│   └── modules/                # Доменные модули Modular MVC
│       ├── health/             # routes.rs, controllers.rs
│       ├── engine/             # routes.rs, controllers.rs, services.rs, resources.rs
│       ├── auth/               # routes.rs, controllers.rs, services.rs, requests.rs, resources.rs
│       ├── admin/              # routes.rs, controllers.rs, services.rs, requests.rs, resources.rs
│       └── catalog/            # routes.rs, controllers.rs, services.rs
└── tests/
    └── integration_security.rs # Интеграционные тесты SEC-1..SEC-5 и проверка 12 биомов на Axum/Tower
```

### Правило тонкого контроллера (канон MVC)
1. `routes.rs` — только привязка URL + HTTP-метода (`axum::routing::{get, post, put, delete}`, синтаксис Axum 0.8 `/{provider}`).
2. `controllers.rs` — тонкий обработчик: извлекает `State<AppState>`, `Json<Request>`, заголовки, вызывает `requests::validate()` → `services::*` → `resources::*`.
3. `requests.rs` — валидация входа (`validator`) и белый список разрешённых полей (защита от mass-assignment).
4. `services.rs` — бизнес-логика, хранение состояния/БД, криптография и транзакции.
5. `resources.rs` — строгие DTO-структуры ответа (`serde::Serialize`), гарантирующие отсутствие утечки секретов.

---

## 3. Стандарты документирования Rust-кода (обязательно)

Каждый `.rs`-файл и каждая функция документируются на русском языке в стандарте `rustdoc`:
- **Шапка файла (`//!`):** назначение модуля, сущности, маршруты и роль в слое.
- **Каждая функция (`///`):**
  - Краткое описание (что делает)
  - `# Как работает` — пошаговый поток данных
  - `# Аргументы` — что принимает
  - `# Возвращает` — что отдаёт
  - `# Роль и связи` — какую роль играет и с чем связана
- **Inline-комментарии (`//`)** над полями состояния и проверками безопасности.

---

## 4. Фронтенд (Vue 3) и взаимодействие с Rust API

1. В dev-режиме Vite (`vite.config.ts`) запускается на порту `3000` и проксирует `/api/*` на Rust Loco.rs сервер (`VITE_RUST_API_URL`, по умолчанию `http://127.0.0.1:5150`).
2. В production (`Dockerfile`) собирается единый бинарник **Rust `haviland-backend`**, который одновременно обслуживает `/api/*` и раздаёт оптимизированную статику Vue 3 SPA из `dist/`.
3. **Firebase Client Config:** читается строго из `import.meta.env.VITE_FIREBASE_*` и `VITE_FIRESTORE_DATABASE_ID` (файл `firebase-applet-config.json` запрещён в репозитории и скрыт в `.gitignore` вместе с `.aistudio/` и `artifacts/`).
4. **Главная страница без верхней шапки:** на первом экране Главной верхней шапки нет — по нижней кромке стоит зона поиска, которая при скролле вниз подхватывается в липкую шапку (`sticky top-0 z-50`).

---

## 5. Обязательный контур проверок перед релизом

```bash
# Rust Backend (выполняется на любой машине с установленным Rust / в CI / в Docker)
cd backend && cargo fmt --all --check
cd backend && cargo clippy --workspace --all-targets --all-features -- -D warnings
cd backend && cargo test --workspace
cd backend && cargo audit

# Frontend + Engine + Security Audit
npm test
npm run lint
npm run build
```
