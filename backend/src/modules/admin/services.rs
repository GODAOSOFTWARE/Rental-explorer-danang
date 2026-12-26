//! Бизнес-сервис модуля Admin (`backend/src/modules/admin/services.rs`).
//!
//! # Назначение
//! Хранит Argon2id-хэш администратора, управляет TTL-сессиями (`leam_admin_session`)
//! и выполняет проверку паролей с защитой от атак по времени (`subtle` + `dummy_password_check`).

use crate::config::env::{AppConfig, ADMIN_COOKIE};
use crate::http::cookies::parse_cookies;
use crate::http::error::ApiError;
use crate::security::crypto::{
    dummy_password_check, generate_secure_token, hash_password, safe_equal, verify_password,
};
use axum::http::HeaderMap;
use std::collections::HashMap;
use std::sync::{Arc, RwLock};
use std::time::{SystemTime, UNIX_EPOCH};

/// Время жизни административной сессии (24 часа в миллисекундах).
const ADMIN_SESSION_TTL_MS: u128 = 86_400_000;

/// Сохранённые учётные данные bootstrap-администратора (только Argon2id PHC-хэш, без открытого пароля).
#[derive(Debug, Clone)]
struct AdminCreds {
    /// Логин администратора.
    login: String,
    /// Argon2id PHC-хэш со случайной солью.
    password_hash: String,
}

/// Запись активной административной сессии.
#[derive(Debug, Clone)]
struct AdminSession {
    /// Логин вошедшего администратора.
    login: String,
    /// Время истечения сессии (Unix ms).
    expires_at_ms: u128,
}

/// Потокобезопасный сервис админ-авторизации.
pub struct AdminService {
    /// Конфигурация приложения (содержит опциональные `ADMIN_LOGIN` / `ADMIN_PASSWORD`).
    config: Arc<AppConfig>,
    /// Хранилище активных админ-сессий (`sid -> AdminSession`).
    sessions: RwLock<HashMap<String, AdminSession>>,
    /// Учётные данные bootstrap-администратора (Argon2id).
    creds: RwLock<Option<AdminCreds>>,
}

impl AdminService {
    /// Создаёт новый экземпляр [`AdminService`].
    ///
    /// # Аргументы
    /// - `config` — разделяемая конфигурация `Arc<AppConfig>`.
    ///
    /// # Возвращает
    /// Новый [`AdminService`].
    ///
    /// # Роль и связи
    /// Хранится в [`crate::app::AppState`].
    pub fn new(config: Arc<AppConfig>) -> Self {
        Self {
            config,
            sessions: RwLock::new(HashMap::new()),
            creds: RwLock::new(None),
        }
    }

    /// Проверяет, настроена ли учётная запись администратора через ENV или `bootstrap`.
    ///
    /// # Как работает
    /// Возвращает `true`, если заданы `ADMIN_LOGIN` + `ADMIN_PASSWORD` либо ранее выполнен `bootstrap`.
    ///
    /// # Аргументы
    /// - `&self` — экземпляр сервиса.
    ///
    /// # Возвращает
    /// `bool`.
    ///
    /// # Роль и связи
    /// Используется в [`super::controllers::status`] и [`super::controllers::bootstrap`].
    pub fn is_configured(&self) -> bool {
        let env_ready =
            self.config.admin_login.is_some() && self.config.admin_password.is_some();
        let bootstrapped = self
            .creds
            .read()
            .ok()
            .map(|guard| guard.is_some())
            .unwrap_or(false);
        env_ready || bootstrapped
    }

    /// Извлекает логин активного администратора по HttpOnly cookie `leam_admin_session`.
    ///
    /// # Как работает
    /// Парсит cookie, проверяет наличие и TTL сессии, удаляет истёкшие записи.
    ///
    /// # Аргументы
    /// - `&self` — экземпляр сервиса;
    /// - `headers` — карта заголовков HTTP-запроса.
    ///
    /// # Возвращает
    /// `Some(String)` с логином администратора или `None`.
    ///
    /// # Роль и связи
    /// Используется в [`super::controllers::status`].
    pub fn get_admin_login(&self, headers: &HeaderMap) -> Option<String> {
        let sid = parse_cookies(headers).remove(ADMIN_COOKIE)?;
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
        Some(entry.login)
    }

    /// Выполняет первичную инициализацию администратора (Argon2id) и создаёт сессию.
    ///
    /// # Как работает
    /// Хэширует пароль через OWASP Argon2id ([`hash_password`]), сохраняет в `self.creds`
    /// и выпускает 24-байтный криптостойкий `sid`.
    ///
    /// # Аргументы
    /// - `&self` — экземпляр сервиса;
    /// - `login` — валидированный логин администратора;
    /// - `password` — валидированный пароль администратора.
    ///
    /// # Возвращает
    /// `Result<String, ApiError>` — новый `sid` для `Set-Cookie`.
    ///
    /// # Роль и связи
    /// Вызывается из [`super::controllers::bootstrap`].
    pub fn bootstrap(&self, login: String, password: String) -> Result<String, ApiError> {
        if self.is_configured() {
            return Err(ApiError::Conflict(
                "Admin account is already configured".to_string(),
            ));
        }

        let password_hash = hash_password(&password)?;
        if let Ok(mut guard) = self.creds.write() {
            *guard = Some(AdminCreds {
                login: login.clone(),
                password_hash,
            });
        }
        Ok(self.create_session(login))
    }

    /// Проверяет логин и пароль администратора за постоянное время и выпускает сессию.
    ///
    /// # Как работает
    /// - Если заданы `ADMIN_LOGIN`/`ADMIN_PASSWORD` в ENV — сравнивает через [`safe_equal`] (`subtle`).
    /// - Если администратор создан через `bootstrap` — проверяет логин через [`safe_equal`] и пароль
    ///   через Argon2id [`verify_password`].
    /// - При отсутствии учётной записи выполняет [`dummy_password_check`] для защиты от timing-атак.
    ///
    /// # Аргументы
    /// - `&self` — экземпляр сервиса;
    /// - `login` — введённый логин;
    /// - `password` — введённый пароль.
    ///
    /// # Возвращает
    /// `Some(String)` (`sid` новой сессии) при успехе или `None` при неверных учётных данных.
    ///
    /// # Роль и связи
    /// Вызывается из [`super::controllers::login`] после проверки [`crate::security::rate_limit::AdminRateLimiter`].
    pub fn authenticate(&self, login: &str, password: &str) -> Option<String> {
        let valid = match (&self.config.admin_login, &self.config.admin_password) {
            (Some(env_login), Some(env_password)) => {
                safe_equal(login, env_login) && safe_equal(password, env_password)
            }
            _ => {
                let stored = self.creds.read().ok().and_then(|g| g.clone());
                match stored {
                    Some(creds) => {
                        let login_ok = safe_equal(login, &creds.login);
                        let pass_ok = verify_password(&creds.password_hash, password);
                        login_ok && pass_ok
                    }
                    None => {
                        dummy_password_check(password);
                        false
                    }
                }
            }
        };

        if !valid {
            return None;
        }
        Some(self.create_session(login.to_string()))
    }

    /// Удаляет активную административную сессию при выходе.
    ///
    /// # Как работает
    /// Извлекает `leam_admin_session` из заголовка `Cookie` и удаляет запись из `self.sessions`.
    ///
    /// # Аргументы
    /// - `&self` — экземпляр сервиса;
    /// - `headers` — карта заголовков HTTP-запроса.
    ///
    /// # Возвращает
    /// `()`.
    ///
    /// # Роль и связи
    /// Вызывается из [`super::controllers::logout`].
    pub fn logout(&self, headers: &HeaderMap) {
        if let Some(sid) = parse_cookies(headers).remove(ADMIN_COOKIE) {
            if let Ok(mut guard) = self.sessions.write() {
                guard.remove(&sid);
            }
        }
    }

    /// Генерирует новый криптостойкий `sid` и сохраняет сессию администратора на 24 часа.
    ///
    /// # Аргументы
    /// - `&self` — экземпляр сервиса;
    /// - `login` — логин администратора.
    ///
    /// # Возвращает
    /// 48-символьный hex `sid`.
    ///
    /// # Роль и связи
    /// Внутренний хелпер [`Self::bootstrap`] и [`Self::authenticate`].
    fn create_session(&self, login: String) -> String {
        let sid = generate_secure_token(24);
        let entry = AdminSession {
            login,
            expires_at_ms: now_unix_ms().saturating_add(ADMIN_SESSION_TTL_MS),
        };
        if let Ok(mut guard) = self.sessions.write() {
            guard.insert(sid.clone(), entry);
        }
        sid
    }
}

/// Возвращает текущее время в миллисекундах Unix epoch без паник.
fn now_unix_ms() -> u128 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_millis())
        .unwrap_or(0)
}
