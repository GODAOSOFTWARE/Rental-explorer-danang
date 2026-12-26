//! Бизнес-сервис модуля Engine (`backend/src/modules/engine/services.rs`).
//!
//! # Назначение
//! Единственный серверный источник правды для профиля высоты подлёта (`AltitudeLodProfileDto`)
//! и реестра 12 GTA-биомов Дананга. Используется контроллером [`super::controllers`] и CLI-задачей `seed_biomes`.

use crate::modules::engine::resources::{
    AltitudeLodProfileDto, BiomeItemDto, EngineConfigResource,
};

/// Сервис таблиц игрового и картографического движка.
#[derive(Debug, Default)]
pub struct EngineService;

impl EngineService {
    /// Создаёт новый экземпляр [`EngineService`].
    ///
    /// # Как работает
    /// Сервис детерминирован и не требует изменяемого состояния.
    ///
    /// # Аргументы
    /// Нет.
    ///
    /// # Возвращает
    /// Экземпляр [`EngineService`].
    ///
    /// # Роль и связи
    /// Хранится в [`crate::app::AppState`].
    pub fn new() -> Self {
        Self
    }

    /// Возвращает эталонную конфигурацию движка: профиль Altitude LOD и все 12 GTA-биомов.
    ///
    /// # Как работает
    /// Собирает [`EngineConfigResource`] с точными порогами зума и 12 отсортированными биомами.
    ///
    /// # Аргументы
    /// - `&self` — экземпляр сервиса.
    ///
    /// # Возвращает
    /// Полную структуру [`EngineConfigResource`].
    ///
    /// # Роль и связи
    /// Вызывается контроллерами `config`, `biomes`, `zones` и CLI-задачей `tasks/seed_biomes.rs`.
    pub fn get_config(&self) -> EngineConfigResource {
        EngineConfigResource {
            version: "2.0.0",
            source: "rust-backend-engine-tables",
            lod_profile: AltitudeLodProfileDto {
                far_zoom: 11.2,
                mid_zoom: 12.8,
                near_zoom: 14.3,
                ground_zoom: 15.8,
                zone_far_opacity: 0.86,
                zone_mid_opacity: 0.52,
                zone_near_opacity: 0.18,
                zone_ground_opacity: 0.04,
                selected_far_opacity: 0.92,
                selected_ground_opacity: 0.11,
                biome_fade_start_zoom: 12.2,
                biome_fade_end_zoom: 14.8,
            },
            biomes: vec![
                BiomeItemDto {
                    id: "biome-roads-asphalt",
                    key: "roadsAsphalt",
                    layer_group: "roads",
                    texture_id: "biome-road-asphalt",
                    texture_kind: "road_asphalt",
                    title_ru: "Биом дорог: Асфальт 3D-улицы",
                    title_en: "Road Biome: 3D Street Asphalt",
                    title_vi: "Sinh cảnh đường nhựa 3D",
                    base_hex: "#50545A",
                    accent_hex: "#E4BD48",
                    min_zoom: 11.0,
                    max_opacity: 0.98,
                    default_enabled: true,
                    sort_order: 1,
                },
                BiomeItemDto {
                    id: "biome-secondary-roads",
                    key: "secondaryRoads",
                    layer_group: "roads",
                    texture_id: "biome-road-secondary",
                    texture_kind: "road_secondary",
                    title_ru: "Второстепенные дороги и проезды",
                    title_en: "Secondary Roads & Walkways",
                    title_vi: "Đường nhánh & lối đi bộ",
                    base_hex: "#676E77",
                    accent_hex: "#CBD5E1",
                    min_zoom: 11.4,
                    max_opacity: 0.96,
                    default_enabled: true,
                    sort_order: 2,
                },
                BiomeItemDto {
                    id: "biome-blocks-sidewalk",
                    key: "blocksSidewalk",
                    layer_group: "blocks",
                    texture_id: "biome-sidewalk-tile",
                    texture_kind: "sidewalk_tile",
                    title_ru: "Биом кварталов: Тротуарная плитка",
                    title_en: "Block Biome: Concrete Paving Tiles",
                    title_vi: "Sinh cảnh vỉa hè lát gạch",
                    base_hex: "#B9B5AC",
                    accent_hex: "#94A3B8",
                    min_zoom: 11.8,
                    max_opacity: 0.88,
                    default_enabled: true,
                    sort_order: 3,
                },
                BiomeItemDto {
                    id: "biome-concrete-industrial",
                    key: "concreteIndustrial",
                    layer_group: "concrete",
                    texture_id: "biome-runway-concrete",
                    texture_kind: "runway_concrete",
                    title_ru: "Бетон, порт и Аэропорт (ВПП DAD)",
                    title_en: "Concrete, Port & Airport Runways (DAD)",
                    title_vi: "Bê tông, cảng & đường băng DAD",
                    base_hex: "#9EA3AA",
                    accent_hex: "#FACC15",
                    min_zoom: 11.0,
                    max_opacity: 0.96,
                    default_enabled: true,
                    sort_order: 4,
                },
                BiomeItemDto {
                    id: "biome-parks-grass",
                    key: "parksGrass",
                    layer_group: "parks",
                    texture_id: "biome-grass-park",
                    texture_kind: "grass_park",
                    title_ru: "Парки и тропическая растительность",
                    title_en: "Parks & Tropical Vegetation",
                    title_vi: "Công viên & cây xanh",
                    base_hex: "#4F7A4A",
                    accent_hex: "#10B981",
                    min_zoom: 11.4,
                    max_opacity: 0.94,
                    default_enabled: true,
                    sort_order: 5,
                },
                BiomeItemDto {
                    id: "biome-forest-canopy",
                    key: "forestCanopy",
                    layer_group: "forest",
                    texture_id: "biome-forest-canopy",
                    texture_kind: "forest_canopy",
                    title_ru: "Тропический лес и пальмовые кроны",
                    title_en: "Tropical Rainforest & Palms",
                    title_vi: "Rừng nhiệt đới & dừa ven biển",
                    base_hex: "#2D5236",
                    accent_hex: "#15803D",
                    min_zoom: 10.6,
                    max_opacity: 0.96,
                    default_enabled: true,
                    sort_order: 6,
                },
                BiomeItemDto {
                    id: "biome-mountains-terrain",
                    key: "mountainsTerrain",
                    layer_group: "nature",
                    texture_id: "biome-mountain-rock",
                    texture_kind: "mountain_rock",
                    title_ru: "Горы, хребты и рельеф",
                    title_en: "Mountains & Relief Ridges",
                    title_vi: "Núi & địa hình cao",
                    base_hex: "#6B7268",
                    accent_hex: "#D97706",
                    min_zoom: 10.2,
                    max_opacity: 0.94,
                    default_enabled: true,
                    sort_order: 7,
                },
                BiomeItemDto {
                    id: "biome-sand-beach",
                    key: "sandBeach",
                    layer_group: "sand",
                    texture_id: "biome-sand-beach",
                    texture_kind: "sand_beach",
                    title_ru: "Золотые пляжи Дананга",
                    title_en: "Da Nang Golden Beaches",
                    title_vi: "Bãi biển cát vàng Đà Nẵng",
                    base_hex: "#E8D5A7",
                    accent_hex: "#F59E0B",
                    min_zoom: 10.2,
                    max_opacity: 0.96,
                    default_enabled: true,
                    sort_order: 8,
                },
                BiomeItemDto {
                    id: "biome-water-river",
                    key: "waterRiver",
                    layer_group: "water",
                    texture_id: "biome-water-river",
                    texture_kind: "water_river",
                    title_ru: "Вода: Река Хан и Южно-Китайское море",
                    title_en: "Water: Han River & East Sea",
                    title_vi: "Sông Hàn & Biển Đông",
                    base_hex: "#0F6E8C",
                    accent_hex: "#38BDF8",
                    min_zoom: 9.5,
                    max_opacity: 0.96,
                    default_enabled: true,
                    sort_order: 9,
                },
                BiomeItemDto {
                    id: "biome-buildings-material",
                    key: "buildingsMaterial",
                    layer_group: "buildings",
                    texture_id: "biome-building-roof",
                    texture_kind: "building_roof",
                    title_ru: "Здания, крыши и 3D-скайлайн",
                    title_en: "Buildings, Roofs & 3D Skyline",
                    title_vi: "Tòa nhà & mái 3D",
                    base_hex: "#D4CFC7",
                    accent_hex: "#F97316",
                    min_zoom: 12.0,
                    max_opacity: 0.96,
                    default_enabled: true,
                    sort_order: 10,
                },
                BiomeItemDto {
                    id: "biome-street-props-lighting",
                    key: "streetPropsLighting",
                    layer_group: "props",
                    texture_id: "biome-road-asphalt",
                    texture_kind: "road_asphalt",
                    title_ru: "Уличное освещение и дорожные знаки",
                    title_en: "Street Lighting & Road Signs",
                    title_vi: "Đèn đường & biển báo",
                    base_hex: "#FDE68A",
                    accent_hex: "#F59E0B",
                    min_zoom: 12.2,
                    max_opacity: 0.95,
                    default_enabled: true,
                    sort_order: 11,
                },
                BiomeItemDto {
                    id: "biome-city-poi",
                    key: "cityPoiBiomes",
                    layer_group: "poi",
                    texture_id: "biome-sidewalk-tile",
                    texture_kind: "sidewalk_tile",
                    title_ru: "Городские биомы: Больницы, Кафе, Магазины",
                    title_en: "City POI Biomes: Hospitals, Cafes, Shops",
                    title_vi: "Địa điểm đô thị: Bệnh viện, Quán ăn, Cửa hàng",
                    base_hex: "#38BDF8",
                    accent_hex: "#F43F5E",
                    min_zoom: 11.4,
                    max_opacity: 1.0,
                    default_enabled: true,
                    sort_order: 12,
                },
            ],
            zones: Vec::new(),
        }
    }
}
