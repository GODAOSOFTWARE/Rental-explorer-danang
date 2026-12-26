//! DTO-ресурсы модуля Auth (`backend/src/modules/auth/resources.rs`).
//!
//! # Назначение
//! Формирует публичный каталог OAuth/ID-провайдеров и EU Digital IDs, строго исключая
//! любые секретные переменные (`CLIENT_SECRET`, `BOT_TOKEN`).

use crate::config::env::OAuthEnvConfig;
use serde::Serialize;

/// Карточка одного OAuth / ID-провайдера входа.
#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct AuthProviderItemDto {
    /// Идентификатор провайдера (`google`, `facebook`, `yandex`, `telegram`).
    pub id: &'static str,
    /// Отображаемое имя провайдера.
    pub name: &'static str,
    /// Включён ли провайдер в интерфейсе.
    pub is_enabled: bool,
    /// Порядок сортировки в списке.
    pub sort_order: u8,
    /// Настроены ли необходимые ключи провайдера на сервере (булевый флаг без секретов).
    pub configured: bool,
    /// Протокол авторизации (`firebase_oauth`, `oauth2`, `oauth2_pkce`, `bot_deeplink_hmac`).
    pub auth_flow: &'static str,
}

/// Карточка европейского цифрового ID (roadmap EU Digital Wallet).
#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct EuDigitalIdDto {
    /// Код системы.
    pub id: &'static str,
    /// Название провайдера.
    pub name: &'static str,
    /// Регион действия.
    pub region: &'static str,
    /// Текущий статус интеграции.
    pub status: &'static str,
}

/// Полный публичный DTO-ответ `GET /api/auth/providers`.
#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct AuthProvidersResource {
    /// Список основных OAuth/ID-провайдеров.
    pub providers: Vec<AuthProviderItemDto>,
    /// Список европейских цифровых кошельков (EU Digital IDs).
    pub eu_ids: Vec<EuDigitalIdDto>,
    /// Флаг готовности Яндекс ID.
    pub yandex: bool,
    /// Флаг готовности Facebook.
    pub facebook: bool,
    /// Флаг готовности Telegram Bot.
    pub telegram: bool,
    /// Публичное имя Telegram-бота (без `@` и без токена).
    pub telegram_bot_username: String,
}

/// Собирает публичный ресурс провайдеров входа из [`OAuthEnvConfig`] без утечки секретов.
///
/// # Как работает
/// Преобразует наличие пар `CLIENT_ID`/`CLIENT_SECRET` в булевы флаги `configured`,
/// никогда не копируя сами секреты в структуру ответа.
///
/// # Аргументы
/// - `cfg` — срез конфигурации [`OAuthEnvConfig`].
///
/// # Возвращает
/// Готовый [`AuthProvidersResource`].
///
/// # Роль и связи
/// Вызывается из [`super::services::AuthService::get_providers`]; проверяется тестом `SEC-5`.
pub fn build_auth_providers_resource(cfg: &OAuthEnvConfig) -> AuthProvidersResource {
    let yandex = cfg.yandex_client_id.is_some() && cfg.yandex_client_secret.is_some();
    let facebook = cfg.facebook_client_id.is_some() && cfg.facebook_client_secret.is_some();
    let telegram = cfg.telegram_bot_username.is_some() && cfg.telegram_bot_token.is_some();

    AuthProvidersResource {
        providers: vec![
            AuthProviderItemDto {
                id: "google",
                name: "Google ID",
                is_enabled: true,
                sort_order: 1,
                configured: true,
                auth_flow: "firebase_oauth",
            },
            AuthProviderItemDto {
                id: "facebook",
                name: "Facebook",
                is_enabled: true,
                sort_order: 2,
                configured: facebook,
                auth_flow: "oauth2",
            },
            AuthProviderItemDto {
                id: "yandex",
                name: "Яндекс ID",
                is_enabled: true,
                sort_order: 3,
                configured: yandex,
                auth_flow: "oauth2",
            },
            AuthProviderItemDto {
                id: "telegram",
                name: "Telegram",
                is_enabled: true,
                sort_order: 4,
                configured: telegram,
                auth_flow: "bot_deeplink_hmac",
            },
        ],
        eu_ids: vec![
            EuDigitalIdDto {
                id: "eidas",
                name: "eIDAS EU Digital Wallet",
                region: "European Union",
                status: "in_development",
            },
            EuDigitalIdDto {
                id: "bankid",
                name: "BankID",
                region: "Sweden · Norway",
                status: "in_development",
            },
            EuDigitalIdDto {
                id: "franceconnect",
                name: "FranceConnect",
                region: "France",
                status: "in_development",
            },
            EuDigitalIdDto {
                id: "bundid",
                name: "BundID",
                region: "Germany",
                status: "in_development",
            },
            EuDigitalIdDto {
                id: "spid",
                name: "SPID / CIE ID",
                region: "Italy",
                status: "in_development",
            },
            EuDigitalIdDto {
                id: "digid",
                name: "DigiD",
                region: "Netherlands",
                status: "in_development",
            },
            EuDigitalIdDto {
                id: "itsme",
                name: "itsme®",
                region: "Belgium · EU",
                status: "in_development",
            },
        ],
        yandex,
        facebook,
        telegram,
        telegram_bot_username: cfg.telegram_bot_username.clone().unwrap_or_default(),
    }
}
