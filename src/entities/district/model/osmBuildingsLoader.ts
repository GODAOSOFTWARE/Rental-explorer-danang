import { distanceKm, HERO_COORDS } from './danangDistricts';

export type BuildingDataSource =
  | 'loading'
  | 'overpass-live'
  | 'overpass-cache'
  | 'openfreemap-vector'
  | 'anchor-only';

export interface BuildingFootprintFeature {
  type: 'Feature';
  properties: {
    id: string;
    osmId: number;
    name: string;
    address: string;
    buildingType: string;
    levels: number;
    isAnchor: boolean;
    centerLat: number;
    centerLng: number;
    vertexCount: number;
  };
  geometry: {
    type: 'Polygon';
    coordinates: Array<Array<[number, number]>>;
  };
}

export interface BuildingFootprintsGeoJson {
  type: 'FeatureCollection';
  features: BuildingFootprintFeature[];
}

export interface LoadedBuildingsResult {
  geojson: BuildingFootprintsGeoJson;
  source: BuildingDataSource;
  buildingCount: number;
  rejectedCount: number;
  radiusMeters: number;
}

export const BUILDINGS_FOCUS_RADIUS_METERS = 900;
const MAX_BUILDING_EDGE_KM = 0.25; // Reject broken/corrupted polygons with edges > 250 m
const CACHE_KEY = 'leam_osm_buildings_1km_v1';
const CACHE_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days

/** Exact surveyed OSM building polygon for 198 Lê Ấm (OSM way 755447097). */
export const ANCHOR_BUILDING_RING: Array<[number, number]> = [
  [108.2275844, 16.0139104],
  [108.2276643, 16.0138467],
  [108.2275243, 16.0136843],
  [108.2274443, 16.013748],
  [108.2275844, 16.0139104],
];

export const ANCHOR_BUILDING_FEATURE: BuildingFootprintFeature = {
  type: 'Feature',
  properties: {
    id: 'osm-755447097',
    osmId: 755447097,
    name: '198 Lê Ấm Residence',
    address: '198 Đường Lê Ấm, Hòa Xuân',
    buildingType: 'apartments',
    levels: 5,
    isAnchor: true,
    centerLat: HERO_COORDS[1],
    centerLng: HERO_COORDS[0],
    vertexCount: 4,
  },
  geometry: {
    type: 'Polygon',
    coordinates: [ANCHOR_BUILDING_RING],
  },
};

export const INITIAL_ANCHOR_BUILDINGS_GEOJSON: BuildingFootprintsGeoJson = {
  type: 'FeatureCollection',
  features: [ANCHOR_BUILDING_FEATURE],
};

function isValidCoord(pt: unknown): pt is [number, number] {
  if (!Array.isArray(pt) || pt.length < 2) return false;
  const lng = pt[0];
  const lat = pt[1];
  if (typeof lng !== 'number' || typeof lat !== 'number') return false;
  if (!Number.isFinite(lng) || !Number.isFinite(lat)) return false;
  return lng >= 107.8 && lng <= 108.6 && lat >= 15.7 && lat <= 16.4;
}

/**
 * Validates a raw WGS84 building polygon ring, ensures closure, checks against jump
 * discontinuities and strict radius bounds around 198 Lê Ấm, and computes its centroid.
 */
export function sanitizeBuildingRing(
  rawRing: Array<[number, number]>,
  center: [number, number] = HERO_COORDS,
  radiusMeters: number = BUILDINGS_FOCUS_RADIUS_METERS,
): { ring: Array<[number, number]>; centroid: [number, number] } | null {
  if (!Array.isArray(rawRing) || rawRing.length < 3) return null;

  const cleaned: Array<[number, number]> = [];
  for (const pt of rawRing) {
    if (!isValidCoord(pt)) return null;
    const prev = cleaned[cleaned.length - 1];
    if (prev && Math.abs(prev[0] - pt[0]) < 1e-8 && Math.abs(prev[1] - pt[1]) < 1e-8) {
      continue;
    }
    cleaned.push([Number(pt[0].toFixed(7)), Number(pt[1].toFixed(7))]);
  }

  if (cleaned.length < 3) return null;

  const first = cleaned[0];
  const last = cleaned[cleaned.length - 1];
  if (Math.abs(first[0] - last[0]) > 1e-7 || Math.abs(first[1] - last[1]) > 1e-7) {
    cleaned.push([first[0], first[1]]);
  }
  if (cleaned.length < 4) return null;

  let sumLng = 0;
  let sumLat = 0;
  const uniqueCount = cleaned.length - 1;
  for (let i = 0; i < uniqueCount; i++) {
    const cur = cleaned[i];
    const nxt = cleaned[i + 1];
    if (distanceKm(cur, nxt) > MAX_BUILDING_EDGE_KM) {
      return null;
    }
    sumLng += cur[0];
    sumLat += cur[1];
  }

  const centroid: [number, number] = [
    Number((sumLng / uniqueCount).toFixed(6)),
    Number((sumLat / uniqueCount).toFixed(6)),
  ];

  if (distanceKm(center, centroid) > radiusMeters / 1000) {
    return null;
  }

  return { ring: cleaned, centroid };
}

interface OverpassGeomNode {
  lat: number;
  lon: number;
}

interface OverpassWayElement {
  type: string;
  id: number;
  tags?: Record<string, string>;
  geometry?: OverpassGeomNode[];
}

interface CachedBuildingsPayload {
  savedAt: number;
  radiusMeters: number;
  rejectedCount: number;
  geojson: BuildingFootprintsGeoJson;
}

export function readCachedOsmBuildings(): LoadedBuildingsResult | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CachedBuildingsPayload>;
    if (!parsed || typeof parsed.savedAt !== 'number') return null;
    if (Date.now() - parsed.savedAt > CACHE_TTL_MS) return null;
    if (!parsed.geojson || !Array.isArray(parsed.geojson.features) || parsed.geojson.features.length < 2) {
      return null;
    }
    return {
      geojson: parsed.geojson,
      source: 'overpass-cache',
      buildingCount: parsed.geojson.features.length,
      rejectedCount: typeof parsed.rejectedCount === 'number' ? parsed.rejectedCount : 0,
      radiusMeters: parsed.radiusMeters ?? BUILDINGS_FOCUS_RADIUS_METERS,
    };
  } catch {
    return null;
  }
}

function writeCachedOsmBuildings(geojson: BuildingFootprintsGeoJson, rejectedCount: number): void {
  if (typeof window === 'undefined') return;
  try {
    const payload: CachedBuildingsPayload = {
      savedAt: Date.now(),
      radiusMeters: BUILDINGS_FOCUS_RADIUS_METERS,
      rejectedCount,
      geojson,
    };
    window.localStorage.setItem(CACHE_KEY, JSON.stringify(payload));
  } catch {
    // ignore quota errors
  }
}

const OVERPASS_ENDPOINTS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
] as const;

/**
 * Queries real OpenStreetMap building footprint polygons strictly inside 900 m around 198 Lê Ấm.
 */
export async function fetchRealOsmBuildings1Km(
  signal?: AbortSignal,
): Promise<LoadedBuildingsResult | null> {
  const [lng0, lat0] = HERO_COORDS;
  const query = `[out:json][timeout:14];
(
  way["building"](around:${BUILDINGS_FOCUS_RADIUS_METERS},${lat0},${lng0});
);
out tags geom;`;

  for (const endpoint of OVERPASS_ENDPOINTS) {
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 11000);
    const onExternalAbort = () => controller.abort();
    signal?.addEventListener('abort', onExternalAbort, { once: true });

    try {
      const resp = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8' },
        body: `data=${encodeURIComponent(query)}`,
        signal: controller.signal,
      });
      if (!resp.ok) continue;

      const data = (await resp.json()) as { elements?: OverpassWayElement[] };
      if (!Array.isArray(data.elements)) continue;

      const features: BuildingFootprintFeature[] = [];
      let rejectedCount = 0;
      let hasAnchor = false;

      for (const el of data.elements) {
        if (el.type !== 'way' || !Array.isArray(el.geometry) || el.geometry.length < 3) {
          rejectedCount++;
          continue;
        }
        const rawRing: Array<[number, number]> = el.geometry.map((n) => [n.lon, n.lat]);
        const sanitized = sanitizeBuildingRing(rawRing, HERO_COORDS, BUILDINGS_FOCUS_RADIUS_METERS);
        if (!sanitized) {
          rejectedCount++;
          continue;
        }

        const isAnchor = el.id === 755447097 || distanceKm(HERO_COORDS, sanitized.centroid) < 0.012;
        if (isAnchor) hasAnchor = true;

        const tags = el.tags ?? {};
        const houseNo = tags['addr:housenumber']?.trim() ?? '';
        const street = tags['addr:street']?.trim() ?? '';
        const address = isAnchor
          ? '198 Đường Lê Ấm, Hòa Xuân'
          : [houseNo, street].filter(Boolean).join(' ') || '';
        const name = isAnchor ? '198 Lê Ấm Residence' : tags.name?.trim() || address || `Дом OSM #${el.id}`;
        const parsedLevels = Number(tags['building:levels']);
        const levels = isAnchor ? 5 : Number.isFinite(parsedLevels) && parsedLevels > 0 ? parsedLevels : 2;

        features.push({
          type: 'Feature',
          properties: {
            id: `osm-${el.id}`,
            osmId: el.id,
            name,
            address,
            buildingType: tags.building || 'yes',
            levels,
            isAnchor,
            centerLat: sanitized.centroid[1],
            centerLng: sanitized.centroid[0],
            vertexCount: sanitized.ring.length - 1,
          },
          geometry: {
            type: 'Polygon',
            coordinates: [sanitized.ring],
          },
        });
      }

      if (!hasAnchor) {
        features.unshift(ANCHOR_BUILDING_FEATURE);
      }

      if (features.length > 0) {
        const geojson: BuildingFootprintsGeoJson = { type: 'FeatureCollection', features };
        writeCachedOsmBuildings(geojson, rejectedCount);
        const result: LoadedBuildingsResult = {
          geojson,
          source: 'overpass-live',
          buildingCount: features.length,
          rejectedCount,
          radiusMeters: BUILDINGS_FOCUS_RADIUS_METERS,
        };
        console.info(
          `[Buildings Schema] source=${result.source} | buildings=${result.buildingCount} | rejected=${result.rejectedCount} | radius=${result.radiusMeters}m`,
        );
        return result;
      }
    } catch {
      if (signal?.aborted) return null;
    } finally {
      window.clearTimeout(timeoutId);
      signal?.removeEventListener('abort', onExternalAbort);
    }
  }

  return null;
}
