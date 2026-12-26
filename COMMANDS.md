# COMMANDS — Полный справочник команд проекта (Rust MVC Backend + 3D Engine + Vue 3)

Шпаргалка по всем командам разработки, миграций, сидирования, тестирования, аудита безопасности и продакшен-сборки — по аналогии с `php artisan` в Laravel и `cargo loco` в Loco.rs.

---

## 1. Чистый Rust-бэкенд (`/backend` — Loco-style + Axum 0.8 + SeaORM)

| Действие | Команда через `npm` | Прямая команда `cargo` (внутри `/backend`) | Аналог Laravel |
| --- | --- | --- | --- |
| Запуск dev-сервера (порт `5150`) | `npm run rust:dev` | `cargo run -- start` | `php artisan serve` |
| Диагностика окружения и защиты | `npm run rust:doctor` | `cargo run -- doctor` | `php artisan about` |
| Список всех API-маршрутов | `npm run rust:routes` | `cargo run -- routes` | `php artisan route:list` |
| Сидирование / проверка 12 биомов | `npm run rust:seed` | `cargo run -- task seed_biomes` | `php artisan db:seed` |
| Применить миграции SeaORM | `npm run rust:migrate` | `cargo run --manifest-path migration/Cargo.toml -- up` | `php artisan migrate` |
| Откатить последнюю миграцию | `npm run rust:rollback` | `cargo run --manifest-path migration/Cargo.toml -- down` | `php artisan migrate:rollback` |
| Все Rust unit + HTTP тесты | `npm run rust:test` | `cargo test --workspace` | `php artisan test` |
| Строгий линтер Clippy (`-D warnings`) | `npm run rust:clippy` | `cargo clippy --workspace --all-targets --all-features -- -D warnings` | `phpstan analyse` |
| Проверка форматирования | `npm run rust:fmt` | `cargo fmt --all --check` | `./vendor/bin/pint --test` |
| Сборка документации Rustdoc | — | `RUSTDOCFLAGS="-D warnings" cargo doc --no-deps --open` | — |
| Аудит уязвимостей RustSec | `npm run rust:audit` | `cargo audit` (и `cargo deny check`) | `composer audit` |
| Release-сборка бинарника | `npm run rust:build` | `cargo build --release --bin haviland-backend` | — |

---

## 2. Фронтенд (Vue 3) и 3D-движок (`/frontend`, `/engine`)

```bash
# Установка зависимостей фронтенда и движка
npm install

# Запуск Vite dev-сервера на порту 3000 (проксирует /api/* на Rust http://127.0.0.1:5150)
npm run dev

# Production-сборка Vue 3 SPA в /dist
npm run build

# Проверка TypeScript (0 ошибок)
npm run lint

# Аудит веса чанков production-сборки
npm run audit:bundle
```

---

## 3. Автотесты и аудит безопасности

```bash
# Полный прогон автотестов репозитория (Rust MVC audit + 3D Engine + Vue/i18n + Security SEC-1..SEC-6)
npm test

# Выборочный запуск по слоям
npm run test:backend     # Проверка чистоты /backend (0 TS файлов, Rust MVC, 12 биомов, Rustdoc, 0 unwrap)
npm run test:engine      # 12 GTA биомов, ВПП аэропорта DAD, бесконечная сетка, Altitude LOD
npm run test:frontend    # Tailwind *Classes.ts словари, паритет i18n (RU/EN/VI), валюты
npm run test:security    # SEC-1..SEC-6 (Argon2id, subtle, rate-limit, Firestore rules, .gitignore, 0 AIzaSy)

# Комплексный security + typecheck
npm run audit:security
```

---

## 4. Docker / Production (Единый бинарник Rust + статика Vue 3)

```bash
# Сборка многоступенчатого образа (Node 22 -> Rust 1.85 -> debian-slim с бинарником haviland-backend)
docker build \
  --build-arg VITE_FIREBASE_API_KEY="$VITE_FIREBASE_API_KEY" \
  --build-arg VITE_FIREBASE_PROJECT_ID="$VITE_FIREBASE_PROJECT_ID" \
  --build-arg VITE_FIREBASE_APP_ID="$VITE_FIREBASE_APP_ID" \
  --build-arg VITE_FIREBASE_AUTH_DOMAIN="$VITE_FIREBASE_AUTH_DOMAIN" \
  --build-arg VITE_FIREBASE_STORAGE_BUCKET="$VITE_FIREBASE_STORAGE_BUCKET" \
  --build-arg VITE_FIRESTORE_DATABASE_ID="$VITE_FIRESTORE_DATABASE_ID" \
  -t haviland-rust-app .

# Запуск контейнера на порту 8080
docker run -p 8080:8080 --env-file .env haviland-rust-app
```

---

## 5. Firebase / Firestore и проверка утечек секретов + Git-очистка

Конфигурация Firebase читается строго из `VITE_FIREBASE_*` и `VITE_FIRESTORE_DATABASE_ID` (см. `.env.example` и `firebase-applet-config.example.json`).

```bash
# Проверка, что в коде и dist/ не осталось Google API ключей
grep -rnIE 'AIzaSy[0-9A-Za-z_-]{20,}' . --exclude-dir=node_modules --exclude-dir=.git --exclude-dir=.aistudio

# Проверка, что локальные конфиги и артефакты игнорируются Git
git check-ignore -v .aistudio/ artifacts/ firebase-applet-config.json .env.local

# Если artifacts/ или .aistudio/ ранее уже попали в индекс Git:
git rm -r --cached artifacts .aistudio
git commit -m "chore: ignore .aistudio, artifacts, and local secret configs"
```
