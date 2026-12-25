//! Сервис безопасности: cookie-сессии (`HttpOnly; Secure; SameSite=None`), PKCE (S256),
//! проверка заголовка `Origin` против CSRF, constant-time сравнения и защита координат 3D-мира.

use crate::models::AuthSessionUser;
use crate::state::{AppState, PendingStateEntry, TelegramLoginEntry};
use axum::http::{header, HeaderMap};
use axum::response::Html;
use axum_extra::extract::cookie::{Cookie, SameSite};
use base64::{engine::general_purpose::URL_SAFE_NO_PAD, Engine as _};
use rand::RngCore;
use serde_json::json;
use sha2::{Digest, Sha256};
use std::collections::HashMap;
use std::time::{SystemTime, UNIX_EPOCH};
use subtle::ConstantTimeEq;
use url::Url;

pub const ADMIN_COOKIE: &str = "leam_admin_session";
pub const SESSION_COOKIE: &str = "oauth_session";
pub const STATE_COOKIE: &str = "oauth_state_nonce";

pub const STATE_TTL_SECS: u64 = 600;
pub const SESSION_TTL_SECS: u64 = 7 * 24 * 60 * 60;
pub const ADMIN_TTL_SECS: u64 = 12 * 60 * 60;
pub const TELEGRAM_TTL_SECS: u64 = 300;
pub const MAX_MAP_ENTRIES: usize = 2000;

pub fn now_secs() -> u64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .unwrap_or_default()
        .as_secs()
}

pub fn now_millis() -> u64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .unwrap_or_default()
        .as_millis() as u64
}

pub fn random_bytes(len: usize) -> Vec<u8> {
    let mut buf = vec![0u8; len];
    rand::thread_rng().fill_bytes(&mut buf);
    buf
}

pub fn random_hex(len: usize) -> String {
    hex::encode(random_bytes(len))
}

pub fn random_b64url(len: usize) -> String {
    URL_SAFE_NO_PAD.encode(random_bytes(len))
}

pub fn sha256_hex(input: &str) -> String {
    hex::encode(Sha256::digest(input.as_bytes()))
}

pub fn pkce_pair() -> (String, String) {
    let verifier = random_b64url(48);
    let challenge = URL_SAFE_NO_PAD.encode(Sha256::digest(verifier.as_bytes()));
    (verifier, challenge)
}

pub fn ct_eq_str(a: &str, b: &str) -> bool {
    a.as_bytes().len() == b.as_bytes().len() && a.as_bytes().ct_eq(b.as_bytes()).into()
}

pub fn is_safe_http_url(raw: &str) -> bool {
    Url::parse(raw)
        .map(|u| u.scheme() == "https" || u.scheme() == "http")
        .unwrap_or(false)
}

pub fn check_origin(headers: &HeaderMap, expected: &str) -> bool {
    let origin = match headers.get(header::ORIGIN).and_then(|v| v.to_str().ok()) {
        Some(o) => o,
        None => return false,
    };
    if origin == expected {
        return true;
    }
    let proto = headers
        .get("x-forwarded-proto")
        .and_then(|v| v.to_str().ok())
        .unwrap_or("https");
    if let Some(host) = headers
        .get("x-forwarded-host")
        .or_else(|| headers.get(header::HOST))
        .and_then(|v| v.to_str().ok())
    {
        if origin == format!("{proto}://{host}")
            || origin == format!("https://{host}")
            || origin == format!("http://{host}")
        {
            return true;
        }
    }
    false
}

pub fn build_cookie(
    name: &'static str,
    value: String,
    path: &'static str,
    max_age_secs: i64,
) -> Cookie<'static> {
    Cookie::build((name, value))
        .path(path)
        .http_only(true)
        .secure(true)
        .same_site(SameSite::None)
        .max_age(time::Duration::seconds(max_age_secs))
        .build()
}

pub fn clear_cookie(name: &'static str, path: &'static str) -> Cookie<'static> {
    build_cookie(name, String::new(), path, 0)
}

pub fn prune_sessions<T>(map: &mut HashMap<String, (T, u64)>) {
    let now = now_secs();
    map.retain(|_, (_, exp)| *exp > now);
    if map.len() >= MAX_MAP_ENTRIES {
        if let Some(k) = map.keys().next().cloned() {
            map.remove(&k);
        }
    }
}

pub fn prune_states(map: &mut HashMap<String, PendingStateEntry>) {
    let now = now_secs();
    map.retain(|_, entry| entry.expires_at > now);
    if map.len() >= MAX_MAP_ENTRIES {
        if let Some(k) = map.keys().next().cloned() {
            map.remove(&k);
        }
    }
}

pub fn prune_telegram(map: &mut HashMap<String, TelegramLoginEntry>) {
    let now = now_secs();
    map.retain(|_, entry| entry.expires_at > now);
    if map.len() >= MAX_MAP_ENTRIES {
        if let Some(k) = map.keys().next().cloned() {
            map.remove(&k);
        }
    }
}

pub fn consume_oauth_state(
    state: &AppState,
    provider: &'static str,
    incoming_state: Option<&str>,
    cookie_nonce: Option<&str>,
) -> Option<(Option<String>, String)> {
    let incoming = incoming_state?;
    let nonce = cookie_nonce?;
    let entry = state.store.write().unwrap().oauth_states.remove(incoming)?;
    if entry.provider != provider || entry.expires_at <= now_secs() {
        return None;
    }
    if !ct_eq_str(&entry.nonce_hash, &sha256_hex(nonce)) {
        return None;
    }
    Some((entry.code_verifier, entry.mode))
}

pub fn create_session_cookie(state: &AppState, user: AuthSessionUser) -> Cookie<'static> {
    let sid = random_hex(32);
    let mut guard = state.store.write().unwrap();
    prune_sessions(&mut guard.user_sessions);
    guard
        .user_sessions
        .insert(sid.clone(), (user, now_secs() + SESSION_TTL_SECS));
    build_cookie(SESSION_COOKIE, sid, "/", SESSION_TTL_SECS as i64)
}

pub fn render_callback_html_payload(
    payload: serde_json::Value,
    success: bool,
    is_link: bool,
) -> Html<String> {
    let safe_json = payload.to_string().replace('<', "\\u003c");
    let title = if success {
        if is_link {
            "Соцсеть подключена"
        } else {
            "Авторизация завершена"
        }
    } else {
        "Ошибка авторизации"
    };
    let text = if success {
        if is_link {
            "Аккаунт успешно привязан к вашему профилю. Окно закроется автоматически."
        } else {
            "Вход выполнен успешно. Это окно закроется автоматически."
        }
    } else {
        "Не удалось завершить авторизацию. Закройте окно и попробуйте снова."
    };

    Html(format!(
        r#"<!doctype html>
<html lang="ru">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>HAVILAND — Auth</title>
    <style>
      body {{ font-family: system-ui, -apple-system, sans-serif; display: flex; align-items: center; justify-content: center; min-height: 100vh; margin: 0; background: #090C12; color: #f8fafc; }}
      .card {{ background: #101520; border: 1px solid #1e293b; border-radius: 12px; padding: 28px 32px; max-width: 360px; text-align: center; box-shadow: 0 12px 32px rgba(0,0,0,0.45); }}
      h1 {{ font-size: 16px; margin: 0 0 8px; color: #38bdf8; }}
      p {{ font-size: 13px; color: #94a3b8; margin: 0; line-height: 1.5; }}
    </style>
  </head>
  <body>
    <div class="card"><h1>{title}</h1><p>{text}</p></div>
    <script>
      (function () {{
        var msg = {safe_json};
        if (window.opener) {{
          window.opener.postMessage(msg, window.location.origin);
          setTimeout(function () {{ window.close(); }}, 180);
        }} else {{
          window.location.href = '/';
        }}
      }})();
    </script>
  </body>
</html>"#
    ))
}

pub fn render_callback_html(provider: &str, success: bool, error_msg: Option<&str>) -> Html<String> {
    let payload = if success {
        json!({ "type": "OAUTH_AUTH_SUCCESS", "provider": provider })
    } else {
        json!({
            "type": "OAUTH_AUTH_ERROR",
            "provider": provider,
            "error": error_msg.unwrap_or("Authentication failed")
        })
    };
    render_callback_html_payload(payload, success, false)
}

pub fn clamp_coord(val: f64, min: f64, max: f64) -> f64 {
    if !val.is_finite() {
        return 0.0;
    }
    val.clamp(min, max)
}

pub fn sanitize_uid(raw: &str) -> Option<String> {
    let trimmed = raw.trim();
    if trimmed.is_empty() || trimmed.len() > 128 {
        return None;
    }
    if trimmed
        .bytes()
        .all(|b| b.is_ascii_alphanumeric() || b == b'_' || b == b'-')
    {
        Some(trimmed.to_string())
    } else {
        None
    }
}
