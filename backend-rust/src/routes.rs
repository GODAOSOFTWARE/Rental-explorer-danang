//! Центральная таблица маршрутов (аналог `routes/api.php` в Laravel).
//!
//! Регистрирует все публичные и защищённые HTTP-методы (`GET`, `POST`, `PUT`, `PATCH`, `DELETE`),
//! а также WebSocket-канал 3D-мира и раздачу статического фронтенда из `dist/`.

use crate::controllers::{admin, auth, catalog, firestore, health, world, world_tables};
use crate::state::AppState;
use axum::routing::{get, post, put};
use axum::Router;
use tower_http::services::{ServeDir, ServeFile};

/// Собирает и возвращает настроенный `axum::Router` со всеми REST/WS эндпоинтами и fallback на SPA.
pub fn build(state: AppState) -> Router {
    let serve_static_dir = state.config.serve_static_dir.clone();

    let mut app = Router::new()
        // --- Core / Protocol Metadata ---
        .route("/api/health", get(health::health))
        .route("/api/schema", get(health::schema))
        .route("/api/openapi.json", get(health::openapi_json))
        // --- World & Map Engine Tables API (Biomes, District Zones, Altitude Fly-In LOD) ---
        .route("/api/v1/engine/config", get(world_tables::engine_config))
        .route("/api/v1/engine/biomes", get(world_tables::engine_biomes))
        .route("/api/v1/engine/zones", get(world_tables::engine_zones))
        // --- Public Catalog API (Company -> Owner -> Building -> Apartments) ---
        .route("/api/v1/public/catalog", get(catalog::public_catalog))
        .route("/api/v1/public/companies", get(catalog::public_companies))
        .route(
            "/api/v1/public/buildings/:buildingId/apartments",
            get(catalog::public_building_apartments),
        )
        .route(
            "/api/v1/public/owners/:ownerId/portfolio",
            get(catalog::public_owner_portfolio),
        )
        // --- Admin CRUD API (POST / PUT / PATCH / DELETE — требует leam_admin_session) ---
        .route("/api/v1/apartments", post(catalog::create_apartment))
        .route(
            "/api/v1/apartments/:apartmentId",
            put(catalog::replace_apartment)
                .patch(catalog::patch_apartment)
                .delete(catalog::delete_apartment),
        )
        // --- Legacy compatibility routes ---
        .route("/api/buildings", get(catalog::list_buildings))
        .route("/api/apartments", get(catalog::list_apartments))
        // --- Realtime 3D World (REST snapshot + WebSocket) ---
        .route("/api/world/players", get(world::list_players))
        .route("/api/ws/world", get(world::ws_upgrade))
        // --- Multi-Provider Auth (Email, Google, Apple, Telegram, Phone/SMS, Yandex, VK, Facebook, Instagram, Threads) ---
        .route("/api/auth/providers", get(auth::providers))
        .route("/api/auth/login", post(auth::login))
        .route("/api/auth/session", get(auth::session))
        .route("/api/auth/status", get(auth::status))
        .route("/api/auth/logout", post(auth::logout))
        .route(
            "/api/auth/profile",
            get(auth::get_profile).put(auth::update_profile),
        )
        .route("/api/auth/linked", get(auth::get_linked))
        .route(
            "/api/auth/linked/:providerId",
            axum::routing::delete(auth::unlink_provider),
        )
        .route("/api/auth/url/yandex", get(auth::url_yandex))
        .route("/auth/callback/yandex", get(auth::callback_yandex))
        .route("/auth/callback/yandex/", get(auth::callback_yandex))
        .route("/api/auth/url/vk", get(auth::url_vk))
        .route("/auth/callback/vk", get(auth::callback_vk))
        .route("/auth/callback/vk/", get(auth::callback_vk))
        .route("/api/auth/url/facebook", get(auth::url_facebook))
        .route("/auth/callback/facebook", get(auth::callback_facebook))
        .route("/auth/callback/facebook/", get(auth::callback_facebook))
        .route("/api/auth/url/instagram", get(auth::url_instagram))
        .route("/auth/callback/instagram", get(auth::callback_instagram))
        .route("/auth/callback/instagram/", get(auth::callback_instagram))
        .route("/api/auth/url/threads", get(auth::url_threads))
        .route("/auth/callback/threads", get(auth::callback_threads))
        .route("/auth/callback/threads/", get(auth::callback_threads))
        .route("/api/auth/telegram/verify", post(auth::telegram_verify))
        .route("/api/auth/telegram/start", post(auth::telegram_start))
        .route("/api/auth/telegram/poll", get(auth::telegram_poll))
        .route("/api/auth/telegram/webhook", post(auth::telegram_webhook))
        // --- Admin Console (scrypt + env override) ---
        .route("/api/admin/status", get(admin::status))
        .route("/api/admin/bootstrap", post(admin::bootstrap))
        .route("/api/admin/login", post(admin::login))
        .route("/api/admin/logout", post(admin::logout))
        // --- Firestore REST Proxy ---
        .route("/api/firestore/list", get(firestore::proxy_list))
        .with_state(state);

    if let Some(dist_dir) = serve_static_dir {
        tracing::info!("Serving static frontend from {}", dist_dir.display());
        let index_file = dist_dir.join("index.html");
        app = app.fallback_service(
            ServeDir::new(dist_dir).not_found_service(ServeFile::new(index_file)),
        );
    } else {
        tracing::warn!("Static frontend directory not found; serving API routes only");
    }

    app
}
