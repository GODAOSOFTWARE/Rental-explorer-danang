//! Маршруты модуля Engine (`backend/src/modules/engine/routes.rs`).
//!
//! Регистрирует `GET /v1/engine/config`, `GET /v1/engine/biomes`, `GET /v1/engine/zones`.

use crate::app::AppState;
use crate::modules::engine::controllers;
use axum::routing::get;
use axum::Router;

/// Собирает таблицу HTTP-маршрутов модуля Engine.
///
/// # Как работает
/// Привязывает три GET-маршрута под `/v1/engine/*` к тонким хендлерам [`controllers`].
///
/// # Аргументы
/// Нет.
///
/// # Возвращает
/// `axum::Router<AppState>`.
///
/// # Роль и связи
/// Подключается в [`crate::http::router::build_api_router`].
pub fn routes() -> Router<AppState> {
    Router::new()
        .route("/v1/engine/config", get(controllers::config))
        .route("/v1/engine/biomes", get(controllers::biomes))
        .route("/v1/engine/zones", get(controllers::zones))
}
