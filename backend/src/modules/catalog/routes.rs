//! Маршруты модуля Catalog (`backend/src/modules/catalog/routes.rs`).

use crate::app::AppState;
use crate::modules::catalog::controllers;
use axum::routing::get;
use axum::Router;

/// Регистрирует HTTP-маршруты модуля Catalog.
///
/// # Как работает
/// Связывает `GET /catalog/public` с [`controllers::list_public`].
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
    Router::new().route("/catalog/public", get(controllers::list_public))
}
