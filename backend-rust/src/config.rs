//! Конфигурация приложения, загружаемая из переменных окружения и `firebase-applet-config.json`.
//!
//! Все секреты (Yandex, VK, Telegram, Admin) читаются исключительно из `process.env`
//! и никогда не отправляются на клиент.

use serde_json::Value;
use std::env;
use std::path::PathBuf;
use url::Url;

/// Глобальная неизменяемая конфигурация сервера, передаваемая через `AppState`.
#[derive(Clone)]
pub struct AppConfig {
    pub app_url: String,
    pub expected_origin: String,
    pub firestore_project_id: String,
    pub firestore_database_id: String,
    pub yandex_client_id: String,
    pub yandex_client_secret: String,
    pub vk_client_id: String,
    pub facebook_client_id: String,
    pub facebook_client_secret: String,
    pub instagram_client_id: String,
    pub instagram_client_secret: String,
    pub threads_client_id: String,
    pub threads_client_secret: String,
    pub telegram_bot_username: String,
    pub telegram_bot_token: String,
    pub telegram_webhook_secret: String,
    pub admin_login: Option<String>,
    pub admin_password: Option<String>,
    pub serve_static_dir: Option<PathBuf>,
    pub bind_host: String,
    pub port: u16,
}

fn extract_origin(app_url: &str) -> String {
    Url::parse(app_url)
        .map(|u| u.origin().ascii_serialization())
        .unwrap_or_else(|_| app_url.to_string())
}

fn read_firebase_config_fallback() -> (String, String) {
    let raw = match std::fs::read_to_string("firebase-applet-config.json") {
        Ok(s) => s,
        Err(_) => return (String::new(), String::new()),
    };
    let parsed: Value = match serde_json::from_str(&raw) {
        Ok(v) => v,
        Err(_) => return (String::new(), String::new()),
    };
    let project_id = parsed
        .get("projectId")
        .and_then(|v| v.as_str())
        .unwrap_or("")
        .to_string();
    let db_id = parsed
        .get("firestoreDatabaseId")
        .and_then(|v| v.as_str())
        .unwrap_or("")
        .to_string();
    (project_id, db_id)
}

impl AppConfig {
    pub fn from_env() -> Self {
        let app_url = env::var("APP_URL")
            .unwrap_or_else(|_| "http://localhost:3000".into())
            .trim_end_matches('/')
            .to_string();
        let expected_origin = extract_origin(&app_url);

        let serve_static_dir = env::var("SERVE_STATIC_DIR")
            .ok()
            .filter(|s| !s.trim().is_empty())
            .map(PathBuf::from)
            .or_else(|| {
                let p = PathBuf::from("dist");
                if p.exists() {
                    Some(p)
                } else {
                    None
                }
            })
            .filter(|p| p.exists());

        let (fb_project_fallback, fb_db_fallback) = read_firebase_config_fallback();
        let firestore_project_id = env::var("FIREBASE_PROJECT_ID")
            .ok()
            .filter(|s| !s.trim().is_empty())
            .unwrap_or(fb_project_fallback);
        let firestore_database_id = env::var("FIRESTORE_DATABASE_ID")
            .ok()
            .filter(|s| !s.trim().is_empty())
            .unwrap_or(fb_db_fallback);

        let bind_host = env::var("BIND_HOST").unwrap_or_else(|_| "0.0.0.0".into());
        let port: u16 = env::var("PORT")
            .ok()
            .and_then(|s| s.parse().ok())
            .unwrap_or(3000);

        Self {
            app_url,
            expected_origin,
            firestore_project_id,
            firestore_database_id,
            yandex_client_id: env::var("YANDEX_CLIENT_ID").unwrap_or_default(),
            yandex_client_secret: env::var("YANDEX_CLIENT_SECRET").unwrap_or_default(),
            vk_client_id: env::var("VK_CLIENT_ID").unwrap_or_default(),
            facebook_client_id: env::var("FACEBOOK_CLIENT_ID").unwrap_or_default(),
            facebook_client_secret: env::var("FACEBOOK_CLIENT_SECRET").unwrap_or_default(),
            instagram_client_id: env::var("INSTAGRAM_CLIENT_ID").unwrap_or_default(),
            instagram_client_secret: env::var("INSTAGRAM_CLIENT_SECRET").unwrap_or_default(),
            threads_client_id: env::var("THREADS_CLIENT_ID").unwrap_or_default(),
            threads_client_secret: env::var("THREADS_CLIENT_SECRET").unwrap_or_default(),
            telegram_bot_username: env::var("TELEGRAM_BOT_USERNAME")
                .unwrap_or_default()
                .trim()
                .trim_start_matches('@')
                .to_string(),
            telegram_bot_token: env::var("TELEGRAM_BOT_TOKEN").unwrap_or_default(),
            telegram_webhook_secret: env::var("TELEGRAM_WEBHOOK_SECRET").unwrap_or_default(),
            admin_login: env::var("ADMIN_LOGIN").ok().filter(|s| s.trim().len() >= 3),
            admin_password: env::var("ADMIN_PASSWORD").ok().filter(|s| s.len() >= 6),
            serve_static_dir,
            bind_host,
            port,
        }
    }

    pub fn firestore_base_url(&self) -> String {
        format!(
            "https://firestore.googleapis.com/v1/projects/{}/databases/{}/documents",
            self.firestore_project_id, self.firestore_database_id
        )
    }
}
