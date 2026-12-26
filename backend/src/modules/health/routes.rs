//! Маршруты модуля Health (`backend/src/modules/health/routes.rs`).
//!
//! Привязывает `GET /health` и `GET /v1/health` (внутри префикса `/api`) к [`super::controllers::health_check`].

use crate::app::AppState;
use crate::modules::health::controllers;
use axum::routing::get;
use axum::Router;

/// Регистрирует HTTP-маршруты модуля Health.
///
/// # Как работает
/// Связывает `/health` и `/v1/health` с тонким контроллером [`controllers::health_check`].
///
/// # Аргументы
/// Нет.
///
/// # Возвращает
/// `axum::Router<AppState>` для подключения в [`crate::http::router::build_api_router`].
///
/// # Роль и связи
/// Вызывается из `src/http/router.rs`.
pub fn routes() -> Router<AppState> {
    Router::new()
        .route("/health", get(controllers::health_check))
        .route("/v1/health", get(controllers::health_check))
}
