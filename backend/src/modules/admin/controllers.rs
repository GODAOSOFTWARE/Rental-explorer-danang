//! Тонкий контроллер модуля Admin (`backend/src/modules/admin/controllers.rs`).
//!
//! Обрабатывает `/api/admin/{status,bootstrap,login,logout}` с защитой от brute-force (`429`)
//! и выпуском `HttpOnly`-cookie `leam_admin_session`.

use crate::app::AppState;
use crate::config::env::ADMIN_COOKIE;
use crate::http::cookies::build_cookie;
use crate::http::error::ApiError;
use crate::http::response::{json_response, json_with_cookie};
use crate::modules::admin::requests::AdminAuthRequest;
use crate::modules::admin::resources::AdminStatusResource;
use axum::extract::State;
use axum::http::{HeaderMap, StatusCode};
use axum::response::Response;
use axum::Json;
use serde_json::json;

/// Извлекает IP клиента для rate-limiting из `X-Forwarded-For` / `X-Real-IP` с фоллбэком `"local"`.
///
/// # Как работает
/// Берёт первый адрес из `x-forwarded-for`, иначе `x-real-ip`, иначе `"local"`.
///
/// # Аргументы
/// - `headers` — карта заголовков входящего запроса.
///
/// # Возвращает
/// Строковый идентификатор IP-адреса.
///
/// # Роль и связи
/// Вызывается в [`login`] перед обращением к [`crate::security::rate_limit::AdminRateLimiter`].
fn extract_client_ip(headers: &HeaderMap) -> String {
    if let Some(xff) = headers
        .get("x-forwarded-for")
        .and_then(|v| v.to_str().ok())
        .and_then(|v| v.split(',').next())
        .map(str::trim)
        .filter(|s| !s.is_empty())
    {
        return xff.to_string();
    }
    if let Some(real_ip) = headers
        .get("x-real-ip")
        .and_then(|v| v.to_str().ok())
        .map(str::trim)
        .filter(|s| !s.is_empty())
    {
        return real_ip.to_string();
    }
    "local".to_string()
}

/// Обрабатывает `GET /api/admin/status` — отдаёт статус настройки и авторизации администратора.
///
/// # Как работает
/// Запрашивает `state.admin.is_configured()` и `state.admin.get_admin_login(&headers)`.
///
/// # Аргументы
/// - `State(state)` — разделяемое состояние [`AppState`];
/// - `headers` — заголовки HTTP-запроса.
///
/// # Возвращает
/// [`Response`] с DTO [`AdminStatusResource`].
///
/// # Роль и связи
/// Используется панелью `AdminConsolePage.vue`.
pub async fn status(State(state): State<AppState>, headers: HeaderMap) -> Response {
    let login = state.admin.get_admin_login(&headers);
    json_response(
        StatusCode::OK,
        AdminStatusResource {
            configured: state.admin.is_configured(),
            authenticated: login.is_some(),
            login,
        },
    )
}

/// Обрабатывает `POST /api/admin/bootstrap` — первичную инициализацию учётной записи администратора.
///
/// # Как работает
/// 1. Валидирует минимальную сложность логина/пароля через [`AdminAuthRequest::validate_bootstrap`].
/// 2. Создаёт Argon2id-хэш и сессию в `state.admin.bootstrap`.
/// 3. Выставляет `HttpOnly` cookie `leam_admin_session`.
///
/// # Аргументы
/// - `State(state)` — разделяемое состояние [`AppState`];
/// - `Json(req)` — входной запрос [`AdminAuthRequest`].
///
/// # Возвращает
/// `Result<Response, ApiError>` (`200 OK`, `400 Bad Request` или `409 Conflict`).
///
/// # Роль и связи
/// Проверяется тестом безопасности `SEC-4`.
pub async fn bootstrap(
    State(state): State<AppState>,
    Json(req): Json<AdminAuthRequest>,
) -> Result<Response, ApiError> {
    let (login, password) = req.validate_bootstrap()?;
    let sid = state.admin.bootstrap(login.clone(), password)?;
    let cookie = build_cookie(ADMIN_COOKIE, &sid, 86_400, state.config.is_prod);
    json_with_cookie(
        StatusCode::OK,
        json!({ "ok": true, "authenticated": true, "login": login }),
        cookie,
    )
}

/// Обрабатывает `POST /api/admin/login` — вход администратора с IP-защитой от перебора паролей.
///
/// # Как работает
/// 1. Проверяет IP-лимит (10 попыток / 15 мин) через `state.rate_limiter`; при превышении — `429`.
/// 2. Проверяет логин и пароль через `state.admin.authenticate` (Argon2id + `subtle`).
/// 3. При успехе выставляет `HttpOnly` cookie `leam_admin_session`.
///
/// # Аргументы
/// - `State(state)` — разделяемое состояние [`AppState`];
/// - `headers` — заголовки HTTP-запроса (для извлечения IP);
/// - `Json(req)` — входной запрос [`AdminAuthRequest`].
///
/// # Возвращает
/// `Result<Response, ApiError>` (`200 OK`, `401 Unauthorized` или `429 Too Many Requests`).
///
/// # Роль и связи
/// Проверяется тестом безопасности `SEC-4`.
pub async fn login(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(req): Json<AdminAuthRequest>,
) -> Result<Response, ApiError> {
    let ip = extract_client_ip(&headers);
    if !state.rate_limiter.check_and_increment(&ip) {
        return Err(ApiError::TooManyRequests(
            "Too many login attempts. Please try again later.".to_string(),
        ));
    }

    let login_trimmed = req.login.trim();
    let sid = state
        .admin
        .authenticate(login_trimmed, &req.password)
        .ok_or_else(|| ApiError::Unauthorized("Invalid admin credentials".to_string()))?;

    let cookie = build_cookie(ADMIN_COOKIE, &sid, 86_400, state.config.is_prod);
    json_with_cookie(
        StatusCode::OK,
        json!({ "ok": true, "authenticated": true, "login": login_trimmed }),
        cookie,
    )
}

/// Обрабатывает `POST /api/admin/logout` — завершает административную сессию и очищает cookie.
///
/// # Как работает
/// Удаляет сессию в `state.admin.logout` и отправляет `Set-Cookie: leam_admin_session=; Max-Age=0`.
///
/// # Аргументы
/// - `State(state)` — разделяемое состояние [`AppState`];
/// - `headers` — заголовки HTTP-запроса.
///
/// # Возвращает
/// `Result<Response, ApiError>` с `{"ok": true}` и очисткой cookie.
///
/// # Роль и связи
/// Подключён в [`super::routes::routes`].
pub async fn logout(
    State(state): State<AppState>,
    headers: HeaderMap,
) -> Result<Response, ApiError> {
    state.admin.logout(&headers);
    let clear = build_cookie(ADMIN_COOKIE, "", 0, state.config.is_prod);
    json_with_cookie(StatusCode::OK, json!({ "ok": true }), clear)
}
