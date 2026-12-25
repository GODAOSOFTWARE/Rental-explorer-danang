# Lê Am Residence — Rust (Axum) Backend

Этот каталог содержит готовый **Rust (Axum + Tokio)** бэкенд, работающий с той же базой **Firebase Firestore** (через Firestore REST API с передачей Bearer ID-токена пользователя для соблюдения `firestore.rules`).

> **Важно:** текущая среда AI Studio запускает только Node.js (`cargo`/`rustc` отсутствуют), поэтому живое превью работает через `server.ts` (Express + Vite), а этот сервис на Rust готов к сборке и деплою в Cloud Run / Docker / Fly.io / Railway.

## Переменные окружения

```env
APP_URL=https://your-domain.com
FIREBASE_PROJECT_ID=influential-edge-r6t0w
FIRESTORE_DATABASE_ID=ai-studio-3dvietnamapartme-a16aec44-3d13-46db-9f6c-8954e709718e
ADMIN_LOGIN=admin
ADMIN_PASSWORD=your-strong-password
YANDEX_CLIENT_ID=
YANDEX_CLIENT_SECRET=
VK_CLIENT_ID=
TELEGRAM_BOT_USERNAME=
TELEGRAM_BOT_TOKEN=
TELEGRAM_WEBHOOK_SECRET=
```

## Сборка и запуск

```bash
cd backend-rust
cargo run --release
```

## Docker (Cloud Run)

```bash
docker build -t le-am-rust-backend ./backend-rust
docker run -p 3000:3000 --env-file .env le-am-rust-backend
```
