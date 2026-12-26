//! DTO-ресурсы модуля Engine (`backend/src/modules/engine/resources.rs`).
//!
//! # Назначение
//! Описывает строгий JSON-контракт (`camelCase`) конфигурации 3D/гео-движка Дананга,
//! совместимый с клиентским загрузчиком `engine/biomes/BiomeRegistry.ts`.

use serde::Serialize;

/// Профиль кривой прозрачности и порогов зума Altitude LOD.
#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct AltitudeLodProfileDto {
    /// Дальний обзорный зум города.
    pub far_zoom: f64,
    /// Средний районный зум.
    pub mid_zoom: f64,
    /// Ближний квартальный зум.
    pub near_zoom: f64,
    /// Наземный 3D-масштаб.
    pub ground_zoom: f64,
    /// Прозрачность цветовых зон на дальнем зуме.
    pub zone_far_opacity: f64,
    /// Прозрачность цветовых зон на среднем зуме.
    pub zone_mid_opacity: f64,
    /// Прозрачность цветовых зон на ближнем зуме.
    pub zone_near_opacity: f64,
    /// Прозрачность цветовых зон у земли.
    pub zone_ground_opacity: f64,
    /// Прозрачность выбранного района издалека.
    pub selected_far_opacity: f64,
    /// Прозрачность выбранного района у земли.
    pub selected_ground_opacity: f64,
    /// Зум начала проявления текстур биомов.
    pub biome_fade_start_zoom: f64,
    /// Зум полного проявления текстур биомов.
    pub biome_fade_end_zoom: f64,
}

/// Запись одного GTA-биома 3D-карты Дананга.
#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct BiomeItemDto {
    /// Уникальный идентификатор биома.
    pub id: &'static str,
    /// Программный ключ слоя в `engine/biomes`.
    pub key: &'static str,
    /// Группа картографических слоёв (`roads`, `blocks`, `concrete`, `parks`, ...).
    pub layer_group: &'static str,
    /// Идентификатор процедурной текстуры.
    pub texture_id: &'static str,
    /// Тип генератора текстуры.
    pub texture_kind: &'static str,
    /// Название на русском языке.
    pub title_ru: &'static str,
    /// Название на английском языке.
    pub title_en: &'static str,
    /// Название на вьетнамском языке.
    pub title_vi: &'static str,
    /// Базовый цвет поверхности в HEX.
    pub base_hex: &'static str,
    /// Акцентный цвет разметки/элементов в HEX.
    pub accent_hex: &'static str,
    /// Минимальный зум отображения биома.
    pub min_zoom: f64,
    /// Максимальная непрозрачность слоя.
    pub max_opacity: f64,
    /// Включён ли биом по умолчанию.
    pub default_enabled: bool,
    /// Порядок отрисовки (от подложки к верхним слоям).
    pub sort_order: u8,
}

/// Полный DTO-ресурс конфигурации игрового движка (`GET /api/v1/engine/config`).
#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct EngineConfigResource {
    /// Версия контракта таблиц движка.
    pub version: &'static str,
    /// Источник данных (`"rust-backend-engine-tables"`).
    pub source: &'static str,
    /// Эталонный профиль Altitude LOD.
    pub lod_profile: AltitudeLodProfileDto,
    /// Полный список 12 GTA-биомов.
    pub biomes: Vec<BiomeItemDto>,
    /// Дополнительные переопределения зон (по умолчанию пустой список).
    pub zones: Vec<serde_json::Value>,
}

/// DTO-обёртка для ответа `GET /api/v1/engine/biomes`.
#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct BiomesListResource {
    /// Количество биомов.
    pub total: usize,
    /// Источник данных.
    pub source: &'static str,
    /// Список 12 биомов.
    pub biomes: Vec<BiomeItemDto>,
}

/// DTO-обёртка для ответа `GET /api/v1/engine/zones`.
#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ZonesListResource {
    /// Источник данных.
    pub source: &'static str,
    /// Переопределения зон.
    pub zones: Vec<serde_json::Value>,
}
