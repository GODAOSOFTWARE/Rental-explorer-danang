//! Реестр доменных MVC-модулей Rust-бэкенда (`backend/src/modules/mod.rs`).
//!
//! Каждый модуль следует канону Modular MVC (`routes.rs`, `controllers.rs`, `requests.rs`, `services.rs`, `resources.rs`):
//! - [`health`] — проверка состояния сервера (`/api/health`, `/api/v1/health`);
//! - [`engine`] — таблицы 12 GTA-биомов и профиль высоты Altitude LOD (`/api/v1/engine/*`);
//! - [`auth`] — пользовательские сессии, профиль, привязки и OAuth-провайдеры (`/api/auth/*`);
//! - [`admin`] — административный доступ на Argon2id + brute-force защита (`/api/admin/*`);
//! - [`catalog`] — публичный каталог недвижимости (`/api/catalog/*`).

pub mod admin;
pub mod auth;
pub mod catalog;
pub mod engine;
pub mod health;
