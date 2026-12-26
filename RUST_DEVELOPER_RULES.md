# RUST_DEVELOPER_RULES — Официальные скилы и правила разработки бэкенда на Rust (Loco.rs + Axum 0.8 + SeaORM)

Настоящий документ собран на основе официальных гайдов разработчиков экосистемы Rust:
- **Rust API Guidelines** (`rust-lang.github.io/api-guidelines`)
- **Loco.rs** (Rust web framework поверх Axum + Tokio + SeaORM)
- **Axum 0.8 & Tower-HTTP** (Tokio Project)
- **OWASP Password Storage Cheat Sheet** (`argon2` + `subtle`)
- **RustSec / Clippy Production Hardening**

Эти правила обязательны для каждого `.rs`-файла в `/backend`.

---

## 1. Железное правило языка и фреймворка

1. **Бэкенд = только Rust (`/backend`).** Никакого Node.js / Express / TypeScript в `/backend`.
2. **Базовый фреймворк:** `loco-rs` + `axum = "0.8"` + `tokio` + `tower-http` + `sea-orm-migration` + `serde` + `validator`.
3. **Axum 0.8 синтаксис маршрутов:** параметры пути пишутся строго в фигурных скобках `/{provider}`, `/{id}`, `/{*path}` (устаревший синтаксис `/:id` запрещён).
4. **Async traits:** используется внешний крейт `async_trait::async_trait` (в Axum 0.8 реэкспорт удалён).

---

## 2. Безопасность типов и обработка ошибок (Rust API Guidelines)

1. **Полный запрет паник в продакшене (`C-FAILURE`):**
   - В `backend/Cargo.toml` включены жёсткие линты Clippy:
     ```toml
     [lints.clippy]
     unwrap_used = "deny"
     expect_used = "deny"
     panic = "deny"
     todo = "deny"
     unimplemented = "deny"
     ```
   - Любая ошибка возвращается через типизированный `Result<T, ApiError>`, реализующий `axum::response::IntoResponse` (через `thiserror`).
2. **Newtype & Typed Extractors (`C-GOOD-TYPING`):**
   - Входящие JSON-запросы десериализуются в отдельные структуры `Requests` (`*Request`), проходят валидацию (длина, формат, белый список полей) до попадания в `Services`.
   - Запрещено напрямую десериализовать пользовательский ввод в модели БД или структуры прав (`role`, `is_admin`, `uid`).
3. **Неблокирующий Tokio runtime:**
   - Тяжёлые CPU-операции (например, хэширование паролей Argon2id) в нагруженных маршрутах выносятся в `tokio::task::spawn_blocking`, чтобы не блокировать пул async-воркеров.
4. **Управление состоянием (`AppState`):**
   - Общее состояние передаётся через `axum::extract::State<AppState>` (`Arc<RwLock<...>>` или пул БД SeaORM) без `static mut` и небезопасного кода (`#![forbid(unsafe_code)]`).

---

## 3. Криптография и защита HTTP (OWASP + Tower-HTTP + Argon2id + subtle)

1. **Хэширование паролей — только Argon2id:**
   - Параметры не ниже рекомендаций OWASP (`Argon2::default()` / `m >= 19 MiB`, `t >= 2`, `p = 1`, криптостойкая случайная соль `SaltString::generate(&mut OsRng)`).
   - Запрещены MD5, SHA-1, несолёный SHA-256 и хранение паролей в открытом виде.
2. **Защита от атак по времени (Timing Attacks):**
   - Сравнение логинов, токенов, HMAC-подписей и секретов выполняется строго за постоянное время через `subtle::ConstantTimeEq` (`ct_eq`).
   - При неверном логине выполняется фиктивная проверка Argon2id, чтобы время ответа не раскрывало существование учётной записи.
3. **Cookie и HTTP-заголовки безопасности:**
   - Сессионные cookie выставляются с флагами `HttpOnly; SameSite=Lax; Path=/` (+ `Secure` в production).
   - Tower-HTTP слои на корневом роутере:
     - `X-Content-Type-Options: nosniff`
     - `X-Frame-Options: DENY`
     - `Cache-Control: no-store` на всех ответах `/api/*`
     - `DefaultBodyLimit::max(64 * 1024)` (защита от DoS огромным JSON-телом)
     - `TimeoutLayer` (защита от slowloris)
4. **Защита от brute-force:**
   - Лимитер на `POST /api/admin/login`: максимум 10 попыток за 15-минутное окно на IP → `429 Too Many Requests`.
5. **Нулевая утечка секретов:**
   - Ни один DTO-ресурс (`*Resource`) не имеет права возвращать `CLIENT_SECRET`, `BOT_TOKEN`, `DATABASE_URL`, `ADMIN_PASSWORD` или ключи API.

---

## 4. Модульная MVC-архитектура (Laravel-канон на Loco.rs)

Каждый бизнес-домен живёт в `backend/src/modules/<domain>/`:
- `mod.rs` — публичный фасад домена и реэкспорт `routes()`.
- `routes.rs` — таблица маршрутов `axum::Router<AppState>` (ни строчки бизнес-логики).
- `controllers.rs` — тонкие `async fn` хендлеры: принять `State` + `Request`, вызвать `Service`, вернуть `Resource`.
- `requests.rs` — структуры входного запроса и валидация (аналог `FormRequest` в Laravel).
- `services.rs` — вся бизнес-логика, работа с БД/состоянием и криптография.
- `resources.rs` — строгие выходные DTO (`#[derive(Serialize)]`, аналог `JsonResource` в Laravel).

---

## 5. Жизненный цикл фреймворка (аналог Artisan в Laravel)

| Задача | Laravel (PHP) | Наш Rust Framework (Loco.rs + SeaORM) |
| --- | --- | --- |
| Запуск dev-сервера | `php artisan serve` | `cargo loco start` / `cargo run -- start` |
| Диагностика окружения | `php artisan about` | `cargo loco doctor` / `cargo run -- doctor` |
| Применить миграции | `php artisan migrate` | `cargo loco db migrate` / `cargo run --manifest-path migration/Cargo.toml -- up` |
| Откатить миграцию | `php artisan migrate:rollback` | `cargo loco db down` / `cargo run --manifest-path migration/Cargo.toml -- down` |
| Сидирование данных | `php artisan db:seed` | `cargo loco task seed_biomes` / `cargo run -- task seed_biomes` |
| Генератор модуля MVC | `php artisan make:model -mcr` | `cargo loco generate scaffold <name> <fields>` |
| Форматирование кода | `./vendor/bin/pint` | `cargo fmt --all --check` |
| Строгий линтер | `phpstan analyse` | `cargo clippy --workspace --all-targets --all-features -- -D warnings` |
| Тесты (unit + HTTP) | `php artisan test` | `cargo test --workspace` |
| Аудит уязвимостей | `composer audit` | `cargo audit` + `cargo deny check` |

---

## 6. Стандарт документирования Rustdoc

Каждый `.rs`-файл обязан иметь:
1. Заголовок модуля `//!` с описанием роли, таблицы/сущности и роутов.
2. Док-блок `///` перед каждой публичной и внутренней функцией с секциями:
   - Что делает
   - `# Как работает`
   - `# Аргументы`
   - `# Возвращает`
   - `# Роль и связи`
3. Компиляция документации без предупреждений: `RUSTDOCFLAGS="-D warnings" cargo doc --no-deps`.
