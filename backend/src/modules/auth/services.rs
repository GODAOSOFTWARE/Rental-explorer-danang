//! Бизнес-сервис модуля Auth (`backend/src/modules/auth/services.rs`).
//!
//! # Назначение
//! Управляет активными пользовательскими сессиями (`leam_session`), профилями, привязанными
//! провайдерами, генерацией OAuth URL с криптостойким CSRF-параметром `state` и Telegram deep-link.

use crate::config::env::{AppConfig, SESSION_COOKIE};
use crate::http::cookies::parse_cookies;
use crate::modules::auth::resources::{build_auth_providers_resource, AuthProvidersResource};
use crate::security::crypto::generate_secure_token;
use axum::http::HeaderMap;
use serde::Serialize;
use serde_json::{Map, Value};
use std::collections::{BTreeMap, HashMap};
use std::sync::{Arc, RwLock};
use std::time::{SystemTime, UNIX_EPOCH};

/// Модель пользователя в активной серверной сессии.
#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SessionUser {
    /// Внутренний идентификатор пользователя.
    pub uid: String,
    /// Провайдер входа (`google`, `yandex`, `facebook`, `telegram`, ...).
    pub provider: String,
    /// Идентификатор у внешнего провайдера.
    pub provider_user_id: String,
    /// Отображаемое имя.
    pub display_name: String,
    /// Никнейм (опционально).
    pub username: Option<String>,
    /// Email (опционально).
    pub email: Option<String>,
    /// URL аватара (опционально).
    pub avatar_url: Option<String>,
}

/// Запись активной сессии с временной меткой истечения (Unix ms).
#[derive(Debug, Clone)]
struct SessionEntry {
    /// Пользователь сессии.
    user: SessionUser,
    /// Время истечения сессии (миллисекунды Unix).
    expires_at_ms: u128,
}

/// Ответ генерации одноразовой ссылки входа через Telegram Bot.
#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct TelegramStartDto {
    /// Одноразовый криптостойкий токен входа.
    pub token: String,
    /// Готовая ссылка `https://t.me/<bot>?start=login_<token>`.
    pub deep_link: String,
}

/// Потокобезопасный сервис аутентификации и пользовательских профилей.
pub struct AuthService {
    /// Ссылка на общую конфигурацию приложения.
    config: Arc<AppConfig>,
    /// Активные пользовательские сессии (`sid -> SessionEntry`).
    sessions: RwLock<HashMap<String, SessionEntry>>,
    /// Валидированные профили пользователей (`uid -> JSON Map`).
    profiles: RwLock<HashMap<String, Map<String, Value>>>,
    /// Привязанные внешние провайдеры (`uid -> JSON Map`).
    linked: RwLock<HashMap<String, Map<String, Value>>>,
}

impl AuthService {
    /// Создаёт новый экземпляр [`AuthService`] с привязкой к [`AppConfig`].
    ///
    /// # Как работает
    /// Инициализирует потокобезопасные `RwLock`-таблицы сессий, профилей и привязанных провайдеров.
    ///
    /// # Аргументы
    /// - `config` — разделяемая конфигурация `Arc<AppConfig>`.
    ///
    /// # Возвращает
    /// Новый [`AuthService`].
    ///
    /// # Роль и связи
    /// Создаётся в [`crate::app::AppState::new`].
    pub fn new(config: Arc<AppConfig>) -> Self {
        Self {
            config,
            sessions: RwLock::new(HashMap::new()),
            profiles: RwLock::new(HashMap::new()),
            linked: RwLock::new(HashMap::new()),
        }
    }

    /// Возвращает публичный каталог ID-провайдеров без секретов.
    ///
    /// # Как работает
    /// Вызывает [`build_auth_providers_resource`] для `self.config.oauth`.
    ///
    /// # Аргументы
    /// - `&self` — экземпляр сервиса.
    ///
    /// # Возвращает
    /// [`AuthProvidersResource`].
    ///
    /// # Роль и связи
    /// Используется в [`super::controllers::providers`].
    pub fn get_providers(&self) -> AuthProvidersResource {
        build_auth_providers_resource(&self.config.oauth)
    }

    /// Извлекает текущего пользователя по HttpOnly-cookie `leam_session` с проверкой TTL.
    ///
    /// # Как работает
    /// Парсит заголовок `Cookie`, ищет запись по `sid`, удаляет просроченную сессию при истечении TTL.
    ///
    /// # Аргументы
    /// - `&self` — экземпляр сервиса;
    /// - `headers` — карта заголовков HTTP-запроса.
    ///
    /// # Возвращает
    /// `Some(SessionUser)` для активной сессии или `None`.
    ///
    /// # Роль и связи
    /// Используется контроллерами `me`, `get_profile`, `update_profile`, `get_linked`, `unlink_provider`.
    pub fn get_session_user(&self, headers: &HeaderMap) -> Option<SessionUser> {
        let sid = parse_cookies(headers).remove(SESSION_COOKIE)?;
        let now = now_unix_ms();

        let entry = {
            let guard = self.sessions.read().ok()?;
            guard.get(&sid).cloned()
        }?;

        if entry.expires_at_ms < now {
            if let Ok(mut guard) = self.sessions.write() {
                guard.remove(&sid);
            }
            return None;
        }
        Some(entry.user)
    }

    /// Завершает пользовательскую сессию, удаляя её токен из памяти сервера.
    ///
    /// # Как работает
    /// Извлекает `leam_session` из заголовка `Cookie` и удаляет ключ из карты `sessions`.
    ///
    /// # Аргументы
    /// - `&self` — экземпляр сервиса;
    /// - `headers` — карта заголовков HTTP-запроса.
    ///
    /// # Возвращает
    /// `()`.
    ///
    /// # Роль и связи
    /// Вызывается в [`super::controllers::logout`].
    pub fn logout(&self, headers: &HeaderMap) {
        if let Some(sid) = parse_cookies(headers).remove(SESSION_COOKIE) {
            if let Ok(mut guard) = self.sessions.write() {
                guard.remove(&sid);
            }
        }
    }

    /// Возвращает сохранённый профиль пользователя по его `uid`.
    ///
    /// # Как работает
    /// Читает JSON-объект профиля из `self.profiles` либо возвращает пустой объект.
    ///
    /// # Аргументы
    /// - `&self` — экземпляр сервиса;
    /// - `uid` — идентификатор пользователя.
    ///
    /// # Возвращает
    /// `Map<String, Value>` с данными профиля.
    ///
    /// # Роль и связи
    /// Вызывается из [`super::controllers::get_profile`].
    pub fn get_profile(&self, uid: &str) -> Map<String, Value> {
        self.profiles
            .read()
            .ok()
            .and_then(|guard| guard.get(uid).cloned())
            .unwrap_or_default()
    }

    /// Обновляет профиль пользователя валидированным безопасным патчем.
    ///
    /// # Как работает
    /// Объединяет существующий профиль с очищенными строками из `safe_patch` и ставит `updatedAt`.
    ///
    /// # Аргументы
    /// - `&self` — экземпляр сервиса;
    /// - `uid` — идентификатор пользователя;
    /// - `safe_patch` — очищенные поля из [`super::requests::validate_profile_update`].
    ///
    /// # Возвращает
    /// Обновлённый `Map<String, Value>`.
    ///
    /// # Роль и связи
    /// Вызывается из [`super::controllers::update_profile`].
    pub fn update_profile(&self, uid: &str, safe_patch: BTreeMap<String, String>) -> Map<String, Value> {
        let mut next = self.get_profile(uid);
        for (k, v) in safe_patch {
            next.insert(k, Value::String(v));
        }
        next.insert(
            "updatedAt".to_string(),
            Value::Number(serde_json::Number::from(now_unix_ms() as u64)),
        );
        if let Ok(mut guard) = self.profiles.write() {
            guard.insert(uid.to_string(), next.clone());
        }
        next
    }

    /// Возвращает словарь привязанных OAuth-провайдеров пользователя.
    ///
    /// # Как работает
    /// Читает карту привязок из `self.linked` по `uid`.
    ///
    /// # Аргументы
    /// - `&self` — экземпляр сервиса;
    /// - `uid` — идентификатор пользователя.
    ///
    /// # Возвращает
    /// `Map<String, Value>` привязанных провайдеров.
    ///
    /// # Роль и связи
    /// Вызывается из [`super::controllers::get_linked`].
    pub fn get_linked_providers(&self, uid: &str) -> Map<String, Value> {
        self.linked
            .read()
            .ok()
            .and_then(|guard| guard.get(uid).cloned())
            .unwrap_or_default()
    }

    /// Отвязывает указанный OAuth-провайдер от учётной записи пользователя.
    ///
    /// # Как работает
    /// Удаляет ключ `provider` из словаря привязок пользователя и сохраняет актуальное состояние.
    ///
    /// # Аргументы
    /// - `&self` — экземпляр сервиса;
    /// - `uid` — идентификатор пользователя;
    /// - `provider` — имя отвязываемого провайдера.
    ///
    /// # Возвращает
    /// Актуальный `Map<String, Value>` оставшихся привязок.
    ///
    /// # Роль и связи
    /// Вызывается из [`super::controllers::unlink_provider`].
    pub fn unlink_provider(&self, uid: &str, provider: &str) -> Map<String, Value> {
        let mut current = self.get_linked_providers(uid);
        current.remove(provider);
        if let Ok(mut guard) = self.linked.write() {
            guard.insert(uid.to_string(), current.clone());
        }
        current
    }

    /// Формирует URL внешнего OAuth-редиректа с криптостойким CSRF-параметром `state`.
    ///
    /// # Как работает
    /// Генерирует 16-байтный токен `state` через CSPRNG, экранирует `client_id` и `redirect_uri`
    /// и возвращает готовую ссылку для настроенного провайдера (`yandex`, `facebook`).
    ///
    /// # Аргументы
    /// - `&self` — экземпляр сервиса;
    /// - `provider` — строковый идентификатор провайдера.
    ///
    /// # Возвращает
    /// `Some(String)` с URL редиректа или `None`, если провайдер не настроен в ENV.
    ///
    /// # Роль и связи
    /// Вызывается из [`super::controllers::oauth_url`].
    pub fn build_oauth_url(&self, provider: &str) -> Option<String> {
        let p = provider.to_lowercase();
        let state = generate_secure_token(16);
        let redirect_uri = format!("{}/auth/callback/{p}", self.config.app_url);
        let enc_redirect = urlencoding::encode(&redirect_uri);
        let oauth = &self.config.oauth;

        match p.as_str() {
            "yandex" => oauth.yandex_client_id.as_ref().map(|cid| {
                format!(
                    "https://oauth.yandex.ru/authorize?response_type=code&client_id={}&redirect_uri={enc_redirect}&state={state}",
                    urlencoding::encode(cid)
                )
            }),
            "facebook" => oauth.facebook_client_id.as_ref().map(|cid| {
                format!(
                    "https://www.facebook.com/v20.0/dialog/oauth?client_id={}&redirect_uri={enc_redirect}&state={state}&scope=public_profile,email",
                    urlencoding::encode(cid)
                )
            }),
            _ => None,
        }
    }

    /// Создаёт одноразовый deep-link для авторизации через Telegram Bot.
    ///
    /// # Как работает
    /// Проверяет наличие `TELEGRAM_BOT_USERNAME` и `TELEGRAM_BOT_TOKEN`, генерирует 16-байтный
    /// одноразовый токен и собирает `https://t.me/<bot>?start=login_<token>`.
    ///
    /// # Аргументы
    /// - `&self` — экземпляр сервиса.
    ///
    /// # Возвращает
    /// `Some(TelegramStartDto)` либо `None`, если Telegram-бот не настроен.
    ///
    /// # Роль и связи
    /// Вызывается из [`super::controllers::telegram_start`].
    pub fn start_telegram_login(&self) -> Option<TelegramStartDto> {
        let bot = self.config.oauth.telegram_bot_username.as_ref()?;
        self.config.oauth.telegram_bot_token.as_ref()?;
        let token = generate_secure_token(16);
        Some(TelegramStartDto {
            deep_link: format!("https://t.me/{bot}?start=login_{token}"),
            token,
        })
    }
}

/// Возвращает текущее системное время в миллисекундах Unix epoch без паник.
///
/// # Как работает
/// Вычисляет `SystemTime::now().duration_since(UNIX_EPOCH)` с безопасным фоллбэком в `0`.
///
/// # Аргументы
/// Нет.
///
/// # Возвращает
/// `u128` — миллисекунды с 1970-01-01 UTC.
///
/// # Роль и связи
/// Внутренний хелпер для проверки TTL сессий и метки `updatedAt`.
fn now_unix_ms() -> u128 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_millis())
        .unwrap_or(0)
}
