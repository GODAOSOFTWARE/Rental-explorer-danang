/**
 * @module engine/types/world
 * @layer Game & World Engine (Shared Contracts — зеркалирует Rust `backend-rust/src/models/world_tables.rs`)
 * @responsibility Единые строго типизированные контракты таблиц игрового мира Дананга:
 * - Биомы карты (12 GTA-слоёв: магистрали, второстепенные дороги, кварталы, бетон и ВПП DAD, парки, лес, горы, пляжи, вода, 3D-здания, освещение/знаки, городские POI)
 * - Таблицы биомов (`BiomeTableRow`) и цветовых зон районов (`DistrictZoneTableRow`)
 * - Профиль детализации по высоте камеры (`AltitudeLodProfile`)
 */

export type BiomeKey =
  | 'roadsAsphalt'
  | 'secondaryRoads'
  | 'blocksSidewalk'
  | 'concreteIndustrial'
  | 'parksGrass'
  | 'forestCanopy'
  | 'mountainsTerrain'
  | 'sandBeach'
  | 'waterRiver'
  | 'buildingsMaterial'
  | 'streetPropsLighting'
  | 'cityPoiBiomes';

export type BiomeTextureKind =
  | 'road_asphalt'
  | 'road_secondary'
  | 'road_walkway'
  | 'sidewalk_tile'
  | 'concrete_slab'
  | 'runway_concrete'
  | 'grass_park'
  | 'forest_canopy'
  | 'mountain_rock'
  | 'vegetation_palm'
  | 'sand_beach'
  | 'water_river'
  | 'building_roof';

export interface MapBiomesState {
  /** Магистрали и главные дороги — текстура асфальта 3D-улицы + бордюр + жёлтый пунктир */
  roadsAsphalt: boolean;
  /** Второстепенные дороги, жилые переулки и пешеходные дорожки — без пустых белых зон */
  secondaryRoads: boolean;
  /** Жилые кварталы и застройка — плитка тротуаров + городская основа */
  blocksSidewalk: boolean;
  /** Промзона, бетонные площадки, порт и Международный аэропорт Дананга (DAD: точные ВПП 35R/17L & 35L/17R + огни) */
  concreteIndustrial: boolean;
  /** Парки, скверы и тропические газоны */
  parksGrass: boolean;
  /** Тропический лес, джунгли Sơn Trà и пальмовые рощи */
  forestCanopy: boolean;
  /** Горы, скалистый рельеф и изогипсы (Sơn Trà 696 м, Мраморные горы Ngũ Hành Sơn, Хайван) */
  mountainsTerrain: boolean;
  /** Пляжи Mỹ Khê, Non Nước, Bãi Bụt, залив Дананга — золотистый песок */
  sandBeach: boolean;
  /** Река Хан, каналы, бухты и 3 км полоса Южно-Китайского моря — бирюзовая вода и прибой */
  waterRiver: boolean;
  /** Здания 3D — тёплые фасады, кровли и высотный скайлайн в стиле GTA Vice City */
  buildingsMaterial: boolean;
  /** Уличное освещение, фонари, дорожные знаки, щиты трасс и пешеходные переходы */
  streetPropsLighting: boolean;
  /** Городские объекты и биомы зданий: Больницы, Супермаркеты, Магазины, Рестораны, Кафе, Порт */
  cityPoiBiomes: boolean;
}

export interface BiomeTableRow {
  id: string;
  key: BiomeKey;
  layerGroup: string;
  textureId: string;
  textureKind: BiomeTextureKind;
  titleRu: string;
  titleEn: string;
  titleVi: string;
  descriptionRu: string;
  descriptionEn: string;
  baseHex: string;
  accentHex: string;
  minZoom: number;
  maxOpacity: number;
  defaultEnabled: boolean;
  sortOrder: number;
}

export interface DistrictZoneTableRow {
  id: string;
  osmRelationId?: string | null;
  nameRu: string;
  nameEn: string;
  nameVi: string;
  badgeHex: string;
  selectedDarkHex: string;
  hasHeroResidence: boolean;
  sortOrder: number;
}

export interface AltitudeLodProfile {
  farZoom: number;
  midZoom: number;
  nearZoom: number;
  groundZoom: number;
  zoneFarOpacity: number;
  zoneMidOpacity: number;
  zoneNearOpacity: number;
  zoneGroundOpacity: number;
  selectedFarOpacity: number;
  selectedGroundOpacity: number;
  biomeFadeStartZoom: number;
  biomeFadeEndZoom: number;
}

export type AltitudePhase = 'orbit' | 'descent' | 'street';

export interface AltitudeTelemetry {
  zoom: number;
  phase: AltitudePhase;
  zoneDensityPct: number;
  biomeRevealPct: number;
}

export interface WorldEngineConfigDto {
  version: string;
  source: string;
  lodProfile: AltitudeLodProfile;
  biomes: BiomeTableRow[];
  districtZones: DistrictZoneTableRow[];
}
