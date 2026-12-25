//! Разделяемое состояние сервера (`AppState`) и потокобезопасное хранилище сессий/мира.
//!
//! Использует `Arc<RwLock<MemoryStore>>` для сессий OAuth/админа, активных игроков 3D-мира
//! и изменяемого слоя квартир для демонстрации и админских CRUD-методов (`POST`/`PUT`/`PATCH`/`DELETE`).

use crate::config::AppConfig;
use crate::models::{
    ApartmentCatalogDto, AuthSessionUser, LinkedProviderMeta, ResidentProfileRecord,
    WorldPlayerState,
};
use std::collections::HashMap;
use std::sync::{Arc, RwLock};
use std::time::Duration;
use tokio::sync::broadcast;

/// Учётная запись администратора, созданная через `/api/admin/bootstrap` (пароль хранится как scrypt PHC hash).
#[derive(Clone)]
pub struct ClaimedAdmin {
    pub login: String,
    pub password_hash_phc: String,
}

/// Одноразовая запись OAuth `state` для защиты от CSRF и подмены провайдера.
#[derive(Clone)]
pub struct PendingStateEntry {
    pub provider: &'static str,
    pub mode: String,
    pub nonce_hash: String,
    pub code_verifier: Option<String>,
    pub expires_at: u64,
}

/// Статус deep-link входа через Telegram-бота.
#[derive(Clone)]
pub enum TelegramLoginStatus {
    Pending,
    Verified(AuthSessionUser),
}

/// Временная запись ожидания подтверждения входа через Telegram.
#[derive(Clone)]
pub struct TelegramLoginEntry {
    pub status: TelegramLoginStatus,
    pub expires_at: u64,
}

/// Внутрипроцессное хранилище активных сессий, OAuth-состояний, профилей, привязанных соцсетей, 3D-игроков и каталога квартир.
#[derive(Default)]
pub struct MemoryStore {
    pub claimed_admin: Option<ClaimedAdmin>,
    pub admin_sessions: HashMap<String, (String, u64)>,
    pub user_sessions: HashMap<String, (AuthSessionUser, u64)>,
    pub oauth_states: HashMap<String, PendingStateEntry>,
    pub telegram_logins: HashMap<String, TelegramLoginEntry>,
    pub user_profiles: HashMap<String, ResidentProfileRecord>,
    pub linked_providers: HashMap<String, HashMap<String, LinkedProviderMeta>>,
    pub world_players: HashMap<String, WorldPlayerState>,
    /// Лениво инициализируемый список квартир для CRUD-операций (POST/PUT/PATCH/DELETE).
    pub apartments: Option<Vec<ApartmentCatalogDto>>,
}

/// Главный контейнер зависимостей, клонируемый в каждый обработчик Axum.
#[derive(Clone)]
pub struct AppState {
    pub config: AppConfig,
    pub store: Arc<RwLock<MemoryStore>>,
    pub http: reqwest::Client,
    pub world_tx: broadcast::Sender<String>,
}

impl AppState {
    pub fn new(config: AppConfig) -> Self {
        let (world_tx, _) = broadcast::channel::<String>(256);
        let http = reqwest::Client::builder()
            .timeout(Duration::from_secs(12))
            .build()
            .expect("http client");

        Self {
            config,
            store: Arc::new(RwLock::new(MemoryStore::default())),
            http,
            world_tx,
        }
    }
}
