//! Центральный диспетчер API-маршрутов (`backend/src/http/router.rs`).
//!
//! # Назначение
//! Собирает в единый `axum::Router<AppState>` таблицы маршрутов пяти доменных MVC-модулей:
//! `health`, `engine`, `auth`, `admin`, `catalog`, а для неизвестных путей `/api/*` возвращает `404 JSON`.

use crate::app::AppState;
use crate::http::error::ApiError;
use crate::modules::{admin, auth, catalog, engine, health};
use axum::http::Uri;
use axum::Router;

/// Собирает полный роутер всех `/api/*` маршрутов приложения.
///
/// # Как работает
/// Объединяет (`merge`) роутеры пяти модулей MVC и регистрирует fallback-обработчик
/// [`api_not_found`] для любых незарегистрированных путей под префиксом `/api`.
///
/// # Аргументы
/// Нет.
///
/// # Возвращает
/// Типизированный `axum::Router<AppState>`.
///
/// # Роль и связи
/// Подключается в [`crate::app::HavilandApp::build_router`]. Не содержит бизнес-логики.
pub fn build_api_router() -> Router<AppState> {
    let api = Router::new()
        .merge(health::routes::routes())
        .merge(engine::routes::routes())
        .merge(auth::routes::routes())
        .merge(admin::routes::routes())
        .merge(catalog::routes::routes())
        .fallback(api_not_found);

    Router::new().nest("/api", api)
}

/// Возвращает структурированный ответ `404 Not Found` для неизвестных маршрутов `/api/*`.
///
/// # Как работает
/// Принимает запрошенный [`Uri`] и возвращает [`ApiError::NotFound`] с указанием пути.
///
/// # Аргументы
/// - `uri` — запрошенный путь внутри `/api`.
///
/// # Возвращает
/// [`ApiError::NotFound`], сериализуемый в JSON `{"error": ..., "code": "NOT_FOUND"}`.
///
/// # Роль и связи
/// Fallback-хендлер внутри [`build_api_router`], предотвращающий отдачу HTML вместо JSON для несуществующих API-методов.
async fn api_not_found(uri: Uri) -> ApiError {
    ApiError::NotFound(format!("API route not found: /api{}", uri.path()))
}
