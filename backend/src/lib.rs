//! Библиотека чистого Rust MVC-бэкенда `haviland_backend` (Loco-style Hooks + Axum 0.8 + Tower-HTTP).
//!
//! # Назначение
//! Объединяет все архитектурные слои серверного приложения:
//! - [`config`] — типизированная загрузка конфигурации из ENV и YAML-профилей;
//! - [`http`] — единая обработка ошибок [`http::error::ApiError`], `HttpOnly`-cookie, защищённые JSON-ответы и роутер `/api/*`;
//! - [`security`] — криптография OWASP Argon2id + `subtle::ConstantTimeEq`, защита профиля от mass-assignment и IP brute-force лимитер;
//! - [`modules`] — доменные MVC-модули (`health`, `engine`, `auth`, `admin`, `catalog`);
//! - [`tasks`] — CLI-задачи обслуживания и диагностики (аналог Artisan / `cargo loco task`);
//! - [`app`] — жизненный цикл фреймворка (`AppHooks`, `AppState`, сборка роутера со слоями Tower-HTTP).

#![forbid(unsafe_code)]

pub mod app;
pub mod config;
pub mod http;
pub mod modules;
pub mod security;
pub mod tasks;
