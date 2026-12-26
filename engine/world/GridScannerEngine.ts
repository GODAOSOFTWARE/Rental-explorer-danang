/**
 * @module engine/world/GridScannerEngine
 * @layer Game & World Engine (Grid Scanner, Geo Overrides & 2.5D Diorama Packaging)
 * @responsibility
 * 1. Генерирует детерминированную сетку квадратных секторов (250m / 500m / 1km) по Данангу
 *    одним GPU-батчем (GeoJSON FeatureCollection — 0 DOM-узлов на ячейку).
 * 2. Автоматически выявляет конфликты наложения слоёв (например, водные полигоны OpenFreeMap
 *    внутри периметра ВПП и перрона аэропорта DAD, прибрежные стыки и мосты).
 * 3. Строит 2.5D-объёмную «упаковку земли» — рельефную фаску/цоколь по периметру Дананга
 *    и приподнятые 3D-рёбра сетки, парящие над туманом войны.
 * 4. Управляет ручными патчами секторов (`hide_water`, `force_biome`, `roads_only`, пользовательские
 *    маски исключения) с персистентностью в localStorage + экспортом/импортом JSON.
 */
import type { Feature, FeatureCollection, Polygon } from 'geojson';
import {
  DANANG_DISTRICTS,
  HERO_COORDS,
  type DistrictDefinition,
} from '@engine/world/danangDistricts';

export type GridCellSizeMeters = 250 | 500 | 1000;
export type SectorCheckStatus = 'unchecked' | 'ok' | 'override';
export type SectorOverrideAction =
  | 'none'
  | 'hide_water'
  | 'force_biome:airport'
  | 'force_biome:urban'
  | 'force_biome:park'
  | 'roads_only';

export interface SectorExclusionMask {
  id: string;
  label: string;
  ring: Array<[number, number]>;
}

export interface SectorOverrideRecord {
  sectorId: string;
  status: SectorCheckStatus;
  action: SectorOverrideAction;
  note?: string;
  customMasks: SectorExclusionMask[];
  updatedAt: string;
}

export interface GridSectorCell {
  id: string;
  col: number;
  row: number;
  cellSizeM: GridCellSizeMeters;
  bbox: [number, number, number, number]; // [west, south, east, north]
  center: [number, number]; // [lng, lat]
  localMeters: { x: number; z: number };
  districtId: string;
  districtName: string;
  defaultBiome: string;
  layerSource: 'OpenFreeMap' | 'procedural' | 'override';
  conflicts: string[];
  hasConflict: boolean;
  status: SectorCheckStatus;
  overrideAction: SectorOverrideAction;
  maskCount: number;
}

export interface GeoCalibrationBundle {
  version: 1;
  cellSizeM: GridCellSizeMeters;
  dadWaterProtection: boolean;
  dioramaExtrusion: boolean;
  overrides: Record<string, SectorOverrideRecord>;
}

export const GEO_OVERRIDES_STORAGE_KEY = 'leam_map_geo_overrides_v1';

/**
 * Точный периметр международного аэропорта Дананга (DAD: ВПП 35R/17L, 35L/17R, рулёжки и перрон).
 * Используется для базовой авто-защиты от артефактных водных полигонов OSM внутри зоны ВПП.
 */
export const DAD_AIRPORT_PERIMETER_RING: Array<[number, number]> = [
  [108.1912, 16.0608],
  [108.2046, 16.0605],
  [108.2082, 16.0510],
  [108.2078, 16.0385],
  [108.2042, 16.0292],
  [108.1945, 16.0288],
  [108.1904, 16.0382],
  [108.1898, 16.0515],
  [108.1912, 16.0608],
];

/**
 * Коридор реки Хан и реки Кам Ле для детектирования мостовых/водных пересечений с дорогами.
 */
const HAN_RIVER_AXIS_LNG = 108.2248;

const METERS_PER_DEG_LAT = 111_132;
const METERS_PER_DEG_LNG = 111_320 * Math.cos((HERO_COORDS[1] * Math.PI) / 180);

export function lngLatToLocalMeters(lng: number, lat: number): { x: number; z: number } {
  return {
    x: Math.round((lng - HERO_COORDS[0]) * METERS_PER_DEG_LNG),
    z: Math.round((HERO_COORDS[1] - lat) * METERS_PER_DEG_LAT),
  };
}

function pointInRing(pt: [number, number], ring: Array<[number, number]>): boolean {
  const [x, y] = pt;
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    const intersects = yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi + 1e-12) + xi;
    if (intersects) inside = !inside;
  }
  return inside;
}

function bboxIntersectsRing(bbox: [number, number, number, number], ring: Array<[number, number]>): boolean {
  const [w, s, e, n] = bbox;
  const testPts: Array<[number, number]> = [
    [(w + e) * 0.5, (s + n) * 0.5],
    [w, s],
    [e, s],
    [e, n],
    [w, n],
  ];
  if (testPts.some((p) => pointInRing(p, ring))) return true;
  return ring.some(([rx, ry]) => rx >= w && rx <= e && ry >= s && ry <= n);
}

const URBAN_DISTRICTS: DistrictDefinition[] = DANANG_DISTRICTS.filter(
  (d) => d.id !== 'all-danang' && d.id !== 'all-10km' && d.polygon.length >= 3,
);

function detectDistrictAndBiome(
  center: [number, number],
  bbox: [number, number, number, number],
  dadProtected: boolean,
): { districtId: string; districtName: string; biome: string; conflicts: string[] } {
  const conflicts: string[] = [];
  const inAirport = bboxIntersectsRing(bbox, DAD_AIRPORT_PERIMETER_RING);

  let districtId = 'danang-coast';
  let districtName = 'Побережье / Залив';
  let biome = 'waterRiver';

  for (const d of URBAN_DISTRICTS) {
    if (pointInRing(center, d.polygon)) {
      districtId = d.id;
      districtName = d.name.ru;
      biome = d.id === 'son-tra' && center[1] > 16.095 ? 'forestCanopy' : 'blocksSidewalk';
      break;
    }
  }

  if (inAirport) {
    biome = 'concreteIndustrial (DAD Airport)';
    if (!dadProtected) {
      conflicts.push('Водные полигоны OpenFreeMap пересекают зону ВПП DAD');
    } else {
      conflicts.push('Зона ВПП DAD (авто-защита воды активна)');
    }
  }

  // Detect Han River / arterial road bridge transitions
  if (
    Math.abs(center[0] - HAN_RIVER_AXIS_LNG) < 0.0045 &&
    center[1] >= 16.025 &&
    center[1] <= 16.092
  ) {
    conflicts.push('Пересечение водного слоя реки Хан с дорогами и мостами');
  }

  // Detect My Khe beach transition
  if (center[0] >= 108.244 && center[0] <= 108.262 && center[1] >= 16.00 && center[1] <= 16.09) {
    biome = 'sandBeach';
    conflicts.push('Береговая стыковка пляжа Mỹ Khê и 3 км моря');
  }

  return { districtId, districtName, biome, conflicts };
}

/**
 * Генерирует плотную сетку секторов строго по территории Дананга (город + ВПП + побережье).
 */
export function generateDanangGridSectors(
  cellSizeM: GridCellSizeMeters,
  overrides: Record<string, SectorOverrideRecord>,
  dadProtected: boolean,
): GridSectorCell[] {
  const dLat = cellSizeM / METERS_PER_DEG_LAT;
  const dLng = cellSizeM / METERS_PER_DEG_LNG;

  const minLng = 108.115;
  const maxLng = 108.305;
  const minLat = 15.965;
  const maxLat = 16.135;

  const cols = Math.ceil((maxLng - minLng) / dLng);
  const rows = Math.ceil((maxLat - minLat) / dLat);
  const cells: GridSectorCell[] = [];

  for (let r = 0; r < rows; r++) {
    const south = minLat + r * dLat;
    const north = south + dLat;
    const midLat = (south + north) * 0.5;
    for (let c = 0; c < cols; c++) {
      const west = minLng + c * dLng;
      const east = west + dLng;
      const midLng = (west + east) * 0.5;
      const center: [number, number] = [midLng, midLat];
      const bbox: [number, number, number, number] = [west, south, east, north];

      // Keep only cells intersecting urban Da Nang or the airport or immediate coast
      const insideAnyDistrict = URBAN_DISTRICTS.some((d) => bboxIntersectsRing(bbox, d.polygon));
      const inAirport = bboxIntersectsRing(bbox, DAD_AIRPORT_PERIMETER_RING);
      if (!insideAnyDistrict && !inAirport) continue;

      const id = `DN-${cellSizeM}-C${String(c).padStart(2, '0')}-R${String(r).padStart(2, '0')}`;
      const detected = detectDistrictAndBiome(center, bbox, dadProtected);
      const ov = overrides[id];

      const status: SectorCheckStatus = ov?.status ?? 'unchecked';
      const overrideAction: SectorOverrideAction = ov?.action ?? 'none';
      const layerSource: GridSectorCell['layerSource'] =
        overrideAction !== 'none' || (ov?.customMasks?.length ?? 0) > 0
          ? 'override'
          : inAirport
            ? 'procedural'
            : 'OpenFreeMap';

      cells.push({
        id,
        col: c,
        row: r,
        cellSizeM,
        bbox,
        center,
        localMeters: lngLatToLocalMeters(midLng, midLat),
        districtId: detected.districtId,
        districtName: detected.districtName,
        defaultBiome: detected.biome,
        layerSource,
        conflicts: detected.conflicts,
        hasConflict: detected.conflicts.length > 0 && status !== 'ok',
        status,
        overrideAction,
        maskCount: ov?.customMasks?.length ?? 0,
      });
    }
  }

  return cells;
}

/**
 * Единый GeoJSON-батч для всех ячеек сетки (заливка статуса + тонкие рёбра + активная подсветка).
 */
export function buildGridSectorsGeoJson(
  cells: GridSectorCell[],
  selectedSectorId: string | null,
  hoveredSectorId: string | null,
): FeatureCollection {
  const features: Feature[] = [];

  for (const cell of cells) {
    const [w, s, e, n] = cell.bbox;
    const isSelected = cell.id === selectedSectorId;
    const isHovered = cell.id === hoveredSectorId;

    // 1. Cell polygon feature
    features.push({
      type: 'Feature',
      properties: {
        kind: 'cell',
        id: cell.id,
        status: cell.status,
        hasConflict: cell.hasConflict ? 1 : 0,
        isSelected: isSelected ? 1 : 0,
        isHovered: isHovered ? 1 : 0,
        overrideAction: cell.overrideAction,
        label: cell.id.replace(/^DN-\d+-/, ''),
      },
      geometry: {
        type: 'Polygon',
        coordinates: [[[w, s], [e, s], [e, n], [w, n], [w, s]]],
      },
    });

    // 2. Center point label ONLY for selected / conflict / override cells (zero clutter!)
    if (isSelected || cell.hasConflict || cell.status !== 'unchecked') {
      features.push({
        type: 'Feature',
        properties: {
          kind: 'label',
          id: cell.id,
          status: cell.status,
          hasConflict: cell.hasConflict ? 1 : 0,
          isSelected: isSelected ? 1 : 0,
          label: isSelected
            ? `${cell.id} · ${cell.status.toUpperCase()}`
            : cell.hasConflict
              ? `⚠ ${cell.id.replace(/^DN-\d+-/, '')}`
              : cell.id.replace(/^DN-\d+-/, ''),
        },
        geometry: {
          type: 'Point',
          coordinates: cell.center,
        },
      });
    }
  }

  return { type: 'FeatureCollection', features };
}

/**
 * Строит приподнятые 3D-рёбра (тонкие extrusion-ленты) для выделенного и соседних квадратов,
 * чтобы сетка выглядела как объёмная тактическая решётка, лежащая поверх карты.
 */
export function buildExtrudedGridRibsGeoJson(
  cells: GridSectorCell[],
  selectedSectorId: string | null,
): FeatureCollection<Polygon> {
  const features: Array<Feature<Polygon>> = [];
  const selected = cells.find((c) => c.id === selectedSectorId) ?? null;

  for (const cell of cells) {
    const isSel = cell.id === selectedSectorId;
    const isNearSel =
      selected !== null &&
      Math.abs(cell.col - selected.col) <= 2 &&
      Math.abs(cell.row - selected.row) <= 2;

    if (!isSel && !isNearSel && !cell.hasConflict && cell.status === 'unchecked') continue;

    const [w, s, e, n] = cell.bbox;
    const padLng = Math.max(0.00005, (e - w) * (isSel ? 0.045 : 0.025));
    const padLat = Math.max(0.00005, (n - s) * (isSel ? 0.045 : 0.025));

    // Hollow frame polygon (outer box minus inner box) -> renders clean raised 3D border wall!
    const outer: Array<[number, number]> = [[w, s], [e, s], [e, n], [w, n], [w, s]];
    const inner: Array<[number, number]> = [
      [w + padLng, s + padLat],
      [w + padLng, n - padLat],
      [e - padLng, n - padLat],
      [e - padLng, s + padLat],
      [w + padLng, s + padLat],
    ];

    features.push({
      type: 'Feature',
      properties: {
        id: cell.id,
        height: isSel ? 34 : cell.hasConflict ? 22 : 14,
        color: isSel
          ? '#38BDF8'
          : cell.status === 'override'
            ? '#F59E0B'
            : cell.status === 'ok'
              ? '#10B981'
              : '#FB7185',
      },
      geometry: {
        type: 'Polygon',
        coordinates: [outer, inner],
      },
    });
  }

  return { type: 'FeatureCollection', features };
}

/**
 * Генерирует патчи коррекции слоёв (DAD Auto-Protection + Sector Overrides + User Exclusion Masks).
 */
export function buildGeoOverridesGeoJson(
  cells: GridSectorCell[],
  overrides: Record<string, SectorOverrideRecord>,
  dadWaterProtection: boolean,
): FeatureCollection<Polygon> {
  const features: Array<Feature<Polygon>> = [];

  // 1. Base DAD Airport Water Suppression Patch
  if (dadWaterProtection) {
    features.push({
      type: 'Feature',
      properties: {
        kind: 'dad_auto_mask',
        color: '#2A3342',
        opacity: 0.94,
      },
      geometry: {
        type: 'Polygon',
        coordinates: [DAD_AIRPORT_PERIMETER_RING],
      },
    });
  }

  const cellById = new Map(cells.map((c) => [c.id, c]));

  for (const ov of Object.values(overrides)) {
    const cell = cellById.get(ov.sectorId);
    if (cell && ov.action !== 'none') {
      const [w, s, e, n] = cell.bbox;
      let color = '#1F2937';
      let opacity = 0.85;
      if (ov.action === 'hide_water') {
        color = '#243041';
        opacity = 0.92;
      } else if (ov.action === 'force_biome:airport') {
        color = '#334155';
        opacity = 0.94;
      } else if (ov.action === 'force_biome:urban') {
        color = '#475569';
        opacity = 0.72;
      } else if (ov.action === 'force_biome:park') {
        color = '#2E6F4E';
        opacity = 0.78;
      } else if (ov.action === 'roads_only') {
        color = '#111827';
        opacity = 0.84;
      }

      features.push({
        type: 'Feature',
        properties: {
          kind: ov.action,
          sectorId: ov.sectorId,
          color,
          opacity,
        },
        geometry: {
          type: 'Polygon',
          coordinates: [[[w, s], [e, s], [e, n], [w, n], [w, s]]],
        },
      });
    }

    // Custom user-drawn exclusion masks inside this sector
    for (const mask of ov.customMasks) {
      if (mask.ring.length < 4) continue;
      features.push({
        type: 'Feature',
        properties: {
          kind: 'custom_mask',
          sectorId: ov.sectorId,
          maskId: mask.id,
          color: '#1E293B',
          opacity: 0.95,
        },
        geometry: {
          type: 'Polygon',
          coordinates: [mask.ring],
        },
      });
    }
  }

  return { type: 'FeatureCollection', features };
}

/**
 * Создаёт 2.5D-объёмную рельефную фаску (приподнятый борт-цоколь) по контурам районов Дананга,
 * чтобы вся карта воспринималась как стилизованная объёмная диорама над туманом войны.
 */
export function buildDioramaSlabRimGeoJson(
  rings: Array<Array<[number, number]>>,
): FeatureCollection<Polygon> {
  const features: Array<Feature<Polygon>> = [];
  const halfWidthLng = 0.00055;
  const halfWidthLat = 0.00052;

  for (let rIdx = 0; rIdx < rings.length; rIdx++) {
    const ring = rings[rIdx];
    if (ring.length < 4) continue;

    // Build small beveled extrusion segments along every boundary edge for crisp 2.5D tabletop depth
    for (let i = 0; i < ring.length - 1; i++) {
      const [x1, y1] = ring[i];
      const [x2, y2] = ring[i + 1];
      const dx = x2 - x1;
      const dy = y2 - y1;
      const len = Math.hypot(dx, dy);
      if (len < 1e-6) continue;
      const nx = (-dy / len) * halfWidthLng;
      const ny = (dx / len) * halfWidthLat;

      features.push({
        type: 'Feature',
        properties: {
          ringIndex: rIdx,
          height: 36,
          base: 0,
        },
        geometry: {
          type: 'Polygon',
          coordinates: [[
            [x1 + nx, y1 + ny],
            [x2 + nx, y2 + ny],
            [x2 - nx, y2 - ny],
            [x1 - nx, y1 - ny],
            [x1 + nx, y1 + ny],
          ]],
        },
      });
    }
  }

  return { type: 'FeatureCollection', features };
}

/**
 * Экспортирует RFC-7946 GeoJSON + bbox для одного выбранного сектора (для кнопки копирования).
 */
export function buildSectorExportGeoJson(
  cell: GridSectorCell,
  override?: SectorOverrideRecord,
): string {
  const [w, s, e, n] = cell.bbox;
  const payload = {
    type: 'Feature',
    id: cell.id,
    bbox: [Number(w.toFixed(6)), Number(s.toFixed(6)), Number(e.toFixed(6)), Number(n.toFixed(6))],
    properties: {
      sectorId: cell.id,
      cellSizeMeters: cell.cellSizeM,
      centerLngLat: [Number(cell.center[0].toFixed(6)), Number(cell.center[1].toFixed(6))],
      localSceneMeters: cell.localMeters,
      districtId: cell.districtId,
      districtName: cell.districtName,
      biome: cell.defaultBiome,
      layerSource: cell.layerSource,
      status: cell.status,
      overrideAction: cell.overrideAction,
      conflicts: cell.conflicts,
      customMasks: override?.customMasks ?? [],
    },
    geometry: {
      type: 'Polygon',
      coordinates: [[[w, s], [e, s], [e, n], [w, n], [w, s]]],
    },
  };
  return JSON.stringify(payload, null, 2);
}

export function loadGeoCalibrationBundle(): GeoCalibrationBundle {
  const defaults: GeoCalibrationBundle = {
    version: 1,
    cellSizeM: 500,
    dadWaterProtection: true,
    dioramaExtrusion: true,
    overrides: {},
  };
  if (typeof window === 'undefined') return defaults;
  try {
    const raw = window.localStorage.getItem(GEO_OVERRIDES_STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<GeoCalibrationBundle>;
    const cellSizeM =
      parsed.cellSizeM === 250 || parsed.cellSizeM === 500 || parsed.cellSizeM === 1000
        ? parsed.cellSizeM
        : 500;
    return {
      version: 1,
      cellSizeM,
      dadWaterProtection: parsed.dadWaterProtection ?? true,
      dioramaExtrusion: parsed.dioramaExtrusion ?? true,
      overrides: parsed.overrides && typeof parsed.overrides === 'object' ? parsed.overrides : {},
    };
  } catch {
    return defaults;
  }
}

export function saveGeoCalibrationBundle(bundle: GeoCalibrationBundle): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(GEO_OVERRIDES_STORAGE_KEY, JSON.stringify(bundle));
  } catch {
    // ignore storage quota
  }
}
