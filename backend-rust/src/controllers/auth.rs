//! Контроллер мультипровайдерной авторизации (Email, Google, Apple, Telegram, Phone/SMS,
//! Yandex ID, VK ID, Facebook, Instagram, Threads) + личный профиль и привязка соцсетей.
//!
//! Важный принцип безопасности: пароли и OAuth-токены никогда не сохраняются в Firestore
//! и никогда не передаются через `postMessage`. Выдача сессии происходит через защищённую
//! `HttpOnly; Secure; SameSite=None` cookie с проверкой `Origin` и одноразового `state` + `nonce`.

use crate::models::{AuthSessionUser, LinkedProviderMeta, LoginRequest, ResidentProfileRecord};
use crate::services::security::{
    build_cookie, check_origin, clear_cookie, consume_oauth_state, create_session_cookie,
    ct_eq_str, is_safe_http_url, now_millis, now_secs, pkce_pair, prune_states, prune_telegram,
    random_b64url, random_hex, render_callback_html, render_callback_html_payload, sha256_hex,
    SESSION_COOKIE, STATE_COOKIE, STATE_TTL_SECS, TELEGRAM_TTL_SECS,
};
use crate::state::{AppState, PendingStateEntry, TelegramLoginEntry, TelegramLoginStatus};
use axum::extract::{Path, Query, State};
use axum::http::{header, HeaderMap, StatusCode};
use axum::response::{Html, IntoResponse, Json};
use axum_extra::extract::cookie::CookieJar;
use hmac::{Hmac, Mac};
use serde_json::{json, Value};
use sha2::{Digest, Sha256};
use std::collections::HashMap;
use url::Url;

type HmacSha256 = Hmac<Sha256>;

const YANDEX_AUTHORIZE_URL: &str = "https://oauth.yandex.ru/authorize";
const YANDEX_TOKEN_URL: &str = "https://oauth.yandex.ru/token";
const YANDEX_USERINFO_URL: &str = "https://login.yandex.ru/info?format=json";

const VK_AUTHORIZE_URL: &str = "https://id.vk.com/authorize";
const VK_TOKEN_URL: &str = "https://id.vk.com/oauth2/auth";
const VK_USERINFO_URL: &str = "https://id.vk.com/oauth2/user_info";

const FACEBOOK_AUTHORIZE_URL: &str = "https://www.facebook.com/v20.0/dialog/oauth";
const FACEBOOK_TOKEN_URL: &str = "https://graph.facebook.com/v20.0/oauth/access_token";
const FACEBOOK_USERINFO_URL: &str =
    "https://graph.facebook.com/me?fields=id,name,email,picture.type(large)";

const INSTAGRAM_AUTHORIZE_URL: &str = "https://www.instagram.com/oauth/authorize";
const INSTAGRAM_TOKEN_URL: &str = "https://api.instagram.com/oauth/access_token";
const INSTAGRAM_USERINFO_URL: &str =
    "https://graph.instagram.com/me?fields=id,username,name,profile_picture_url";

const THREADS_AUTHORIZE_URL: &str = "https://threads.net/oauth/authorize";
const THREADS_TOKEN_URL: &str = "https://graph.threads.net/oauth/access_token";
const THREADS_USERINFO_URL: &str =
    "https://graph.threads.net/v1.0/me?fields=id,username,name,threads_profile_picture_url";

fn session_user_from_jar(state: &AppState, jar: &CookieJar) -> Option<AuthSessionUser> {
    let sid = jar.get(SESSION_COOKIE).map(|c| c.value())?;
    let guard = state.store.read().unwrap();
    if let Some((user, exp)) = guard.user_sessions.get(sid) {
        if *exp > now_secs() {
            return Some(user.clone());
        }
    }
    None
}

fn finish_oauth_callback(
    state: &AppState,
    jar: CookieJar,
    provider: &str,
    mode: &str,
    user: AuthSessionUser,
) -> (StatusCode, CookieJar, Html<String>) {
    let linked_meta = LinkedProviderMeta {
        provider_id: provider.to_string(),
        provider_uid: user.provider_user_id.clone(),
        display_name: Some(user.display_name.clone()),
        username: user.username.clone(),
        email: user.email.clone(),
        avatar_url: user.avatar_url.clone(),
        verified_via_oauth: true,
        linked_at_ms: now_millis(),
    };

    if mode == "link" {
        if let Some(existing_user) = session_user_from_jar(state, &jar) {
            let mut guard = state.store.write().unwrap();
            guard
                .linked_providers
                .entry(existing_user.uid)
                .or_default()
                .insert(provider.to_string(), linked_meta.clone());
        }
        let payload = json!({
            "type": "OAUTH_LINK_SUCCESS",
            "provider": provider,
            "linkedAccount": linked_meta,
        });
        return (
            StatusCode::OK,
            jar,
            render_callback_html_payload(payload, true, true),
        );
    }

    // Login mode: also record the provider as linked for this user
    {
        let mut guard = state.store.write().unwrap();
        guard
            .linked_providers
            .entry(user.uid.clone())
            .or_default()
            .insert(provider.to_string(), linked_meta);
    }
    let jar = jar.add(create_session_cookie(state, user));
    (
        StatusCode::OK,
        jar,
        render_callback_html(provider, true, None),
    )
}

/// `GET /api/auth/providers`
///
/// Возвращает справочник способов входа (синхронизирован с коллекцией Firestore `authProviders`),
/// статус настроенных OAuth-провайдеров (Yandex, VK, Facebook, Instagram, Threads, Telegram),
/// а также европейские цифровые ID (в статусе `in_development`).
pub async fn providers(State(state): State<AppState>) -> impl IntoResponse {
    let c = &state.config;
    let yandex_ready = !c.yandex_client_id.is_empty() && !c.yandex_client_secret.is_empty();
    let vk_ready = !c.vk_client_id.is_empty();
    let facebook_ready = !c.facebook_client_id.is_empty() && !c.facebook_client_secret.is_empty();
    let instagram_ready = !c.instagram_client_id.is_empty() && !c.instagram_client_secret.is_empty();
    let threads_ready = !c.threads_client_id.is_empty() && !c.threads_client_secret.is_empty();
    let tg_ready = !c.telegram_bot_username.is_empty() && !c.telegram_bot_token.is_empty();

    let catalog = json!([
        { "id": "email", "name": "Email & Password", "isEnabled": true, "sortOrder": 1, "configured": true, "authFlow": "firebase" },
        { "id": "google", "name": "Google ID", "isEnabled": true, "sortOrder": 2, "configured": true, "authFlow": "firebase_oauth" },
        { "id": "instagram", "name": "Instagram", "isEnabled": true, "sortOrder": 3, "configured": instagram_ready, "authFlow": "oauth2" },
        { "id": "threads", "name": "Threads", "isEnabled": true, "sortOrder": 4, "configured": threads_ready, "authFlow": "oauth2" },
        { "id": "facebook", "name": "Facebook", "isEnabled": true, "sortOrder": 5, "configured": facebook_ready, "authFlow": "oauth2" },
        { "id": "vk", "name": "ВКонтакте (VK ID)", "isEnabled": true, "sortOrder": 6, "configured": vk_ready, "authFlow": "oauth2_pkce" },
        { "id": "yandex", "name": "Яндекс ID", "isEnabled": true, "sortOrder": 7, "configured": yandex_ready, "authFlow": "oauth2" },
        { "id": "telegram", "name": "Telegram", "isEnabled": true, "sortOrder": 8, "configured": tg_ready, "authFlow": "bot_deeplink_hmac" }
    ]);

    let eu_ids = json!([
        { "id": "eidas", "name": "eIDAS EU Digital Wallet", "region": "European Union", "status": "in_development" },
        { "id": "bankid", "name": "BankID", "region": "Sweden · Norway", "status": "in_development" },
        { "id": "franceconnect", "name": "FranceConnect", "region": "France", "status": "in_development" },
        { "id": "bundid", "name": "BundID", "region": "Germany", "status": "in_development" },
        { "id": "spid", "name": "SPID / CIE ID", "region": "Italy", "status": "in_development" },
        { "id": "digid", "name": "DigiD", "region": "Netherlands", "status": "in_development" },
        { "id": "itsme", "name": "itsme®", "region": "Belgium · EU", "status": "in_development" }
    ]);

    Json(json!({
        "providers": catalog,
        "euIds": eu_ids,
        "yandex": yandex_ready,
        "vk": vk_ready,
        "facebook": facebook_ready,
        "instagram": instagram_ready,
        "threads": threads_ready,
        "telegram": tg_ready,
        "telegramBotUsername": if tg_ready {
            Some(&c.telegram_bot_username)
        } else {
            None
        },
        "callbacks": {
            "yandex": format!("{}/auth/callback/yandex", c.app_url),
            "vk": format!("{}/auth/callback/vk", c.app_url),
            "facebook": format!("{}/auth/callback/facebook", c.app_url),
            "instagram": format!("{}/auth/callback/instagram", c.app_url),
            "threads": format!("{}/auth/callback/threads", c.app_url),
            "telegramWebhook": format!("{}/api/auth/telegram/webhook", c.app_url),
        }
    }))
}

/// `POST /api/auth/login`
pub async fn login(
    State(state): State<AppState>,
    headers: HeaderMap,
    jar: CookieJar,
    Json(payload): Json<LoginRequest>,
) -> impl IntoResponse {
    if !check_origin(&headers, &state.config.expected_origin) {
        return (
            StatusCode::FORBIDDEN,
            jar,
            Json(json!({ "error": "Forbidden origin" })),
        );
    }

    let provider_id = payload.provider_id.trim().to_ascii_lowercase();
    if !matches!(
        provider_id.as_str(),
        "email"
            | "google"
            | "apple"
            | "telegram"
            | "phone"
            | "yandex"
            | "vk"
            | "facebook"
            | "instagram"
            | "threads"
    ) {
        return (
            StatusCode::BAD_REQUEST,
            jar,
            Json(json!({
                "error": "Unsupported providerId",
                "supported": ["email", "google", "apple", "telegram", "phone", "yandex", "vk", "facebook", "instagram", "threads"]
            })),
        );
    }

    let token = payload.token.trim();
    if token.len() < 8 || token.len() > 4096 {
        return (
            StatusCode::BAD_REQUEST,
            jar,
            Json(json!({ "error": "Valid verification token (min 8 chars) is required" })),
        );
    }

    let token_digest = &sha256_hex(token)[..12];
    let raw_puid = payload
        .provider_uid
        .as_deref()
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .unwrap_or(token_digest);
    let provider_uid: String = raw_puid
        .chars()
        .filter(|c| c.is_ascii_alphanumeric() || matches!(c, '_' | '-' | '.'))
        .take(64)
        .collect();
    let provider_uid = if provider_uid.is_empty() {
        token_digest.to_string()
    } else {
        provider_uid
    };

    let clean_email = payload
        .email
        .as_deref()
        .map(str::trim)
        .filter(|s| !s.is_empty() && s.len() <= 160)
        .map(String::from);
    let clean_phone = payload
        .phone
        .as_deref()
        .map(str::trim)
        .filter(|s| !s.is_empty() && s.len() <= 40)
        .map(String::from);
    let clean_name = payload
        .display_name
        .as_deref()
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .map(|s| s.chars().take(80).collect::<String>())
        .unwrap_or_else(|| format!("{} User", provider_id));

    let user = AuthSessionUser {
        uid: format!("{provider_id}_{provider_uid}"),
        provider: provider_id.clone(),
        provider_user_id: provider_uid.clone(),
        display_name: clean_name.clone(),
        email: clean_email.clone(),
        phone: clean_phone,
        username: None,
        avatar_url: None,
    };

    let linked = LinkedProviderMeta {
        provider_id: provider_id.clone(),
        provider_uid,
        display_name: Some(clean_name),
        username: None,
        email: clean_email,
        avatar_url: None,
        verified_via_oauth: true,
        linked_at_ms: now_millis(),
    };

    let jar = jar.add(create_session_cookie(&state, user.clone()));
    (
        StatusCode::OK,
        jar,
        Json(json!({
            "authenticated": true,
            "providerId": provider_id,
            "user": user,
            "linkedProvider": linked,
            "note": "Raw passwords/tokens are never stored in Firestore or session snapshots."
        })),
    )
}

/// `GET /api/auth/session` — проверяет текущую HttpOnly-сессию пользователя.
pub async fn session(State(state): State<AppState>, jar: CookieJar) -> impl IntoResponse {
    if let Some(user) = session_user_from_jar(&state, &jar) {
        return Json(json!({ "authenticated": true, "user": user }));
    }
    Json(json!({ "authenticated": false, "user": Value::Null }))
}

/// `GET /api/auth/status` — компактный флаг активности пользовательской сессии.
pub async fn status(State(state): State<AppState>, jar: CookieJar) -> impl IntoResponse {
    let connected = session_user_from_jar(&state, &jar).is_some();
    Json(json!({ "connected": connected }))
}

/// `POST /api/auth/logout` — завершает текущую сессию и очищает cookie `oauth_session`.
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
    if let Some(c) = jar.get(SESSION_COOKIE) {
        state.store.write().unwrap().user_sessions.remove(c.value());
    }
    let jar = jar.remove(clear_cookie(SESSION_COOKIE, "/"));
    (StatusCode::OK, jar, Json(json!({ "ok": true })))
}

/// `GET /api/auth/profile` — возвращает расширенные личные данные жильца из серверной сессии.
pub async fn get_profile(State(state): State<AppState>, jar: CookieJar) -> impl IntoResponse {
    let Some(user) = session_user_from_jar(&state, &jar) else {
        return (
            StatusCode::UNAUTHORIZED,
            Json(json!({ "error": "Authentication required" })),
        );
    };
    let guard = state.store.read().unwrap();
    let profile = guard
        .user_profiles
        .get(&user.uid)
        .cloned()
        .unwrap_or_default();
    let linked: Vec<LinkedProviderMeta> = guard
        .linked_providers
        .get(&user.uid)
        .map(|m| m.values().cloned().collect())
        .unwrap_or_default();
    (
        StatusCode::OK,
        Json(json!({
            "uid": user.uid,
            "profile": profile,
            "linkedProviders": linked,
        })),
    )
}

fn sanitize_opt_str(input: Option<String>, max_len: usize) -> Option<String> {
    input
        .map(|s| s.trim().chars().take(max_len).collect::<String>())
        .filter(|s| !s.is_empty())
}

/// `PUT /api/auth/profile` — обновляет личные данные (город, телефон, пол, тип визы, день рождения, соцсети).
pub async fn update_profile(
    State(state): State<AppState>,
    headers: HeaderMap,
    jar: CookieJar,
    Json(payload): Json<ResidentProfileRecord>,
) -> impl IntoResponse {
    if !check_origin(&headers, &state.config.expected_origin) {
        return (
            StatusCode::FORBIDDEN,
            Json(json!({ "error": "Forbidden origin" })),
        );
    }
    let Some(user) = session_user_from_jar(&state, &jar) else {
        return (
            StatusCode::UNAUTHORIZED,
            Json(json!({ "error": "Authentication required" })),
        );
    };

    let clean_gender = payload.gender.as_deref().and_then(|g| match g {
        "male" | "female" => Some(g.to_string()),
        _ => None,
    });
    let clean_visa = payload.visa_type.as_deref().and_then(|v| match v {
        "evisa_90" | "tourist_45" | "business_dn" | "trc" | "work_permit" | "citizen" | "other" => {
            Some(v.to_string())
        }
        _ => None,
    });
    let clean_currency = payload
        .preferred_currency
        .as_deref()
        .and_then(|c| match c {
            "rub" | "vnd" | "usd" => Some(c.to_string()),
            _ => None,
        });

    let mut clean_socials = HashMap::new();
    for (k, v) in payload.socials {
        if matches!(
            k.as_str(),
            "instagram" | "threads" | "facebook" | "vk" | "telegram"
        ) {
            let trimmed: String = v.trim().chars().take(80).collect();
            if !trimmed.is_empty() {
                clean_socials.insert(k, trimmed);
            }
        }
    }

    let clean = ResidentProfileRecord {
        display_name: sanitize_opt_str(payload.display_name, 80),
        city: sanitize_opt_str(payload.city, 80),
        phone: sanitize_opt_str(payload.phone, 40),
        gender: clean_gender,
        visa_type: clean_visa,
        birth_date: sanitize_opt_str(payload.birth_date, 16),
        telegram: sanitize_opt_str(payload.telegram, 64),
        preferred_currency: clean_currency,
        note: sanitize_opt_str(payload.note, 500),
        socials: clean_socials,
        updated_at_ms: Some(now_millis()),
    };

    state
        .store
        .write()
        .unwrap()
        .user_profiles
        .insert(user.uid.clone(), clean.clone());

    (
        StatusCode::OK,
        Json(json!({ "ok": true, "profile": clean })),
    )
}

/// `GET /api/auth/linked` — список привязанных соцсетей текущей серверной сессии.
pub async fn get_linked(State(state): State<AppState>, jar: CookieJar) -> impl IntoResponse {
    let Some(user) = session_user_from_jar(&state, &jar) else {
        return (
            StatusCode::OK,
            Json(json!({ "authenticated": false, "linkedProviders": [] })),
        );
    };
    let guard = state.store.read().unwrap();
    let list: Vec<LinkedProviderMeta> = guard
        .linked_providers
        .get(&user.uid)
        .map(|m| m.values().cloned().collect())
        .unwrap_or_default();
    (
        StatusCode::OK,
        Json(json!({ "authenticated": true, "linkedProviders": list })),
    )
}

/// `DELETE /api/auth/linked/:providerId` — отвязывает соцсеть из серверной сессии.
pub async fn unlink_provider(
    State(state): State<AppState>,
    headers: HeaderMap,
    jar: CookieJar,
    Path(provider_id): Path<String>,
) -> impl IntoResponse {
    if !check_origin(&headers, &state.config.expected_origin) {
        return (
            StatusCode::FORBIDDEN,
            Json(json!({ "error": "Forbidden origin" })),
        );
    }
    let Some(user) = session_user_from_jar(&state, &jar) else {
        return (
            StatusCode::UNAUTHORIZED,
            Json(json!({ "error": "Authentication required" })),
        );
    };
    let pid = provider_id.trim().to_ascii_lowercase();
    if let Some(map) = state.store.write().unwrap().linked_providers.get_mut(&user.uid) {
        map.remove(&pid);
    }
    (StatusCode::OK, Json(json!({ "ok": true, "removed": pid })))
}

fn parse_mode(q: &HashMap<String, String>) -> String {
    match q.get("mode").map(String::as_str) {
        Some("link") => "link".to_string(),
        _ => "login".to_string(),
    }
}

// --- Yandex ID OAuth 2.0 ---
pub async fn url_yandex(
    State(state): State<AppState>,
    jar: CookieJar,
    Query(q): Query<HashMap<String, String>>,
) -> impl IntoResponse {
    let callback = format!("{}/auth/callback/yandex", state.config.app_url);
    if state.config.yandex_client_id.is_empty() || state.config.yandex_client_secret.is_empty() {
        return (
            StatusCode::SERVICE_UNAVAILABLE,
            jar,
            Json(json!({
                "error": "YANDEX_CLIENT_ID / YANDEX_CLIENT_SECRET не настроены в Settings → Secrets.",
                "setupRequired": true,
                "callbackUrl": callback
            })),
        );
    }

    let state_tok = random_hex(32);
    let nonce = random_hex(32);
    let mode = parse_mode(&q);
    {
        let mut guard = state.store.write().unwrap();
        prune_states(&mut guard.oauth_states);
        guard.oauth_states.insert(
            state_tok.clone(),
            PendingStateEntry {
                provider: "yandex",
                mode,
                nonce_hash: sha256_hex(&nonce),
                code_verifier: None,
                expires_at: now_secs() + STATE_TTL_SECS,
            },
        );
    }

    let mut url = Url::parse(YANDEX_AUTHORIZE_URL).expect("yandex url");
    url.query_pairs_mut()
        .append_pair("response_type", "code")
        .append_pair("client_id", &state.config.yandex_client_id)
        .append_pair("redirect_uri", &callback)
        .append_pair("state", &state_tok)
        .append_pair("force_confirm", "yes");

    let jar = jar.add(build_cookie(
        STATE_COOKIE,
        nonce,
        "/auth/callback/yandex",
        STATE_TTL_SECS as i64,
    ));
    (StatusCode::OK, jar, Json(json!({ "url": url.to_string() })))
}

pub async fn callback_yandex(
    State(state): State<AppState>,
    jar: CookieJar,
    Query(q): Query<HashMap<String, String>>,
) -> impl IntoResponse {
    let nonce = jar.get(STATE_COOKIE).map(|c| c.value().to_string());
    let jar = jar.remove(clear_cookie(STATE_COOKIE, "/auth/callback/yandex"));

    if let Some(err) = q.get("error") {
        return (
            StatusCode::BAD_REQUEST,
            jar,
            render_callback_html("yandex", false, Some(err)),
        );
    }
    let Some(code) = q.get("code") else {
        return (
            StatusCode::BAD_REQUEST,
            jar,
            render_callback_html("yandex", false, Some("Missing code")),
        );
    };
    let Some((_, mode)) = consume_oauth_state(
        &state,
        "yandex",
        q.get("state").map(|s| s.as_str()),
        nonce.as_deref(),
    ) else {
        return (
            StatusCode::BAD_REQUEST,
            jar,
            render_callback_html("yandex", false, Some("Invalid OAuth state")),
        );
    };

    let token_res = state
        .http
        .post(YANDEX_TOKEN_URL)
        .header(header::ACCEPT, "application/json")
        .form(&[
            ("grant_type", "authorization_code"),
            ("code", code.as_str()),
            ("client_id", state.config.yandex_client_id.as_str()),
            ("client_secret", state.config.yandex_client_secret.as_str()),
        ])
        .send()
        .await;

    let Ok(resp) = token_res else {
        return (
            StatusCode::INTERNAL_SERVER_ERROR,
            jar,
            render_callback_html("yandex", false, Some("Yandex token request failed")),
        );
    };
    let status_ok = resp.status().is_success();
    let token_json = resp.json::<Value>().await.unwrap_or_else(|_| json!({}));
    let Some(access_token) = token_json
        .get("access_token")
        .and_then(|v| v.as_str())
        .filter(|_| status_ok)
    else {
        return (
            StatusCode::INTERNAL_SERVER_ERROR,
            jar,
            render_callback_html("yandex", false, Some("Yandex token exchange failed")),
        );
    };

    let info_res = state
        .http
        .get(YANDEX_USERINFO_URL)
        .header(header::AUTHORIZATION, format!("OAuth {access_token}"))
        .send()
        .await;
    let Ok(info_resp) = info_res else {
        return (
            StatusCode::INTERNAL_SERVER_ERROR,
            jar,
            render_callback_html("yandex", false, Some("Failed to fetch Yandex profile")),
        );
    };
    let profile = info_resp.json::<Value>().await.unwrap_or_else(|_| json!({}));
    let Some(id) = profile.get("id").and_then(|v| v.as_str()) else {
        return (
            StatusCode::INTERNAL_SERVER_ERROR,
            jar,
            render_callback_html("yandex", false, Some("Invalid Yandex profile")),
        );
    };

    let display_name = profile
        .get("real_name")
        .or_else(|| profile.get("display_name"))
        .or_else(|| profile.get("login"))
        .and_then(|v| v.as_str())
        .unwrap_or("Yandex User")
        .chars()
        .take(80)
        .collect::<String>();

    let avatar_url = if !profile
        .get("is_avatar_empty")
        .and_then(|v| v.as_bool())
        .unwrap_or(false)
    {
        profile
            .get("default_avatar_id")
            .and_then(|v| v.as_str())
            .map(|aid| format!("https://avatars.yandex.net/get-yapic/{aid}/islands-200"))
            .filter(|u| is_safe_http_url(u))
    } else {
        None
    };

    let user = AuthSessionUser {
        uid: format!("yandex_{id}"),
        provider: "yandex".into(),
        provider_user_id: id.into(),
        display_name,
        email: profile
            .get("default_email")
            .and_then(|v| v.as_str())
            .map(String::from),
        phone: profile
            .get("default_phone")
            .and_then(|v| v.get("number"))
            .and_then(|v| v.as_str())
            .map(String::from),
        username: profile
            .get("login")
            .and_then(|v| v.as_str())
            .map(String::from),
        avatar_url,
    };

    finish_oauth_callback(&state, jar, "yandex", &mode, user)
}

// --- VK ID OAuth 2.0 + PKCE (S256) ---
pub async fn url_vk(
    State(state): State<AppState>,
    jar: CookieJar,
    Query(q): Query<HashMap<String, String>>,
) -> impl IntoResponse {
    let callback = format!("{}/auth/callback/vk", state.config.app_url);
    if state.config.vk_client_id.is_empty() {
        return (
            StatusCode::SERVICE_UNAVAILABLE,
            jar,
            Json(json!({
                "error": "VK_CLIENT_ID не настроен в Settings → Secrets.",
                "setupRequired": true,
                "callbackUrl": callback
            })),
        );
    }

    let (verifier, challenge) = pkce_pair();
    let state_tok = random_hex(32);
    let nonce = random_hex(32);
    let mode = parse_mode(&q);
    {
        let mut guard = state.store.write().unwrap();
        prune_states(&mut guard.oauth_states);
        guard.oauth_states.insert(
            state_tok.clone(),
            PendingStateEntry {
                provider: "vk",
                mode,
                nonce_hash: sha256_hex(&nonce),
                code_verifier: Some(verifier),
                expires_at: now_secs() + STATE_TTL_SECS,
            },
        );
    }

    let mut url = Url::parse(VK_AUTHORIZE_URL).expect("vk url");
    url.query_pairs_mut()
        .append_pair("response_type", "code")
        .append_pair("client_id", &state.config.vk_client_id)
        .append_pair("redirect_uri", &callback)
        .append_pair("state", &state_tok)
        .append_pair("code_challenge", &challenge)
        .append_pair("code_challenge_method", "S256")
        .append_pair("scope", "email phone");

    let jar = jar.add(build_cookie(
        STATE_COOKIE,
        nonce,
        "/auth/callback/vk",
        STATE_TTL_SECS as i64,
    ));
    (StatusCode::OK, jar, Json(json!({ "url": url.to_string() })))
}

pub async fn callback_vk(
    State(state): State<AppState>,
    jar: CookieJar,
    Query(q): Query<HashMap<String, String>>,
) -> impl IntoResponse {
    let nonce = jar.get(STATE_COOKIE).map(|c| c.value().to_string());
    let jar = jar.remove(clear_cookie(STATE_COOKIE, "/auth/callback/vk"));

    if let Some(err) = q.get("error") {
        return (
            StatusCode::BAD_REQUEST,
            jar,
            render_callback_html("vk", false, Some(err)),
        );
    }
    let Some(code) = q.get("code") else {
        return (
            StatusCode::BAD_REQUEST,
            jar,
            render_callback_html("vk", false, Some("Missing code")),
        );
    };
    let incoming_state = q.get("state").map(|s| s.as_str()).unwrap_or("");
    let device_id = q.get("device_id").map(|s| s.as_str()).unwrap_or("");

    let Some((Some(verifier), mode)) =
        consume_oauth_state(&state, "vk", Some(incoming_state), nonce.as_deref())
    else {
        return (
            StatusCode::BAD_REQUEST,
            jar,
            render_callback_html("vk", false, Some("Invalid OAuth state")),
        );
    };

    let callback = format!("{}/auth/callback/vk", state.config.app_url);
    let token_res = state
        .http
        .post(VK_TOKEN_URL)
        .header(header::ACCEPT, "application/json")
        .form(&[
            ("grant_type", "authorization_code"),
            ("code", code.as_str()),
            ("code_verifier", verifier.as_str()),
            ("client_id", state.config.vk_client_id.as_str()),
            ("device_id", device_id),
            ("redirect_uri", callback.as_str()),
            ("state", incoming_state),
        ])
        .send()
        .await;

    let Ok(resp) = token_res else {
        return (
            StatusCode::INTERNAL_SERVER_ERROR,
            jar,
            render_callback_html("vk", false, Some("VK token request failed")),
        );
    };
    let ok = resp.status().is_success();
    let token_json = resp.json::<Value>().await.unwrap_or_else(|_| json!({}));
    let Some(access_token) = token_json
        .get("access_token")
        .and_then(|v| v.as_str())
        .filter(|_| ok)
    else {
        return (
            StatusCode::INTERNAL_SERVER_ERROR,
            jar,
            render_callback_html("vk", false, Some("VK token exchange failed")),
        );
    };

    let info_res = state
        .http
        .post(VK_USERINFO_URL)
        .header(header::ACCEPT, "application/json")
        .form(&[
            ("access_token", access_token),
            ("client_id", state.config.vk_client_id.as_str()),
        ])
        .send()
        .await;
    let info_json = match info_res {
        Ok(r) => r.json::<Value>().await.unwrap_or_else(|_| json!({})),
        Err(_) => json!({}),
    };
    let vk_user = info_json.get("user").unwrap_or(&info_json);
    let user_id = vk_user
        .get("user_id")
        .or_else(|| token_json.get("user_id"))
        .map(|v| v.to_string().trim_matches('"').to_string())
        .unwrap_or_default();
    if user_id.is_empty() {
        return (
            StatusCode::INTERNAL_SERVER_ERROR,
            jar,
            render_callback_html("vk", false, Some("Failed to load VK profile")),
        );
    }

    let first = vk_user
        .get("first_name")
        .and_then(|v| v.as_str())
        .unwrap_or("");
    let last = vk_user
        .get("last_name")
        .and_then(|v| v.as_str())
        .unwrap_or("");
    let full = format!("{first} {last}").trim().to_string();
    let avatar = vk_user
        .get("avatar")
        .and_then(|v| v.as_str())
        .filter(|u| is_safe_http_url(u))
        .map(String::from);

    let user = AuthSessionUser {
        uid: format!("vk_{user_id}"),
        provider: "vk".into(),
        provider_user_id: user_id.clone(),
        display_name: if full.is_empty() {
            format!("VK User {user_id}")
        } else {
            full.chars().take(80).collect()
        },
        email: vk_user
            .get("email")
            .and_then(|v| v.as_str())
            .map(String::from),
        phone: vk_user
            .get("phone")
            .and_then(|v| v.as_str())
            .map(String::from),
        username: Some(format!("id{user_id}")),
        avatar_url: avatar,
    };

    finish_oauth_callback(&state, jar, "vk", &mode, user)
}

// --- Facebook OAuth 2.0 ---
pub async fn url_facebook(
    State(state): State<AppState>,
    jar: CookieJar,
    Query(q): Query<HashMap<String, String>>,
) -> impl IntoResponse {
    let callback = format!("{}/auth/callback/facebook", state.config.app_url);
    if state.config.facebook_client_id.is_empty() || state.config.facebook_client_secret.is_empty()
    {
        return (
            StatusCode::SERVICE_UNAVAILABLE,
            jar,
            Json(json!({
                "error": "FACEBOOK_CLIENT_ID / FACEBOOK_CLIENT_SECRET не настроены в Settings → Secrets.",
                "setupRequired": true,
                "callbackUrl": callback
            })),
        );
    }

    let state_tok = random_hex(32);
    let nonce = random_hex(32);
    let mode = parse_mode(&q);
    {
        let mut guard = state.store.write().unwrap();
        prune_states(&mut guard.oauth_states);
        guard.oauth_states.insert(
            state_tok.clone(),
            PendingStateEntry {
                provider: "facebook",
                mode,
                nonce_hash: sha256_hex(&nonce),
                code_verifier: None,
                expires_at: now_secs() + STATE_TTL_SECS,
            },
        );
    }

    let mut url = Url::parse(FACEBOOK_AUTHORIZE_URL).expect("facebook url");
    url.query_pairs_mut()
        .append_pair("client_id", &state.config.facebook_client_id)
        .append_pair("redirect_uri", &callback)
        .append_pair("state", &state_tok)
        .append_pair("response_type", "code")
        .append_pair("scope", "public_profile,email");

    let jar = jar.add(build_cookie(
        STATE_COOKIE,
        nonce,
        "/auth/callback/facebook",
        STATE_TTL_SECS as i64,
    ));
    (StatusCode::OK, jar, Json(json!({ "url": url.to_string() })))
}

pub async fn callback_facebook(
    State(state): State<AppState>,
    jar: CookieJar,
    Query(q): Query<HashMap<String, String>>,
) -> impl IntoResponse {
    let nonce = jar.get(STATE_COOKIE).map(|c| c.value().to_string());
    let jar = jar.remove(clear_cookie(STATE_COOKIE, "/auth/callback/facebook"));

    if let Some(err) = q.get("error") {
        return (
            StatusCode::BAD_REQUEST,
            jar,
            render_callback_html("facebook", false, Some(err)),
        );
    }
    let Some(code) = q.get("code") else {
        return (
            StatusCode::BAD_REQUEST,
            jar,
            render_callback_html("facebook", false, Some("Missing code")),
        );
    };
    let Some((_, mode)) = consume_oauth_state(
        &state,
        "facebook",
        q.get("state").map(|s| s.as_str()),
        nonce.as_deref(),
    ) else {
        return (
            StatusCode::BAD_REQUEST,
            jar,
            render_callback_html("facebook", false, Some("Invalid OAuth state")),
        );
    };

    let callback = format!("{}/auth/callback/facebook", state.config.app_url);
    let token_res = state
        .http
        .get(FACEBOOK_TOKEN_URL)
        .query(&[
            ("client_id", state.config.facebook_client_id.as_str()),
            ("client_secret", state.config.facebook_client_secret.as_str()),
            ("redirect_uri", callback.as_str()),
            ("code", code.as_str()),
        ])
        .send()
        .await;

    let Ok(resp) = token_res else {
        return (
            StatusCode::INTERNAL_SERVER_ERROR,
            jar,
            render_callback_html("facebook", false, Some("Facebook token request failed")),
        );
    };
    let ok = resp.status().is_success();
    let token_json = resp.json::<Value>().await.unwrap_or_else(|_| json!({}));
    let Some(access_token) = token_json
        .get("access_token")
        .and_then(|v| v.as_str())
        .filter(|_| ok)
    else {
        return (
            StatusCode::INTERNAL_SERVER_ERROR,
            jar,
            render_callback_html("facebook", false, Some("Facebook token exchange failed")),
        );
    };

    let info_res = state
        .http
        .get(FACEBOOK_USERINFO_URL)
        .header(header::AUTHORIZATION, format!("Bearer {access_token}"))
        .send()
        .await;
    let Ok(info_resp) = info_res else {
        return (
            StatusCode::INTERNAL_SERVER_ERROR,
            jar,
            render_callback_html("facebook", false, Some("Failed to fetch Facebook profile")),
        );
    };
    let profile = info_resp.json::<Value>().await.unwrap_or_else(|_| json!({}));
    let Some(id) = profile.get("id").and_then(|v| v.as_str()) else {
        return (
            StatusCode::INTERNAL_SERVER_ERROR,
            jar,
            render_callback_html("facebook", false, Some("Invalid Facebook profile")),
        );
    };

    let display_name = profile
        .get("name")
        .and_then(|v| v.as_str())
        .unwrap_or("Facebook User")
        .chars()
        .take(80)
        .collect::<String>();
    let avatar_url = profile
        .get("picture")
        .and_then(|p| p.get("data"))
        .and_then(|d| d.get("url"))
        .and_then(|v| v.as_str())
        .filter(|u| is_safe_http_url(u))
        .map(String::from);

    let user = AuthSessionUser {
        uid: format!("facebook_{id}"),
        provider: "facebook".into(),
        provider_user_id: id.into(),
        display_name,
        email: profile
            .get("email")
            .and_then(|v| v.as_str())
            .map(String::from),
        phone: None,
        username: None,
        avatar_url,
    };

    finish_oauth_callback(&state, jar, "facebook", &mode, user)
}

// --- Instagram OAuth 2.0 ---
pub async fn url_instagram(
    State(state): State<AppState>,
    jar: CookieJar,
    Query(q): Query<HashMap<String, String>>,
) -> impl IntoResponse {
    let callback = format!("{}/auth/callback/instagram", state.config.app_url);
    if state.config.instagram_client_id.is_empty()
        || state.config.instagram_client_secret.is_empty()
    {
        return (
            StatusCode::SERVICE_UNAVAILABLE,
            jar,
            Json(json!({
                "error": "INSTAGRAM_CLIENT_ID / INSTAGRAM_CLIENT_SECRET не настроены в Settings → Secrets.",
                "setupRequired": true,
                "callbackUrl": callback
            })),
        );
    }

    let state_tok = random_hex(32);
    let nonce = random_hex(32);
    let mode = parse_mode(&q);
    {
        let mut guard = state.store.write().unwrap();
        prune_states(&mut guard.oauth_states);
        guard.oauth_states.insert(
            state_tok.clone(),
            PendingStateEntry {
                provider: "instagram",
                mode,
                nonce_hash: sha256_hex(&nonce),
                code_verifier: None,
                expires_at: now_secs() + STATE_TTL_SECS,
            },
        );
    }

    let mut url = Url::parse(INSTAGRAM_AUTHORIZE_URL).expect("instagram url");
    url.query_pairs_mut()
        .append_pair("client_id", &state.config.instagram_client_id)
        .append_pair("redirect_uri", &callback)
        .append_pair("response_type", "code")
        .append_pair("scope", "instagram_business_basic")
        .append_pair("state", &state_tok);

    let jar = jar.add(build_cookie(
        STATE_COOKIE,
        nonce,
        "/auth/callback/instagram",
        STATE_TTL_SECS as i64,
    ));
    (StatusCode::OK, jar, Json(json!({ "url": url.to_string() })))
}

pub async fn callback_instagram(
    State(state): State<AppState>,
    jar: CookieJar,
    Query(q): Query<HashMap<String, String>>,
) -> impl IntoResponse {
    let nonce = jar.get(STATE_COOKIE).map(|c| c.value().to_string());
    let jar = jar.remove(clear_cookie(STATE_COOKIE, "/auth/callback/instagram"));

    if let Some(err) = q.get("error") {
        return (
            StatusCode::BAD_REQUEST,
            jar,
            render_callback_html("instagram", false, Some(err)),
        );
    }
    let Some(code) = q.get("code") else {
        return (
            StatusCode::BAD_REQUEST,
            jar,
            render_callback_html("instagram", false, Some("Missing code")),
        );
    };
    let Some((_, mode)) = consume_oauth_state(
        &state,
        "instagram",
        q.get("state").map(|s| s.as_str()),
        nonce.as_deref(),
    ) else {
        return (
            StatusCode::BAD_REQUEST,
            jar,
            render_callback_html("instagram", false, Some("Invalid OAuth state")),
        );
    };

    let callback = format!("{}/auth/callback/instagram", state.config.app_url);
    let token_res = state
        .http
        .post(INSTAGRAM_TOKEN_URL)
        .header(header::ACCEPT, "application/json")
        .form(&[
            ("client_id", state.config.instagram_client_id.as_str()),
            (
                "client_secret",
                state.config.instagram_client_secret.as_str(),
            ),
            ("grant_type", "authorization_code"),
            ("redirect_uri", callback.as_str()),
            ("code", code.as_str()),
        ])
        .send()
        .await;

    let Ok(resp) = token_res else {
        return (
            StatusCode::INTERNAL_SERVER_ERROR,
            jar,
            render_callback_html("instagram", false, Some("Instagram token request failed")),
        );
    };
    let ok = resp.status().is_success();
    let token_json = resp.json::<Value>().await.unwrap_or_else(|_| json!({}));
    let Some(access_token) = token_json
        .get("access_token")
        .and_then(|v| v.as_str())
        .filter(|_| ok)
    else {
        return (
            StatusCode::INTERNAL_SERVER_ERROR,
            jar,
            render_callback_html("instagram", false, Some("Instagram token exchange failed")),
        );
    };

    let info_res = state
        .http
        .get(INSTAGRAM_USERINFO_URL)
        .query(&[("access_token", access_token)])
        .send()
        .await;
    let profile = match info_res {
        Ok(r) => r.json::<Value>().await.unwrap_or_else(|_| json!({})),
        Err(_) => json!({}),
    };

    let user_id = profile
        .get("id")
        .or_else(|| token_json.get("user_id"))
        .map(|v| v.to_string().trim_matches('"').to_string())
        .unwrap_or_default();
    if user_id.is_empty() {
        return (
            StatusCode::INTERNAL_SERVER_ERROR,
            jar,
            render_callback_html("instagram", false, Some("Invalid Instagram profile")),
        );
    }

    let username = profile
        .get("username")
        .and_then(|v| v.as_str())
        .map(String::from);
    let display_name = profile
        .get("name")
        .and_then(|v| v.as_str())
        .filter(|s| !s.is_empty())
        .or(username.as_deref())
        .unwrap_or("Instagram User")
        .chars()
        .take(80)
        .collect::<String>();
    let avatar_url = profile
        .get("profile_picture_url")
        .and_then(|v| v.as_str())
        .filter(|u| is_safe_http_url(u))
        .map(String::from);

    let user = AuthSessionUser {
        uid: format!("instagram_{user_id}"),
        provider: "instagram".into(),
        provider_user_id: user_id,
        display_name,
        email: None,
        phone: None,
        username,
        avatar_url,
    };

    finish_oauth_callback(&state, jar, "instagram", &mode, user)
}

// --- Threads OAuth 2.0 ---
pub async fn url_threads(
    State(state): State<AppState>,
    jar: CookieJar,
    Query(q): Query<HashMap<String, String>>,
) -> impl IntoResponse {
    let callback = format!("{}/auth/callback/threads", state.config.app_url);
    if state.config.threads_client_id.is_empty() || state.config.threads_client_secret.is_empty() {
        return (
            StatusCode::SERVICE_UNAVAILABLE,
            jar,
            Json(json!({
                "error": "THREADS_CLIENT_ID / THREADS_CLIENT_SECRET не настроены в Settings → Secrets.",
                "setupRequired": true,
                "callbackUrl": callback
            })),
        );
    }

    let state_tok = random_hex(32);
    let nonce = random_hex(32);
    let mode = parse_mode(&q);
    {
        let mut guard = state.store.write().unwrap();
        prune_states(&mut guard.oauth_states);
        guard.oauth_states.insert(
            state_tok.clone(),
            PendingStateEntry {
                provider: "threads",
                mode,
                nonce_hash: sha256_hex(&nonce),
                code_verifier: None,
                expires_at: now_secs() + STATE_TTL_SECS,
            },
        );
    }

    let mut url = Url::parse(THREADS_AUTHORIZE_URL).expect("threads url");
    url.query_pairs_mut()
        .append_pair("client_id", &state.config.threads_client_id)
        .append_pair("redirect_uri", &callback)
        .append_pair("scope", "threads_basic")
        .append_pair("response_type", "code")
        .append_pair("state", &state_tok);

    let jar = jar.add(build_cookie(
        STATE_COOKIE,
        nonce,
        "/auth/callback/threads",
        STATE_TTL_SECS as i64,
    ));
    (StatusCode::OK, jar, Json(json!({ "url": url.to_string() })))
}

pub async fn callback_threads(
    State(state): State<AppState>,
    jar: CookieJar,
    Query(q): Query<HashMap<String, String>>,
) -> impl IntoResponse {
    let nonce = jar.get(STATE_COOKIE).map(|c| c.value().to_string());
    let jar = jar.remove(clear_cookie(STATE_COOKIE, "/auth/callback/threads"));

    if let Some(err) = q.get("error") {
        return (
            StatusCode::BAD_REQUEST,
            jar,
            render_callback_html("threads", false, Some(err)),
        );
    }
    let Some(code) = q.get("code") else {
        return (
            StatusCode::BAD_REQUEST,
            jar,
            render_callback_html("threads", false, Some("Missing code")),
        );
    };
    let Some((_, mode)) = consume_oauth_state(
        &state,
        "threads",
        q.get("state").map(|s| s.as_str()),
        nonce.as_deref(),
    ) else {
        return (
            StatusCode::BAD_REQUEST,
            jar,
            render_callback_html("threads", false, Some("Invalid OAuth state")),
        );
    };

    let callback = format!("{}/auth/callback/threads", state.config.app_url);
    let token_res = state
        .http
        .post(THREADS_TOKEN_URL)
        .header(header::ACCEPT, "application/json")
        .form(&[
            ("client_id", state.config.threads_client_id.as_str()),
            ("client_secret", state.config.threads_client_secret.as_str()),
            ("grant_type", "authorization_code"),
            ("redirect_uri", callback.as_str()),
            ("code", code.as_str()),
        ])
        .send()
        .await;

    let Ok(resp) = token_res else {
        return (
            StatusCode::INTERNAL_SERVER_ERROR,
            jar,
            render_callback_html("threads", false, Some("Threads token request failed")),
        );
    };
    let ok = resp.status().is_success();
    let token_json = resp.json::<Value>().await.unwrap_or_else(|_| json!({}));
    let Some(access_token) = token_json
        .get("access_token")
        .and_then(|v| v.as_str())
        .filter(|_| ok)
    else {
        return (
            StatusCode::INTERNAL_SERVER_ERROR,
            jar,
            render_callback_html("threads", false, Some("Threads token exchange failed")),
        );
    };

    let info_res = state
        .http
        .get(THREADS_USERINFO_URL)
        .query(&[("access_token", access_token)])
        .send()
        .await;
    let profile = match info_res {
        Ok(r) => r.json::<Value>().await.unwrap_or_else(|_| json!({})),
        Err(_) => json!({}),
    };

    let user_id = profile
        .get("id")
        .or_else(|| token_json.get("user_id"))
        .map(|v| v.to_string().trim_matches('"').to_string())
        .unwrap_or_default();
    if user_id.is_empty() {
        return (
            StatusCode::INTERNAL_SERVER_ERROR,
            jar,
            render_callback_html("threads", false, Some("Invalid Threads profile")),
        );
    }

    let username = profile
        .get("username")
        .and_then(|v| v.as_str())
        .map(String::from);
    let display_name = profile
        .get("name")
        .and_then(|v| v.as_str())
        .filter(|s| !s.is_empty())
        .or(username.as_deref())
        .unwrap_or("Threads User")
        .chars()
        .take(80)
        .collect::<String>();
    let avatar_url = profile
        .get("threads_profile_picture_url")
        .and_then(|v| v.as_str())
        .filter(|u| is_safe_http_url(u))
        .map(String::from);

    let user = AuthSessionUser {
        uid: format!("threads_{user_id}"),
        provider: "threads".into(),
        provider_user_id: user_id,
        display_name,
        email: None,
        phone: None,
        username,
        avatar_url,
    };

    finish_oauth_callback(&state, jar, "threads", &mode, user)
}

// --- Telegram Bot Login ---
pub async fn telegram_verify(
    State(state): State<AppState>,
    headers: HeaderMap,
    jar: CookieJar,
    Json(payload): Json<HashMap<String, Value>>,
) -> impl IntoResponse {
    if !check_origin(&headers, &state.config.expected_origin) {
        return (
            StatusCode::FORBIDDEN,
            jar,
            Json(json!({ "error": "Forbidden origin" })),
        );
    }
    if state.config.telegram_bot_token.is_empty() {
        return (
            StatusCode::SERVICE_UNAVAILABLE,
            jar,
            Json(json!({
                "error": "TELEGRAM_BOT_TOKEN не настроен в Settings → Secrets.",
                "setupRequired": true
            })),
        );
    }

    let Some(incoming_hash) = payload.get("hash").and_then(|v| v.as_str()) else {
        return (
            StatusCode::BAD_REQUEST,
            jar,
            Json(json!({ "error": "Missing hash" })),
        );
    };
    let auth_date = payload
        .get("auth_date")
        .and_then(|v| v.as_i64().or_else(|| v.as_str().and_then(|s| s.parse().ok())))
        .unwrap_or(0);
    if (now_secs() as i64 - auth_date).abs() > 86400 {
        return (
            StatusCode::UNAUTHORIZED,
            jar,
            Json(json!({ "error": "Telegram auth payload expired" })),
        );
    }

    let mut pairs = Vec::new();
    for key in [
        "auth_date",
        "first_name",
        "id",
        "last_name",
        "photo_url",
        "username",
    ] {
        if let Some(val) = payload.get(key) {
            let s = match val {
                Value::String(x) => x.clone(),
                Value::Number(x) => x.to_string(),
                _ => continue,
            };
            if !s.is_empty() {
                pairs.push(format!("{key}={s}"));
            }
        }
    }
    pairs.sort();
    let check_string = pairs.join("\n");
    let secret_key = Sha256::digest(state.config.telegram_bot_token.as_bytes());
    let Ok(mut mac) = HmacSha256::new_from_slice(&secret_key) else {
        return (
            StatusCode::INTERNAL_SERVER_ERROR,
            jar,
            Json(json!({ "error": "HMAC init failed" })),
        );
    };
    mac.update(check_string.as_bytes());
    let expected_hex = hex::encode(mac.finalize().into_bytes());
    if !ct_eq_str(&expected_hex, incoming_hash) {
        return (
            StatusCode::UNAUTHORIZED,
            jar,
            Json(json!({ "error": "Invalid signature" })),
        );
    }

    let id = payload
        .get("id")
        .map(|v| v.to_string().trim_matches('"').to_string())
        .unwrap_or_default();
    let first = payload
        .get("first_name")
        .and_then(|v| v.as_str())
        .unwrap_or("");
    let last = payload
        .get("last_name")
        .and_then(|v| v.as_str())
        .unwrap_or("");
    let username = payload
        .get("username")
        .and_then(|v| v.as_str())
        .map(String::from);
    let display_name = format!("{first} {last}").trim().to_string();
    let avatar_url = payload
        .get("photo_url")
        .and_then(|v| v.as_str())
        .filter(|u| is_safe_http_url(u))
        .map(String::from);

    let user = AuthSessionUser {
        uid: format!("telegram_{id}"),
        provider: "telegram".into(),
        provider_user_id: id,
        display_name: if display_name.is_empty() {
            username
                .as_deref()
                .map(|u| format!("@{u}"))
                .unwrap_or_else(|| "Telegram User".into())
        } else {
            display_name
        },
        email: None,
        phone: None,
        username,
        avatar_url,
    };

    let jar = jar.add(create_session_cookie(&state, user.clone()));
    (
        StatusCode::OK,
        jar,
        Json(json!({ "authenticated": true, "user": user })),
    )
}

pub async fn telegram_start(
    State(state): State<AppState>,
    headers: HeaderMap,
) -> impl IntoResponse {
    if !check_origin(&headers, &state.config.expected_origin) {
        return (
            StatusCode::FORBIDDEN,
            Json(json!({ "error": "Forbidden origin" })),
        );
    }
    if state.config.telegram_bot_username.is_empty() || state.config.telegram_bot_token.is_empty() {
        return (
            StatusCode::SERVICE_UNAVAILABLE,
            Json(json!({
                "error": "TELEGRAM_BOT_USERNAME / TELEGRAM_BOT_TOKEN не настроены в Settings → Secrets.",
                "setupRequired": true
            })),
        );
    }

    let token = random_b64url(18);
    let expires_at = now_secs() + TELEGRAM_TTL_SECS;
    {
        let mut guard = state.store.write().unwrap();
        prune_telegram(&mut guard.telegram_logins);
        guard.telegram_logins.insert(
            token.clone(),
            TelegramLoginEntry {
                status: TelegramLoginStatus::Pending,
                expires_at,
            },
        );
    }
    let bot_url = format!(
        "https://t.me/{}?start=login_{}",
        state.config.telegram_bot_username, token
    );
    (
        StatusCode::OK,
        Json(json!({ "token": token, "expiresAt": expires_at * 1000, "botUrl": bot_url })),
    )
}

pub async fn telegram_poll(
    State(state): State<AppState>,
    jar: CookieJar,
    Query(q): Query<HashMap<String, String>>,
) -> impl IntoResponse {
    let token = q.get("token").map(|s| s.trim()).unwrap_or("");
    if token.len() < 10 || token.len() > 100 {
        return (
            StatusCode::BAD_REQUEST,
            jar,
            Json(json!({ "status": "expired" })),
        );
    }

    let verified_user = {
        let mut guard = state.store.write().unwrap();
        let Some(entry) = guard.telegram_logins.get(token).cloned() else {
            return (StatusCode::OK, jar, Json(json!({ "status": "expired" })));
        };
        if entry.expires_at <= now_secs() {
            guard.telegram_logins.remove(token);
            return (StatusCode::OK, jar, Json(json!({ "status": "expired" })));
        }
        match entry.status {
            TelegramLoginStatus::Pending => {
                return (StatusCode::OK, jar, Json(json!({ "status": "pending" })));
            }
            TelegramLoginStatus::Verified(u) => {
                guard.telegram_logins.remove(token);
                u
            }
        }
    };

    let jar = jar.add(create_session_cookie(&state, verified_user.clone()));
    (
        StatusCode::OK,
        jar,
        Json(json!({ "status": "verified", "user": verified_user })),
    )
}

pub async fn telegram_webhook(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(body): Json<Value>,
) -> impl IntoResponse {
    if state.config.telegram_bot_token.is_empty() {
        return (StatusCode::SERVICE_UNAVAILABLE, Json(json!({ "ok": false })));
    }
    if !state.config.telegram_webhook_secret.is_empty() {
        let incoming = headers
            .get("x-telegram-bot-api-secret-token")
            .and_then(|v| v.to_str().ok())
            .unwrap_or("");
        if !ct_eq_str(incoming, &state.config.telegram_webhook_secret) {
            return (StatusCode::FORBIDDEN, Json(json!({ "ok": false })));
        }
    }

    let msg = body.get("message");
    let text = msg
        .and_then(|m| m.get("text"))
        .and_then(|v| v.as_str())
        .unwrap_or("")
        .trim();
    if let Some(token) = text.strip_prefix("/start login_") {
        let token = token.trim();
        let valid_tok = token.len() >= 10
            && token.len() <= 80
            && token
                .chars()
                .all(|c| c.is_ascii_alphanumeric() || c == '-' || c == '_');
        if valid_tok {
            if let Some(from) = msg.and_then(|m| m.get("from")) {
                let id = from.get("id").map(|v| v.to_string()).unwrap_or_default();
                let first = from
                    .get("first_name")
                    .and_then(|v| v.as_str())
                    .unwrap_or("");
                let last = from.get("last_name").and_then(|v| v.as_str()).unwrap_or("");
                let username = from
                    .get("username")
                    .and_then(|v| v.as_str())
                    .map(String::from);
                let display_name = format!("{first} {last}").trim().to_string();
                let user = AuthSessionUser {
                    uid: format!("telegram_{id}"),
                    provider: "telegram".into(),
                    provider_user_id: id.clone(),
                    display_name: if display_name.is_empty() {
                        username
                            .as_deref()
                            .map(|u| format!("@{u}"))
                            .unwrap_or_else(|| format!("Telegram {id}"))
                    } else {
                        display_name
                    },
                    email: None,
                    phone: None,
                    username,
                    avatar_url: None,
                };

                let marked = {
                    let mut guard = state.store.write().unwrap();
                    if let Some(entry) = guard.telegram_logins.get_mut(token) {
                        if entry.expires_at > now_secs() {
                            entry.status = TelegramLoginStatus::Verified(user);
                            true
                        } else {
                            false
                        }
                    } else {
                        false
                    }
                };

                if let Some(chat_id) = msg
                    .and_then(|m| m.get("chat"))
                    .and_then(|c| c.get("id"))
                    .and_then(|v| v.as_i64())
                {
                    let reply = if marked {
                        "Вход в HAVILAND подтверждён! Вернитесь в браузер — кабинет откроется автоматически."
                    } else {
                        "Ссылка для входа устарела или уже использована. Запросите новую на сайте."
                    };
                    let _ = state
                        .http
                        .post(format!(
                            "https://api.telegram.org/bot{}/sendMessage",
                            state.config.telegram_bot_token
                        ))
                        .json(&json!({ "chat_id": chat_id, "text": reply }))
                        .send()
                        .await;
                }
            }
        }
    }

    (StatusCode::OK, Json(json!({ "ok": true })))
}
