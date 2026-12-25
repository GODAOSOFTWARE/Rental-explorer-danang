/**
 * @module engine/world/DanangCoastlineBuilder
 * @layer Game & World Engine (Coastal & Marine Environment Builder)
 * @responsibility Строит точную геометрию восточного побережья Дананга (по Google Maps / OSM):
 * 1. `buildEastSea3KmStencilRing()` — открывает ~3.2 км морской акватории Южно-Китайского моря (Biển Đông)
 *    по правой (восточной) стороне Дананга от Non Nước через Mỹ Khê до мыса полуострова Sơn Trà.
 * 2. `buildDanangBeachSandGeoJson()` — золотистые песчаные пляжи Дананга (Bãi biển Mỹ Khê, Phạm Văn Đồng,
 *    Bắc Mỹ An, Non Nước, Bãi Bụt Sơn Trà и залив Nguyễn Tất Thành) для биома песка (`sandBeach`).
 * 3. `buildEastSeaMarineZonesGeoJson()` — многослойная батиметрия (мелководный бирюзовый прибой 0–350 м,
 *    прибрежный шельф 0.35–1.5 км, глубокое море 1.5–3.2 км), полосы пены прибоя, изобаты 1/2/3 км и подписи.
 */

/**
 * Точная восточная береговая линия Дананга (юг -> север):
 * Non Nước -> Bắc Mỹ An -> Mỹ An -> Mỹ Khê -> Phạm Văn Đồng -> Mân Thái -> Bãi Bụt -> Mũi Nghê (Sơn Trà).
 */
const EAST_SHORELINE_SOUTH_TO_NORTH: Array<[number, number]> = [
  [108.28957, 15.9674],
  [108.2830, 15.9788],
  [108.27669, 15.99011],
  [108.2686, 16.0068],
  [108.26078, 16.02334],
  [108.25333, 16.03998],
  [108.24794, 16.05675], // граница Ngũ Hành Sơn / Sơn Trà (Bãi biển Mỹ Khê)
  [108.24689, 16.07056], // Phạm Văn Đồng / Mỹ Khê
  [108.24884, 16.08427], // Mân Thái
  [108.25328, 16.09611], // Thọ Quang
  [108.25708, 16.10041],
  [108.26091, 16.10198],
  [108.2644, 16.10105],
  [108.26784, 16.0959],
  [108.27605, 16.09725], // Bãi Bụt / Linh Ứng
  [108.2866, 16.10397],
  [108.29996, 16.10374],
  [108.3068, 16.09589],
  [108.31613, 16.11276],
  [108.33864, 16.11788], // Восточный мыс Mũi Nghê (Sơn Trà)
  [108.33801, 16.12112],
  [108.3311, 16.1278],
  [108.32406, 16.14066],
  [108.31624, 16.14465],
];

/**
 * Основная пляжная береговая дуга Дананга (Non Nước -> Mỹ Khê -> Thọ Quang), где вдоль
 * проспекта Võ Nguyên Giáp / Trường Sa тянется непрерывная полоса золотистого песка шириной 120–185 м.
 */
const MAIN_BEACH_SHORELINE: Array<[number, number]> = [
  [108.28957, 15.9674],
  [108.2830, 15.9788],
  [108.27669, 15.99011],
  [108.2686, 16.0068],
  [108.26078, 16.02334],
  [108.25333, 16.03998],
  [108.24794, 16.05675],
  [108.24689, 16.07056],
  [108.24884, 16.08427],
  [108.25328, 16.09611],
  [108.25708, 16.10041],
  [108.26091, 16.10198],
];

/** Вспомогательный сдвиг линии берега на восток (в море) в километрах. На 16° с.ш. 1° долготы ≈ 106.95 км. */
function offsetCoastEastKm(
  coords: Array<[number, number]>,
  eastKm: number,
  northKm = 0,
): Array<[number, number]> {
  const dLng = eastKm / 106.95;
  const dLat = northKm / 111.32;
  return coords.map(([lng, lat]) => [Number((lng + dLng).toFixed(5)), Number((lat + dLat).toFixed(5))]);
}

/** Собирает замкнутый полигон полосы между двумя линиями (внутренней и внешней). */
function buildCoastalBandPolygon(
  innerLine: Array<[number, number]>,
  outerLine: Array<[number, number]>,
): Array<[number, number]> {
  const ring = [...innerLine, ...outerLine.slice().reverse()];
  if (ring.length > 0) {
    ring.push(ring[0]);
  }
  return ring;
}

/**
 * Кольцо WebGL Stencil-выреза для открытой ~3.2-километровой морской акватории справа от Дананга (Biển Đông).
 * Слегка заходит на 120 м вглубь суши для 0-пиксельного бесшовного стыка с полигонами Sơn Trà и Ngũ Hành Sơn.
 */
export function buildEastSea3KmStencilRing(): Array<[number, number]> {
  const innerOverlap = offsetCoastEastKm(EAST_SHORELINE_SOUTH_TO_NORTH, -0.15);
  // Плавная внешняя граница моря на расстоянии ~3.2 км от береговой линии и мыса Sơn Trà
  const outerSeaBoundary: Array<[number, number]> = [
    [108.3205, 15.9668], // Юг Non Nước +3.2 км в море
    [108.3125, 15.9825],
    [108.3045, 15.9990],
    [108.2955, 16.0175],
    [108.2868, 16.0355],
    [108.2805, 16.0545], // Напротив Mỹ Khê +3.4 км
    [108.2795, 16.0715], // Напротив Phạm Văn Đồng +3.4 км
    [108.2825, 16.0855],
    [108.2965, 16.0865], // Бухта к югу от Sơn Trà
    [108.3220, 16.0885],
    [108.3525, 16.1010],
    [108.3685, 16.1175], // Восточнее мыса Mũi Nghê +3.2 км
    [108.3660, 16.1340],
    [108.3525, 16.1505],
    [108.3300, 16.1575],
    [108.31624, 16.14465],
  ];
  return buildCoastalBandPolygon(innerOverlap, outerSeaBoundary);
}

/**
 * Золотистые песчаные пляжи Дананга (Mỹ Khê, Phạm Văn Đồng, Bắc Mỹ An, Non Nước, Bãi Bụt и Nguyễn Tất Thành)
 * для рендеринга биома песка (`sandBeach`).
 */
export function buildDanangBeachSandGeoJson() {
  // 1. Главный 16-километровый пляж Восточного побережья (от Võ Nguyên Giáp кромки до уреза воды, ~165 м ширины)
  const mainBeachLandEdge = offsetCoastEastKm(MAIN_BEACH_SHORELINE, -0.14);
  const mainBeachSeaEdge = offsetCoastEastKm(MAIN_BEACH_SHORELINE, 0.045);
  const mainBeachRing = buildCoastalBandPolygon(mainBeachLandEdge, mainBeachSeaEdge);

  // 2. Бухта Bãi Bụt / Bãi Rạng на южном берегу полуострова Sơn Trà
  const baiButShore: Array<[number, number]> = [
    [108.26784, 16.0959],
    [108.27301, 16.09876],
    [108.27605, 16.09725],
    [108.28016, 16.09727],
    [108.2866, 16.10397],
  ];
  const baiButRing = buildCoastalBandPolygon(
    offsetCoastEastKm(baiButShore, 0, 0.09),
    offsetCoastEastKm(baiButShore, 0.02, -0.04),
  );

  // 3. Пляж залива Дананг вдоль ул. Nguyễn Tất Thành (Thanh Khê / Liên Chiểu)
  const bayShore: Array<[number, number]> = [
    [108.2045, 16.0772],
    [108.1920, 16.0734],
    [108.1796, 16.0760],
    [108.1682, 16.0808],
    [108.1515, 16.0917],
    [108.1404, 16.1019],
    [108.1332, 16.1108],
  ];
  const bayBeachRing = buildCoastalBandPolygon(
    offsetCoastEastKm(bayShore, -0.05, -0.07),
    offsetCoastEastKm(bayShore, 0.03, 0.045),
  );

  return {
    type: 'FeatureCollection' as const,
    features: [
      {
        type: 'Feature' as const,
        properties: { id: 'beach-my-khe-non-nuoc', name: 'Bãi biển Mỹ Khê — Non Nước', kind: 'beach' },
        geometry: { type: 'Polygon' as const, coordinates: [mainBeachRing] },
      },
      {
        type: 'Feature' as const,
        properties: { id: 'beach-bai-but', name: 'Bãi Bụt · Sơn Trà', kind: 'beach' },
        geometry: { type: 'Polygon' as const, coordinates: [baiButRing] },
      },
      {
        type: 'Feature' as const,
        properties: { id: 'beach-nguyen-tat-thanh', name: 'Bãi biển Nguyễn Tất Thành', kind: 'beach' },
        geometry: { type: 'Polygon' as const, coordinates: [bayBeachRing] },
      },
    ],
  };
}

/**
 * Многослойная морская акватория Восточного моря (Biển Đông, 3 км от берега):
 * - `deep`: глубокая акватория (весь открытый 3-км коридор)
 * - `shelf`: прибрежный лазурный шельф (0–1.35 км от берега)
 * - `shallow`: бирюзовая зона прибоя и мелководья (0–380 м вдоль пляжей)
 * - `surf-line`: белые гребни прибойных волн (70 м и 180 м от песка)
 * - `isobath`: морские линии удаления (1 км и 2 км от берега)
 */
export function buildEastSeaMarineZonesGeoJson() {
  const fullSeaRing = buildEastSea3KmStencilRing();
  const shelfRing = buildCoastalBandPolygon(
    offsetCoastEastKm(MAIN_BEACH_SHORELINE, 0.02),
    offsetCoastEastKm(MAIN_BEACH_SHORELINE, 1.35),
  );
  const shallowRing = buildCoastalBandPolygon(
    offsetCoastEastKm(MAIN_BEACH_SHORELINE, 0.03),
    offsetCoastEastKm(MAIN_BEACH_SHORELINE, 0.38),
  );
  const surfLineInner = offsetCoastEastKm(MAIN_BEACH_SHORELINE, 0.085);
  const surfLineOuter = offsetCoastEastKm(MAIN_BEACH_SHORELINE, 0.21);
  const isobath1Km = offsetCoastEastKm(MAIN_BEACH_SHORELINE, 1.0);
  const isobath2Km = offsetCoastEastKm(MAIN_BEACH_SHORELINE, 2.0);

  return {
    type: 'FeatureCollection' as const,
    features: [
      {
        type: 'Feature' as const,
        properties: { role: 'sea-deep' },
        geometry: { type: 'Polygon' as const, coordinates: [fullSeaRing] },
      },
      {
        type: 'Feature' as const,
        properties: { role: 'sea-shelf' },
        geometry: { type: 'Polygon' as const, coordinates: [shelfRing] },
      },
      {
        type: 'Feature' as const,
        properties: { role: 'sea-shallow' },
        geometry: { type: 'Polygon' as const, coordinates: [shallowRing] },
      },
      {
        type: 'Feature' as const,
        properties: { role: 'surf-wave' },
        geometry: { type: 'LineString' as const, coordinates: surfLineInner },
      },
      {
        type: 'Feature' as const,
        properties: { role: 'surf-wave-outer' },
        geometry: { type: 'LineString' as const, coordinates: surfLineOuter },
      },
      {
        type: 'Feature' as const,
        properties: { role: 'isobath' },
        geometry: { type: 'LineString' as const, coordinates: isobath1Km },
      },
      {
        type: 'Feature' as const,
        properties: { role: 'isobath' },
        geometry: { type: 'LineString' as const, coordinates: isobath2Km },
      },
    ],
  };
}

/**
 * Подписи пляжей и морской акватории Дананга (локализуемые RU / EN / VI).
 */
export function buildCoastalLabelsGeoJson(lang: 'ru' | 'en' | 'vi') {
  const items: Array<{ coords: [number, number]; ru: string; en: string; vi: string; kind: 'sea' | 'beach' }> = [
    {
      coords: [108.2735, 16.058],
      ru: 'Южно-Китайское море (3 км)',
      en: 'East Sea · Da Nang Coast (3 km)',
      vi: 'Biển Đông · Đà Nẵng (3 km)',
      kind: 'sea',
    },
    {
      coords: [108.2485, 16.0635],
      ru: 'Пляж Mỹ Khê',
      en: 'My Khe Beach',
      vi: 'Bãi biển Mỹ Khê',
      kind: 'beach',
    },
    {
      coords: [108.2480, 16.0775],
      ru: 'Пляж Phạm Văn Đồng',
      en: 'Pham Van Dong Beach',
      vi: 'Bãi biển Phạm Văn Đồng',
      kind: 'beach',
    },
    {
      coords: [108.2695, 16.0065],
      ru: 'Пляж Non Nước',
      en: 'Non Nuoc Beach',
      vi: 'Bãi biển Non Nước',
      kind: 'beach',
    },
    {
      coords: [108.2785, 16.0965],
      ru: 'Бухта Bãi Bụt',
      en: 'Bai But Cove',
      vi: 'Bãi Bụt · Sơn Trà',
      kind: 'beach',
    },
  ];

  return {
    type: 'FeatureCollection' as const,
    features: items.map((it) => ({
      type: 'Feature' as const,
      properties: {
        label: lang === 'ru' ? it.ru : lang === 'vi' ? it.vi : it.en,
        kind: it.kind,
      },
      geometry: {
        type: 'Point' as const,
        coordinates: it.coords,
      },
    })),
  };
}
