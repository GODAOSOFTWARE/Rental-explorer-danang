//! Валидация входных запросов модуля Admin (`backend/src/modules/admin/requests.rs`).
//!
//! Отбрасывает слабые учётные данные при первичном `bootstrap` (`400 Bad Request`).

use crate::http::error::ApiError;
use serde::Deserialize;

/// Входной JSON-запрос для `POST /api/admin/bootstrap` и `POST /api/admin/login`.
#[derive(Debug, Deserialize)]
pub struct AdminAuthRequest {
    /// Логин администратора.
    #[serde(default)]
    pub login: String,
    /// Пароль администратора.
    #[serde(default)]
    pub password: String,
}

impl AdminAuthRequest {
    /// Проверяет минимальные требования сложности логина (>= 3 символов) и пароля (>= 8 символов).
    ///
    /// # Как работает
    /// Обрезает пробелы в `login` и проверяет длину `login` и `password` до создания Argon2id-хэша.
    ///
    /// # Аргументы
    /// - `&self` — входной запрос [`AdminAuthRequest`].
    ///
    /// # Возвращает
    /// `Result<(String, String), ApiError>` — нормализованную пару `(login, password)` или `400 Bad Request`.
    ///
    /// # Роль и связи
    /// Вызывается контроллером [`super::controllers::bootstrap`] и проверяется в `SEC-4`.
    pub fn validate_bootstrap(&self) -> Result<(String, String), ApiError> {
        let login = self.login.trim().to_string();
        if login.len() < 3 || self.password.len() < 8 {
            return Err(ApiError::BadRequest(
                "Login must be >= 3 chars and password >= 8 chars".to_string(),
            ));
        }
        Ok((login, self.password.clone()))
    }
}
