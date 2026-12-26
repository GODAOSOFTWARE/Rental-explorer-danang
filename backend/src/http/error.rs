//! Единый обработчик ошибок HTTP API (`backend/src/http/error.rs`).
//!
//! # Назначение
//! Реализует канон Rust API Guidelines (`C-FAILURE`): вместо `unwrap()`/`panic!()` любой хендлер
//! возвращает `Result<T, ApiError>`, автоматически сериализуемый в предсказуемый JSON-ответ.

use axum::http::{header, HeaderValue, StatusCode};
use axum::response::{IntoResponse, Response};
use axum::Json;
use serde::Serialize;
use thiserror::Error;

/// Типизированный JSON-конверт ошибки API.
#[derive(Debug, Serialize)]
struct ErrorPayload {
    /// Человекочитаемое сообщение об ошибке (без раскрытия внутренних стеков/секретов).
    error: String,
    /// Машиночитаемый код ошибки.
    code: &'static str,
}

/// Перечисление всех бизнес- и системных ошибок HTTP-слоя.
#[derive(Debug, Error)]
pub enum ApiError {
    /// Ошибка валидации входного запроса (`400 Bad Request`).
    #[error("{0}")]
    BadRequest(String),
    /// Отсутствует или протухла сессия (`401 Unauthorized`).
    #[error("{0}")]
    Unauthorized(String),
    /// Запрошенный ресурс или маршрут не найден (`404 Not Found`).
    #[error("{0}")]
    NotFound(String),
    /// Конфликт состояния (например, повторный bootstrap администратора — `409 Conflict`).
    #[error("{0}")]
    Conflict(String),
    /// Превышен лимит попыток входа (`429 Too Many Requests`).
    #[error("{0}")]
    TooManyRequests(String),
    /// Внутренняя криптографическая или серверная ошибка (`500 Internal Server Error`).
    #[error("Внутренняя ошибка сервера")]
    Internal(String),
}

impl ApiError {
    /// Возвращает соответствующий HTTP-статус и машиночитаемый код для варианта [`ApiError`].
    ///
    /// # Как работает
    /// Сопоставляет каждый вариант перечисления с парой `(StatusCode, &'static str)`.
    ///
    /// # Аргументы
    /// - `&self` — экземпляр ошибки.
    ///
    /// # Возвращает
    /// Кортеж `(StatusCode, &'static str)`.
    ///
    /// # Роль и связи
    /// Используется внутри [`IntoResponse`] для формирования корректного HTTP-ответа.
    pub fn status_and_code(&self) -> (StatusCode, &'static str) {
        match self {
            Self::BadRequest(_) => (StatusCode::BAD_REQUEST, "BAD_REQUEST"),
            Self::Unauthorized(_) => (StatusCode::UNAUTHORIZED, "UNAUTHORIZED"),
            Self::NotFound(_) => (StatusCode::NOT_FOUND, "NOT_FOUND"),
            Self::Conflict(_) => (StatusCode::CONFLICT, "CONFLICT"),
            Self::TooManyRequests(_) => (StatusCode::TOO_MANY_REQUESTS, "TOO_MANY_REQUESTS"),
            Self::Internal(_) => (StatusCode::INTERNAL_SERVER_ERROR, "INTERNAL_ERROR"),
        }
    }
}

impl IntoResponse for ApiError {
    /// Преобразует [`ApiError`] в защищённый JSON-ответ с заголовком `Cache-Control: no-store`.
    ///
    /// # Как работает
    /// Логирует внутренние ошибки через `tracing::error`, скрывает технические детали в `500`,
    /// собирает JSON-тело и добавляет `Cache-Control: no-store` и `X-Content-Type-Options: nosniff`.
    ///
    /// # Аргументы
    /// - `self` — ошибка для сериализации.
    ///
    /// # Возвращает
    /// Готовый [`axum::response::Response`].
    ///
    /// # Роль и связи
    /// Используется Axum автоматически при возврате `Err(ApiError)` из любого контроллера.
    fn into_response(self) -> Response {
        if let Self::Internal(ref details) = self {
            tracing::error!(error = %details, "Внутренняя ошибка API");
        }

        let (status, code) = self.status_and_code();
        let message = match self {
            Self::Internal(_) => "Internal server error".to_string(),
            other => other.to_string(),
        };

        let mut response = (
            status,
            Json(ErrorPayload {
                error: message,
                code,
            }),
        )
            .into_response();

        let headers = response.headers_mut();
        headers.insert(header::CACHE_CONTROL, HeaderValue::from_static("no-store"));
        headers.insert(
            header::X_CONTENT_TYPE_OPTIONS,
            HeaderValue::from_static("nosniff"),
        );
        response
    }
}
