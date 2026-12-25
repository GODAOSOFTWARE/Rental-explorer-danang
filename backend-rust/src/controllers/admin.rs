//! Контроллер административной сессии (`scrypt` + HttpOnly cookie `leam_admin_session`).
//!
//! Поддерживает два режима хранения учётных данных:
//! - `env`: заданы `ADMIN_LOGIN` и `ADMIN_PASSWORD` в окружении.
//! - `claimed`: одноразовая первичная настройка через `POST /api/admin/bootstrap`.

use crate::models::AdminLoginRequest;
use crate::services::security::{
    build_cookie, check_origin, clear_cookie, ct_eq_str, now_secs, prune_sessions, random_hex,
    sha256_hex, ADMIN_COOKIE, ADMIN_TTL_SECS,
};
use crate::state::{AppState, ClaimedAdmin};
use axum::extract::State;
use axum::http::{HeaderMap, StatusCode};
use axum::response::{IntoResponse, Json};
use axum_extra::extract::cookie::CookieJar;
use scrypt::{
    password_hash::{PasswordHash, PasswordHasher, PasswordVerifier, SaltString},
    Scrypt,
};
use serde_json::json;

/// `GET /api/admin/status` — возвращает режим настройки (`env | claimed | unclaimed`) и статус сессии.
pub async fn status(State(state): State<AppState>, jar: CookieJar) -> impl IntoResponse {
    let guard = state.store.read().unwrap();
    let (mode, hint) =
        if state.config.admin_login.is_some() && state.config.admin_password.is_some() {
            ("env", None)
        } else if let Some(c) = &guard.claimed_admin {
            ("claimed", Some(c.login.clone()))
        } else {
            ("unclaimed", None)
        };
    let authenticated_login = jar
        .get(ADMIN_COOKIE)
        .and_then(|c| guard.admin_sessions.get(c.value()))
        .filter(|(_, exp)| *exp > now_secs())
        .map(|(login, _)| login.clone());

    Json(json!({
        "setupMode": mode,
        "configuredLoginHint": hint,
        "authenticated": authenticated_login.is_some(),
        "login": authenticated_login,
    }))
}

pub async fn bootstrap(
    State(state): State<AppState>,
    headers: HeaderMap,
    jar: CookieJar,
    Json(payload): Json<AdminLoginRequest>,
) -> impl IntoResponse {
    if !check_origin(&headers, &state.config.expected_origin) {
        return (
            StatusCode::FORBIDDEN,
            jar,
            Json(json!({ "error": "Forbidden origin" })),
        );
    }
    if state.config.admin_login.is_some() && state.config.admin_password.is_some() {
        return (
            StatusCode::CONFLICT,
            jar,
            Json(json!({ "error": "Администратор уже задан через ADMIN_LOGIN / ADMIN_PASSWORD." })),
        );
    }
    let login = payload.login.trim().to_string();
    let valid_login = login.len() >= 3
        && login.len() <= 64
        && login
            .chars()
            .all(|c| c.is_ascii_alphanumeric() || matches!(c, '.' | '_' | '-' | '@'));
    if !valid_login {
        return (
            StatusCode::BAD_REQUEST,
            jar,
            Json(json!({ "error": "Логин должен содержать 3–64 символа (латиница, цифры, . _ - @)." })),
        );
    }
    if payload.password.len() < 8 || payload.password.len() > 128 {
        return (
            StatusCode::BAD_REQUEST,
            jar,
            Json(json!({ "error": "Пароль должен содержать минимум 8 символов." })),
        );
    }

    let salt = SaltString::generate(&mut rand::thread_rng());
    let Ok(hash) = Scrypt.hash_password(payload.password.as_bytes(), &salt) else {
        return (
            StatusCode::INTERNAL_SERVER_ERROR,
            jar,
            Json(json!({ "error": "Ошибка хеширования пароля." })),
        );
    };

    let sid = random_hex(32);
    {
        let mut guard = state.store.write().unwrap();
        if guard.claimed_admin.is_some() {
            return (
                StatusCode::CONFLICT,
                jar,
                Json(json!({ "error": "Первичная настройка уже выполнена. Используйте вход." })),
            );
        }
        guard.claimed_admin = Some(ClaimedAdmin {
            login: login.clone(),
            password_hash_phc: hash.to_string(),
        });
        prune_sessions(&mut guard.admin_sessions);
        guard
            .admin_sessions
            .insert(sid.clone(), (login.clone(), now_secs() + ADMIN_TTL_SECS));
    }

    let jar = jar.add(build_cookie(ADMIN_COOKIE, sid, "/", ADMIN_TTL_SECS as i64));
    (
        StatusCode::OK,
        jar,
        Json(json!({ "authenticated": true, "login": login, "setupMode": "claimed" })),
    )
}

pub async fn login(
    State(state): State<AppState>,
    headers: HeaderMap,
    jar: CookieJar,
    Json(payload): Json<AdminLoginRequest>,
) -> impl IntoResponse {
    if !check_origin(&headers, &state.config.expected_origin) {
        return (
            StatusCode::FORBIDDEN,
            jar,
            Json(json!({ "error": "Forbidden origin" })),
        );
    }
    let login = payload.login.trim();
    let valid = if let (Some(env_login), Some(env_pass)) =
        (&state.config.admin_login, &state.config.admin_password)
    {
        ct_eq_str(login, env_login)
            && ct_eq_str(&sha256_hex(&payload.password), &sha256_hex(env_pass))
    } else {
        let claimed_opt = state.store.read().unwrap().claimed_admin.clone();
        let Some(claimed) = claimed_opt else {
            return (
                StatusCode::CONFLICT,
                jar,
                Json(json!({
                    "error": "Сначала задайте первичный логин и пароль администратора.",
                    "needsBootstrap": true
                })),
            );
        };
        if let Ok(parsed) = PasswordHash::new(&claimed.password_hash_phc) {
            ct_eq_str(login, &claimed.login)
                && Scrypt
                    .verify_password(payload.password.as_bytes(), &parsed)
                    .is_ok()
        } else {
            false
        }
    };

    if !valid {
        return (
            StatusCode::UNAUTHORIZED,
            jar,
            Json(json!({ "error": "Неверный логин или пароль администратора." })),
        );
    }

    let sid = random_hex(32);
    {
        let mut guard = state.store.write().unwrap();
        prune_sessions(&mut guard.admin_sessions);
        guard
            .admin_sessions
            .insert(sid.clone(), (login.to_string(), now_secs() + ADMIN_TTL_SECS));
    }
    let jar = jar.add(build_cookie(ADMIN_COOKIE, sid, "/", ADMIN_TTL_SECS as i64));
    (
        StatusCode::OK,
        jar,
        Json(json!({ "authenticated": true, "login": login })),
    )
}

pub async fn logout(
    State(state): State<AppState>,
    headers: HeaderMap,
    jar: CookieJar,
) -> impl IntoResponse {
    if !check_origin(&headers, &state.config.expected_origin) {
        return (
            StatusCode::FORBIDDEN,
            jar,
            Json(json!({ "error": "Forbidden origin" })),
        );
    }
    if let Some(c) = jar.get(ADMIN_COOKIE) {
        state.store.write().unwrap().admin_sessions.remove(c.value());
    }
    let jar = jar.remove(clear_cookie(ADMIN_COOKIE, "/"));
    (StatusCode::OK, jar, Json(json!({ "ok": true })))
}
