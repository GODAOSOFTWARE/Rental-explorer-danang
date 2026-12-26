/**
 * @module engine/world/DanangGtaWorldBuilder
 * @layer Game & World Engine (GTA VI-Grade Biomes: Mountains, Street Lighting, Road Signs & City POI Hubs)
 * @responsibility Генерирует точные по реальным WGS84-координатам Дананга векторные слои:
 * 1. Горы, скалистые хребты и топографические изогипсы (`Sơn Trà 696 м`, `Мраморные горы Ngũ Hành Sơn 106 м`, `Перевал Hải Vân 496 м`, `Предгорья Bà Nà`);
 * 2. Уличное освещение, ореолы фонарей на главных проспектах и мостах, щиты трасс (`QL1A`, `QL14B`, `ĐT602`) и пешеходные переходы;
 * 3. Городские биомы и ориентиры инфраструктуры в стиле GTA (Больницы, Супермаркеты, Магазины/Рынки, Рестораны, Кафе, Морской порт Tiên Sa, знаковые регионы).
 */

export type GtaPoiCategory =
  | 'hospital'
  | 'supermarket'
  | 'shop'
  | 'restaurant'
  | 'cafe'
  | 'port'
  | 'mountain'
  | 'landmark';

function buildEllipticalRidgeRing(
  centerLng: number,
  centerLat: number,
  radiusLng: number,
  radiusLat: number,
  rotationRad = 0,
  jaggedSeed = 1,
  segments = 28,
): Array<[number, number]> {
  const pts: Array<[number, number]> = [];
  const cosR = Math.cos(rotationRad);
  const sinR = Math.sin(rotationRad);
  for (let i = 0; i <= segments; i++) {
    const theta = (i / segments) * Math.PI * 2;
    const wave =
      1 +
      0.11 * Math.sin(theta * 3 + jaggedSeed) +
      0.06 * Math.cos(theta * 5 - jaggedSeed * 1.7) +
      0.04 * Math.sin(theta * 7 + jaggedSeed * 0.5);
    const lx = Math.cos(theta) * radiusLng * wave;
    const ly = Math.sin(theta) * radiusLat * wave;
    const rx = lx * cosR - ly * sinR;
    const ry = lx * sinR + ly * cosR;
    pts.push([Number((centerLng + rx).toFixed(5)), Number((centerLat + ry).toFixed(5))]);
  }
  return pts;
}

/**
 * Описание горного массива Дананга с координатами и высотой вершины (WGS84).
 */
export interface DanangMountainMassif {
  id: string;
  lng: number;
  lat: number;
  rx: number;
  ry: number;
  rot: number;
  seed: number;
  peakMeters: number;
  titleRu: string;
  titleEn: string;
  titleVi: string;
  subRu: string;
  subEn: string;
  subVi: string;
}

/**
 * Единый реестр реальных горных массивов Дананга (используется на 3D-карте и в сквозном поиске).
 */
export const DANANG_MOUNTAIN_MASSIFS: DanangMountainMassif[] = [
    {
      id: 'son-tra-peak',
      lng: 108.2735,
      lat: 16.1225,
      rx: 0.036,
      ry: 0.021,
      rot: -0.22,
      seed: 1.4,
      peakMeters: 696,
      titleRu: 'ГОРА СОН ЧА · 696 м',
      titleEn: 'SON TRA PEAK · 696 m',
      titleVi: 'ĐỈNH BÀN CỜ · SƠN TRÀ',
      subRu: 'НАЦИОНАЛЬНЫЙ ПАРК',
      subEn: 'NATURE RESERVE',
      subVi: 'KHU BẢO TỒN THIÊN NHIÊN',
    },
    {
      id: 'son-tra-east-ridge',
      lng: 108.3085,
      lat: 16.1145,
      rx: 0.022,
      ry: 0.015,
      rot: 0.35,
      seed: 2.8,
      peakMeters: 485,
      titleRu: 'ХРЕБЕТ БАЙ БУТ',
      titleEn: 'BAI BUT RIDGE',
      titleVi: 'DÃY NÚI BÃI BỤT',
      subRu: 'ТРОПИЧЕСКИЕ СКАЛЫ',
      subEn: 'COASTAL CLIFFS',
      subVi: 'VÁCH ĐÁ VEN BIỂN',
    },
    {
      id: 'marble-mountains',
      lng: 108.2632,
      lat: 16.0036,
      rx: 0.0085,
      ry: 0.0068,
      rot: 0.18,
      seed: 4.1,
      peakMeters: 108,
      titleRu: 'МРАМОРНЫЕ ГОРЫ · 108 м',
      titleEn: 'MARBLE MOUNTAINS · 108 m',
      titleVi: 'NGŨ HÀNH SƠN · 108 m',
      subRu: 'ПЕЩЕРЫ И ПАГОДЫ',
      subEn: 'CAVES & PAGODAS',
      subVi: 'DANH THẮNG ĐÁ CẨM THẠCH',
    },
    {
      id: 'hai-van-foothills',
      lng: 108.1215,
      lat: 16.1435,
      rx: 0.028,
      ry: 0.019,
      rot: -0.45,
      seed: 5.7,
      peakMeters: 496,
      titleRu: 'ПЕРЕВАЛ ХАЙВАН · 496 м',
      titleEn: 'HAI VAN PASS · 496 m',
      titleVi: 'ĐÈO HẢI VÂN · 496 m',
      subRu: 'ГОРНЫЙ ХРЕБЕТ',
      subEn: 'MOUNTAIN PASS',
      subVi: 'ĐÈO NÚI HẢI VÂN',
    },
    {
      id: 'phuoc-tuong-hills',
      lng: 108.151,
      lat: 16.0285,
      rx: 0.017,
      ry: 0.014,
      rot: 0.25,
      seed: 3.3,
      peakMeters: 230,
      titleRu: 'ХОЛМЫ ФЫОК ТЫОНГ',
      titleEn: 'PHUOC TUONG HILLS',
      titleVi: 'ĐỒI PHƯỚC TƯỜNG',
      subRu: 'ПРЕДГОРЬЯ БАНА',
      subEn: 'BA NA FOOTHILLS',
      subVi: 'CHÂN NÚI BÀ NÀ',
    },
];

/**
 * Реальные горные массивы и скалистые вершины Дананга с многоуровневыми изогипсами и высотами для 3D-рельефа.
 */
export function buildDanangMountainsGeoJson(lang: 'ru' | 'en' | 'vi') {
  const massifs = DANANG_MOUNTAIN_MASSIFS;

  const features: Array<
    | {
        type: 'Feature';
        properties: { role: 'mountain-base' | 'mountain-mid' | 'mountain-peak'; elevation: number; id: string };
        geometry: { type: 'Polygon'; coordinates: Array<Array<[number, number]>> };
      }
    | {
        type: 'Feature';
        properties: { role: 'mountain-contour'; elevation: number; id: string };
        geometry: { type: 'LineString'; coordinates: Array<[number, number]> };
      }
    | {
        type: 'Feature';
        properties: { role: 'mountain-label'; label: string; subtitle: string; elevation: number; id: string };
        geometry: { type: 'Point'; coordinates: [number, number] };
      }
  > = [];

  for (const m of massifs) {
    const tiers: Array<{ role: 'mountain-base' | 'mountain-mid' | 'mountain-peak'; scale: number; hFrac: number }> = [
      { role: 'mountain-base', scale: 1.0, hFrac: 0.28 },
      { role: 'mountain-mid', scale: 0.66, hFrac: 0.62 },
      { role: 'mountain-peak', scale: 0.34, hFrac: 1.0 },
    ];

    for (const tier of tiers) {
      const ring = buildEllipticalRidgeRing(
        m.lng,
        m.lat,
        m.rx * tier.scale,
        m.ry * tier.scale,
        m.rot,
        m.seed + tier.scale * 2,
      );
      const elev = Math.round(m.peakMeters * tier.hFrac);
      features.push({
        type: 'Feature',
        properties: { role: tier.role, elevation: elev, id: `${m.id}-${tier.role}` },
        geometry: { type: 'Polygon', coordinates: [ring] },
      });
      features.push({
        type: 'Feature',
        properties: { role: 'mountain-contour', elevation: elev, id: `${m.id}-contour-${tier.role}` },
        geometry: { type: 'LineString', coordinates: ring },
      });
    }

    features.push({
      type: 'Feature',
      properties: {
        role: 'mountain-label',
        label: lang === 'ru' ? m.titleRu : lang === 'vi' ? m.titleVi : m.titleEn,
        subtitle: lang === 'ru' ? m.subRu : lang === 'vi' ? m.subVi : m.subEn,
        elevation: m.peakMeters,
        id: `${m.id}-lbl`,
      },
      geometry: { type: 'Point', coordinates: [m.lng, m.lat] },
    });
  }

  return { type: 'FeatureCollection' as const, features };
}

/**
 * Уличное освещение (ореолы фонарей по главным магистралям, мостам и набережным Дананга)
 * + дорожные щиты трасс (`QL1A`, `QL14B`, `ĐT602`, `AH1`) и ориентиры перекрёстков.
 */
export function buildDanangStreetLightingGeoJson() {
  const features: Array<{
    type: 'Feature';
    properties: { role: 'streetlamp' | 'bridge-lamp' | 'road-sign'; label?: string };
    geometry: { type: 'Point'; coordinates: [number, number] };
  }> = [];

  const corridors: Array<{ role: 'streetlamp' | 'bridge-lamp'; points: Array<[number, number]>; stepDeg: number }> = [
    // Пляжный проспект Võ Nguyên Giáp -> Trường Sa (от Sơn Trà до Non Nước)
    {
      role: 'streetlamp',
      stepDeg: 0.0038,
      points: [
        [108.2485, 16.087],
        [108.2476, 16.066],
        [108.2479, 16.048],
        [108.2512, 16.031],
        [108.2598, 16.011],
        [108.2682, 15.994],
      ],
    },
    // Набережная Bạch Đằng (западный берег реки Хан)
    {
      role: 'streetlamp',
      stepDeg: 0.0034,
      points: [
        [108.2248, 16.085],
        [108.2244, 16.071],
        [108.2247, 16.061],
        [108.2255, 16.050],
      ],
    },
    // Набережная Trần Hưng Đạo (восточный берег реки Хан)
    {
      role: 'streetlamp',
      stepDeg: 0.0034,
      points: [
        [108.2305, 16.086],
        [108.2302, 16.071],
        [108.2304, 16.061],
        [108.2314, 16.050],
      ],
    },
    // Проспект Nguyễn Văn Linh -> Мост Дракона (Cầu Rồng) -> Võ Văn Kiệt
    {
      role: 'bridge-lamp',
      stepDeg: 0.0022,
      points: [
        [108.209, 16.0604],
        [108.2242, 16.0610],
        [108.2312, 16.0611],
        [108.2468, 16.0620],
      ],
    },
    // Мост через реку Хан (Cầu Sông Hàn)
    {
      role: 'bridge-lamp',
      stepDeg: 0.0018,
      points: [
        [108.2238, 16.0721],
        [108.2312, 16.0722],
        [108.2465, 16.0725],
      ],
    },
    // Мост Trần Thị Lý & Nguyễn Tri Phương -> Hòa Xuân (198 Lê Ấm)
    {
      role: 'bridge-lamp',
      stepDeg: 0.0028,
      points: [
        [108.2252, 16.0504],
        [108.2335, 16.0501],
        [108.2192, 16.0385],
        [108.2225, 16.0155],
        [108.2314, 16.0084],
      ],
    },
    // Освещение квартала 198 Lê Ấm (Hòa Xuân)
    {
      role: 'streetlamp',
      stepDeg: 0.0012,
      points: [
        [108.2282, 16.0085],
        [108.2314, 16.0084],
        [108.2348, 16.0083],
      ],
    },
  ];

  for (const corridor of corridors) {
    for (let i = 0; i < corridor.points.length - 1; i++) {
      const [x1, y1] = corridor.points[i];
      const [x2, y2] = corridor.points[i + 1];
      const dist = Math.hypot(x2 - x1, y2 - y1);
      const count = Math.max(2, Math.round(dist / corridor.stepDeg));
      for (let s = 0; s <= count; s++) {
        const t = s / count;
        features.push({
          type: 'Feature',
          properties: { role: corridor.role },
          geometry: {
            type: 'Point',
            coordinates: [Number((x1 + (x2 - x1) * t).toFixed(5)), Number((y1 + (y2 - y1) * t).toFixed(5))],
          },
        });
      }
    }
  }

  // Дорожные знаки / щиты трасс (Highway Shields)
  const shields: Array<{ label: string; coords: [number, number] }> = [
    { label: 'QL1A', coords: [108.1645, 16.0685] },
    { label: 'QL1A', coords: [108.1875, 16.0045] },
    { label: 'QL14B', coords: [108.2115, 16.0285] },
    { label: 'QL14B', coords: [108.2412, 16.0512] },
    { label: 'ĐT607', coords: [108.2508, 16.0175] },
    { label: 'AH1', coords: [108.1438, 16.1065] },
    { label: 'VÕ NGUYÊN GIÁP', coords: [108.2488, 16.0582] },
  ];

  for (const s of shields) {
    features.push({
      type: 'Feature',
      properties: { role: 'road-sign', label: s.label },
      geometry: { type: 'Point', coordinates: s.coords },
    });
  }

  return { type: 'FeatureCollection' as const, features };
}

/**
 * Описание ключевого городского объекта Дананга (больница, супермаркет, магазин, ресторан, кафе, порт, ориентир).
 */
export interface DanangCityPoi {
  id: string;
  category: GtaPoiCategory;
  coords: [number, number];
  ru: string;
  en: string;
  vi: string;
  tier: 'major' | 'local';
}

/**
 * Единый реестр городских POI Дананга с точными координатами WGS84 (используется на 3D-карте и в сквозном поиске).
 */
export const DANANG_CITY_POIS: DanangCityPoi[] = [
    // Больницы и клиники (Hospitals)
    {
      id: 'poi-hosp-danang',
      category: 'hospital',
      coords: [108.2156, 16.0724],
      ru: 'Больница Дананга',
      en: 'Da Nang Hospital',
      vi: 'Bệnh viện Đà Nẵng',
      tier: 'major',
    },
    {
      id: 'poi-hosp-vinmec',
      category: 'hospital',
      coords: [108.2151, 16.0322],
      ru: 'Клиника Vinmec',
      en: 'Vinmec Hospital',
      vi: 'Bệnh viện Vinmec',
      tier: 'major',
    },
    {
      id: 'poi-hosp-family',
      category: 'hospital',
      coords: [108.2116, 16.0488],
      ru: 'Family Hospital',
      en: 'Family Hospital',
      vi: 'Bệnh viện Gia Đình',
      tier: 'local',
    },
    {
      id: 'poi-hosp-hoanmy',
      category: 'hospital',
      coords: [108.2089, 16.0573],
      ru: 'Hoàn Mỹ Hospital',
      en: 'Hoan My Hospital',
      vi: 'Bệnh viện Hoàn Mỹ',
      tier: 'local',
    },
    {
      id: 'poi-hosp-camle',
      category: 'hospital',
      coords: [108.2045, 16.0174],
      ru: 'Госпиталь Cẩm Lệ',
      en: 'Cam Le Medical Center',
      vi: 'Trung tâm Y tế Cẩm Lệ',
      tier: 'local',
    },

    // Супермаркеты (Supermarkets)
    {
      id: 'poi-sup-lotte',
      category: 'supermarket',
      coords: [108.2286, 16.0345],
      ru: 'Lotte Mart',
      en: 'Lotte Mart',
      vi: 'Lotte Mart Đà Nẵng',
      tier: 'major',
    },
    {
      id: 'poi-sup-bigc',
      category: 'supermarket',
      coords: [108.2119, 16.0668],
      ru: 'GO! Супермаркет',
      en: 'GO! Supermarket',
      vi: 'Siêu thị GO! Đà Nẵng',
      tier: 'major',
    },
    {
      id: 'poi-sup-mm',
      category: 'supermarket',
      coords: [108.2215, 16.0268],
      ru: 'MM Mega Market',
      en: 'MM Mega Market',
      vi: 'MM Mega Market',
      tier: 'major',
    },
    {
      id: 'poi-sup-hoaxuan',
      category: 'supermarket',
      coords: [108.2334, 16.0112],
      ru: 'WinMart Hòa Xuân',
      en: 'WinMart Hoa Xuan',
      vi: 'WinMart Hòa Xuân',
      tier: 'local',
    },
    {
      id: 'poi-sup-moonmilk',
      category: 'supermarket',
      coords: [108.2446, 16.0554],
      ru: 'Moonmilk Market',
      en: 'Moonmilk Market',
      vi: 'Siêu thị Moonmilk',
      tier: 'local',
    },

    // Торговые центры, рынки и магазины (Shops & Malls)
    {
      id: 'poi-shop-vincom',
      category: 'shop',
      coords: [108.2308, 16.0718],
      ru: 'ТЦ Vincom Plaza',
      en: 'Vincom Plaza Mall',
      vi: 'TTTM Vincom Plaza',
      tier: 'major',
    },
    {
      id: 'poi-shop-han',
      category: 'shop',
      coords: [108.2242, 16.0681],
      ru: 'Рынок Chợ Hàn',
      en: 'Han Market',
      vi: 'Chợ Hàn',
      tier: 'major',
    },
    {
      id: 'poi-shop-con',
      category: 'shop',
      coords: [108.2145, 16.0684],
      ru: 'Рынок Chợ Cồn',
      en: 'Con Market',
      vi: 'Chợ Cồn',
      tier: 'local',
    },
    {
      id: 'poi-shop-helios',
      category: 'shop',
      coords: [108.2268, 16.0384],
      ru: 'Ночной рынок Helio',
      en: 'Helio Night Market',
      vi: 'Chợ đêm Helio',
      tier: 'local',
    },

    // Рестораны (Restaurants)
    {
      id: 'poi-rest-anthuong',
      category: 'restaurant',
      coords: [108.2454, 16.0518],
      ru: 'Рестораны An Thượng',
      en: 'An Thuong Dining Hub',
      vi: 'Phố ẩm thực An Thượng',
      tier: 'major',
    },
    {
      id: 'poi-rest-seafood',
      category: 'restaurant',
      coords: [108.2471, 16.0682],
      ru: 'Морепродукты Mỹ Khê',
      en: 'My Khe Seafood Row',
      vi: 'Hải sản Mỹ Khê',
      tier: 'major',
    },
    {
      id: 'poi-rest-bachdang',
      category: 'restaurant',
      coords: [108.2246, 16.0642],
      ru: 'Рестораны Bạch Đằng',
      en: 'Bach Dang Riverfront',
      vi: 'Nhà hàng Bạch Đằng',
      tier: 'local',
    },
    {
      id: 'poi-rest-hoaxuan',
      category: 'restaurant',
      coords: [108.2298, 16.0068],
      ru: 'Рестораны Hòa Xuân',
      en: 'Hoa Xuan Dining',
      vi: 'Nhà hàng Hòa Xuân',
      tier: 'local',
    },

    // Кафе и кофейни (Cafes)
    {
      id: 'poi-cafe-43factory',
      category: 'cafe',
      coords: [108.2432, 16.0492],
      ru: '43 Factory Coffee',
      en: '43 Factory Coffee',
      vi: '43 Factory Coffee',
      tier: 'local',
    },
    {
      id: 'poi-cafe-beach',
      category: 'cafe',
      coords: [108.2478, 16.0588],
      ru: 'Пляжные кафе Mỹ Khê',
      en: 'My Khe Beach Cafes',
      vi: 'Cà phê biển Mỹ Khê',
      tier: 'major',
    },
    {
      id: 'poi-cafe-cong',
      category: 'cafe',
      coords: [108.2244, 16.0695],
      ru: 'Cộng Cà Phê',
      en: 'Cong Caphe',
      vi: 'Cộng Cà Phê',
      tier: 'local',
    },
    {
      id: 'poi-cafe-leam',
      category: 'cafe',
      coords: [108.2321, 16.0094],
      ru: 'Кофейни у 198 Lê Ấm',
      en: 'Lê Ấm Coffee Row',
      vi: 'Cà phê Lê Ấm',
      tier: 'local',
    },

    // Морской порт и гавань (Port — как Порт Геллхорн в GTA 6!)
    {
      id: 'poi-port-tiensa',
      category: 'port',
      coords: [108.2215, 16.1225],
      ru: 'ПОРТ ТЬЕН СА · ГАВАНЬ',
      en: 'TIEN SA PORT · HARBOR',
      vi: 'CẢNG TIÊN SA',
      tier: 'major',
    },
    {
      id: 'poi-port-marina',
      category: 'port',
      coords: [108.2368, 16.0938],
      ru: 'Марина Sơn Trà',
      en: 'Son Tra Marina',
      vi: 'Bến du thuyền Sơn Trà',
      tier: 'local',
    },

    // Знаковые GTA-ориентиры Дананга
    {
      id: 'poi-lm-dragon',
      category: 'landmark',
      coords: [108.2275, 16.0611],
      ru: 'МОСТ ДРАКОНА · ЦЕНТР',
      en: 'DRAGON BRIDGE · DOWNTOWN',
      vi: 'CẦU RỒNG · TRUNG TÂM',
      tier: 'major',
    },
    {
      id: 'poi-lm-asia-park',
      category: 'landmark',
      coords: [108.2278, 16.0402],
      ru: 'Da Nang Downtown · Колесо',
      en: 'Da Nang Downtown · Sun Wheel',
      vi: 'Da Nang Downtown',
      tier: 'local',
    },
];

/**
 * Реальные ключевые городские объекты (Больницы, Супермаркеты, Магазины, Рестораны, Кафе, Порт, Знаковые зоны)
 * в стиле карты GTA VI — привязаны к точным WGS84 координатам Дананга.
 */
export function buildDanangCityPoiGeoJson(lang: 'ru' | 'en' | 'vi') {
  return {
    type: 'FeatureCollection' as const,
    features: DANANG_CITY_POIS.map((p) => ({
      type: 'Feature' as const,
      properties: {
        id: p.id,
        category: p.category,
        tier: p.tier,
        label: lang === 'ru' ? p.ru : lang === 'vi' ? p.vi : p.en,
      },
      geometry: {
        type: 'Point' as const,
        coordinates: p.coords,
      },
    })),
  };
}
