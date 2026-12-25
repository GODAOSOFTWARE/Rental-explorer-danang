//! Таблицы данных игрового/картографического движка (`backend-rust/src/models/world_tables.rs`).
//!
//! Определяет строгие контракты таблиц:
//! - `BiomeTableRow` — реестр биомов карты (асфальт, тротуарная плитка, парки, река, кровли/фасады).
//! - `DistrictZoneTableRow` — реестр цветовых зон районов Дананга (цвета бейджей, акцент выделения, LOD-прозрачности).
//! - `AltitudeLodProfileDto` — кривая плавного подлёта к карте (на отдалении зоны плотно закрашены, при приближении растворяются и проявляют биомы).
//! - `WorldEngineConfigResponse` — сводный снимок конфигурации движка, отдаваемый клиенту через `GET /api/v1/engine/config`.

use serde::{Deserialize, Serialize};

/// Идентификатор биома в таблице движка (`biomes`).
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub enum BiomeKey {
    RoadsAsphalt,
    SecondaryRoads,
    BlocksSidewalk,
    ConcreteIndustrial,
    ParksGrass,
    ForestCanopy,
    MountainsTerrain,
    SandBeach,
    WaterRiver,
    BuildingsMaterial,
    StreetPropsLighting,
    CityPoiBiomes,
}

/// Тип процедурной текстуры, синтезируемой фабрикой `BiomeTextureFactory` на клиенте.
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum BiomeTextureKind {
    RoadAsphalt,
    RoadSecondary,
    RoadWalkway,
    SidewalkTile,
    ConcreteSlab,
    RunwayConcrete,
    GrassPark,
    ForestCanopy,
    MountainRock,
    VegetationPalm,
    SandBeach,
    WaterRiver,
    BuildingRoof,
}

/// Строка таблицы `biomes` — декларативное описание одного визуального биома карты и 3D-сцены.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct BiomeTableRow {
    pub id: String,
    pub key: BiomeKey,
    pub layer_group: String,
    pub texture_id: String,
    pub texture_kind: BiomeTextureKind,
    pub title_ru: String,
    pub title_en: String,
    pub title_vi: String,
    pub description_ru: String,
    pub description_en: String,
    pub base_hex: String,
    pub accent_hex: String,
    pub min_zoom: f64,
    pub max_opacity: f64,
    pub default_enabled: bool,
    pub sort_order: u32,
}

/// Строка таблицы `district_zones` — цветовая привязка района Дананга к бейджу и полигону карты.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DistrictZoneTableRow {
    pub id: String,
    pub osm_relation_id: Option<String>,
    pub name_ru: String,
    pub name_en: String,
    pub name_vi: String,
    /// Точный цвет бейджа и плотной заливки зоны на дальнем масштабе.
    pub badge_hex: String,
    /// Тёмный акцентный цвет при выборе района пользователем.
    pub selected_dark_hex: String,
    pub has_hero_residence: bool,
    pub sort_order: u32,
}

/// Кривая высоты/приближения (Altitude Fly-In LOD):
/// на дальнем масштабе зоны районов плотно закрашены (`far_opacity`),
/// а по мере приближения плавно становятся прозрачными, открывая детальные биомы (`biome_fade_start` -> `biome_fade_end`).
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AltitudeLodProfileDto {
    pub far_zoom: f64,
    pub mid_zoom: f64,
    pub near_zoom: f64,
    pub ground_zoom: f64,
    pub zone_far_opacity: f64,
    pub zone_mid_opacity: f64,
    pub zone_near_opacity: f64,
    pub zone_ground_opacity: f64,
    pub selected_far_opacity: f64,
    pub selected_ground_opacity: f64,
    pub biome_fade_start_zoom: f64,
    pub biome_fade_end_zoom: f64,
}

/// Сводный ответ API `GET /api/v1/engine/config` для инициализации фабрик движка.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct WorldEngineConfigResponse {
    pub version: String,
    pub source: String,
    pub lod_profile: AltitudeLodProfileDto,
    pub biomes: Vec<BiomeTableRow>,
    pub district_zones: Vec<DistrictZoneTableRow>,
}
