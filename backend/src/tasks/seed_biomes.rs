//! CLI-задача `seed_biomes` (`backend/src/tasks/seed_biomes.rs`).
//!
//! Проверяет и выводит эталонную таблицу 12 GTA-биомов Дананга из [`crate::modules::engine::services::EngineService`].

use crate::modules::engine::services::EngineService;
use std::error::Error;

/// Выполняет задачу проверки и выгрузки 12 GTA-биомов для сидирования БД.
///
/// # Как работает
/// Загружает [`crate::modules::engine::resources::EngineConfigResource`], проверяет наличие
/// ровно 12 биомов и печатает их порядок, ключи и HEX-палитру в stdout.
///
/// # Аргументы
/// Нет.
///
/// # Возвращает
/// `Ok(())` при целостной таблице или ошибку при несоответствии.
///
/// # Роль и связи
/// Запускается через `cargo run -- task seed_biomes`.
pub fn run() -> Result<(), Box<dyn Error + Send + Sync>> {
    let service = EngineService::new();
    let cfg = service.get_config();
    if cfg.biomes.len() != 12 {
        return Err(format!("Ожидалось 12 биомов, получено {}", cfg.biomes.len()).into());
    }

    println!(
        "[seed_biomes] Версия таблиц: {} (источник: {})",
        cfg.version, cfg.source
    );
    for biome in &cfg.biomes {
        println!(
            "  #{:02} {:<24} group={:<10} base={} accent={} minZoom={:.1}",
            biome.sort_order,
            biome.key,
            biome.layer_group,
            biome.base_hex,
            biome.accent_hex,
            biome.min_zoom
        );
    }
    println!("[seed_biomes] Готово: 12/12 биомов валидны.");
    Ok(())
}
