//! Контроллер модуля Health (`backend/src/modules/health/controllers.rs`).
//!
//! Отдаёт лёгкий JSON-статус готовности Rust-сервера без утечки внутренних переменных среды.

use crate::app::{AppHooks, HavilandApp};
use crate::http::response::json_response;
use axum::http::StatusCode;
use axum::response::Response;
use serde::Serialize;

/// Публичный DTO-ответ проверки состояния сервиса.
#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct HealthResource {
    /// Статус готовности (`"ok"`).
    pub status: &'static str,
    /// Технологический движок сервера (`"rust-loco-axum"`).
    pub engine: &'static str,
    /// Версия бэкенда из `Cargo.toml`.
    pub version: &'static str,
}

/// Обрабатывает `GET /api/health` и `GET /api/v1/health`.
///
/// # Как работает
/// Собирает [`HealthResource`] и отдаёт `200 OK` с заголовками `Cache-Control: no-store` и `nosniff`.
///
/// # Аргументы
/// Нет.
///
/// # Возвращает
/// Готовый HTTP-ответ [`Response`].
///
/// # Роль и связи
/// Используется балансировщиками (Cloud Run), панелью диагностики `AdminConsolePage.vue` и автотестами.
pub async fn health_check() -> Response {
    json_response(
        StatusCode::OK,
        HealthResource {
            status: "ok",
            engine: "rust-loco-axum",
            version: HavilandApp::app_version(),
        },
    )
}
