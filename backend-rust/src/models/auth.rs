//! Модели запросов и ответов для аутентификации (админка, OAuth, соцсети, личный профиль).
//!
//! Сырые пароли и OAuth-токены никогда не сохраняются в Firestore — в сессии хранятся
//! только проверенные поля профиля и метаданные привязанного провайдера.

#![allow(dead_code)]
use serde::{Deserialize, Serialize};
use std::collections::HashMap;

/// Тело запроса для `POST /api/admin/login` и `POST /api/admin/bootstrap`.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AdminLoginRequest {
    pub login: String,
    pub password: String,
}

/// Тело запроса для `POST /api/auth/login`.
///
/// Принимает идентификатор провайдера (`email`, `google`, `apple`, `telegram`, `phone`, `yandex`, `vk`, `facebook`, `instagram`, `threads`)
/// и токен подтверждения, полученный на клиенте.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct LoginRequest {
    pub provider_id: String,
    pub token: String,
    pub provider_uid: Option<String>,
    pub display_name: Option<String>,
    pub email: Option<String>,
    pub phone: Option<String>,
}

/// Метаданные привязанного способа входа / соцсети (`users/{userId}/linkedProviders/{providerId}`).
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct LinkedProviderMeta {
    pub provider_id: String,
    pub provider_uid: String,
    pub display_name: Option<String>,
    pub username: Option<String>,
    pub email: Option<String>,
    pub avatar_url: Option<String>,
    pub verified_via_oauth: bool,
    pub linked_at_ms: u64,
}

/// Нормализованный профиль пользователя в защищённой HttpOnly-сессии.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AuthSessionUser {
    pub uid: String,
    pub provider: String,
    pub provider_user_id: String,
    pub display_name: String,
    pub email: Option<String>,
    pub phone: Option<String>,
    pub username: Option<String>,
    pub avatar_url: Option<String>,
}

/// Расширенные личные данные жильца (`GET/PUT /api/auth/profile` + синхронизация с Firestore `userPrivate/{uid}`).
#[derive(Debug, Clone, Default, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ResidentProfileRecord {
    pub display_name: Option<String>,
    pub city: Option<String>,
    pub phone: Option<String>,
    pub gender: Option<String>,
    pub visa_type: Option<String>,
    pub birth_date: Option<String>,
    pub telegram: Option<String>,
    pub preferred_currency: Option<String>,
    pub note: Option<String>,
    #[serde(default)]
    pub socials: HashMap<String, String>,
    pub updated_at_ms: Option<u64>,
}
