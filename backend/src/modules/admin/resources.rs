//! DTO-ресурсы модуля Admin (`backend/src/modules/admin/resources.rs`).

use serde::Serialize;

/// Публичный DTO-статус административного доступа (`GET /api/admin/status`).
#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct AdminStatusResource {
    /// Настроена ли учётная запись администратора (`ENV` или `bootstrap`).
    pub configured: bool,
    /// Авторизован ли текущий клиент по `leam_admin_session`.
    pub authenticated: bool,
    /// Логин активного администратора (если авторизован).
    pub login: Option<String>,
}
