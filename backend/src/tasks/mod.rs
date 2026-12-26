//! CLI-задачи Rust-фреймворка (`backend/src/tasks/mod.rs`).
//!
//! Аналог Artisan-команд в Laravel и `cargo loco task` в Loco.rs:
//! - [`seed_biomes`] — выгрузка и сидирование таблицы 12 GTA-биомов;
//! - [`doctor`] — аудит конфигурации, безопасности и целостности движка.

pub mod doctor;
pub mod seed_biomes;

use crate::config::env::AppConfig;
use std::error::Error;

/// Запускает CLI-задачу по её имени (`haviland-backend task <name>`).
///
/// # Как работает
/// Сопоставляет `name` с зарегистрированными модулями задач и возвращает понятную ошибку
/// для неизвестных команд.
///
/// # Аргументы
/// - `name` — имя задачи (`"seed_biomes"`, `"doctor"`);
/// - `config` — текущая конфигурация [`AppConfig`].
///
/// # Возвращает
/// `Result<(), Box<dyn Error + Send + Sync>>`.
///
/// # Роль и связи
/// Вызывается из `src/main.rs`.
pub fn run_task(name: &str, config: &AppConfig) -> Result<(), Box<dyn Error + Send + Sync>> {
    match name {
        "seed_biomes" => seed_biomes::run(),
        "doctor" => doctor::run(config),
        other => Err(format!(
            "Неизвестная задача '{other}'. Доступные задачи: seed_biomes, doctor"
        )
        .into()),
    }
}
