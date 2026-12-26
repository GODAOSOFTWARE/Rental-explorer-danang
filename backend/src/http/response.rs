//! Защищённые JSON-ответы API (`backend/src/http/response.rs`).
//!
//! # Назначение
//! Гарантирует, что все ответы REST API отдаются с заголовками `Cache-Control: no-store`
//! и `X-Content-Type-Options: nosniff`, а при необходимости прикрепляют `Set-Cookie`.

use crate::http::error::ApiError;
use axum::http::{header, HeaderValue, StatusCode};
use axum::response::{IntoResponse, Response};
use axum::Json;
use serde::Serialize;

/// Формирует JSON-ответ с заданным HTTP-статусом и защитными заголовками.
///
/// # Как работает
/// Сериализует `payload` через `axum::Json`, выставляет статус `status` и добавляет
/// `Cache-Control: no-store` + `X-Content-Type-Options: nosniff`.
///
/// # Аргументы
/// - `status` — HTTP-статус ответа (`200 OK`, `201 Created` и т.д.);
/// - `payload` — сериализуемый DTO-ресурс (`*Resource`).
///
/// # Возвращает
/// Готовый [`Response`].
///
/// # Роль и связи
/// Используется всеми контроллерами модулей `health`, `engine`, `auth`, `admin`, `catalog`.
pub fn json_response<T: Serialize>(status: StatusCode, payload: T) -> Response {
    let mut response = (status, Json(payload)).into_response();
    let headers = response.headers_mut();
    headers.insert(header::CACHE_CONTROL, HeaderValue::from_static("no-store"));
    headers.insert(
        header::X_CONTENT_TYPE_OPTIONS,
        HeaderValue::from_static("nosniff"),
    );
    response
}

/// Формирует JSON-ответ и прикрепляет заголовок `Set-Cookie`.
///
/// # Как работает
/// Вызывает [`json_response`], безопасно валидирует строку cookie в [`HeaderValue`]
/// и вставляет её в заголовок `Set-Cookie`.
///
/// # Аргументы
/// - `status` — HTTP-статус ответа;
/// - `payload` — сериализуемый DTO-ресурс;
/// - `cookie_header` — строка `Set-Cookie`, собранная через [`crate::http::cookies::build_cookie`].
///
/// # Возвращает
/// `Result<Response, ApiError>` — ответ с cookie или `ApiError::Internal` при невалидном заголовке.
///
/// # Роль и связи
/// Используется в `modules/admin/controllers.rs` (`bootstrap`, `login`, `logout`) и `modules/auth/controllers.rs` (`logout`).
pub fn json_with_cookie<T: Serialize>(
    status: StatusCode,
    payload: T,
    cookie_header: String,
) -> Result<Response, ApiError> {
    let mut response = json_response(status, payload);
    let value = HeaderValue::from_str(&cookie_header)
        .map_err(|err| ApiError::Internal(format!("Invalid Set-Cookie header: {err}")))?;
    response.headers_mut().insert(header::SET_COOKIE, value);
    Ok(response)
}
