//! Модуль Admin — защищённая административная авторизация (`backend/src/modules/admin/mod.rs`).
//!
//! Маршруты:
//! - `GET /api/admin/status`
//! - `POST /api/admin/bootstrap`
//! - `POST /api/admin/login`
//! - `POST /api/admin/logout`

pub mod controllers;
pub mod requests;
pub mod resources;
pub mod routes;
pub mod services;
