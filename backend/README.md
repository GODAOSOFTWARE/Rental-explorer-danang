# `/backend` — Чистый Rust Framework Backend (Loco.rs + Axum 0.8 + SeaORM Modular MVC)

Серверный слой проекта **HAVILAND · Lê Am Residence** написан **исключительно на Rust** поверх фреймворка **Loco.rs** (**Axum 0.8 + Tokio + Tower-HTTP + SeaORM + Serde + Validator + Argon2id + subtle**) по модульной MVC-архитектуре (канон `LaravelVueSPA/app/Modules/*`).

> В папке `/backend` **нет ни одного TypeScript/JavaScript файла**. Все архитектурные и инженерные правила зафиксированы в [`../ARCHITECTURE_RULES.md`](../ARCHITECTURE_RULES.md) и [`../RUST_DEVELOPER_RULES.md`](../RUST_DEVELOPER_RULES.md).

## Структура

```text
backend/
├── Cargo.toml                           # Манифест crate + [lints.clippy] (запрет unwrap/expect/panic)
├── config/
│   ├── development.yaml                 # Конфиг Loco.rs для разработки (127.0.0.1:5150)
│   ├── production.yaml                  # Конфиг Loco.rs для продакшена (0.0.0.0:8080 + dist/)
│   └── test.yaml                        # Конфиг Loco.rs для автотестов
├── migration/                           # Миграции SeaORM (таблицы engine_biomes, users, profiles)
│   ├── Cargo.toml
│   └── src/
│       ├── lib.rs
│       ├── main.rs
│       ├── m20260101_000001_engine_biomes.rs
│       └── m20260101_000002_auth_users_profiles.rs
├── src/
│   ├── main.rs                          # CLI точка входа (start, doctor, task, routes)
│   ├── lib.rs                           # Публичный модуль библиотеки (#![forbid(unsafe_code)])
│   ├── app.rs                           # Сборка AppState, Loco Hooks, Tower-HTTP слои и SPA fallback
│   ├── config/env.rs                    # Загрузка конфигурации из ENV без хардкода ключей
│   ├── http/
│   │   ├── error.rs                     # ApiError -> HTTP JSON ответ
│   │   ├── cookies.rs                   # HttpOnly cookie парсер и конструктор
│   │   ├── response.rs                  # Защищённые JSON ответы (no-store, nosniff)
│   │   └── router.rs                    # Центральный роутер `/api/*` (Axum 0.8 `/{param}`)
│   ├── security/
│   │   ├── crypto.rs                    # Argon2id (OWASP) + subtle::ConstantTimeEq
│   │   ├── profile_guard.rs             # Whitelist полей профиля (защита от mass-assignment)
│   │   └── rate_limit.rs                # IP-лимитер входа администратора (429 Too Many Requests)
│   ├── tasks/
│   │   ├── seed_biomes.rs               # CLI-задача сидирования 12 GTA-биомов
│   │   └── doctor.rs                    # CLI-диагностика безопасности и окружения
│   └── modules/
│       ├── health/                      # GET /api/health, GET /api/v1/health
│       ├── engine/                      # GET /api/v1/engine/{config,biomes,zones}
│       ├── auth/                        # /api/auth/{providers,me,logout,profile,linked,url/{p},telegram/start}
│       ├── admin/                       # /api/admin/{status,bootstrap,login,logout}
│       └── catalog/                     # GET /api/catalog/public
└── tests/
    └── integration_security.rs          # Интеграционные HTTP-тесты безопасности (SEC-1..SEC-5) и движка
```

## Быстрый запуск (на машине с Rust 1.85+)

```bash
cd backend
cargo run -- doctor          # Проверка окружения и безопасности
cargo run -- start           # Запуск Rust HTTP-сервера (порт 5150 в dev, 8080 в prod)
cargo run -- task seed_biomes # Вывод/сидирование таблицы 12 биомов
cargo test --workspace       # Прогон всех unit и интеграционных тестов безопасности
cargo clippy --workspace --all-targets -- -D warnings
cargo audit
```
