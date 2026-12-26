//! Маршруты модуля Auth (`backend/src/modules/auth/routes.rs`).
//!
//! Использует актуальный синтаксис параметров пути **Axum 0.8** (`/{provider}`).

use crate::app::AppState;
use crate::modules::auth::controllers;
use axum::routing::{delete, get, post};
use axum::Router;

/// Регистрирует все HTTP-маршруты модуля Auth под префиксом `/api`.
///
/// # Как работает
/// Связывает маршруты `/auth/*` с тонкими хендлерами [`controllers`] без бизнес-логики.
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
        .route("/auth/providers", get(controllers::providers))
        .route("/auth/me", get(controllers::me))
        .route("/auth/logout", post(controllers::logout))
        .route(
            "/auth/profile",
            get(controllers::get_profile).put(controllers::update_profile),
        )
        .route("/auth/linked", get(controllers::get_linked))
        .route(
            "/auth/linked/{provider}",
            delete(controllers::unlink_provider),
        )
        .route("/auth/url/{provider}", get(controllers::oauth_url))
        .route("/auth/telegram/start", post(controllers::telegram_start))
}
