//! Типизированная конфигурация серверного слоя (`backend/src/config/env.rs`).
//!
//! # Назначение
//! Читает сетевые параметры, флаги среды исполнения, имена защищённых cookie и настройки OAuth/Admin
//! исключительно из переменных окружения (никакого хардкода секретов в исходном коде).

use std::env;

/// Константное имя HttpOnly-cookie пользовательской сессии.
pub const SESSION_COOKIE: &str = "leam_session";

/// Константное имя HttpOnly-cookie административной сессии.
pub const ADMIN_COOKIE: &str = "leam_admin_session";

/// Максимальный допустимый размер тела HTTP-запроса (64 КиБ — защита от DoS).
pub const MAX_BODY_BYTES: usize = 64 * 1024;

/// Снимок конфигурации провайдеров OAuth/Telegram из переменных окружения.
#[derive(Debug, Clone)]
pub struct OAuthEnvConfig {
    /// Client ID Яндекс ID.
    pub yandex_client_id: Option<String>,
    /// Client Secret Яндекс ID (никогда не отдаётся клиенту).
    pub yandex_client_secret: Option<String>,
    /// App ID Facebook.
    pub facebook_client_id: Option<String>,
    /// App Secret Facebook (никогда не отдаётся клиенту).
    pub facebook_client_secret: Option<String>,
    /// Публичное имя Telegram-бота (без `@`).
    pub telegram_bot_username: Option<String>,
    /// Токен Telegram-бота (никогда не отдаётся клиенту).
    pub telegram_bot_token: Option<String>,
}

/// Главная структура конфигурации Rust-бэкенда.
#[derive(Debug, Clone)]
pub struct AppConfig {
    /// Режим работы (`production` или `development`).
    pub is_prod: bool,
    /// Адрес сетевого интерфейса прослушивания (например, `127.0.0.1` или `0.0.0.0`).
    pub bind_host: String,
    /// TCP-порт HTTP-сервера (по умолчанию `5150` в dev, `8080` в prod).
    pub port: u16,
    /// Публичный базовый URL приложения для формирования OAuth `redirect_uri`.
    pub app_url: String,
    /// Путь к директории собранного фронтенда Vue 3 SPA (`dist`).
    pub serve_static_dir: String,
    /// Логин администратора из `ADMIN_LOGIN` (опционально).
    pub admin_login: Option<String>,
    /// Пароль администратора из `ADMIN_PASSWORD` (опционально).
    pub admin_password: Option<String>,
    /// Конфигурация внешних OAuth/Telegram провайдеров.
    pub oauth: OAuthEnvConfig,
}

impl AppConfig {
    /// Загружает конфигурацию из переменных окружения процесса с безопасными значениями по умолчанию.
    ///
    /// # Как работает
    /// 1. Определяет `is_prod` по `RUST_ENV=production` или `NODE_ENV=production`.
    /// 2. Парсит `PORT`, `BIND_HOST`, `APP_URL`, `SERVE_STATIC_DIR`.
    /// 3. Считывает опциональные секреты администратора и OAuth-провайдеров через [`read_non_empty`].
    ///
    /// # Аргументы
    /// Нет.
    ///
    /// # Возвращает
    /// Экземпляр [`AppConfig`], готовый для передачи в [`crate::app::AppState`].
    ///
    /// # Роль и связи
    /// Используется в `src/main.rs`, `src/app.rs`, `modules/auth`, `modules/admin` и `tasks/doctor.rs`.
    pub fn from_env() -> Self {
        let is_prod = matches!(
            env::var("RUST_ENV")
                .or_else(|_| env::var("NODE_ENV"))
                .as_deref(),
            Ok("production")
        );

        let default_port = if is_prod { 8080 } else { 5150 };
        let port = env::var("PORT")
            .ok()
            .and_then(|raw| raw.parse::<u16>().ok())
            .unwrap_or(default_port);

        let bind_host = read_non_empty("BIND_HOST").unwrap_or_else(|| {
            if is_prod {
                "0.0.0.0".to_string()
            } else {
                "127.0.0.1".to_string()
            }
        });

        let app_url = read_non_empty("APP_URL")
            .unwrap_or_else(|| format!("http://localhost:{port}"))
            .trim_end_matches('/')
            .to_string();

        let serve_static_dir =
            read_non_empty("SERVE_STATIC_DIR").unwrap_or_else(|| "../dist".to_string());

        Self {
            is_prod,
            bind_host,
            port,
            app_url,
            serve_static_dir,
            admin_login: read_non_empty("ADMIN_LOGIN"),
            admin_password: read_non_empty("ADMIN_PASSWORD"),
            oauth: OAuthEnvConfig {
                yandex_client_id: read_non_empty("YANDEX_CLIENT_ID"),
                yandex_client_secret: read_non_empty("YANDEX_CLIENT_SECRET"),
                facebook_client_id: read_non_empty("FACEBOOK_CLIENT_ID"),
                facebook_client_secret: read_non_empty("FACEBOOK_CLIENT_SECRET"),
                telegram_bot_username: read_non_empty("TELEGRAM_BOT_USERNAME")
                    .map(|val| val.trim_start_matches('@').to_string()),
                telegram_bot_token: read_non_empty("TELEGRAM_BOT_TOKEN"),
            },
        }
    }

    /// Возвращает строковый адрес сокета формата `host:port`.
    ///
    /// # Как работает
    /// Склеивает `self.bind_host` и `self.port` в адрес для `tokio::net::TcpListener::bind`.
    ///
    /// # Аргументы
    /// - `&self` — текущая конфигурация.
    ///
    /// # Возвращает
    /// Строку вида `"127.0.0.1:5150"` или `"0.0.0.0:8080"`.
    ///
    /// # Роль и связи
    /// Вызывается в [`crate::app::HavilandApp::serve`].
    pub fn socket_addr(&self) -> String {
        format!("{}:{}", self.bind_host, self.port)
    }
}

/// Читает переменную окружения, обрезает пробелы и возвращает `None`, если она пуста.
///
/// # Как работает
/// Вызывает `std::env::var(key)`, отфильтровывает пустые и пробельные строки.
///
/// # Аргументы
/// - `key` — имя переменной окружения.
///
/// # Возвращает
/// `Some(String)` для непустой переменной, иначе `None`.
///
/// # Роль и связи
/// Внутренний хелпер [`AppConfig::from_env`].
fn read_non_empty(key: &str) -> Option<String> {
    env::var(key)
        .ok()
        .map(|val| val.trim().to_string())
        .filter(|val| !val.is_empty())
}
