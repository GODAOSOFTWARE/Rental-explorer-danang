//! Маршруты модуля Admin (`backend/src/modules/admin/routes.rs`).

use crate::app::AppState;
use crate::modules::admin::controllers;
use axum::routing::{get, post};
use axum::Router;

/// Регистрирует HTTP-маршруты модуля Admin под префиксом `/api`.
///
/// # Как работает
/// Связывает `/admin/{status,bootstrap,login,logout}` с тонкими хендлерами [`controllers`].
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
        .route("/admin/status", get(controllers::status))
        .route("/admin/bootstrap", post(controllers::bootstrap))
        .route("/admin/login", post(controllers::login))
        .route("/admin/logout", post(controllers::logout))
}
