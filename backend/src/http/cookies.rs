//! Безопасная работа с HTTP Cookie (`backend/src/http/cookies.rs`).
//!
//! # Назначение
//! Парсит входящий заголовок `Cookie` и формирует защищённые заголовки `Set-Cookie`
//! с обязательными флагами `HttpOnly; SameSite=Lax; Path=/` (и `Secure` в production).

use axum::http::{header, HeaderMap};
use std::collections::HashMap;

/// Разбирает заголовок `Cookie` из [`HeaderMap`] в словарь `имя -> значение`.
///
/// # Как работает
/// Извлекает строковое значение заголовка `Cookie`, делит пары по `;`, разделяет каждую пару
/// по первому символу `=` и обрезает лишние пробелы.
///
/// # Аргументы
/// - `headers` — карта заголовков входящего HTTP-запроса Axum.
///
/// # Возвращает
/// `HashMap<String, String>` с найденными cookie (пустая карта при отсутствии заголовка).
///
/// # Роль и связи
/// Используется в `modules/auth/services.rs` (`leam_session`) и `modules/admin/services.rs` (`leam_admin_session`).
pub fn parse_cookies(headers: &HeaderMap) -> HashMap<String, String> {
    let mut map = HashMap::new();
    let Some(raw) = headers.get(header::COOKIE).and_then(|v| v.to_str().ok()) else {
        return map;
    };

    for pair in raw.split(';') {
        let trimmed = pair.trim();
        if let Some((name, val)) = trimmed.split_once('=') {
            let key = name.trim();
            if !key.is_empty() {
                map.insert(key.to_string(), val.trim().to_string());
            }
        }
    }
    map
}

/// Формирует заголовок `Set-Cookie` с обязательными флагами безопасности.
///
/// # Как работает
/// Собирает строку `<name>=<value>; Path=/; HttpOnly; SameSite=Lax; Max-Age=<max_age_secs>`
/// и добавляет флаг `; Secure`, когда приложение работает в production-режиме.
///
/// # Аргументы
/// - `name` — имя cookie (например, `leam_session` или `leam_admin_session`);
/// - `value` — токен сессии (или пустая строка для очистки cookie);
/// - `max_age_secs` — время жизни cookie в секундах (`0` для немедленного удаления);
/// - `is_prod` — флаг продакшен-среды (включает атрибут `Secure`).
///
/// # Возвращает
/// Готовое строковое значение для заголовка `Set-Cookie`.
///
/// # Роль и связи
/// Вызывается в `modules/auth/controllers.rs` и `modules/admin/controllers.rs`; проверяется в тестах `SEC-2`.
pub fn build_cookie(name: &str, value: &str, max_age_secs: u64, is_prod: bool) -> String {
    let mut cookie =
        format!("{name}={value}; Path=/; HttpOnly; SameSite=Lax; Max-Age={max_age_secs}");
    if is_prod {
        cookie.push_str("; Secure");
    }
    cookie
}

#[cfg(test)]
mod tests {
    use super::*;
    use axum::http::HeaderValue;

    #[test]
    fn builds_httponly_cookie_with_security_flags() {
        let dev = build_cookie("leam_session", "tok_123", 3600, false);
        assert!(dev.contains("HttpOnly"));
        assert!(dev.contains("Path=/"));
        assert!(dev.contains("SameSite=Lax"));
        assert!(dev.contains("Max-Age=3600"));
        assert!(!dev.contains("Secure"));

        let prod = build_cookie("leam_session", "tok_123", 3600, true);
        assert!(prod.contains("; Secure"));

        let cleared = build_cookie("leam_session", "", 0, false);
        assert!(cleared.contains("Max-Age=0"));
    }

    #[test]
    fn parses_multiple_cookies_safely() {
        let mut headers = HeaderMap::new();
        if let Ok(val) = HeaderValue::from_str("leam_session=abc; leam_admin_session=xyz") {
            headers.insert(header::COOKIE, val);
        }
        let parsed = parse_cookies(&headers);
        assert_eq!(parsed.get("leam_session").map(String::as_str), Some("abc"));
        assert_eq!(
            parsed.get("leam_admin_session").map(String::as_str),
            Some("xyz")
        );
    }
}
