//! Тонкий контроллер модуля Catalog (`backend/src/modules/catalog/controllers.rs`).

use crate::app::AppState;
use crate::http::response::json_response;
use axum::extract::State;
use axum::http::StatusCode;
use axum::response::Response;

/// Обрабатывает `GET /api/catalog/public`.
///
/// # Как работает
/// Запрашивает список объектов в `state.catalog.list_public()` и отдаёт защищённый JSON `200 OK`.
///
/// # Аргументы
/// - `State(state)` — разделяемое состояние [`AppState`].
///
/// # Возвращает
/// HTTP-ответ [`Response`].
///
/// # Роль и связи
/// Подключён в [`super::routes::routes`].
pub async fn list_public(State(state): State<AppState>) -> Response {
    json_response(StatusCode::OK, state.catalog.list_public())
}
