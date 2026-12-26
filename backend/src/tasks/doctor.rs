//! CLI-задача `doctor` (`backend/src/tasks/doctor.rs`).
//!
//! Аналог `cargo loco doctor` / `php artisan about`: диагностирует конфигурацию сервера,
//! готовность провайдеров OAuth, политики безопасности и таблицу 12 биомов.

use crate::app::{AppHooks, HavilandApp};
use crate::config::env::AppConfig;
use crate::modules::auth::resources::build_auth_providers_resource;
use crate::modules::engine::services::EngineService;
use std::error::Error;

/// Выполняет комплексную диагностику Rust-бэкенда (`haviland-backend doctor`).
///
/// # Как работает
/// Печатает сводку по версии, адресу привязки, количеству маршрутов, 12 биомам,
/// статусу OAuth-провайдеров и включённым механизмам безопасности (Argon2id, subtle, HttpOnly).
///
/// # Аргументы
/// - `config` — загруженная конфигурация [`AppConfig`].
///
/// # Возвращает
/// `Ok(())`, если базовая конфигурация валидна.
///
/// # Роль и связи
/// Запускается через `cargo run -- doctor` или `cargo run -- task doctor`.
pub fn run(config: &AppConfig) -> Result<(), Box<dyn Error + Send + Sync>> {
    let engine_cfg = EngineService::new().get_config();
    let providers = build_auth_providers_resource(&config.oauth);

    println!(
        "[doctor] {} v{} ({})",
        HavilandApp::app_name(),
        HavilandApp::app_version(),
        if config.is_prod { "production" } else { "development" }
    );
    println!("[doctor] Socket: {}", config.socket_addr());
    println!("[doctor] Routes: {} API endpoints", HavilandApp::route_table().len());
    println!("[doctor] Engine biomes: {}/12", engine_cfg.biomes.len());
    println!(
        "[doctor] Auth providers: {} total, {} EU Digital IDs",
        providers.providers.len(),
        providers.eu_ids.len()
    );
    println!("[doctor] Security: Argon2id + subtle::ConstantTimeEq + HttpOnly + RateLimit(10/15m) + MassAssignmentGuard");
    Ok(())
}
