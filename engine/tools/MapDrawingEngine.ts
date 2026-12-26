/**
 * @module engine/tools/MapDrawingEngine
 * @layer Game & World Engine (Authoring Tools & CAD Alignment Grid)
 * @responsibility Генерирует:
 * 1. Векторную координатную сетку («Разметка / Сетка») для выравнивания объектов по Данангу (шаг 200м и 1км).
 * 2. GeoJSON пользовательских фигур: замкнутые «Зоны» (полигоны для охвата домов/участков/кварталов)
 *    и «Проезды» (ломаные линии дорог/проходов), с обратной совместимостью с сохранёнными путями v1.
 */

export type MapDrawTool = 'none' | 'zone' | 'route';

export interface MapDrawnShape {
  id: string;
  kind: 'zone' | 'route';
  label?: string;
  points: Array<[number, number]>;
}

export interface ViewportMetricGridResult {
  geojson: {
    type: 'FeatureCollection';
    features: Array<{
      type: 'Feature';
      properties: { tier: 'major' | 'minor' | 'axis' };
      geometry: { type: 'LineString'; coordinates: Array<[number, number]> };
    }>;
  };
  majorMeters: number;
  minorMeters: number;
  labelRu: string;
  labelEn: string;
}

/** Фиксированный метрический ноль Дананга (единая точка отсчёта вложенной сетки — квадраты никогда не «плывут» при зуме). */
const METRIC_ORIGIN_LNG = 108.2022;
const METRIC_ORIGIN_LAT = 16.0544;
const METERS_PER_DEG_LAT = 110_660;
const METERS_PER_DEG_LNG = 111_320 * Math.cos((METRIC_ORIGIN_LAT * Math.PI) / 180);

function formatMetricDistance(meters: number, lang: 'ru' | 'en'): string {
  if (meters >= 1000) {
    const km = Number((meters / 1000).toFixed(2));
    return lang === 'ru' ? `${km} км` : `${km} km`;
  }
  if (meters < 1) {
    const cm = Math.round(meters * 100);
    return lang === 'ru' ? `${cm} см` : `${cm} cm`;
  }
  return lang === 'ru' ? `${meters} м` : `${meters} m`;
}

/**
 * Генерирует бесконечную полноэкранную иерархическую метрическую сетку («квадрат внутри квадрата»):
 * масштабируется от обзора всего побережья (10 км / 2 км) до масштаба стоящего человека (5 м / 1 м и 1 м / 25 см),
 * заполняя 100% экрана с запасом на наклон 3D-камеры (pitch до 75°).
 */
export function buildViewportMetricGridGeoJson(
  bounds: { west: number; south: number; east: number; north: number },
  zoom: number,
): ViewportMetricGridResult {
  // Иерархическая шкала (каждый крупный квадрат делится ровно на 4 или 5 мелких квадратов!)
  let majorMeters = 500;
  let minorMeters = 100;
  let humanHintRu = '';
  let humanHintEn = '';

  if (zoom < 10.0) {
    majorMeters = 10_000;
    minorMeters = 2_000;
  } else if (zoom < 11.4) {
    majorMeters = 2_000;
    minorMeters = 500;
  } else if (zoom < 13.1) {
    majorMeters = 500;
    minorMeters = 100;
  } else if (zoom < 14.9) {
    majorMeters = 100;
    minorMeters = 20;
  } else if (zoom < 16.7) {
    majorMeters = 20;
    minorMeters = 5;
  } else if (zoom < 18.7) {
    majorMeters = 5;
    minorMeters = 1;
    humanHintRu = ' · человек';
    humanHintEn = ' · human scale';
  } else {
    majorMeters = 1;
    minorMeters = 0.25;
    humanHintRu = ' · шаг человека';
    humanHintEn = ' · footstep scale';
  }

  // Щедрый overscan (75% в каждую сторону), чтобы при 3D-наклоне 60°–75° сетка покрывала весь фон до горизонта
  const spanLng = Math.max(0.0005, bounds.east - bounds.west);
  const spanLat = Math.max(0.0005, bounds.north - bounds.south);
  const padLng = Math.min(2.2, spanLng * 0.78);
  const padLat = Math.min(2.2, spanLat * 0.78);

  const west = Math.max(104.0, bounds.west - padLng);
  const east = Math.min(112.5, bounds.east + padLng);
  const south = Math.max(12.0, bounds.south - padLat);
  const north = Math.min(20.0, bounds.north + padLat);

  const minorDegLng = minorMeters / METERS_PER_DEG_LNG;
  const minorDegLat = minorMeters / METERS_PER_DEG_LAT;
  const ratio = Math.max(1, Math.round(majorMeters / minorMeters));

  const startCol = Math.floor((west - METRIC_ORIGIN_LNG) / minorDegLng);
  const endCol = Math.ceil((east - METRIC_ORIGIN_LNG) / minorDegLng);
  const startRow = Math.floor((south - METRIC_ORIGIN_LAT) / minorDegLat);
  const endRow = Math.ceil((north - METRIC_ORIGIN_LAT) / minorDegLat);

  // Защита 60fps: если при экстремальном наклоне линий слишком много, прореживаем мелкую сетку, сохраняя крупные квадраты
  const colSpan = endCol - startCol;
  const rowSpan = endRow - startRow;
  const skipMinor = colSpan > 96 || rowSpan > 96;

  const features: ViewportMetricGridResult['geojson']['features'] = [];

  for (let c = startCol; c <= endCol; c++) {
    const isMajor = ((c % ratio) + ratio) % ratio === 0;
    if (skipMinor && !isMajor) continue;
    const lng = Number((METRIC_ORIGIN_LNG + c * minorDegLng).toFixed(7));
    features.push({
      type: 'Feature',
      properties: { tier: c === 0 ? 'axis' : isMajor ? 'major' : 'minor' },
      geometry: {
        type: 'LineString',
        coordinates: [
          [lng, Number(south.toFixed(6))],
          [lng, Number(north.toFixed(6))],
        ],
      },
    });
  }

  for (let r = startRow; r <= endRow; r++) {
    const isMajor = ((r % ratio) + ratio) % ratio === 0;
    if (skipMinor && !isMajor) continue;
    const lat = Number((METRIC_ORIGIN_LAT + r * minorDegLat).toFixed(7));
    features.push({
      type: 'Feature',
      properties: { tier: r === 0 ? 'axis' : isMajor ? 'major' : 'minor' },
      geometry: {
        type: 'LineString',
        coordinates: [
          [Number(west.toFixed(6)), lat],
          [Number(east.toFixed(6)), lat],
        ],
      },
    });
  }

  return {
    geojson: { type: 'FeatureCollection', features },
    majorMeters,
    minorMeters,
    labelRu: `${formatMetricDistance(majorMeters, 'ru')} / ${formatMetricDistance(minorMeters, 'ru')}${humanHintRu}`,
    labelEn: `${formatMetricDistance(majorMeters, 'en')} / ${formatMetricDistance(minorMeters, 'en')}${humanHintEn}`,
  };
}

/**
 * Генерирует начальную широкую координатную CAD-сетку вокруг Дананга до первого обновления от viewport.
 */
export function buildDanangAlignmentGridGeoJson() {
  return buildViewportMetricGridGeoJson(
    { west: 107.92, south: 15.82, east: 108.52, north: 16.28 },
    10.6,
  ).geojson;
}

/**
 * Приблизительная площадь полигона в квадратных метрах (Shoelace в локальной проекции Дананга).
 */
export function computeZoneAreaSqMeters(points: Array<[number, number]>): number {
  if (points.length < 3) return 0;
  const lat0 = points[0][1];
  const mPerDegLat = 111_320;
  const mPerDegLng = 111_320 * Math.cos((lat0 * Math.PI) / 180);

  let sum = 0;
  for (let i = 0; i < points.length; i++) {
    const [lng1, lat1] = points[i];
    const [lng2, lat2] = points[(i + 1) % points.length];
    const x1 = lng1 * mPerDegLng;
    const y1 = lat1 * mPerDegLat;
    const x2 = lng2 * mPerDegLng;
    const y2 = lat2 * mPerDegLat;
    sum += x1 * y2 - x2 * y1;
  }
  return Math.abs(sum) * 0.5;
}

/**
 * Преобразует пользовательские фигуры («Зоны» и «Проезды») в GeoJSON FeatureCollection для MapLibre GL.
 */
export function buildDrawnShapesGeoJson(shapes: MapDrawnShape[]) {
  const features: Array<
    | {
        type: 'Feature';
        properties: { role: 'zone-fill'; shapeIndex: number; kind: 'zone'; areaSqm: number };
        geometry: { type: 'Polygon'; coordinates: Array<Array<[number, number]>> };
      }
    | {
        type: 'Feature';
        properties: { role: 'zone-outline' | 'route-path'; shapeIndex: number; kind: 'zone' | 'route' };
        geometry: { type: 'LineString'; coordinates: Array<[number, number]> };
      }
    | {
        type: 'Feature';
        properties: { role: 'vertex'; shapeIndex: number; pointIndex: number; kind: 'zone' | 'route' };
        geometry: { type: 'Point'; coordinates: [number, number] };
      }
  > = [];

  shapes.forEach((shape, shapeIndex) => {
    const pts = shape.points;
    if (shape.kind === 'zone') {
      if (pts.length >= 3) {
        const ring = [...pts, pts[0]];
        features.push({
          type: 'Feature',
          properties: {
            role: 'zone-fill',
            shapeIndex,
            kind: 'zone',
            areaSqm: Math.round(computeZoneAreaSqMeters(pts)),
          },
          geometry: { type: 'Polygon', coordinates: [ring] },
        });
        features.push({
          type: 'Feature',
          properties: { role: 'zone-outline', shapeIndex, kind: 'zone' },
          geometry: { type: 'LineString', coordinates: ring },
        });
      } else if (pts.length === 2) {
        features.push({
          type: 'Feature',
          properties: { role: 'zone-outline', shapeIndex, kind: 'zone' },
          geometry: { type: 'LineString', coordinates: pts },
        });
      }
    } else if (pts.length >= 2) {
      features.push({
        type: 'Feature',
        properties: { role: 'route-path', shapeIndex, kind: 'route' },
        geometry: { type: 'LineString', coordinates: pts },
      });
    }

    pts.forEach((coord, pointIndex) => {
      features.push({
        type: 'Feature',
        properties: { role: 'vertex', shapeIndex, pointIndex, kind: shape.kind },
        geometry: { type: 'Point', coordinates: coord },
      });
    });
  });

  return { type: 'FeatureCollection' as const, features };
}

/**
 * Безопасная загрузка сохранённых зон и проездов из localStorage (с миграцией старого формата v1).
 */
export function parseStoredDrawnShapes(raw: string | null): MapDrawnShape[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    const shapes: MapDrawnShape[] = [];
    for (let i = 0; i < parsed.length; i++) {
      const item = parsed[i];
      // Legacy v1 format: Array<[lng, lat]>
      if (Array.isArray(item)) {
        const pts: Array<[number, number]> = [];
        for (const pt of item) {
          if (
            Array.isArray(pt) &&
            pt.length >= 2 &&
            typeof pt[0] === 'number' &&
            typeof pt[1] === 'number' &&
            Number.isFinite(pt[0]) &&
            Number.isFinite(pt[1])
          ) {
            pts.push([pt[0], pt[1]]);
          }
        }
        if (pts.length > 0) {
          shapes.push({ id: `legacy-${i}`, kind: pts.length >= 3 ? 'zone' : 'route', points: pts });
        }
        continue;
      }

      // Current v2 format: MapDrawnShape
      if (item && typeof item === 'object' && Array.isArray((item as MapDrawnShape).points)) {
        const rec = item as Partial<MapDrawnShape>;
        const kind: 'zone' | 'route' = rec.kind === 'route' ? 'route' : 'zone';
        const pts: Array<[number, number]> = [];
        for (const pt of rec.points ?? []) {
          if (
            Array.isArray(pt) &&
            pt.length >= 2 &&
            typeof pt[0] === 'number' &&
            typeof pt[1] === 'number' &&
            Number.isFinite(pt[0]) &&
            Number.isFinite(pt[1])
          ) {
            pts.push([pt[0], pt[1]]);
          }
        }
        if (pts.length > 0) {
          shapes.push({
            id: typeof rec.id === 'string' && rec.id ? rec.id : `shape-${i}`,
            kind,
            label: typeof rec.label === 'string' ? rec.label : undefined,
            points: pts,
          });
        }
      }
    }
    return shapes;
  } catch {
    return [];
  }
}
