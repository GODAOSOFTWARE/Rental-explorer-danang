/**
 * Модуль BiomeRegistry — реестр и монтировщик 12 GTA-биомов игрового/картографического движка Дананга.
 *
 * Как работает:
 * 1. Загружает таблицы 12 биомов и профиль высоты (`AltitudeLodProfile`) с единого Backend API `/api/v1/engine/config`.
 * 2. Монтирует слои MapLibre GL в строгом Z-порядке (`mountSurfaceBiomes` → `mountRoadAndBuildingBiomes` → `mountCoastalAndAirportLabels`).
 * 3. Синхронизирует видимость, высоту 3D-экструзий и локализацию подписей (RU / EN / VI) через `syncToMap()` и `updateLocalizedLabels()`.
 *
 * 12 биомов:
 * - `roadsAsphalt`, `secondaryRoads`, `blocksSidewalk`, `concreteIndustrial` (включая точные WGS84 ВПП DAD 35R/17L и 35L/17R + огни ALSF-2/PAPI/HIRL/ILS/ATC)
 * - `parksGrass`, `forestCanopy`, `mountainsTerrain`, `sandBeach`, `waterRiver`
 * - `buildingsMaterial`, `streetPropsLighting`, `cityPoiBiomes`
 */

import type * as maplibregl from 'maplibre-gl';
import {
  BIOME_TEX_BUILDING_ROOF,
  BIOME_TEX_CONCRETE_SLAB,
  BIOME_TEX_FOREST_CANOPY,
  BIOME_TEX_GRASS_PARK,
  BIOME_TEX_MOUNTAIN_ROCK,
  BIOME_TEX_ROAD_ASPHALT,
  BIOME_TEX_ROAD_SECONDARY,
  BIOME_TEX_ROAD_WALKWAY,
  BIOME_TEX_RUNWAY_CONCRETE,
  BIOME_TEX_SAND_BEACH,
  BIOME_TEX_SIDEWALK_TILE,
  BIOME_TEX_VEGETATION_PALM,
  BIOME_TEX_WATER_RIVER,
  BiomeTextureFactory,
  GTA_POI_SPRITES,
} from '@engine/biomes/BiomeTextureFactory';
import {
  DEFAULT_ALTITUDE_LOD,
  buildBiomeRevealOpacityExpr,
} from '@engine/lod/AltitudeLodController';
import {
  buildDanangAirportGeoJson,
  buildDanangAirportLabelsGeoJson,
  buildDanangAirportLightsGeoJson,
} from '@engine/world/DanangAirportBuilder';
import {
  buildCoastalLabelsGeoJson,
  buildDanangBeachSandGeoJson,
  buildEastSeaMarineZonesGeoJson,
} from '@engine/world/DanangCoastlineBuilder';
import {
  buildDanangCityPoiGeoJson,
  buildDanangMountainsGeoJson,
  buildDanangStreetLightingGeoJson,
} from '@engine/world/DanangGtaWorldBuilder';
import type {
  AltitudeLodProfile,
  BiomeTableRow,
  MapBiomesState,
  WorldEngineConfigDto,
} from '@engine/types/world';

const MAJOR_ROAD_CLASSES = ['motorway', 'trunk', 'primary', 'secondary'];

const SECONDARY_ROAD_CLASSES = [
  'tertiary',
  'minor',
  'service',
  'residential',
  'unclassified',
  'living_street',
  'busway',
  'raceway',
  'bus_guideway',
];

const WALKWAY_ROAD_CLASSES = ['path', 'track', 'footway', 'pedestrian', 'cycleway', 'steps', 'bridleway'];

const NON_ROAD_CLASSES = ['rail', 'transit', 'ferry', 'aerialway'];

export interface BiomeVisibilityContext {
  showBlocksZone: boolean;
  showRoadsZone: boolean;
  showBuildingsZone: boolean;
  showLabels: boolean;
  is3D: boolean;
  buildingHeightScale: number;
}

/**
 * Единый управляющий класс 12 биомов карты (Singleton Registry).
 *
 * Как работает: хранит актуальный DTO конфигурации с бэкенда (`config`) и профиль кривой высоты (`lod`),
 * регистрирует процедурные текстуры через `BiomeTextureFactory` и управляет жизненным циклом слоёв MapLibre GL.
 */
export class WorldBiomeRegistry {
  // Кэш последней конфигурации движка, загруженной с `/api/v1/engine/config`.
  private config: WorldEngineConfigDto | null = null;
  // Активный профиль высоты (по умолчанию `DEFAULT_ALTITUDE_LOD`, переопределяется бэкендом).
  private lod: AltitudeLodProfile = DEFAULT_ALTITUDE_LOD;

  /**
   * Возвращает активный профиль высоты подлёта (`AltitudeLodProfile`).
   *
   * Как работает: отдаёт загруженный с бэкенда профиль или локальный `DEFAULT_ALTITUDE_LOD`.
   * Связи: используется в `SatelliteDistrictMap.vue` и `AltitudeLodController`.
   *
   * @returns {AltitudeLodProfile} активные пороги зума и прозрачностей
   */
  getLodProfile(): AltitudeLodProfile {
    return this.lod;
  }

  /**
   * Возвращает таблицу 12 биомов, загруженную с бэкенда.
   *
   * @returns {BiomeTableRow[]} массив строк биомов (пустой до вызова `hydrateFromBackend`)
   */
  getBiomesTable(): BiomeTableRow[] {
    return this.config?.biomes ?? [];
  }

  /**
   * Возвращает метку источника текущей конфигурации движка.
   *
   * @returns {string} `'backend-engine-tables'` после гидрации или `'engine-local-tables'` до неё
   */
  getSourceLabel(): string {
    return this.config?.source ?? 'engine-local-tables';
  }

  /**
   * Загружает конфигурацию движка (`lodProfile` + 12 биомов) с бэкенда `/api/v1/engine/config`.
   *
   * Как работает: выполняет `fetch('/api/v1/engine/config')`; при успехе обновляет `this.config` и мёржит `this.lod`;
   * при сетевой ошибке не падает и оставляет безопасный локальный `DEFAULT_ALTITUDE_LOD`.
   * Роль: синхронизация клиентского движка с единым источником правды на бэкенде.
   * Связи: вызывается при инициализации `SatelliteDistrictMap.vue` и в `AdminConsolePage.vue`.
   *
   * @param {AbortSignal} [signal] опциональный сигнал отмены запроса при размонтировании компонента
   * @returns {Promise<WorldEngineConfigDto | null>} DTO конфигурации или `null` при недоступности API
   */
  async hydrateFromBackend(signal?: AbortSignal): Promise<WorldEngineConfigDto | null> {
    try {
      const res = await fetch('/api/v1/engine/config', {
        method: 'GET',
        headers: { Accept: 'application/json' },
        signal,
      });
      if (!res.ok) return null;
      const payload = (await res.json()) as WorldEngineConfigDto;
      if (payload && payload.lodProfile) {
        this.config = payload;
        this.lod = { ...DEFAULT_ALTITUDE_LOD, ...payload.lodProfile };
        return payload;
      }
      return null;
    } catch {
      return null;
    }
  }

  /**
   * Регистрирует все процедурные Canvas-текстуры биомов и GTA POI-спрайты в экземпляре MapLibre GL.
   *
   * Как работает: делегирует генерацию и `map.addImage()` в `BiomeTextureFactory.registerAll(map)`.
   *
   * @param {maplibregl.Map} map активный экземпляр карты MapLibre GL
   * @returns {void}
   */
  registerTextures(map: maplibregl.Map): void {
    BiomeTextureFactory.registerAll(map);
  }

  /**
   * 1. Базовые природные и городские биомы земли, воды (3 км море + река Хан), пляжей, парков, леса и гор.
   * Вызывается ДО слоёв `all-districts-fill` и `schema-roads-curb`.
   */
  mountSurfaceBiomes(
    map: maplibregl.Map,
    beforeLayerId?: string,
    lang: 'ru' | 'en' | 'vi' = 'ru',
  ): void {
    this.registerTextures(map);
    const seaCoastalData = buildEastSeaMarineZonesGeoJson();
    const beachSandData = buildDanangBeachSandGeoJson();
    const mountainsData = buildDanangMountainsGeoJson(lang);

    const add = (layer: maplibregl.AddLayerObject) => {
      if (beforeLayerId && map.getLayer(beforeLayerId)) {
        map.addLayer(layer, beforeLayerId);
      } else {
        map.addLayer(layer);
      }
    };

    if (!map.getSource('danang-coastline')) {
      map.addSource('danang-coastline', {
        type: 'geojson',
        data: seaCoastalData,
      });
    }
    if (!map.getSource('danang-beach-sand')) {
      map.addSource('danang-beach-sand', {
        type: 'geojson',
        data: beachSandData,
      });
    }
    if (!map.getSource('danang-mountains')) {
      map.addSource('danang-mountains', {
        type: 'geojson',
        data: mountainsData,
      });
    }

    // 1a. Южно-Китайское море (3 км от побережья Дананга — насыщенная тропическая бирюза GTA VI!)
    add({
      id: 'east-sea-deep-fill',
      type: 'fill',
      source: 'danang-coastline',
      filter: ['==', ['get', 'role'], 'sea-deep'],
      paint: {
        'fill-color': '#0E5D8A',
        'fill-opacity': 0.94,
      },
    });
    add({
      id: 'biome-east-sea-pattern',
      type: 'fill',
      source: 'danang-coastline',
      filter: ['==', ['get', 'role'], 'sea-deep'],
      layout: { visibility: 'visible' },
      paint: {
        'fill-pattern': BIOME_TEX_WATER_RIVER,
        'fill-opacity': 0.88,
      },
    });
    add({
      id: 'east-sea-shallow-fill',
      type: 'fill',
      source: 'danang-coastline',
      filter: ['in', ['get', 'role'], ['literal', ['sea-shelf', 'sea-shallow']]],
      paint: {
        'fill-color': ['match', ['get', 'role'], 'sea-shallow', '#22D3EE', '#0284C7'],
        'fill-opacity': ['match', ['get', 'role'], 'sea-shallow', 0.62, 0.34],
      },
    });
    add({
      id: 'east-sea-surf-line',
      type: 'line',
      source: 'danang-coastline',
      filter: ['in', ['get', 'role'], ['literal', ['surf-wave', 'surf-wave-outer']]],
      paint: {
        'line-color': '#E6FAFF',
        'line-width': ['interpolate', ['linear'], ['zoom'], 10.5, 1.4, 15.5, 4.0],
        'line-blur': 1.2,
        'line-opacity': 0.85,
      },
    });

    // 1b. Жилая городская подложка + тротуарная плитка кварталов (убирает пустые белые прогалины!)
    add({
      id: 'biome-urban-ground-base',
      type: 'fill',
      source: 'openfreemap',
      'source-layer': 'landuse',
      filter: ['in', ['get', 'class'], ['literal', ['residential', 'neighbourhood', 'suburb', 'quarter']]],
      layout: { visibility: 'visible' },
      paint: {
        'fill-color': '#D7D2C6',
        'fill-opacity': buildBiomeRevealOpacityExpr(0.65, this.lod),
      },
    });
    add({
      id: 'biome-blocks-sidewalk-layer',
      type: 'fill',
      source: 'openfreemap',
      'source-layer': 'landuse',
      filter: ['in', ['get', 'class'], ['literal', ['residential', 'commercial', 'retail', 'industrial', 'school', 'hospital']]],
      layout: { visibility: 'visible' },
      paint: {
        'fill-pattern': BIOME_TEX_SIDEWALK_TILE,
        'fill-opacity': buildBiomeRevealOpacityExpr(0.84, this.lod),
      },
    });

    // 1c. Бетон промзон, порта Tiên Sa, парковок и аэродромной территории (OpenFreeMap)
    add({
      id: 'biome-concrete-industrial-layer',
      type: 'fill',
      source: 'openfreemap',
      'source-layer': 'landuse',
      filter: ['in', ['get', 'class'], ['literal', ['industrial', 'commercial', 'retail', 'railway', 'garages', 'parking', 'construction', 'military']]],
      layout: { visibility: 'visible' },
      paint: {
        'fill-pattern': BIOME_TEX_CONCRETE_SLAB,
        'fill-opacity': buildBiomeRevealOpacityExpr(0.88, this.lod),
      },
    });
    add({
      id: 'biome-concrete-aeroway-layer',
      type: 'fill',
      source: 'openfreemap',
      'source-layer': 'aeroway',
      layout: { visibility: 'visible' },
      paint: {
        'fill-pattern': BIOME_TEX_CONCRETE_SLAB,
        'fill-opacity': 0.94,
      },
    });

    // 1d. Цветовые биомы городских зон зданий (Больницы / Супермаркеты / Торговля)
    add({
      id: 'biome-poi-landuse-tint',
      type: 'fill',
      source: 'openfreemap',
      'source-layer': 'landuse',
      filter: ['in', ['get', 'class'], ['literal', ['hospital', 'retail', 'commercial', 'school', 'university', 'college', 'stadium']]],
      layout: { visibility: 'visible' },
      paint: {
        'fill-color': [
          'match',
          ['get', 'class'],
          'hospital',
          '#EF4444',
          'retail',
          '#F59E0B',
          'commercial',
          '#EC4899',
          ['school', 'university', 'college'],
          '#3B82F6',
          'stadium',
          '#10B981',
          '#8B5CF6',
        ],
        'fill-opacity': ['interpolate', ['linear'], ['zoom'], 11.2, 0.14, 15.5, 0.24],
      },
    });

    // 1e. Парки, скверы, тропические газоны и растительность
    add({
      id: 'biome-parks-grass-layer',
      type: 'fill',
      source: 'openfreemap',
      'source-layer': 'park',
      layout: { visibility: 'visible' },
      paint: {
        'fill-pattern': BIOME_TEX_GRASS_PARK,
        'fill-opacity': buildBiomeRevealOpacityExpr(0.95, this.lod),
      },
    });
    add({
      id: 'biome-landcover-grass-layer',
      type: 'fill',
      source: 'openfreemap',
      'source-layer': 'landcover',
      filter: ['in', ['get', 'class'], ['literal', ['grass', 'wetland', 'farmland', 'meadow', 'scrub']]],
      layout: { visibility: 'visible' },
      paint: {
        'fill-pattern': BIOME_TEX_GRASS_PARK,
        'fill-opacity': buildBiomeRevealOpacityExpr(0.92, this.lod),
      },
    });
    add({
      id: 'biome-vegetation-palm-accent',
      type: 'fill',
      source: 'openfreemap',
      'source-layer': 'landuse',
      filter: ['in', ['get', 'class'], ['literal', ['park', 'garden', 'recreation_ground', 'golf_course', 'cemetery']]],
      layout: { visibility: 'visible' },
      paint: {
        'fill-pattern': BIOME_TEX_VEGETATION_PALM,
        'fill-opacity': buildBiomeRevealOpacityExpr(0.86, this.lod),
      },
    });

    // 1f. Тропический лес (джунгли Sơn Trà и горные склоны)
    add({
      id: 'biome-forest-canopy-layer',
      type: 'fill',
      source: 'openfreemap',
      'source-layer': 'landcover',
      filter: ['in', ['get', 'class'], ['literal', ['wood', 'forest']]],
      layout: { visibility: 'visible' },
      paint: {
        'fill-pattern': BIOME_TEX_FOREST_CANOPY,
        'fill-opacity': ['interpolate', ['linear'], ['zoom'], 10.4, 0.58, 13.0, 0.96],
      },
    });

    // 1g. Горы, скальные хребты и топографические изогипсы Дананга (Sơn Trà 696 м, Мраморные горы, Хайван)
    add({
      id: 'biome-mountains-base',
      type: 'fill',
      source: 'danang-mountains',
      filter: ['==', ['get', 'role'], 'mountain-base'],
      layout: { visibility: 'visible' },
      paint: {
        'fill-pattern': BIOME_TEX_FOREST_CANOPY,
        'fill-opacity': ['interpolate', ['linear'], ['zoom'], 10.0, 0.42, 13.0, 0.56],
      },
    });
    add({
      id: 'biome-mountains-mid',
      type: 'fill',
      source: 'danang-mountains',
      filter: ['==', ['get', 'role'], 'mountain-mid'],
      layout: { visibility: 'visible' },
      paint: {
        'fill-pattern': BIOME_TEX_MOUNTAIN_ROCK,
        'fill-opacity': ['interpolate', ['linear'], ['zoom'], 10.0, 0.56, 13.5, 0.78],
      },
    });
    add({
      id: 'biome-mountains-peak',
      type: 'fill',
      source: 'danang-mountains',
      filter: ['==', ['get', 'role'], 'mountain-peak'],
      layout: { visibility: 'visible' },
      paint: {
        'fill-pattern': BIOME_TEX_MOUNTAIN_ROCK,
        'fill-opacity': 0.92,
      },
    });
    add({
      id: 'biome-mountains-contours',
      type: 'line',
      source: 'danang-mountains',
      filter: ['==', ['get', 'role'], 'mountain-contour'],
      layout: { visibility: 'visible' },
      paint: {
        'line-color': '#D6D3C4',
        'line-width': ['interpolate', ['linear'], ['zoom'], 10.2, 0.9, 14.5, 1.8],
        'line-dasharray': [4, 2],
        'line-opacity': 0.55,
      },
    });

    // 1h. Золотистый пляжный песок (OSM landcover=sand + точная береговая полоса Дананга)
    add({
      id: 'biome-sand-osm-layer',
      type: 'fill',
      source: 'openfreemap',
      'source-layer': 'landcover',
      filter: ['==', ['get', 'class'], 'sand'],
      layout: { visibility: 'visible' },
      paint: {
        'fill-pattern': BIOME_TEX_SAND_BEACH,
        'fill-opacity': 0.96,
      },
    });
    add({
      id: 'biome-sand-coast-layer',
      type: 'fill',
      source: 'danang-beach-sand',
      layout: { visibility: 'visible' },
      paint: {
        'fill-pattern': BIOME_TEX_SAND_BEACH,
        'fill-opacity': 0.95,
      },
    });

    // 1i. Вода: Река Хан, заливы и каналы
    add({
      id: 'biome-water-river-layer',
      type: 'fill',
      source: 'openfreemap',
      'source-layer': 'water',
      layout: { visibility: 'visible' },
      paint: {
        'fill-pattern': BIOME_TEX_WATER_RIVER,
        'fill-opacity': 0.95,
      },
    });
  }

  /**
   * 2. Монтирует:
   * - Магистрали (`roadsAsphalt`) и ВСЕ второстепенные дороги/переулки/пешеходные дорожки (`secondaryRoads`)
   * - Точный по координатам аэропорт Дананга (DAD: ВПП 35R/17L & 35L/17R + бетон + огни ALSF-2/PAPI/HIRL/ILS/ATC)
   * - 2D/3D-здания в палитре Vice City (`buildingsMaterial`)
   * - Уличное освещение и дорожные знаки (`streetPropsLighting`)
   */
  mountRoadAndBuildingBiomes(
    map: maplibregl.Map,
    beforeBuildingsLayerId?: string,
    beforeBuildingOutlinesLayerId?: string,
  ): void {
    const addRoad = (layer: maplibregl.AddLayerObject) => {
      if (beforeBuildingsLayerId && map.getLayer(beforeBuildingsLayerId)) {
        map.addLayer(layer, beforeBuildingsLayerId);
      } else {
        map.addLayer(layer);
      }
    };
    const addRoof = (layer: maplibregl.AddLayerObject) => {
      if (beforeBuildingOutlinesLayerId && map.getLayer(beforeBuildingOutlinesLayerId)) {
        map.addLayer(layer, beforeBuildingOutlinesLayerId);
      } else {
        map.addLayer(layer);
      }
    };

    // 2a. Второстепенные дороги, жилые улицы, дворовые проезды и пешеходные дорожки (ZERO белых пробелов!)
    addRoad({
      id: 'biome-roads-walkway-line',
      type: 'line',
      source: 'openfreemap',
      'source-layer': 'transportation',
      filter: ['in', ['get', 'class'], ['literal', WALKWAY_ROAD_CLASSES]],
      layout: {
        visibility: 'visible',
        'line-cap': 'round',
        'line-join': 'round',
      },
      paint: {
        'line-pattern': BIOME_TEX_ROAD_WALKWAY,
        'line-width': ['interpolate', ['exponential', 1.5], ['zoom'], 12, 1.4, 15, 3.6, 18, 9.0],
        'line-opacity': 0.94,
      },
    });

    addRoad({
      id: 'biome-roads-secondary-curb',
      type: 'line',
      source: 'openfreemap',
      'source-layer': 'transportation',
      filter: [
        'all',
        ['!', ['in', ['get', 'class'], ['literal', MAJOR_ROAD_CLASSES]]],
        ['!', ['in', ['get', 'class'], ['literal', WALKWAY_ROAD_CLASSES]]],
        ['!', ['in', ['get', 'class'], ['literal', NON_ROAD_CLASSES]]],
      ],
      layout: {
        visibility: 'visible',
        'line-cap': 'round',
        'line-join': 'round',
      },
      paint: {
        'line-color': '#9E9B92',
        'line-width': [
          'interpolate',
          ['exponential', 1.5],
          ['zoom'],
          11,
          ['match', ['get', 'class'], 'tertiary', 3.4, 2.0],
          14,
          ['match', ['get', 'class'], 'tertiary', 9.0, 'minor', 6.4, 'residential', 6.0, 4.6],
          16.5,
          ['match', ['get', 'class'], 'tertiary', 18.0, 'minor', 13.5, 'residential', 12.5, 9.5],
          18.5,
          ['match', ['get', 'class'], 'tertiary', 34.0, 'minor', 25.0, 'residential', 23.0, 17.0],
        ],
        'line-opacity': 0.94,
      },
    });

    addRoad({
      id: 'biome-roads-secondary-surface',
      type: 'line',
      source: 'openfreemap',
      'source-layer': 'transportation',
      filter: [
        'all',
        ['!', ['in', ['get', 'class'], ['literal', MAJOR_ROAD_CLASSES]]],
        ['!', ['in', ['get', 'class'], ['literal', WALKWAY_ROAD_CLASSES]]],
        ['!', ['in', ['get', 'class'], ['literal', NON_ROAD_CLASSES]]],
      ],
      layout: {
        visibility: 'visible',
        'line-cap': 'round',
        'line-join': 'round',
      },
      paint: {
        'line-pattern': BIOME_TEX_ROAD_SECONDARY,
        'line-width': [
          'interpolate',
          ['exponential', 1.5],
          ['zoom'],
          11,
          ['match', ['get', 'class'], 'tertiary', 2.4, 1.3],
          14,
          ['match', ['get', 'class'], 'tertiary', 6.8, 'minor', 4.8, 'residential', 4.5, 3.4],
          16.5,
          ['match', ['get', 'class'], 'tertiary', 14.2, 'minor', 10.6, 'residential', 9.8, 7.2],
          18.5,
          ['match', ['get', 'class'], 'tertiary', 27.5, 'minor', 20.5, 'residential', 18.8, 13.5],
        ],
        'line-opacity': 0.97,
      },
    });

    // Тонкая пунктирная осевая на третичных улицах
    addRoad({
      id: 'biome-roads-secondary-dash',
      type: 'line',
      source: 'openfreemap',
      'source-layer': 'transportation',
      minzoom: 14.2,
      filter: ['in', ['get', 'class'], ['literal', ['tertiary', 'minor', 'residential']]],
      layout: {
        visibility: 'visible',
        'line-cap': 'butt',
        'line-join': 'round',
      },
      paint: {
        'line-color': '#E2E8F0',
        'line-width': ['interpolate', ['linear'], ['zoom'], 14.2, 0.6, 17.5, 1.3],
        'line-dasharray': [2.8, 3.4],
        'line-opacity': 0.62,
      },
    });

    // 2b. Главные дороги и магистрали (тёмный асфальт + бетонный бордюр + жёлтая разметка)
    addRoad({
      id: 'biome-roads-curb',
      type: 'line',
      source: 'openfreemap',
      'source-layer': 'transportation',
      filter: ['in', ['get', 'class'], ['literal', MAJOR_ROAD_CLASSES]],
      layout: {
        visibility: 'visible',
        'line-cap': 'round',
        'line-join': 'round',
      },
      paint: {
        'line-color': '#B8B4A9',
        'line-width': [
          'interpolate',
          ['exponential', 1.5],
          ['zoom'],
          10.5,
          ['match', ['get', 'class'], ['motorway', 'trunk'], 5.2, 3.8],
          14,
          ['match', ['get', 'class'], ['motorway', 'trunk'], 15.0, ['primary', 'secondary'], 12.2, 9.5],
          16.5,
          ['match', ['get', 'class'], ['motorway', 'trunk'], 29.0, ['primary', 'secondary'], 24.5, 19.0],
          18.5,
          ['match', ['get', 'class'], ['motorway', 'trunk'], 56.0, ['primary', 'secondary'], 46.0, 36.0],
        ],
        'line-opacity': 0.96,
      },
    });

    addRoad({
      id: 'biome-roads-asphalt-surface',
      type: 'line',
      source: 'openfreemap',
      'source-layer': 'transportation',
      filter: ['in', ['get', 'class'], ['literal', MAJOR_ROAD_CLASSES]],
      layout: {
        visibility: 'visible',
        'line-cap': 'round',
        'line-join': 'round',
      },
      paint: {
        'line-pattern': BIOME_TEX_ROAD_ASPHALT,
        'line-width': [
          'interpolate',
          ['exponential', 1.5],
          ['zoom'],
          10.5,
          ['match', ['get', 'class'], ['motorway', 'trunk'], 3.8, 2.7],
          14,
          ['match', ['get', 'class'], ['motorway', 'trunk'], 11.8, ['primary', 'secondary'], 9.6, 7.2],
          16.5,
          ['match', ['get', 'class'], ['motorway', 'trunk'], 23.6, ['primary', 'secondary'], 19.6, 15.0],
          18.5,
          ['match', ['get', 'class'], ['motorway', 'trunk'], 46.0, ['primary', 'secondary'], 37.5, 29.0],
        ],
        'line-opacity': 0.99,
      },
    });

    addRoad({
      id: 'biome-roads-centerline',
      type: 'line',
      source: 'openfreemap',
      'source-layer': 'transportation',
      minzoom: 12.6,
      filter: ['in', ['get', 'class'], ['literal', MAJOR_ROAD_CLASSES]],
      layout: {
        visibility: 'visible',
        'line-cap': 'butt',
        'line-join': 'round',
      },
      paint: {
        'line-color': '#F2C94C',
        'line-width': ['interpolate', ['linear'], ['zoom'], 12.6, 0.95, 16, 1.85, 18.5, 3.0],
        'line-dasharray': [3.4, 2.8],
        'line-opacity': 0.95,
      },
    });

    // 2c. Точный по координатам WGS84 аэропорт Дананга (DAD / VVDN): ВПП 35R/17L & 35L/17R + бетон + огни!
    const airportGeo = buildDanangAirportGeoJson();
    const airportLightsGeo = buildDanangAirportLightsGeoJson();

    if (!map.getSource('danang-airport-detail')) {
      map.addSource('danang-airport-detail', {
        type: 'geojson',
        data: airportGeo,
      });
    }
    if (!map.getSource('danang-airport-lights')) {
      map.addSource('danang-airport-lights', {
        type: 'geojson',
        data: airportLightsGeo,
      });
    }

    // Бетонный перрон терминалов T1/T2 и бетонные полотна рулёжных дорожек
    addRoad({
      id: 'biome-airport-apron',
      type: 'fill',
      source: 'danang-airport-detail',
      filter: ['in', ['get', 'role'], ['literal', ['apron-slab', 'taxiway-slab']]],
      layout: { visibility: 'visible' },
      paint: {
        'fill-pattern': BIOME_TEX_CONCRETE_SLAB,
        'fill-opacity': 0.95,
      },
    });

    // Защитные зоны выкатывания (Blast Pads) на всех 4 торцах ВПП
    addRoad({
      id: 'biome-airport-blast-pad',
      type: 'fill',
      source: 'danang-airport-detail',
      filter: ['==', ['get', 'role'], 'blast-pad'],
      layout: { visibility: 'visible' },
      paint: {
        'fill-color': '#3E444D',
        'fill-opacity': 0.94,
      },
    });
    addRoad({
      id: 'biome-airport-blast-chevrons',
      type: 'line',
      source: 'danang-airport-detail',
      filter: ['==', ['get', 'role'], 'blast-chevron'],
      layout: { visibility: 'visible', 'line-cap': 'butt', 'line-join': 'miter' },
      paint: {
        'line-color': '#FACC15',
        'line-width': ['interpolate', ['linear'], ['zoom'], 12, 1.1, 16, 2.8],
        'line-opacity': 0.92,
      },
    });

    // Точные бетонные плиты ВПП 35R/17L и 35L/17R с текстурой аэродромного бетона ПАГ-18
    addRoad({
      id: 'biome-airport-runway-concrete',
      type: 'fill',
      source: 'danang-airport-detail',
      filter: ['==', ['get', 'role'], 'runway-slab'],
      layout: { visibility: 'visible' },
      paint: {
        'fill-pattern': BIOME_TEX_RUNWAY_CONCRETE,
        'fill-opacity': 0.99,
      },
    });

    // Широкие белые прямоугольники зоны прицеливания (Aiming Point Markers)
    addRoad({
      id: 'biome-airport-aiming-zones',
      type: 'fill',
      source: 'danang-airport-detail',
      filter: ['==', ['get', 'role'], 'aiming-zone'],
      layout: { visibility: 'visible' },
      paint: {
        'fill-color': '#F8FAFC',
        'fill-opacity': 0.95,
      },
    });

    // Жёлтая авиационная разметка рулёжных дорожек и линий предварительного старта (Hold-Short)
    addRoad({
      id: 'biome-airport-taxiways',
      type: 'line',
      source: 'danang-airport-detail',
      filter: ['==', ['get', 'role'], 'taxiway-yellow'],
      layout: { visibility: 'visible', 'line-cap': 'round', 'line-join': 'round' },
      paint: {
        'line-color': '#FACC15',
        'line-width': ['interpolate', ['linear'], ['zoom'], 11.2, 1.3, 15.5, 2.8],
        'line-opacity': 0.96,
      },
    });
    addRoad({
      id: 'biome-airport-hold-short',
      type: 'line',
      source: 'danang-airport-detail',
      filter: ['==', ['get', 'role'], 'hold-short-bar'],
      layout: { visibility: 'visible' },
      paint: {
        'line-color': '#FDE047',
        'line-width': ['interpolate', ['linear'], ['zoom'], 12.5, 1.8, 16, 3.6],
        'line-dasharray': [1.5, 1],
        'line-opacity': 0.98,
      },
    });

    // Белые боковые кромки, осевая разметка, клавиши порогов и полосы TDZ
    addRoad({
      id: 'biome-airport-runway-edges',
      type: 'line',
      source: 'danang-airport-detail',
      filter: ['==', ['get', 'role'], 'runway-edge'],
      layout: { visibility: 'visible' },
      paint: {
        'line-color': '#F8FAFC',
        'line-width': ['interpolate', ['linear'], ['zoom'], 11.5, 0.9, 16, 2.2],
        'line-opacity': 0.96,
      },
    });
    addRoad({
      id: 'biome-airport-runway-centerline',
      type: 'line',
      source: 'danang-airport-detail',
      filter: ['==', ['get', 'role'], 'runway-centerline'],
      layout: { visibility: 'visible' },
      paint: {
        'line-color': '#FFFFFF',
        'line-width': ['interpolate', ['linear'], ['zoom'], 11.5, 1.2, 16, 2.8],
        'line-dasharray': [4.5, 3.2],
        'line-opacity': 0.98,
      },
    });
    addRoad({
      id: 'biome-airport-thresholds',
      type: 'line',
      source: 'danang-airport-detail',
      filter: ['in', ['get', 'role'], ['literal', ['threshold-bar', 'tdz-bar']]],
      layout: { visibility: 'visible' },
      paint: {
        'line-color': '#FFFFFF',
        'line-width': ['interpolate', ['linear'], ['zoom'], 12, 1.5, 16, 3.4],
        'line-opacity': 0.97,
      },
    });

    // Светосигнальная система ВПП (ALSF-2 направляющие огни захода, PAPI глиссада, HIRL кромки, зелёные пороги, синие огни РД, маяк КДП)
    // Мягкий световой ореол (glow halo)
    addRoad({
      id: 'biome-airport-lights-glow',
      type: 'circle',
      source: 'danang-airport-lights',
      minzoom: 11.4,
      layout: { visibility: 'visible' },
      paint: {
        'circle-radius': [
          'interpolate',
          ['linear'],
          ['zoom'],
          11.4,
          ['match', ['get', 'role'], ['approach-white', 'approach-red', 'equipment-atc-beacon'], 4.2, 2.2],
          15.5,
          ['match', ['get', 'role'], ['approach-white', 'approach-red', 'equipment-atc-beacon'], 9.0, 5.2],
        ],
        'circle-blur': 0.85,
        'circle-color': [
          'match',
          ['get', 'role'],
          'approach-white',
          '#FEF08A',
          'approach-red',
          '#EF4444',
          'threshold-green',
          '#22C55E',
          'end-red',
          '#EF4444',
          'edge-white',
          '#FEF9C3',
          'edge-amber',
          '#F59E0B',
          'centerline-white',
          '#E0F2FE',
          'papi-white',
          '#FFFFFF',
          'papi-red',
          '#FF2E43',
          'taxi-blue',
          '#38BDF8',
          'taxi-green',
          '#34D399',
          'equipment-atc-beacon',
          '#4ADE80',
          'equipment-windsock',
          '#FB923C',
          '#FACC15',
        ],
        'circle-opacity': 0.65,
      },
    });

    // Яркое ядро каждого огня ССО и навигационного маяка
    addRoad({
      id: 'biome-airport-lights-core',
      type: 'circle',
      source: 'danang-airport-lights',
      minzoom: 11.6,
      layout: { visibility: 'visible' },
      paint: {
        'circle-radius': [
          'interpolate',
          ['linear'],
          ['zoom'],
          11.6,
          ['match', ['get', 'role'], ['equipment-ils', 'equipment-windsock', 'equipment-atc-beacon'], 2.4, 1.2],
          16.0,
          ['match', ['get', 'role'], ['equipment-ils', 'equipment-windsock', 'equipment-atc-beacon'], 4.8, 2.4],
        ],
        'circle-color': [
          'match',
          ['get', 'role'],
          'approach-white',
          '#FFFFFF',
          'approach-red',
          '#FF4D6D',
          'threshold-green',
          '#4ADE80',
          'end-red',
          '#FF4D6D',
          'edge-white',
          '#FFFBEB',
          'edge-amber',
          '#FBBF24',
          'centerline-white',
          '#FFFFFF',
          'papi-white',
          '#FFFFFF',
          'papi-red',
          '#FF1E42',
          'taxi-blue',
          '#60A5FA',
          'taxi-green',
          '#4ADE80',
          'equipment-ils',
          '#F97316',
          'equipment-windsock',
          '#FB923C',
          'equipment-atc-beacon',
          '#A7F3D0',
          '#FFFFFF',
        ],
        'circle-stroke-width': ['match', ['get', 'role'], ['equipment-ils', 'equipment-windsock', 'equipment-atc-beacon'], 1.2, 0],
        'circle-stroke-color': '#0F172A',
        'circle-opacity': 0.98,
      },
    });

    // 2d. Биом 2D-кровель зданий
    addRoof({
      id: 'biome-buildings-roof-layer',
      type: 'fill',
      source: 'openfreemap',
      'source-layer': 'building',
      minzoom: 12.2,
      layout: { visibility: 'visible' },
      paint: {
        'fill-pattern': BIOME_TEX_BUILDING_ROOF,
        'fill-opacity': 0.94,
      },
    });

    // 2e. Уличное освещение вдоль проспектов, набережных и мостов Дананга
    const streetLightingGeo = buildDanangStreetLightingGeoJson();
    if (!map.getSource('danang-street-lighting')) {
      map.addSource('danang-street-lighting', {
        type: 'geojson',
        data: streetLightingGeo,
      });
    }

    addRoad({
      id: 'biome-streetlamps-halo',
      type: 'circle',
      source: 'danang-street-lighting',
      minzoom: 11.6,
      filter: ['in', ['get', 'role'], ['literal', ['streetlamp', 'bridge-lamp']]],
      layout: { visibility: 'visible' },
      paint: {
        'circle-radius': [
          'interpolate',
          ['linear'],
          ['zoom'],
          11.6,
          ['match', ['get', 'role'], 'bridge-lamp', 6.5, 4.5],
          16.0,
          ['match', ['get', 'role'], 'bridge-lamp', 16.0, 11.5],
        ],
        'circle-color': ['match', ['get', 'role'], 'bridge-lamp', '#F59E0B', '#FDE047'],
        'circle-blur': 0.9,
        'circle-opacity': ['interpolate', ['linear'], ['zoom'], 11.6, 0.24, 15.5, 0.44],
      },
    });

    addRoad({
      id: 'biome-streetlamps-bulb',
      type: 'circle',
      source: 'danang-street-lighting',
      minzoom: 12.8,
      filter: ['in', ['get', 'role'], ['literal', ['streetlamp', 'bridge-lamp']]],
      layout: { visibility: 'visible' },
      paint: {
        'circle-radius': ['interpolate', ['linear'], ['zoom'], 12.8, 1.3, 16.5, 2.8],
        'circle-color': '#FFFBEB',
        'circle-opacity': 0.95,
      },
    });
  }

  /**
   * 3. Монтирует подписи побережья, 3 км моря, аэропорта DAD, гор, дорожных щитов
   * и GTA-значков городской инфраструктуры (Больницы, Супермаркеты, Магазины, Рестораны, Кафе, Порт).
   * Вызывается ПОСЛЕ 3D-зданий и всех базовых слоёв.
   */
  mountCoastalAndAirportLabels(map: maplibregl.Map, lang: 'ru' | 'en' | 'vi' = 'ru'): void {
    const coastalLabels = buildCoastalLabelsGeoJson(lang);
    const airportLabels = buildDanangAirportLabelsGeoJson(lang);
    const cityPois = buildDanangCityPoiGeoJson(lang);

    if (!map.getSource('danang-coastal-labels')) {
      map.addSource('danang-coastal-labels', { type: 'geojson', data: coastalLabels });
    }
    if (!map.getSource('danang-airport-labels')) {
      map.addSource('danang-airport-labels', { type: 'geojson', data: airportLabels });
    }
    if (!map.getSource('danang-city-pois')) {
      map.addSource('danang-city-pois', { type: 'geojson', data: cityPois });
    }

    // Подпись Южно-Китайского моря (3 км)
    map.addLayer({
      id: 'coastal-sea-label',
      type: 'symbol',
      source: 'danang-coastal-labels',
      filter: ['==', ['get', 'kind'], 'sea'],
      layout: {
        'text-field': ['get', 'label'],
        'text-size': ['interpolate', ['linear'], ['zoom'], 10, 12, 13.5, 16],
        'text-font': ['Noto Sans Bold'],
        'text-letter-spacing': 0.08,
        'text-max-width': 12,
      },
      paint: {
        'text-color': '#E0F7FA',
        'text-halo-color': '#0A3E5E',
        'text-halo-width': 2.0,
        'text-opacity': 0.94,
      },
    });

    // Подписи пляжей и бухт
    map.addLayer({
      id: 'coastal-beach-labels',
      type: 'symbol',
      source: 'danang-coastal-labels',
      filter: ['==', ['get', 'kind'], 'beach'],
      minzoom: 10.6,
      layout: {
        'text-field': ['get', 'label'],
        'text-size': ['interpolate', ['linear'], ['zoom'], 10.6, 10.5, 14.5, 13],
        'text-font': ['Noto Sans Bold'],
        'text-padding': 8,
      },
      paint: {
        'text-color': '#78350F',
        'text-halo-color': '#FEF3C7',
        'text-halo-width': 1.8,
        'text-opacity': 0.96,
      },
    });

    // Подписи горных массивов в стиле GTA VI (розово-золотые маркеры вершин!)
    map.addLayer({
      id: 'biome-mountains-labels',
      type: 'symbol',
      source: 'danang-mountains',
      filter: ['==', ['get', 'role'], 'mountain-label'],
      minzoom: 10.0,
      layout: {
        'icon-image': GTA_POI_SPRITES.mountain,
        'icon-size': ['interpolate', ['linear'], ['zoom'], 10.2, 0.72, 14.0, 0.95],
        'icon-anchor': 'bottom',
        'text-field': ['concat', ['get', 'label'], '\n', ['get', 'subtitle']],
        'text-size': ['interpolate', ['linear'], ['zoom'], 10.2, 10.5, 14.0, 12.5],
        'text-font': ['Noto Sans Bold'],
        'text-anchor': 'top',
        'text-offset': [0, 0.35],
        'text-max-width': 14,
      },
      paint: {
        'text-color': '#FDF2F8',
        'text-halo-color': '#831843',
        'text-halo-width': 2.2,
      },
    });

    // Подпись Аэропорта Дананга (DAD) и коды порогов ВПП (35R / 17L / 35L / 17R)
    map.addLayer({
      id: 'airport-title-label',
      type: 'symbol',
      source: 'danang-airport-labels',
      filter: ['in', ['get', 'role'], ['literal', ['airport-title', 'terminal-title']]],
      minzoom: 10.8,
      layout: {
        'text-field': ['get', 'label'],
        'text-size': [
          'match',
          ['get', 'role'],
          'airport-title',
          12.5,
          10.5,
        ],
        'text-font': ['Noto Sans Bold'],
        'text-max-width': 14,
      },
      paint: {
        'text-color': '#FEF08A',
        'text-halo-color': '#0F172A',
        'text-halo-width': 2.0,
      },
    });
    map.addLayer({
      id: 'airport-runway-codes',
      type: 'symbol',
      source: 'danang-airport-labels',
      filter: ['==', ['get', 'role'], 'rwy-code'],
      minzoom: 11.8,
      layout: {
        'text-field': ['get', 'label'],
        'text-size': ['interpolate', ['linear'], ['zoom'], 12, 10.5, 15.5, 14],
        'text-font': ['Noto Sans Bold'],
        'text-allow-overlap': true,
      },
      paint: {
        'text-color': '#FFFFFF',
        'text-halo-color': '#0F172A',
        'text-halo-width': 1.8,
      },
    });

    // Подписи навигационного оборудования ВПП (ILS, WIND, ATC TOWER) на близком зуме
    map.addLayer({
      id: 'airport-equipment-labels',
      type: 'symbol',
      source: 'danang-airport-lights',
      minzoom: 13.6,
      filter: ['has', 'label'],
      layout: {
        'text-field': ['get', 'label'],
        'text-size': 9.5,
        'text-font': ['Noto Sans Bold'],
        'text-offset': [0, 1.15],
        'text-anchor': 'top',
      },
      paint: {
        'text-color': '#FDE68A',
        'text-halo-color': '#0F172A',
        'text-halo-width': 1.5,
      },
    });

    // Дорожные знаки и щиты трасс (`QL1A`, `QL14B`, `ĐT607`, `AH1`)
    map.addLayer({
      id: 'biome-road-signs-shields',
      type: 'symbol',
      source: 'danang-street-lighting',
      minzoom: 11.2,
      filter: ['==', ['get', 'role'], 'road-sign'],
      layout: {
        'text-field': ['concat', '▸ ', ['get', 'label']],
        'text-size': 10.5,
        'text-font': ['Noto Sans Bold'],
        'text-padding': 10,
      },
      paint: {
        'text-color': '#FEF9C3',
        'text-halo-color': '#1E293B',
        'text-halo-width': 2.0,
      },
    });

    // GTA-значки и подписи ключевых городских объектов Дананга (Больницы, Супермаркеты, Магазины, Рестораны, Кафе, Порт)
    map.addLayer({
      id: 'biome-city-pois-curated',
      type: 'symbol',
      source: 'danang-city-pois',
      minzoom: 10.8,
      layout: {
        'icon-image': [
          'match',
          ['get', 'category'],
          'hospital',
          GTA_POI_SPRITES.hospital,
          'supermarket',
          GTA_POI_SPRITES.supermarket,
          'shop',
          GTA_POI_SPRITES.shop,
          'restaurant',
          GTA_POI_SPRITES.restaurant,
          'cafe',
          GTA_POI_SPRITES.cafe,
          'port',
          GTA_POI_SPRITES.port,
          'mountain',
          GTA_POI_SPRITES.mountain,
          GTA_POI_SPRITES.landmark,
        ],
        'icon-size': [
          'interpolate',
          ['linear'],
          ['zoom'],
          10.8,
          ['match', ['get', 'tier'], 'major', 0.68, 0.52],
          14.8,
          ['match', ['get', 'tier'], 'major', 0.94, 0.78],
        ],
        'icon-allow-overlap': false,
        'icon-padding': 4,
        'text-field': ['get', 'label'],
        'text-size': ['interpolate', ['linear'], ['zoom'], 11.0, 10.0, 14.8, 12.0],
        'text-font': ['Noto Sans Bold'],
        'text-anchor': 'top',
        'text-offset': [0, 0.95],
        'text-max-width': 12,
        'text-optional': true,
      },
      paint: {
        'text-color': [
          'match',
          ['get', 'category'],
          'hospital',
          '#FEE2E2',
          'supermarket',
          '#FEF3C7',
          'shop',
          '#EDE9FE',
          'restaurant',
          '#FFEDD5',
          'cafe',
          '#FEF3C7',
          'port',
          '#E0F2FE',
          '#FCE7F3',
        ],
        'text-halo-color': '#0F172A',
        'text-halo-width': 1.9,
      },
    });

    // Реальные векторные POI из OpenFreeMap (детальные Больницы, Аптеки, Супермаркеты, Магазины, Рестораны, Кафе на уличном зуме!)
    map.addLayer({
      id: 'biome-city-pois-osm',
      type: 'symbol',
      source: 'openfreemap',
      'source-layer': 'poi',
      minzoom: 14.0,
      filter: [
        'in',
        ['get', 'class'],
        [
          'literal',
          [
            'hospital',
            'clinic',
            'pharmacy',
            'grocery',
            'supermarket',
            'shop',
            'clothing_store',
            'fast_food',
            'restaurant',
            'cafe',
            'bar',
            'harbor',
          ],
        ],
      ],
      layout: {
        'icon-image': [
          'match',
          ['get', 'class'],
          ['hospital', 'clinic', 'pharmacy'],
          GTA_POI_SPRITES.hospital,
          ['grocery', 'supermarket'],
          GTA_POI_SPRITES.supermarket,
          ['shop', 'clothing_store'],
          GTA_POI_SPRITES.shop,
          ['restaurant', 'fast_food', 'bar'],
          GTA_POI_SPRITES.restaurant,
          'cafe',
          GTA_POI_SPRITES.cafe,
          'harbor',
          GTA_POI_SPRITES.port,
          GTA_POI_SPRITES.shop,
        ],
        'icon-size': ['interpolate', ['linear'], ['zoom'], 14.0, 0.52, 17.0, 0.78],
        'icon-padding': 6,
        'text-field': ['coalesce', ['get', 'name:latin'], ['get', 'name']],
        'text-size': 10,
        'text-font': ['Noto Sans Bold'],
        'text-anchor': 'top',
        'text-offset': [0, 0.85],
        'text-max-width': 10,
        'text-optional': true,
      },
      paint: {
        'text-color': '#F8FAFC',
        'text-halo-color': '#0F172A',
        'text-halo-width': 1.5,
      },
    });
  }

  /** Обновляет локализованные подписи при смене языка (RU / EN / VI). */
  updateLocalizedLabels(map: maplibregl.Map, lang: 'ru' | 'en' | 'vi'): void {
    const coastalSrc = map.getSource('danang-coastal-labels') as maplibregl.GeoJSONSource | undefined;
    coastalSrc?.setData(buildCoastalLabelsGeoJson(lang));
    const airportSrc = map.getSource('danang-airport-labels') as maplibregl.GeoJSONSource | undefined;
    airportSrc?.setData(buildDanangAirportLabelsGeoJson(lang));
    const mountainsSrc = map.getSource('danang-mountains') as maplibregl.GeoJSONSource | undefined;
    mountainsSrc?.setData(buildDanangMountainsGeoJson(lang));
    const poisSrc = map.getSource('danang-city-pois') as maplibregl.GeoJSONSource | undefined;
    poisSrc?.setData(buildDanangCityPoiGeoJson(lang));
  }

  /**
   * 4. Синхронизирует видимость, высоту и цвета ВСЕХ 12 GTA-биомов.
   */
  syncToMap(map: maplibregl.Map, biomes: MapBiomesState, ctx: BiomeVisibilityContext): void {
    const setVis = (id: string, visible: boolean) => {
      if (map.getLayer(id)) {
        map.setLayoutProperty(id, 'visibility', visible ? 'visible' : 'none');
      }
    };

    // 1. Кварталы и тротуарная плитка
    setVis('schema-landuse', ctx.showBlocksZone && !biomes.blocksSidewalk);
    setVis('biome-urban-ground-base', ctx.showBlocksZone && biomes.blocksSidewalk);
    setVis('biome-blocks-sidewalk-layer', ctx.showBlocksZone && biomes.blocksSidewalk);

    // 2. Парки, тропическая растительность и лес
    setVis('schema-parks', ctx.showBlocksZone && !biomes.parksGrass);
    setVis('biome-parks-grass-layer', ctx.showBlocksZone && biomes.parksGrass);
    setVis('biome-landcover-grass-layer', ctx.showBlocksZone && biomes.parksGrass);
    setVis('biome-vegetation-palm-accent', ctx.showBlocksZone && biomes.parksGrass);
    setVis('biome-forest-canopy-layer', ctx.showBlocksZone && biomes.forestCanopy);

    // 3. Горы и скальный рельеф
    setVis('biome-mountains-base', biomes.mountainsTerrain);
    setVis('biome-mountains-mid', biomes.mountainsTerrain);
    setVis('biome-mountains-peak', biomes.mountainsTerrain);
    setVis('biome-mountains-contours', biomes.mountainsTerrain);
    setVis('biome-mountains-labels', biomes.mountainsTerrain && ctx.showLabels);

    // 4. Бетон промзон, порта и точные ВПП аэропорта Дананга (DAD) с огнями
    const showConcrete = biomes.concreteIndustrial;
    setVis('biome-concrete-industrial-layer', ctx.showBlocksZone && showConcrete);
    setVis('biome-concrete-aeroway-layer', showConcrete);
    for (const id of [
      'biome-airport-apron',
      'biome-airport-blast-pad',
      'biome-airport-blast-chevrons',
      'biome-airport-runway-concrete',
      'biome-airport-aiming-zones',
      'biome-airport-taxiways',
      'biome-airport-hold-short',
      'biome-airport-runway-edges',
      'biome-airport-runway-centerline',
      'biome-airport-thresholds',
      'biome-airport-lights-glow',
      'biome-airport-lights-core',
    ]) {
      setVis(id, showConcrete);
    }
    setVis('airport-title-label', showConcrete && ctx.showLabels);
    setVis('airport-runway-codes', showConcrete && ctx.showLabels);
    setVis('airport-equipment-labels', showConcrete && ctx.showLabels);

    // 5. Пляжи и песок
    setVis('biome-sand-osm-layer', biomes.sandBeach);
    setVis('biome-sand-coast-layer', biomes.sandBeach);
    setVis('coastal-beach-labels', biomes.sandBeach && ctx.showLabels);

    // 6. Вода: Река Хан и 3 км полоса Южно-Китайского моря
    setVis('biome-water-river-layer', biomes.waterRiver);
    setVis('biome-east-sea-pattern', biomes.waterRiver);
    setVis('east-sea-shallow-fill', biomes.waterRiver);
    setVis('east-sea-surf-line', biomes.waterRiver);
    setVis('coastal-sea-label', ctx.showLabels);

    // 7. Главные дороги (Асфальт 3D) и Второстепенные дороги / переулки / пешеходные дорожки
    const useMajorRoads = ctx.showRoadsZone && biomes.roadsAsphalt;
    const useSecondaryRoads = ctx.showRoadsZone && biomes.secondaryRoads;
    const anyRoadBiome = useMajorRoads || useSecondaryRoads;

    for (const id of ['schema-roads-curb', 'schema-roads-bed', 'schema-roads-centerline']) {
      setVis(id, ctx.showRoadsZone && !anyRoadBiome);
    }
    for (const id of ['biome-roads-curb', 'biome-roads-asphalt-surface', 'biome-roads-centerline']) {
      setVis(id, useMajorRoads);
    }
    for (const id of [
      'biome-roads-walkway-line',
      'biome-roads-secondary-curb',
      'biome-roads-secondary-surface',
      'biome-roads-secondary-dash',
    ]) {
      setVis(id, useSecondaryRoads);
    }

    // 8. Освещение, уличные фонари и дорожные щиты
    setVis('biome-streetlamps-halo', biomes.streetPropsLighting);
    setVis('biome-streetlamps-bulb', biomes.streetPropsLighting);
    setVis('biome-road-signs-shields', biomes.streetPropsLighting && ctx.showLabels);

    // 9. Городские объекты и биомы зданий (Больницы, Супермаркеты, Магазины, Рестораны, Кафе, Порт)
    setVis('biome-poi-landuse-tint', biomes.cityPoiBiomes);
    setVis('biome-city-pois-curated', biomes.cityPoiBiomes && ctx.showLabels);
    setVis('biome-city-pois-osm', biomes.cityPoiBiomes && ctx.showLabels);

    // 10. Здания 2D и 3D (GTA Vice City / coastal high-rise palette!)
    for (const id of ['osm-2d-buildings-grey', 'osm-2d-buildings-outline']) {
      setVis(id, ctx.showBuildingsZone);
    }
    setVis('biome-buildings-roof-layer', ctx.showBuildingsZone && biomes.buildingsMaterial);
    if (map.getLayer('osm-2d-buildings-grey')) {
      map.setPaintProperty('osm-2d-buildings-grey', 'fill-opacity', biomes.buildingsMaterial ? 0.16 : 0.94);
    }
    for (const id of ['osm-buildings-1km-fill', 'osm-buildings-1km-outline']) {
      setVis(id, ctx.showBuildingsZone);
    }
    if (map.getLayer('osm-3d-buildings')) {
      setVis('osm-3d-buildings', ctx.showBuildingsZone && ctx.is3D);
      map.setPaintProperty('osm-3d-buildings', 'fill-extrusion-height', [
        '*',
        ['coalesce', ['get', 'render_height'], 11],
        ctx.buildingHeightScale,
      ]);
      map.setPaintProperty(
        'osm-3d-buildings',
        'fill-extrusion-color',
        biomes.buildingsMaterial
          ? [
              'interpolate',
              ['linear'],
              ['coalesce', ['get', 'render_height'], 10],
              6,
              '#DFC8AB', // Вьетнамские таунхаусы (тёплый песок и штукатурка)
              16,
              '#D4A985', // Среднеэтажные терракотовые фасады
              30,
              '#9FC5D6', // Курортные апарт-отели у пляжа Mỹ Khê
              55,
              '#6FA6C9', // Стеклянные башни центра Hải Châu и реки Хан
              95,
              '#F59E0B', // Знаковые небоскрёбы скайлайна Дананга
            ]
          : ['interpolate', ['linear'], ['coalesce', ['get', 'render_height'], 10], 8, '#CBD5E1', 28, '#94A3B8', 70, '#64748B'],
      );
    }

    // 11. Подписи улиц
    setVis('schema-roads-names', ctx.showLabels);
  }
}

export const worldBiomeRegistry = new WorldBiomeRegistry();
