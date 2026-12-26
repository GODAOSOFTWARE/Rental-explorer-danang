//! Модуль Auth — пользовательские сессии, профиль, привязки и OAuth-провайдеры (`backend/src/modules/auth/mod.rs`).
//!
//! Маршруты:
//! - `GET /api/auth/providers`
//! - `GET /api/auth/me`
//! - `POST /api/auth/logout`
//! - `GET /api/auth/profile`
//! - `PUT /api/auth/profile`
//! - `GET /api/auth/linked`
//! - `DELETE /api/auth/linked/{provider}`
//! - `GET /api/auth/url/{provider}`
//! - `POST /api/auth/telegram/start`

pub mod controllers;
pub mod requests;
pub mod resources;
pub mod routes;
pub mod services;
