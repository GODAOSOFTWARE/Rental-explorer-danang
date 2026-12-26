//! Ядро фреймворка приложения (`backend/src/app.rs`).
//!
//! # Назначение
//! Реализует жизненный цикл в стиле **Loco.rs** (`AppHooks` + `AppState`), собирает корневой
//! `axum::Router`, навешивает защитные слои **Tower-HTTP** (`X-Content-Type-Options: nosniff`,
//! `X-Frame-Options: DENY`, `DefaultBodyLimit`, `TimeoutLayer`, `TraceLayer`) и подключает
//! раздачу статического Vue 3 SPA (`dist/index.html`) в production-режиме.

use crate::config::env::{AppConfig, MAX_BODY_BYTES};
use crate::http::router::build_api_router;
use crate::modules::admin::services::AdminService;
use crate::modules::auth::services::AuthService;
use crate::modules::catalog::services::CatalogService;
use crate::modules::engine::services::EngineService;
use crate::security::rate_limit::AdminRateLimiter;
use async_trait::async_trait;
use axum::extract::DefaultBodyLimit;
use axum::http::{header, HeaderValue};
use axum::Router;
use std::error::Error;
use std::path::Path;
use std::sync::Arc;
use std::time::Duration;
use tokio::net::TcpListener;
use tower::timeout::TimeoutLayer;
use tower_http::services::{ServeDir, ServeFile};
use tower_http::set_header::SetResponseHeaderLayer;
use tower_http::trace::TraceLayer;

/// Единое потокобезопасное состояние приложения (`AppContext` / `AppState`),
/// передаваемое во все контроллеры через `axum::extract::State<AppState>`.
#[derive(Clone)]
pub struct AppState {
    /// Загруженная конфигурация среды и секретов из ENV.
    pub config: Arc<AppConfig>,
    /// Сервис таблиц 12 GTA-биомов и профиля Altitude LOD.
    pub engine: Arc<EngineService>,
    /// Сервис пользовательских сессий, профилей и OAuth-провайдеров.
    pub auth: Arc<AuthService>,
    /// Сервис административной авторизации и Argon2id-хэшей.
    pub admin: Arc<AdminService>,
    /// Сервис публичного каталога недвижимости.
    pub catalog: Arc<CatalogService>,
    /// IP-лимитер защиты от brute-force атак на вход администратора.
    pub rate_limiter: Arc<AdminRateLimiter>,
}

impl AppState {
    /// Инициализирует контейнер зависимостей приложения из [`AppConfig`].
    ///
    /// # Как работает
    /// Оборачивает конфигурацию, все доменные сервисы и rate-limiter в `Arc` для дешёвого
    /// клонирования между потоками Tokio.
    ///
    /// # Аргументы
    /// - `config` — конфигурация приложения [`AppConfig`].
    ///
    /// # Возвращает
    /// Готовый экземпляр [`AppState`].
    ///
    /// # Роль и связи
    /// Используется в [`HavilandApp::build_router`] и в интеграционных тестах `tests/integration_security.rs`.
    pub fn new(config: AppConfig) -> Self {
        let cfg = Arc::new(config);
        Self {
            engine: Arc::new(EngineService::new()),
            auth: Arc::new(AuthService::new(Arc::clone(&cfg))),
            admin: Arc::new(AdminService::new(Arc::clone(&cfg))),
            catalog: Arc::new(CatalogService::new()),
            rate_limiter: Arc::new(AdminRateLimiter::new()),
            config: cfg,
        }
    }
}

/// Трейт жизненного цикла фреймворка (архитектурный паттерн `loco_rs::app::Hooks`).
#[async_trait]
pub trait AppHooks {
    /// Возвращает имя приложения.
    fn app_name() -> &'static str;
    /// Возвращает версию приложения из `Cargo.toml`.
    fn app_version() -> &'static str;
    /// Возвращает список зарегистрированных маршрутов для CLI-команды `routes`.
    fn route_table() -> &'static [&'static str];
    /// Собирает корневой Axum-роутер со всеми слоями безопасности и опциональной раздачей SPA.
    fn build_router(state: AppState) -> Router;
    /// Запускает TCP-сервер Axum на адресе из [`AppConfig`].
    async fn serve(config: AppConfig) -> Result<(), Box<dyn Error + Send + Sync>>;
}

/// Главная структура приложения HAVILAND · Lê Am Residence.
pub struct HavilandApp;

#[async_trait]
impl AppHooks for HavilandApp {
    /// Возвращает имя crate-приложения.
    ///
    /// # Аргументы
    /// Нет.
    ///
    /// # Возвращает
    /// Статическую строку имени crate.
    ///
    /// # Роль и связи
    /// Используется в диагностике (`tasks/doctor.rs`) и логах запуска.
    fn app_name() -> &'static str {
        env!("CARGO_PKG_NAME")
    }

    /// Возвращает версию приложения из `Cargo.toml`.
    ///
    /// # Аргументы
    /// Нет.
    ///
    /// # Возвращает
    /// Статическую строку версии.
    ///
    /// # Роль и связи
    /// Отдаётся в `GET /api/health` и логах старта сервера.
    fn app_version() -> &'static str {
        env!("CARGO_PKG_VERSION")
    }

    /// Возвращает полный список маршрутов REST API для команды `haviland-backend routes`.
    ///
    /// # Аргументы
    /// Нет.
    ///
    /// # Возвращает
    /// Срез строк формата `"METHOD /api/..."`.
    ///
    /// # Роль и связи
    /// Вызывается из `src/main.rs` при выполнении `cargo run -- routes`.
    fn route_table() -> &'static [&'static str] {
        &[
            "GET    /api/health",
            "GET    /api/v1/health",
            "GET    /api/v1/engine/config",
            "GET    /api/v1/engine/biomes",
            "GET    /api/v1/engine/zones",
            "GET    /api/auth/providers",
            "GET    /api/auth/me",
            "POST   /api/auth/logout",
            "GET    /api/auth/profile",
            "PUT    /api/auth/profile",
            "GET    /api/auth/linked",
            "DELETE /api/auth/linked/{provider}",
            "GET    /api/auth/url/{provider}",
            "POST   /api/auth/telegram/start",
            "GET    /api/admin/status",
            "POST   /api/admin/bootstrap",
            "POST   /api/admin/login",
            "POST   /api/admin/logout",
            "GET    /api/catalog/public",
        ]
    }

    /// Собирает полный Axum 0.8 роутер с защитными middleware Tower-HTTP и SPA fallback.
    ///
    /// # Как работает
    /// 1. Монтирует центральный роутер `/api/*` из [`build_api_router`].
    /// 2. Если существует директория `serve_static_dir/index.html` (production), добавляет
    ///    `ServeDir` с SPA-фоллбэком на `index.html`.
    /// 3. Навешивает слои безопасности: `DefaultBodyLimit(64 KiB)`, `TimeoutLayer(30s)`,
    ///    `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY` и `TraceLayer`.
    ///
    /// # Аргументы
    /// - `state` — контейнер [`AppState`].
    ///
    /// # Возвращает
    /// Полностью сконфигурированный [`axum::Router`].
    ///
    /// # Роль и связи
    /// Вызывается в [`HavilandApp::serve`] и в интеграционных тестах `tests/integration_security.rs`.
    fn build_router(state: AppState) -> Router {
        let static_dir = state.config.serve_static_dir.clone();
        let mut router = build_api_router().with_state(state);

        let index_path = format!("{static_dir}/index.html");
        if Path::new(&index_path).exists() {
            let spa_service = ServeDir::new(&static_dir).not_found_service(ServeFile::new(index_path));
            router = router.fallback_service(spa_service);
        }

        router
            .layer(DefaultBodyLimit::max(MAX_BODY_BYTES))
            .layer(TimeoutLayer::new(Duration::from_secs(30)))
            .layer(SetResponseHeaderLayer::if_not_present(
                header::X_CONTENT_TYPE_OPTIONS,
                HeaderValue::from_static("nosniff"),
            ))
            .layer(SetResponseHeaderLayer::if_not_present(
                header::X_FRAME_OPTIONS,
                HeaderValue::from_static("DENY"),
            ))
            .layer(TraceLayer::new_for_http())
    }

    /// Запускает production/dev HTTP-сервер Axum на сокете `BIND_HOST:PORT`.
    ///
    /// # Как работает
    /// Инициализирует [`AppState`], собирает роутер через [`Self::build_router`], открывает
    /// [`TcpListener`] и передаёт управление `axum::serve`.
    ///
    /// # Аргументы
    /// - `config` — загруженная конфигурация [`AppConfig`].
    ///
    /// # Возвращает
    /// `Ok(())` при корректной остановке сервера или ошибку привязки сокета.
    ///
    /// # Роль и связи
    /// Вызывается из `src/main.rs` по команде `haviland-backend start`.
    async fn serve(config: AppConfig) -> Result<(), Box<dyn Error + Send + Sync>> {
        let addr = config.socket_addr();
        let mode = if config.is_prod { "production" } else { "development" };
        let state = AppState::new(config);
        let router = Self::build_router(state);

        let listener = TcpListener::bind(&addr).await?;
        tracing::info!(
            app = Self::app_name(),
            version = Self::app_version(),
            mode = mode,
            addr = %addr,
            "Rust MVC-сервер HAVILAND запущен"
        );

        axum::serve(listener, router).await?;
        Ok(())
    }
}
