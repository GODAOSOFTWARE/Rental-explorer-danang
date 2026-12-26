//! Валидация входных запросов модуля Auth (`backend/src/modules/auth/requests.rs`).
//!
//! Аналог `FormRequest` в Laravel: пропускает только поля профиля из белого списка [`crate::security::profile_guard`].

use crate::http::error::ApiError;
use crate::security::profile_guard::sanitize_profile_update;
use serde_json::Value;
use std::collections::BTreeMap;

/// Валидирует сырой JSON-запрос обновления профиля (`PUT /api/auth/profile`).
///
/// # Как работает
/// Проверяет, что тело запроса является JSON-объектом, и прогоняет его через
/// [`sanitize_profile_update`], отбрасывая привилегированные поля (`role`, `isAdmin`, `uid`, `__proto__`).
///
/// # Аргументы
/// - `raw` — разобранное JSON-тело запроса.
///
/// # Возвращает
/// `Result<BTreeMap<String, String>, ApiError>` — очищенный патч или `400 Bad Request`.
///
/// # Роль и связи
/// Вызывается контроллером [`super::controllers::update_profile`] перед вызовом [`super::services::AuthService::update_profile`].
pub fn validate_profile_update(raw: &Value) -> Result<BTreeMap<String, String>, ApiError> {
    let Some(obj) = raw.as_object() else {
        return Err(ApiError::BadRequest(
            "Тело запроса обновления профиля должно быть JSON-объектом".to_string(),
        ));
    };
    Ok(sanitize_profile_update(obj))
}
