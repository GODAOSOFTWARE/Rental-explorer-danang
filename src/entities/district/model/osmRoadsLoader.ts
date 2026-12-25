import { distanceKm, HERO_COORDS } from './danangDistricts';

export type RoadTier = 'arterial' | 'collector' | 'street' | 'service';

export type RoadDataSource =
  | 'loading'
  | 'overpass-live'
  | 'overpass-cache'
  | 'openfreemap-vector'
  | 'unavailable';

export interface RoadSegmentFeature {
  type: 'Feature';
  properties: {
    id: string;
    osmId: number;
    name: string;
    highway: string;
    tier: RoadTier;
  };
  geometry: {
    type: 'LineString';
    coordinates: Array<[number, number]>;
  };
}

export interface RoadNetworkGeoJson {
  type: 'FeatureCollection';
  features: RoadSegmentFeature[];
}

export interface LoadedRoadsResult {
  geojson: RoadNetworkGeoJson;
  source: RoadDataSource;
  segmentCount: number;
  rejectedCount: number;
  radiusMeters: number;
  bbox: [number, number, number, number];
}

export const ROADS_FOCUS_RADIUS_METERS = 1000;
const MAX_VERTEX_STEP_KM = 0.35; // Reject projection jumps / broken segments > 350 m between consecutive OSM nodes
const MIN_SEGMENT_LENGTH_KM = 0.002; // Reject degenerate < 2 m segments
const CACHE_KEY = 'leam_osm_roads_1km_v1';
const CACHE_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days

/** Strict WGS84 bbox [minLng, minLat, maxLng, maxLat] for the 1 km radius around 198 Lê Ấm. */
export function computeRadiusBbox(
  center: [number, number] = HERO_COORDS,
  radiusMeters: number = ROADS_FOCUS_RADIUS_METERS,
): [number, number, number, number] {
  const [lng0, lat0] = center;
  const latRad = (lat0 * Math.PI) / 180;
  const dLat = radiusMeters / 111320;
  const dLng = radiusMeters / (111320 * Math.cos(latRad));
  return [lng0 - dLng, lat0 - dLat, lng0 + dLng, lat0 + dLat];
}

export const HERO_1KM_BBOX = computeRadiusBbox(HERO_COORDS, ROADS_FOCUS_RADIUS_METERS);

function classifyHighwayTier(highway: string): RoadTier {
  switch (highway) {
    case 'motorway':
    case 'motorway_link':
    case 'trunk':
    case 'trunk_link':
    case 'primary':
    case 'primary_link':
    case 'secondary':
    case 'secondary_link':
      return 'arterial';
    case 'tertiary':
    case 'tertiary_link':
    case 'unclassified':
      return 'collector';
    case 'service':
      return 'service';
    default:
      return 'street';
  }
}

function isValidCoord(pt: unknown): pt is [number, number] {
  if (!Array.isArray(pt) || pt.length < 2) return false;
  const lng = pt[0];
  const lat = pt[1];
  if (typeof lng !== 'number' || typeof lat !== 'number') return false;
  if (!Number.isFinite(lng) || !Number.isFinite(lat)) return false;
  // Sanity bounds around Da Nang to catch swapped lat/lng or corrupted projection coords
  return lng >= 107.8 && lng <= 108.6 && lat >= 15.7 && lat <= 16.4;
}

function isInsideRadiusAndBbox(
  pt: [number, number],
  center: [number, number],
  radiusKm: number,
  bbox: [number, number, number, number],
): boolean {
  if (pt[0] < bbox[0] || pt[0] > bbox[2] || pt[1] < bbox[1] || pt[1] > bbox[3]) {
    return false;
  }
  return distanceKm(center, pt) <= radiusKm;
}

/**
 * Validates and clips a raw OSM LineString strictly to the 1 km radius around 198 Lê Ấm,
 * splitting cleanly on out-of-radius exits or projection jump discontinuities (> 350 m).
 */
export function sanitizeAndClipRoadLine(
  rawCoords: Array<[number, number]>,
  center: [number, number] = HERO_COORDS,
  radiusMeters: number = ROADS_FOCUS_RADIUS_METERS,
): { segments: Array<Array<[number, number]>>; rejected: number } {
  const bbox = computeRadiusBbox(center, radiusMeters * 1.02);
  const radiusKm = radiusMeters / 1000;
  const segments: Array<Array<[number, number]>> = [];
  let current: Array<[number, number]> = [];
  let rejected = 0;

  const flush = () => {
    if (current.length >= 2) {
      let totalKm = 0;
      for (let i = 1; i < current.length; i++) {
        totalKm += distanceKm(current[i - 1], current[i]);
      }
      if (totalKm >= MIN_SEGMENT_LENGTH_KM) {
        segments.push(current);
      } else {
        rejected++;
      }
    } else if (current.length === 1) {
      rejected++;
    }
    current = [];
  };

  for (let i = 0; i < rawCoords.length; i++) {
    const pt = rawCoords[i];
    if (!isValidCoord(pt)) {
      rejected++;
      flush();
      continue;
    }

    const inside = isInsideRadiusAndBbox(pt, center, radiusKm, bbox);
    if (!inside) {
      flush();
      continue;
    }

    if (current.length > 0) {
      const prev = current[current.length - 1];
      const stepKm = distanceKm(prev, pt);
      if (stepKm > MAX_VERTEX_STEP_KM) {
        // Projection discontinuity or corrupted jump — split & reject jump
        rejected++;
        flush();
      } else if (stepKm < 1e-6) {
        // Duplicate consecutive vertex
        continue;
      }
    }

    current.push([pt[0], pt[1]]);
  }

  flush();
  return { segments, rejected };
}

interface OverpassWayElement {
  type: 'way';
  id: number;
  tags?: {
    highway?: string;
    name?: string;
  };
  geometry?: Array<{ lat: number; lon: number }>;
}

interface OverpassResponse {
  elements?: OverpassWayElement[];
}

function parseOverpassElements(
  elements: OverpassWayElement[],
  center: [number, number],
  radiusMeters: number,
): { geojson: RoadNetworkGeoJson; rejectedCount: number } {
  const features: RoadSegmentFeature[] = [];
  let rejectedCount = 0;

  for (const el of elements) {
    if (el.type !== 'way' || !Array.isArray(el.geometry) || el.geometry.length < 2) {
      rejectedCount++;
      continue;
    }
    const highway = el.tags?.highway ?? 'residential';
    const name = el.tags?.name?.trim() ?? '';
    const tier = classifyHighwayTier(highway);
    const rawCoords: Array<[number, number]> = el.geometry.map((g) => [g.lon, g.lat]);

    const { segments, rejected } = sanitizeAndClipRoadLine(rawCoords, center, radiusMeters);
    rejectedCount += rejected;

    segments.forEach((coords, idx) => {
      features.push({
        type: 'Feature',
        properties: {
          id: idx === 0 ? `osm-${el.id}` : `osm-${el.id}-${idx}`,
          osmId: el.id,
          name,
          highway,
          tier,
        },
        geometry: {
          type: 'LineString',
          coordinates: coords,
        },
      });
    });
  }

  return {
    geojson: {
      type: 'FeatureCollection',
      features,
    },
    rejectedCount,
  };
}

interface CachedRoadsPayload {
  savedAt: number;
  rejectedCount: number;
  geojson: RoadNetworkGeoJson;
}

export function readCachedOsmRoads(): LoadedRoadsResult | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CachedRoadsPayload;
    if (
      !parsed?.geojson?.features ||
      !Array.isArray(parsed.geojson.features) ||
      parsed.geojson.features.length === 0
    ) {
      return null;
    }
    if (Date.now() - (parsed.savedAt ?? 0) > CACHE_TTL_MS) {
      return null;
    }
    return {
      geojson: parsed.geojson,
      source: 'overpass-cache',
      segmentCount: parsed.geojson.features.length,
      rejectedCount: parsed.rejectedCount ?? 0,
      radiusMeters: ROADS_FOCUS_RADIUS_METERS,
      bbox: HERO_1KM_BBOX,
    };
  } catch {
    return null;
  }
}

const OVERPASS_ENDPOINTS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
];

/**
 * Fetches real OpenStreetMap road LineString geometries strictly within 1 km of 198 Lê Ấm
 * via Overpass API, validates every coordinate/segment, and caches the result locally.
 * Never fabricates manual 2-point stubs on failure.
 */
export async function fetchRealOsmRoads1Km(signal?: AbortSignal): Promise<LoadedRoadsResult | null> {
  const [lng, lat] = HERO_COORDS;
  const query = `[out:json][timeout:14];(way["highway"~"^(motorway|motorway_link|trunk|trunk_link|primary|primary_link|secondary|secondary_link|tertiary|tertiary_link|unclassified|residential|living_street|service)$"](around:${ROADS_FOCUS_RADIUS_METERS},${lat},${lng}););out geom;`;

  for (const endpoint of OVERPASS_ENDPOINTS) {
    try {
      const resp = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
        body: `data=${encodeURIComponent(query)}`,
        signal,
      });
      if (!resp.ok) continue;
      const json = (await resp.json()) as OverpassResponse;
      if (!Array.isArray(json.elements) || json.elements.length === 0) continue;

      const { geojson, rejectedCount } = parseOverpassElements(
        json.elements,
        HERO_COORDS,
        ROADS_FOCUS_RADIUS_METERS,
      );
      if (geojson.features.length === 0) continue;

      try {
        const payload: CachedRoadsPayload = {
          savedAt: Date.now(),
          rejectedCount,
          geojson,
        };
        window.localStorage.setItem(CACHE_KEY, JSON.stringify(payload));
      } catch {
        // ignore quota errors
      }

      const result: LoadedRoadsResult = {
        geojson,
        source: 'overpass-live',
        segmentCount: geojson.features.length,
        rejectedCount,
        radiusMeters: ROADS_FOCUS_RADIUS_METERS,
        bbox: HERO_1KM_BBOX,
      };

      console.info('[Roads 1km] Loaded real OSM road geometry', {
        source: result.source,
        endpoint,
        segments: result.segmentCount,
        rejectedSegments: result.rejectedCount,
        radiusMeters: result.radiusMeters,
        center: HERO_COORDS,
      });

      return result;
    } catch (err) {
      if (signal?.aborted) return null;
      console.warn('[Roads 1km] Overpass endpoint failed, trying fallback', endpoint, err);
    }
  }

  return null;
}

export const EMPTY_ROAD_GEOJSON: RoadNetworkGeoJson = {
  type: 'FeatureCollection',
  features: [],
};
