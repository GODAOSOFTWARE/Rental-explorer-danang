import {
  computeCentroidFromRing,
  DANANG_REAL_GEOJSON,
  type AdminTier,
  type RealDistrictGeoMeta,
  type RealDistrictId,
} from './danangDistrictsGeoJson';
import { buildEastSea3KmStencilRing } from '@/src/engine/world/DanangCoastlineBuilder';

export interface DistrictDefinition {
  id: 'all-danang' | 'all-10km' | RealDistrictId;
  tier?: AdminTier;
  name: { ru: string; en: string; vi: string };
  center: [number, number]; // [lng, lat]
  zoom: number;
  radiusMeters: number;
  accentHex: string;
  streets: string[];
  osmRelationId?: string;
  // Verified OpenStreetMap administrative polygon [lng, lat] ring
  polygon: Array<[number, number]>;
  // Real bounding box [minLng, minLat, maxLng, maxLat]
  bbox: [number, number, number, number];
  // Padded map bounds [sw, ne]
  bounds: [[number, number], [number, number]];
  hasHeroResidence?: boolean;
}

// Exact surveyed residential building footprint centroid (OSM way 755447097) off Đường Lê Ấm, Hòa Xuân, Cẩm Lệ, Đà Nẵng
export const ANCHOR_BUILDING_ID = '178-le-am' as const;
export const HERO_COORDS: [number, number] = [108.2275543, 16.0137974];
export const LE_AM_ROAD_COORDS: Array<[number, number]> = [
  [108.2296309, 16.0168533],
  [108.2274528, 16.0141698],
  [108.2257371, 16.0123136],
];

// Generous free-panning bounds centered on Đà Nẵng so users can explore into surrounding volumetric fog
export const DANANG_HUB_BOUNDS: [[number, number], [number, number]] = [
  [107.82, 15.70],
  [108.60, 16.40],
];

// Centered to frame ALL 6 official urban districts + golden east beaches + 3 km East Sea coastal strip
export const DANANG_OVERVIEW_CENTER: [number, number] = [108.228, 16.066];
export const DANANG_OVERVIEW_ZOOM = 10.8;

function padBbox(bbox: [number, number, number, number], pad = 0.015): [[number, number], [number, number]] {
  return [
    [bbox[0] - pad, bbox[1] - pad],
    [bbox[2] + pad, bbox[3] + pad],
  ];
}

/** Generate a smooth circular ring around [lng, lat] in meters */
export function buildCircleRing(
  center: [number, number],
  radiusMeters: number,
  segments = 64,
): Array<[number, number]> {
  const [lng0, lat0] = center;
  const latRad = (lat0 * Math.PI) / 180;
  const metersPerDegLat = 111320;
  const metersPerDegLng = 111320 * Math.cos(latRad);
  const ring: Array<[number, number]> = [];
  for (let i = 0; i <= segments; i++) {
    const theta = (i / segments) * Math.PI * 2;
    ring.push([
      lng0 + (Math.cos(theta) * radiusMeters) / metersPerDegLng,
      lat0 + (Math.sin(theta) * radiusMeters) / metersPerDegLat,
    ]);
  }
  return ring;
}

/** Haversine distance in kilometers between two [lng, lat] points. */
export function distanceKm(a: [number, number], b: [number, number]): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(b[1] - a[1]);
  const dLng = toRad(b[0] - a[0]);
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a[1])) * Math.cos(toRad(b[1])) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(s));
}

// The 6 non-overlapping urban administrative districts (Quận) of Đà Nẵng
export const URBAN_DISTRICT_IDS: RealDistrictId[] = [
  'hai-chau',
  'thanh-khe',
  'lien-chieu',
  'son-tra',
  'ngu-hanh-son',
  'cam-le',
];

// All selectable real administrative units (6 urban districts + sub-ward Hòa Xuân)
export const REAL_DISTRICT_IDS: RealDistrictId[] = [
  'hoa-xuan',
  ...URBAN_DISTRICT_IDS,
];

const hx = DANANG_REAL_GEOJSON['hoa-xuan'];
const hc = DANANG_REAL_GEOJSON['hai-chau'];
const tk = DANANG_REAL_GEOJSON['thanh-khe'];
const lc = DANANG_REAL_GEOJSON['lien-chieu'];
const st = DANANG_REAL_GEOJSON['son-tra'];
const nhs = DANANG_REAL_GEOJSON['ngu-hanh-son'];
const cl = DANANG_REAL_GEOJSON['cam-le'];

const ALL_BBOX: [number, number, number, number] = [
  Math.min(hx.bbox[0], hc.bbox[0], tk.bbox[0], lc.bbox[0], st.bbox[0], nhs.bbox[0], cl.bbox[0]),
  Math.min(hx.bbox[1], hc.bbox[1], tk.bbox[1], lc.bbox[1], st.bbox[1], nhs.bbox[1], cl.bbox[1]),
  Math.max(hx.bbox[2], hc.bbox[2], tk.bbox[2], lc.bbox[2], st.bbox[2], nhs.bbox[2], cl.bbox[2]),
  Math.max(hx.bbox[3], hc.bbox[3], tk.bbox[3], lc.bbox[3], st.bbox[3], nhs.bbox[3], cl.bbox[3]),
];

export const DANANG_DISTRICTS: DistrictDefinition[] = [
  {
    id: 'all-danang',
    name: {
      ru: 'Дананг · Все районы',
      en: 'Da Nang · All districts',
      vi: 'Đà Nẵng · Tất cả quận',
    },
    center: DANANG_OVERVIEW_CENTER,
    zoom: DANANG_OVERVIEW_ZOOM,
    radiusMeters: 22000,
    accentHex: '#0F52BA',
    streets: ['Hải Châu', 'Thanh Khê', 'Liên Chiểu', 'Sơn Trà', 'Ngũ Hành Sơn', 'Cẩm Lệ'],
    polygon: buildCircleRing(DANANG_OVERVIEW_CENTER, 22000, 72),
    bbox: ALL_BBOX,
    bounds: DANANG_HUB_BOUNDS,
    hasHeroResidence: true,
  },
  {
    id: 'hoa-xuan',
    tier: 'ward',
    name: {
      ru: 'Hòa Xuân (квартал 178)',
      en: 'Hòa Xuân (Ward · 178)',
      vi: 'Phường Hòa Xuân (178)',
    },
    center: HERO_COORDS,
    zoom: 13.8,
    radiusMeters: 1650,
    accentHex: '#2563EB',
    osmRelationId: hx.osmRelationId,
    streets: ['Lê Ấm', 'Nguyễn Phước Lan', 'Đường 29/3', 'Lê Sỹ', 'Trung Lương', 'Võ Chí Công'],
    polygon: hx.ring,
    bbox: hx.bbox,
    bounds: padBbox(hx.bbox),
    hasHeroResidence: true,
  },
  {
    id: 'cam-le',
    tier: 'district',
    name: {
      ru: 'Cẩm Lệ (Юг)',
      en: 'Cẩm Lệ (South)',
      vi: 'Cẩm Lệ (Phía Nam)',
    },
    center: computeCentroidFromRing(cl.ring),
    zoom: 12.6,
    radiusMeters: 2400,
    accentHex: '#059669',
    osmRelationId: cl.osmRelationId,
    streets: ['Cách Mạng Tháng 8', 'Nguyễn Hữu Thọ', 'Lê Ấm', 'Trịnh Đình Thảo', 'Trần Nam Trung'],
    polygon: cl.ring,
    bbox: cl.bbox,
    bounds: padBbox(cl.bbox),
    hasHeroResidence: true,
  },
  {
    id: 'ngu-hanh-son',
    tier: 'district',
    name: {
      ru: 'Ngũ Hành Sơn (пляж)',
      en: 'Ngũ Hành Sơn (My An)',
      vi: 'Ngũ Hành Sơn (Mỹ An)',
    },
    center: computeCentroidFromRing(nhs.ring),
    zoom: 12.8,
    radiusMeters: 2600,
    accentHex: '#0E7490',
    osmRelationId: nhs.osmRelationId,
    streets: ['Võ Nguyên Giáp', 'Hồ Xuân Hương', 'Châu Thị Vĩnh Tế', 'An Thượng 1–40', 'Lê Văn Hiến'],
    polygon: nhs.ring,
    bbox: nhs.bbox,
    bounds: padBbox(nhs.bbox),
  },
  {
    id: 'son-tra',
    tier: 'district',
    name: {
      ru: 'Sơn Trà (Мост Дракона)',
      en: 'Sơn Trà (Dragon Bridge)',
      vi: 'Sơn Trà (Cầu Rồng)',
    },
    center: computeCentroidFromRing(st.ring),
    zoom: 12.3,
    radiusMeters: 2400,
    accentHex: '#D97706',
    osmRelationId: st.osmRelationId,
    streets: ['Phạm Văn Đồng', 'Võ Văn Kiệt', 'Trần Hưng Đạo', 'Ngô Quyền', 'Hoàng Sa'],
    polygon: st.ring,
    bbox: st.bbox,
    bounds: padBbox(st.bbox),
  },
  {
    id: 'hai-chau',
    tier: 'district',
    name: {
      ru: 'Hải Châu (Центр)',
      en: 'Hải Châu (Center)',
      vi: 'Hải Châu (Trung tâm)',
    },
    center: computeCentroidFromRing(hc.ring),
    zoom: 12.8,
    radiusMeters: 2500,
    accentHex: '#7C3AED',
    osmRelationId: hc.osmRelationId,
    streets: ['Bạch Đằng', 'Nguyễn Văn Linh', 'Lê Duẩn', 'Trần Phú', 'Đường 2 Tháng 9'],
    polygon: hc.ring,
    bbox: hc.bbox,
    bounds: padBbox(hc.bbox),
  },
  {
    id: 'thanh-khe',
    tier: 'district',
    name: {
      ru: 'Thanh Khê (Запад)',
      en: 'Thanh Khê (West)',
      vi: 'Thanh Khê (Phía Tây)',
    },
    center: computeCentroidFromRing(tk.ring),
    zoom: 13.0,
    radiusMeters: 2400,
    accentHex: '#DC2626',
    osmRelationId: tk.osmRelationId,
    streets: ['Điện Biên Phủ', 'Nguyễn Tất Thành', 'Hàm Nghi', 'Hà Huy Tập', 'Lý Thái Tổ'],
    polygon: tk.ring,
    bbox: tk.bbox,
    bounds: padBbox(tk.bbox),
  },
  {
    id: 'lien-chieu',
    tier: 'district',
    name: {
      ru: 'Liên Chiểu (Север)',
      en: 'Liên Chiểu (North)',
      vi: 'Liên Chiểu (Phía Bắc)',
    },
    center: computeCentroidFromRing(lc.ring),
    zoom: 11.7,
    radiusMeters: 3500,
    accentHex: '#4F46E5',
    osmRelationId: lc.osmRelationId,
    streets: ['Nguyễn Lương Bằng', 'Tôn Đức Thắng', 'Âu Cơ', 'Nguyễn Tất Thành', 'Hoàng Văn Thái'],
    polygon: lc.ring,
    bbox: lc.bbox,
    bounds: padBbox(lc.bbox),
  },
  {
    id: 'all-10km',
    name: {
      ru: 'Около меня',
      en: 'Near me',
      vi: 'Gần tôi',
    },
    center: HERO_COORDS,
    zoom: 12.1,
    radiusMeters: 10000,
    accentHex: '#0F52BA',
    streets: ['Võ Chí Công', 'Nguyễn Văn Linh', 'Võ Nguyên Giáp', 'Bạch Đằng', 'Lê Ấm', 'Minh Mạng'],
    polygon: buildCircleRing(HERO_COORDS, 10000, 72),
    bbox: [108.132, 15.924, 108.324, 16.104],
    bounds: DANANG_HUB_BOUNDS,
    hasHeroResidence: true,
  },
];

/** Builds a FeatureCollection containing ONLY the 6 non-overlapping urban districts (Quận) for clean administrative mapping. */
export function buildAllDistrictsGeoJson(
  geoOverride?: Record<RealDistrictId, RealDistrictGeoMeta>,
) {
  const urban = DANANG_DISTRICTS.filter((d): d is DistrictDefinition & { id: RealDistrictId } =>
    URBAN_DISTRICT_IDS.includes(d.id as RealDistrictId),
  );
  return {
    type: 'FeatureCollection' as const,
    features: urban.map((d) => {
      const ring = geoOverride?.[d.id]?.ring ?? d.polygon;
      return {
        type: 'Feature' as const,
        properties: {
          id: d.id,
          nameRu: d.name.ru.split(' (')[0],
          nameEn: d.name.en.split(' (')[0],
          nameVi: d.name.vi.split(' (')[0],
          color: d.accentHex,
          accentHex: d.accentHex,
          hasHero: Boolean(d.hasHeroResidence),
        },
        geometry: {
          type: 'Polygon' as const,
          coordinates: [ring],
        },
      };
    }),
  };
}

/** Builds the sub-ward overlay GeoJSON for urban Phường Hòa Xuân strictly inside Cẩm Lệ. */
export function buildHoaXuanWardGeoJson() {
  return {
    type: 'FeatureCollection' as const,
    features: [
      {
        type: 'Feature' as const,
        properties: { id: 'hoa-xuan', tier: 'ward' },
        geometry: {
          type: 'Polygon' as const,
          coordinates: [hx.ring],
        },
      },
    ],
  };
}

/** Builds center point features for crisp labels of the 6 non-overlapping urban districts. */
export function buildDistrictLabelsGeoJson(
  lang: 'ru' | 'en' | 'vi',
  geoOverride?: Record<RealDistrictId, RealDistrictGeoMeta>,
) {
  const urban = DANANG_DISTRICTS.filter((d): d is DistrictDefinition & { id: RealDistrictId } =>
    URBAN_DISTRICT_IDS.includes(d.id as RealDistrictId),
  );
  return {
    type: 'FeatureCollection' as const,
    features: urban.map((d) => {
      const ring = geoOverride?.[d.id]?.ring ?? d.polygon;
      const labelCenter = computeCentroidFromRing(ring);
      const shortName = d.name[lang].split(' (')[0];
      return {
        type: 'Feature' as const,
        properties: {
          id: d.id,
          label: shortName,
          color: d.accentHex,
        },
        geometry: {
          type: 'Point' as const,
          coordinates: labelCenter,
        },
      };
    }),
  };
}

/**
 * Builds anchor/target point markers for district tour mode.
 * Never fabricates 2-point start->end diagonal road lines across blocks.
 */
export function buildTourRouteGeoJson(target: DistrictDefinition) {
  const start = HERO_COORDS;
  const end = target.center;

  return {
    type: 'FeatureCollection' as const,
    features: [
      {
        type: 'Feature' as const,
        properties: { role: 'start', label: '198 Lê Ấm' },
        geometry: { type: 'Point' as const, coordinates: start },
      },
      ...(target.id !== 'hoa-xuan'
        ? [
            {
              type: 'Feature' as const,
              properties: { role: 'end', label: target.name.vi.split(' (')[0] },
              geometry: { type: 'Point' as const, coordinates: end },
            },
          ]
        : []),
    ],
  };
}

/** Create an inverse world mask GeoJSON */
export function buildInverseDistrictMask(activeRing: Array<[number, number]>) {
  return {
    type: 'FeatureCollection' as const,
    features: [
      {
        type: 'Feature' as const,
        properties: {},
        geometry: {
          type: 'Polygon' as const,
          coordinates: [
            [
              [107.0, 15.0],
              [109.5, 15.0],
              [109.5, 17.2],
              [107.0, 17.2],
              [107.0, 15.0],
            ],
            activeRing,
          ],
        },
      },
    ],
  };
}

export function getDistrictLineGeoJson(district: DistrictDefinition) {
  return {
    type: 'FeatureCollection' as const,
    features: [
      {
        type: 'Feature' as const,
        properties: { id: district.id },
        geometry: {
          type: 'Polygon' as const,
          coordinates: [district.polygon],
        },
      },
    ],
  };
}

/** Returns polygon rings for the exact 6 urban districts + 3 km East Sea coastal strip for the WebGL Stencil cutout. */
export function getAllRealDistrictRings(
  geoOverride?: Record<RealDistrictId, RealDistrictGeoMeta>,
): Array<Array<[number, number]>> {
  const districtRings = DANANG_DISTRICTS.filter((d): d is DistrictDefinition & { id: RealDistrictId } =>
    URBAN_DISTRICT_IDS.includes(d.id as RealDistrictId),
  ).map((d) => geoOverride?.[d.id]?.ring ?? d.polygon);
  return [...districtRings, buildEastSea3KmStencilRing()];
}
