//! Тонкий контроллер модуля Auth (`backend/src/modules/auth/controllers.rs`).
//!
//! Обрабатывает HTTP-маршруты `/api/auth/*`, проверяет сессию, валидирует вход через [`super::requests`]
//! и делегирует операции в [`super::services::AuthService`].

use crate::app::AppState;
use crate::config::env::SESSION_COOKIE;
use crate::http::cookies::build_cookie;
use crate::http::error::ApiError;
use crate::http::response::{json_response, json_with_cookie};
use crate::modules::auth::requests::validate_profile_update;
use axum::extract::{Path, State};
use axum::http::{HeaderMap, StatusCode};
use axum::response::Response;
use axum::Json;
use serde_json::{json, Value};

/// Обрабатывает `GET /api/auth/providers` — публичный список провайдеров входа без секретов.
///
/// # Как работает
/// Запрашивает `state.auth.get_providers()` и возвращает защищённый JSON `200 OK`.
///
/// # Аргументы
/// - `State(state)` — разделяемое состояние [`AppState`].
///
/// # Возвращает
/// [`Response`] с DTO [`super::resources::AuthProvidersResource`].
///
/// # Роль и связи
/// Вызывается фронтендом `frontend/stores/useAccountStore.ts`.
pub async fn providers(State(state): State<AppState>) -> Response {
    json_response(StatusCode::OK, state.auth.get_providers())
}

/// Обрабатывает `GET /api/auth/me` — возвращает текущего пользователя из cookie или `null`.
///
/// # Как работает
/// Проверяет HttpOnly cookie `leam_session` через `state.auth.get_session_user(&headers)`.
///
/// # Аргументы
/// - `State(state)` — разделяемое состояние [`AppState`];
/// - `headers` — заголовки HTTP-запроса.
///
/// # Возвращает
/// JSON `{"user": SessionUser | null}`.
///
/// # Роль и связи
/// Используется клиентским приложением для гидрации текущей сессии.
pub async fn me(State(state): State<AppState>, headers: HeaderMap) -> Response {
    let user = state.auth.get_session_user(&headers);
    json_response(StatusCode::OK, json!({ "user": user }))
}

/// Обрабатывает `POST /api/auth/logout` — уничтожает сессию и очищает cookie `leam_session`.
///
/// # Как работает
/// Удаляет сессию в сервисе и выставляет `Set-Cookie: leam_session=; Max-Age=0; HttpOnly`.
///
/// # Аргументы
/// - `State(state)` — разделяемое состояние [`AppState`];
/// - `headers` — заголовки HTTP-запроса.
///
/// # Возвращает
/// `Result<Response, ApiError>` с `{"ok": true}` и заголовком очистки cookie.
///
/// # Роль и связи
/// Вызывается кнопкой «Выйти» из `useAccountStore.ts`.
pub async fn logout(
    State(state): State<AppState>,
    headers: HeaderMap,
) -> Result<Response, ApiError> {
    state.auth.logout(&headers);
    let clear = build_cookie(SESSION_COOKIE, "", 0, state.config.is_prod);
    json_with_cookie(StatusCode::OK, json!({ "ok": true }), clear)
}

/// Обрабатывает `GET /api/auth/profile` — возвращает профиль авторизованного пользователя.
///
/// # Как работает
/// Требует активную сессию (`401 Unauthorized` без неё), после чего возвращает `state.auth.get_profile`.
///
/// # Аргументы
/// - `State(state)` — разделяемое состояние [`AppState`];
/// - `headers` — заголовки HTTP-запроса.
///
/// # Возвращает
/// `Result<Response, ApiError>` с JSON-профилем или `401`.
///
/// # Роль и связи
/// Защищённый приватный маршрут личного кабинета.
pub async fn get_profile(
    State(state): State<AppState>,
    headers: HeaderMap,
) -> Result<Response, ApiError> {
    let user = state
        .auth
        .get_session_user(&headers)
        .ok_or_else(|| ApiError::Unauthorized("Authentication required".to_string()))?;
    let profile = state.auth.get_profile(&user.uid);
    Ok(json_response(StatusCode::OK, json!({ "profile": profile })))
}

/// Обрабатывает `PUT /api/auth/profile` — обновляет разрешённые поля профиля пользователя.
///
/// # Как работает
/// 1. Проверяет активную сессию (`401 Unauthorized` без неё).
/// 2. Пропускает JSON-тело через [`validate_profile_update`] (защита от mass-assignment).
/// 3. Сохраняет патч через `state.auth.update_profile`.
///
/// # Аргументы
/// - `State(state)` — разделяемое состояние [`AppState`];
/// - `headers` — заголовки HTTP-запроса;
/// - `Json(body)` — сырой JSON-запрос.
///
/// # Возвращает
/// `Result<Response, ApiError>` с обновлённым профилем, `400` или `401`.
///
/// # Роль и связи
/// Проверяется тестами безопасности `SEC-1` и `SEC-3`.
pub async fn update_profile(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(body): Json<Value>,
) -> Result<Response, ApiError> {
    let user = state
        .auth
        .get_session_user(&headers)
        .ok_or_else(|| ApiError::Unauthorized("Authentication required".to_string()))?;
    let safe_patch = validate_profile_update(&body)?;
    let profile = state.auth.update_profile(&user.uid, safe_patch);
    Ok(json_response(StatusCode::OK, json!({ "profile": profile })))
}

/// Обрабатывает `GET /api/auth/linked` — список привязанных OAuth-провайдеров текущего пользователя.
///
/// # Как работает
/// Требует активную сессию (`401`), затем читает привязки из `state.auth.get_linked_providers`.
///
/// # Аргументы
/// - `State(state)` — разделяемое состояние [`AppState`];
/// - `headers` — заголовки HTTP-запроса.
///
/// # Возвращает
/// `Result<Response, ApiError>` со словарём привязок или `401`.
///
/// # Роль и связи
/// Используется страницей `AccountPage.vue`.
pub async fn get_linked(
    State(state): State<AppState>,
    headers: HeaderMap,
) -> Result<Response, ApiError> {
    let user = state
        .auth
        .get_session_user(&headers)
        .ok_or_else(|| ApiError::Unauthorized("Authentication required".to_string()))?;
    let linked = state.auth.get_linked_providers(&user.uid);
    Ok(json_response(StatusCode::OK, json!({ "linked": linked })))
}

/// Обрабатывает `DELETE /api/auth/linked/{provider}` — отвязывает указанный OAuth-провайдер.
///
/// # Как работает
/// Проверяет сессию (`401`), удаляет провайдер из словаря привязок пользователя и возвращает актуальный список.
///
/// # Аргументы
/// - `State(state)` — разделяемое состояние [`AppState`];
/// - `headers` — заголовки HTTP-запроса;
/// - `Path(provider)` — имя провайдера из пути Axum 0.8 (`/{provider}`).
///
/// # Возвращает
/// `Result<Response, ApiError>` с актуальными привязками или `401`.
///
/// # Роль и связи
/// Проверяется тестом безопасности `SEC-3`.
pub async fn unlink_provider(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(provider): Path<String>,
) -> Result<Response, ApiError> {
    let user = state
        .auth
        .get_session_user(&headers)
        .ok_or_else(|| ApiError::Unauthorized("Authentication required".to_string()))?;
    let linked = state.auth.unlink_provider(&user.uid, &provider);
    Ok(json_response(StatusCode::OK, json!({ "linked": linked })))
}

/// Обрабатывает `GET /api/auth/url/{provider}` — отдаёт URL внешней OAuth-авторизации.
///
/// # Как работает
/// Вызывает `state.auth.build_oauth_url(&provider)`; если провайдер не настроен в ENV — возвращает `400`.
///
/// # Аргументы
/// - `State(state)` — разделяемое состояние [`AppState`];
/// - `Path(provider)` — идентификатор провайдера (`yandex`, `facebook`).
///
/// # Возвращает
/// `Result<Response, ApiError>` с `{"url": "..."}` или `400 Bad Request`.
///
/// # Роль и связи
/// Вызывается из `useAccountStore.ts` при клике на кнопку OAuth-провайдера.
pub async fn oauth_url(
    State(state): State<AppState>,
    Path(provider): Path<String>,
) -> Result<Response, ApiError> {
    let url = state.auth.build_oauth_url(&provider).ok_or_else(|| {
        ApiError::BadRequest(format!("OAuth provider '{provider}' is not configured"))
    })?;
    Ok(json_response(StatusCode::OK, json!({ "url": url })))
}

/// Обрабатывает `POST /api/auth/telegram/start` — создаёт одноразовый Telegram Bot deep-link.
///
/// # Как работает
/// Вызывает `state.auth.start_telegram_login()`; если бот не настроен — возвращает `400 Bad Request`.
///
/// # Аргументы
/// - `State(state)` — разделяемое состояние [`AppState`].
///
/// # Возвращает
/// `Result<Response, ApiError>` с `{"token": "...", "deepLink": "..."}` или `400`.
///
/// # Роль и связи
/// Вызывается из `useAccountStore.ts` при входе через Telegram.
pub async fn telegram_start(State(state): State<AppState>) -> Result<Response, ApiError> {
    let payload = state
        .auth
        .start_telegram_login()
        .ok_or_else(|| ApiError::BadRequest("Telegram bot is not configured".to_string()))?;
    Ok(json_response(StatusCode::OK, payload))
}
