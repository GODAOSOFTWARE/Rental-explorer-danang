//! Защита пользовательского профиля от mass-assignment (`backend/src/security/profile_guard.rs`).
//!
//! # Назначение
//! Реализует строгий белый список полей профиля [`ALLOWED_PROFILE_FIELDS`] (аналог `FormRequest::validated()`
//! в Laravel): отбрасывает `role`, `baseRole`, `isAdmin`, `uid`, `__proto__` и ограничивает длину строк.

use serde_json::{Map, Value};
use std::collections::BTreeMap;

/// Максимальная длина каждого текстового поля пользовательского профиля.
pub const MAX_PROFILE_FIELD_LEN: usize = 500;

/// Строгий белый список полей профиля, разрешённых для изменения пользователем.
pub const ALLOWED_PROFILE_FIELDS: &[&str] = &[
    "displayName",
    "phone",
    "city",
    "gender",
    "visaType",
    "birthDate",
    "telegram",
    "preferredCurrency",
    "note",
];

/// Очищает сырой JSON-объект обновления профиля по белому списку [`ALLOWED_PROFILE_FIELDS`].
///
/// # Как работает
/// Перебирает все пары `ключ -> значение` во входной JSON-карте, пропускает только ключи из
/// [`ALLOWED_PROFILE_FIELDS`] со строковым типом, обрезает пробелы по краям и ограничивает
/// длину до [`MAX_PROFILE_FIELD_LEN`] Unicode-символов.
///
/// # Аргументы
/// - `raw` — сырой JSON-объект из тела HTTP-запроса `PUT /api/auth/profile`.
///
/// # Возвращает
/// `BTreeMap<String, String>` — очищенный безопасный патч профиля.
///
/// # Роль и связи
/// Вызывается в `modules/auth/requests.rs` и проверяется интеграционным тестом `SEC-1`.
pub fn sanitize_profile_update(raw: &Map<String, Value>) -> BTreeMap<String, String> {
    let mut clean = BTreeMap::new();
    for (key, value) in raw {
        if !ALLOWED_PROFILE_FIELDS.contains(&key.as_str()) {
            continue;
        }
        if let Some(text) = value.as_str() {
            let trimmed: String = text.trim().chars().take(MAX_PROFILE_FIELD_LEN).collect();
            clean.insert(key.clone(), trimmed);
        }
    }
    clean
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    #[test]
    fn strips_privileged_fields_and_truncates_values() {
        let payload = json!({
            "displayName": "  Alexey  ",
            "city": "Da Nang",
            "role": "admin",
            "baseRole": "admin",
            "isAdmin": true,
            "uid": "hijacked-uid",
            "__proto__": "evil",
            "note": "A".repeat(900)
        });
        let Some(obj) = payload.as_object() else {
            return;
        };
        let clean = sanitize_profile_update(obj);
        assert_eq!(clean.get("displayName").map(String::as_str), Some("Alexey"));
        assert_eq!(clean.get("city").map(String::as_str), Some("Da Nang"));
        assert_eq!(clean.get("note").map(String::len), Some(500));
        assert!(!clean.contains_key("role"));
        assert!(!clean.contains_key("baseRole"));
        assert!(!clean.contains_key("isAdmin"));
        assert!(!clean.contains_key("uid"));
        assert!(!clean.contains_key("__proto__"));
    }
}
