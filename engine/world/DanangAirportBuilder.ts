/**
 * @module engine/world/DanangAirportBuilder
 * @layer Game & World Engine (Precision Aviation Infrastructure & Concrete Runway Builder)
 * @responsibility Строит точную по координатам OpenStreetMap / AIP Vietnam (WGS84) геометрию Международного аэропорта Дананга (DAD / VVDN):
 * - Две строго параллельные бетонные ВПП (`35R/17L` 3500×45 м и `35L/17R` 3048×45 м, истинный курс 352.0°/172.0°),
 *   построенные точно по узлам OSM `way/142271750` и `way/142271751` в локальной ортогональной системе координат полосы `(alongM, rightM)` — 100% совпадение с картой;
 * - Защитные зоны выкатывания (Blast Pads) с жёлтыми шевронами на всех 4 торцах;
 * - Полная авиационная разметка ICAO: боковые кромки, осевые линии, «клавиши» порогов (piano keys),
 *   знаки зоны прицеливания (aiming points), маркеры зоны приземления (TDZ), линии предварительного старта (hold-short);
 * - Реальные магистральные рулёжные дорожки (РД E, W6), поперечные сходы (C1/E1, E2/W2, E3, C4/E4, C5/E5) и точные полигоны бетонных перронов T1/T2 из OSM;
 * - Светосигнальное и радионавигационное оборудование ВПП:
 *   • ALSF-2 / PALS — направляющие огни захода на посадку (450 м перед порогами + поперечные световые горизонты);
 *   • PAPI — 4-огневые индикаторы глиссады (2 белых + 2 красных огня слева от зоны приземления);
 *   • Зелёные входные огни порога (Threshold Green) и красные ограничительные огни конца ВПП (Runway End Red);
 *   • HIRL — боковые огни ВПП высокой интенсивности каждые 60 м и встроенные осевые огни;
 *   • Синие боковые и зелёные осевые огни рулёжных дорожек, антенны курсового радиомаяка ILS, ветроуказатели и башня КДП (ATC).
 */

export interface RunwayDef {
  id: string;
  labelSouth: string;
  labelNorth: string;
  /** Точный южный торец ВПП [lng, lat] (WGS84 / OSM way 142271750 & 142271751) */
  south: [number, number];
  /** Точный северный торец ВПП [lng, lat] (WGS84 / OSM way 142271750 & 142271751) */
  north: [number, number];
  widthMeters: number;
  lengthMeters: number;
}

/**
 * Точные геодезические координаты WGS84 (OpenStreetMap / AIP Vietnam VVDN) двух параллельных ВПП аэропорта Дананга.
 * Истинный курс обеих полос: 352.0° (на север) / 172.0° (на юг), межосевое расстояние 214 м.
 */
export const DANANG_RUNWAYS: RunwayDef[] = [
  {
    id: 'rwy-35r-17l',
    labelSouth: '35R',
    labelNorth: '17L',
    south: [108.202527, 16.029051],
    north: [108.197975, 16.060376],
    widthMeters: 45,
    lengthMeters: 3500,
  },
  {
    id: 'rwy-35l-17r',
    labelSouth: '35L',
    labelNorth: '17R',
    south: [108.200359, 16.030141],
    north: [108.19639, 16.057422],
    widthMeters: 45,
    lengthMeters: 3048,
  },
];

/** Реальный полигон северного перрона терминалов T1 / T2 (OSM way/142271724). */
const OSM_APRON_NORTH_T1_T2: Array<[number, number]> = [
  [108.202318, 16.052169],
  [108.202344, 16.052021],
  [108.202825, 16.052105],
  [108.202893, 16.051626],
  [108.20271, 16.051597],
  [108.202865, 16.050609],
  [108.20342, 16.047204],
  [108.203266, 16.047217],
  [108.202802, 16.047171],
  [108.202585, 16.047],
  [108.201897, 16.046909],
  [108.201849, 16.047543],
  [108.201735, 16.04854],
  [108.200896, 16.048428],
  [108.200847, 16.048677],
  [108.200764, 16.049416],
  [108.200494, 16.051263],
  [108.199634, 16.057016],
  [108.19952, 16.057859],
  [108.19951, 16.058027],
  [108.199479, 16.058556],
  [108.199322, 16.059507],
  [108.19929, 16.059597],
  [108.199212, 16.059822],
  [108.199142, 16.060021],
  [108.199124, 16.06007],
  [108.19907, 16.060384],
  [108.199021, 16.060683],
  [108.199047, 16.061423],
  [108.198835, 16.062958],
  [108.200788, 16.063219],
  [108.201848, 16.055718],
  [108.202039, 16.054275],
  [108.202318, 16.052169],
];

/** Реальный полигон южного перрона стоянок (OSM way/142271686). */
const OSM_APRON_SOUTH: Array<[number, number]> = [
  [108.203233, 16.036255],
  [108.202934, 16.038623],
  [108.202588, 16.04039],
  [108.202494, 16.041025],
  [108.202306, 16.042231],
  [108.202162, 16.043118],
  [108.202007, 16.04411],
  [108.201893, 16.044845],
  [108.20183, 16.045247],
  [108.202358, 16.045333],
  [108.202516, 16.045192],
  [108.202682, 16.043968],
  [108.202823, 16.043978],
  [108.203076, 16.042433],
  [108.202916, 16.042406],
  [108.202962, 16.042046],
  [108.202891, 16.042022],
  [108.203008, 16.041277],
  [108.20297, 16.041266],
  [108.203027, 16.040931],
  [108.203239, 16.039775],
  [108.203991, 16.039877],
  [108.204091, 16.040087],
  [108.205196, 16.039762],
  [108.20524, 16.039676],
  [108.204404, 16.036423],
  [108.204174, 16.036382],
  [108.203233, 16.036255],
];

interface RunwayFrame {
  originLng: number;
  originLat: number;
  mPerDegLng: number;
  mPerDegLat: number;
  /** Единичный вектор вдоль оси ВПП (от южного торца к северному, ~352.0°) */
  uAlongX: number;
  uAlongY: number;
  /** Единичный вектор перпендикулярно вправо (на восток-северо-восток, ~82.0°) */
  uRightX: number;
  uRightY: number;
  lengthM: number;
}

function createRunwayFrame(rwy: RunwayDef): RunwayFrame {
  const midLat = (rwy.south[1] + rwy.north[1]) * 0.5;
  const mPerDegLat = 110_660;
  const mPerDegLng = 111_320 * Math.cos((midLat * Math.PI) / 180);

  const dxM = (rwy.north[0] - rwy.south[0]) * mPerDegLng;
  const dyM = (rwy.north[1] - rwy.south[1]) * mPerDegLat;
  const lengthM = Math.hypot(dxM, dyM) || rwy.lengthMeters;

  const uAlongX = dxM / lengthM;
  const uAlongY = dyM / lengthM;
  // Поворот на 90° по часовой стрелке: (ux, uy) -> (uy, -ux) = вектор вправо от курса 352°
  const uRightX = uAlongY;
  const uRightY = -uAlongX;

  return {
    originLng: rwy.south[0],
    originLat: rwy.south[1],
    mPerDegLng,
    mPerDegLat,
    uAlongX,
    uAlongY,
    uRightX,
    uRightY,
    lengthM,
  };
}

/** Преобразует локальные метры `(alongM, rightM)` в строго выровненные координаты `[lng, lat]`. */
function rwyPt(f: RunwayFrame, alongM: number, rightM: number): [number, number] {
  const eastM = alongM * f.uAlongX + rightM * f.uRightX;
  const northM = alongM * f.uAlongY + rightM * f.uRightY;
  return [
    Number((f.originLng + eastM / f.mPerDegLng).toFixed(6)),
    Number((f.originLat + northM / f.mPerDegLat).toFixed(6)),
  ];
}

/** Строит замкнутый прямоугольный полигон в системе координат полосы. */
function rwyRect(
  f: RunwayFrame,
  alongStart: number,
  alongEnd: number,
  rightLeft: number,
  rightRight: number,
): Array<[number, number]> {
  const p1 = rwyPt(f, alongStart, rightLeft);
  const p2 = rwyPt(f, alongStart, rightRight);
  const p3 = rwyPt(f, alongEnd, rightRight);
  const p4 = rwyPt(f, alongEnd, rightLeft);
  return [p1, p2, p3, p4, p1];
}

/** Реальные поперечные станции рулёжных дорожек вдоль оси 35R/17L (по узлам OSM E1/C1, E2/W2, E3, E4/C4, E5/C5). */
const CROSS_TAXIWAY_STATIONS: Array<{ id: string; alongM: number; connectsWest: boolean }> = [
  { id: 'c1-e1', alongM: 182, connectsWest: true },
  { id: 'e2-w2', alongM: 1011, connectsWest: true },
  { id: 'e3', alongM: 1706, connectsWest: false },
  { id: 'c4-e4', alongM: 2230, connectsWest: true },
  { id: 'c5-e5', alongM: 3169, connectsWest: true },
];

/** Перпендикулярное смещение магистральной РД E восточнее оси 35R/17L (измерено по OSM: 150 м). */
const TWY_EAST_RIGHT_M = 150;

/**
 * Генерирует GeoJSON точной бетонной инфраструктуры аэропорта Дананга (DAD):
 * - Полигоны: `runway-slab`, `blast-pad`, `taxiway-slab`, `apron-slab`, `aiming-zone`
 * - Разметка: `runway-edge`, `runway-centerline`, `threshold-bar`, `tdz-bar`, `blast-chevron`, `taxiway-yellow`, `hold-short-bar`
 */
export function buildDanangAirportGeoJson() {
  const features: Array<
    | {
        type: 'Feature';
        properties: {
          role: 'runway-slab' | 'blast-pad' | 'taxiway-slab' | 'apron-slab' | 'aiming-zone';
          id: string;
        };
        geometry: { type: 'Polygon'; coordinates: Array<Array<[number, number]>> };
      }
    | {
        type: 'Feature';
        properties: {
          role:
            | 'runway-centerline'
            | 'runway-edge'
            | 'threshold-bar'
            | 'tdz-bar'
            | 'blast-chevron'
            | 'taxiway-yellow'
            | 'hold-short-bar';
          id: string;
        };
        geometry: { type: 'LineString'; coordinates: Array<[number, number]> };
      }
  > = [];

  const eastFrame = createRunwayFrame(DANANG_RUNWAYS[0]);

  for (const rwy of DANANG_RUNWAYS) {
    const f = createRunwayFrame(rwy);
    const hw = rwy.widthMeters * 0.5; // 22.5 м

    // 1. Основная бетонная плита ВПП (100% точно по координатам OSM WGS84)
    features.push({
      type: 'Feature',
      properties: { role: 'runway-slab', id: rwy.id },
      geometry: {
        type: 'Polygon',
        coordinates: [rwyRect(f, 0, f.lengthM, -hw, hw)],
      },
    });

    // 2. Зоны выкатывания (Blast Pads / Stopways 60 м с обоих концов) + жёлтые шевроны
    for (const end of ['south', 'north'] as const) {
      const a0 = end === 'south' ? -60 : f.lengthM;
      const a1 = end === 'south' ? 0 : f.lengthM + 60;
      features.push({
        type: 'Feature',
        properties: { role: 'blast-pad', id: `${rwy.id}-blast-${end}` },
        geometry: {
          type: 'Polygon',
          coordinates: [rwyRect(f, a0, a1, -hw, hw)],
        },
      });

      for (const dist of [16, 36, 54]) {
        const apexAlong = end === 'south' ? -dist + 10 : f.lengthM + dist - 10;
        const wingAlong = end === 'south' ? -dist - 5 : f.lengthM + dist + 5;
        features.push({
          type: 'Feature',
          properties: { role: 'blast-chevron', id: `${rwy.id}-chev-${end}-${dist}` },
          geometry: {
            type: 'LineString',
            coordinates: [
              rwyPt(f, wingAlong, -(hw - 3)),
              rwyPt(f, apexAlong, 0),
              rwyPt(f, wingAlong, hw - 3),
            ],
          },
        });
      }

      // 3. Белые «клавиши» порогов (ICAO Threshold Piano Keys: 8 полос по 34 м)
      const keyStart = end === 'south' ? 8 : f.lengthM - 8;
      const keyEnd = end === 'south' ? 42 : f.lengthM - 42;
      const keyOffsets = [-17.5, -13.5, -9.5, -5.5, 5.5, 9.5, 13.5, 17.5];
      keyOffsets.forEach((off, idx) => {
        features.push({
          type: 'Feature',
          properties: { role: 'threshold-bar', id: `${rwy.id}-${end}-key-${idx}` },
          geometry: {
            type: 'LineString',
            coordinates: [rwyPt(f, keyStart, off), rwyPt(f, keyEnd, off)],
          },
        });
      });

      // 4. Широкие белые прямоугольники зоны прицеливания (Aiming Point Markers — 300 м от порога)
      const aimA = end === 'south' ? 280 : f.lengthM - 340;
      const aimB = end === 'south' ? 340 : f.lengthM - 280;
      for (const side of [-1, 1]) {
        const rL = side < 0 ? -15.5 : 8.5;
        const rR = side < 0 ? -8.5 : 15.5;
        features.push({
          type: 'Feature',
          properties: { role: 'aiming-zone', id: `${rwy.id}-${end}-aim-${side}` },
          geometry: {
            type: 'Polygon',
            coordinates: [rwyRect(f, aimA, aimB, rL, rR)],
          },
        });
      }

      // 5. Парные полосы зоны приземления (TDZ Bars на 150, 450, 600, 750 м)
      const tdzDists = [150, 450, 600, 750];
      tdzDists.forEach((d) => {
        const s0 = end === 'south' ? d : f.lengthM - d;
        const s1 = s0 + (end === 'south' ? 24 : -24);
        const bars = d === 150 ? [-14, -10.5, 10.5, 14] : [-12.5, 12.5];
        bars.forEach((off, bi) => {
          features.push({
            type: 'Feature',
            properties: { role: 'tdz-bar', id: `${rwy.id}-${end}-tdz-${d}-${bi}` },
            geometry: {
              type: 'LineString',
              coordinates: [rwyPt(f, s0, off), rwyPt(f, s1, off)],
            },
          });
        });
      });
    }

    // 6. Сплошные белые боковые ограничительные полосы ВПП
    features.push(
      {
        type: 'Feature',
        properties: { role: 'runway-edge', id: `${rwy.id}-edge-w` },
        geometry: {
          type: 'LineString',
          coordinates: [rwyPt(f, 0, -(hw - 1.6)), rwyPt(f, f.lengthM, -(hw - 1.6))],
        },
      },
      {
        type: 'Feature',
        properties: { role: 'runway-edge', id: `${rwy.id}-edge-e` },
        geometry: {
          type: 'LineString',
          coordinates: [rwyPt(f, 0, hw - 1.6), rwyPt(f, f.lengthM, hw - 1.6)],
        },
      },
    );

    // 7. Белая осевая пунктирная линия ВПП
    features.push({
      type: 'Feature',
      properties: { role: 'runway-centerline', id: `${rwy.id}-center` },
      geometry: {
        type: 'LineString',
        coordinates: [rwyPt(f, 115, 0), rwyPt(f, f.lengthM - 115, 0)],
      },
    });
  }

  // 8. Магистральная рулёжная дорожка РД E (150 м восточнее оси 35R/17L — точно по OSM Taxiway E)
  features.push({
    type: 'Feature',
    properties: { role: 'taxiway-slab', id: 'dad-twy-east-slab' },
    geometry: {
      type: 'Polygon',
      coordinates: [
        rwyRect(eastFrame, 45, eastFrame.lengthM - 10, TWY_EAST_RIGHT_M - 12, TWY_EAST_RIGHT_M + 12),
      ],
    },
  });
  features.push({
    type: 'Feature',
    properties: { role: 'taxiway-yellow', id: 'dad-twy-east-line' },
    geometry: {
      type: 'LineString',
      coordinates: [
        rwyPt(eastFrame, 45, TWY_EAST_RIGHT_M),
        rwyPt(eastFrame, eastFrame.lengthM - 10, TWY_EAST_RIGHT_M),
      ],
    },
  });

  // 9. Реальные поперечные рулёжки (C1/E1, E2/W2, E3, C4/E4, C5/E5) и торцевой выход 35R
  for (const station of CROSS_TAXIWAY_STATIONS) {
    const leftEdge = station.connectsWest ? -214 : 0;

    features.push({
      type: 'Feature',
      properties: { role: 'taxiway-slab', id: `dad-twy-${station.id}-slab` },
      geometry: {
        type: 'Polygon',
        coordinates: [rwyRect(eastFrame, station.alongM - 11, station.alongM + 11, leftEdge, TWY_EAST_RIGHT_M + 11)],
      },
    });
    features.push({
      type: 'Feature',
      properties: { role: 'taxiway-yellow', id: `dad-twy-${station.id}-line` },
      geometry: {
        type: 'LineString',
        coordinates: [rwyPt(eastFrame, station.alongM, leftEdge), rwyPt(eastFrame, station.alongM, TWY_EAST_RIGHT_M)],
      },
    });

    // Жёлтые линии предварительного старта (Hold-Short Bars)
    features.push({
      type: 'Feature',
      properties: { role: 'hold-short-bar', id: `dad-hold-east-${station.id}` },
      geometry: {
        type: 'LineString',
        coordinates: [rwyPt(eastFrame, station.alongM - 10, 76), rwyPt(eastFrame, station.alongM + 10, 76)],
      },
    });
    if (station.connectsWest) {
      features.push({
        type: 'Feature',
        properties: { role: 'hold-short-bar', id: `dad-hold-mid-${station.id}` },
        geometry: {
          type: 'LineString',
          coordinates: [rwyPt(eastFrame, station.alongM - 10, -106), rwyPt(eastFrame, station.alongM + 10, -106)],
        },
      });
    }
  }

  // Торцевое соединение 35R (юг) -> РД E
  features.push(
    {
      type: 'Feature',
      properties: { role: 'taxiway-slab', id: 'dad-twy-35r-end-slab' },
      geometry: {
        type: 'Polygon',
        coordinates: [rwyRect(eastFrame, 35, 58, 0, TWY_EAST_RIGHT_M + 11)],
      },
    },
    {
      type: 'Feature',
      properties: { role: 'taxiway-yellow', id: 'dad-twy-35r-end-line' },
      geometry: {
        type: 'LineString',
        coordinates: [rwyPt(eastFrame, 46, 0), rwyPt(eastFrame, 46, TWY_EAST_RIGHT_M)],
      },
    },
  );

  // 10. Точные бетонные перроны терминалов T1/T2 и южного перрона (реальные полигоны OSM)
  features.push(
    {
      type: 'Feature',
      properties: { role: 'apron-slab', id: 'dad-apron-north-t1-t2' },
      geometry: {
        type: 'Polygon',
        coordinates: [OSM_APRON_NORTH_T1_T2],
      },
    },
    {
      type: 'Feature',
      properties: { role: 'apron-slab', id: 'dad-apron-south' },
      geometry: {
        type: 'Polygon',
        coordinates: [OSM_APRON_SOUTH],
      },
    },
  );

  // Линии заруливания на стоянки северного перрона T1 / T2
  for (const gateAlong of [2230, 2420, 2610, 2800, 2990, 3169]) {
    features.push({
      type: 'Feature',
      properties: { role: 'taxiway-yellow', id: `dad-gate-lead-${gateAlong}` },
      geometry: {
        type: 'LineString',
        coordinates: [
          rwyPt(eastFrame, gateAlong, TWY_EAST_RIGHT_M),
          rwyPt(eastFrame, gateAlong, TWY_EAST_RIGHT_M + 180),
        ],
      },
    });
  }

  return { type: 'FeatureCollection' as const, features };
}

export type AirportLightRole =
  | 'approach-white'
  | 'approach-red'
  | 'threshold-green'
  | 'end-red'
  | 'edge-white'
  | 'edge-amber'
  | 'centerline-white'
  | 'papi-white'
  | 'papi-red'
  | 'taxi-blue'
  | 'taxi-green'
  | 'equipment-ils'
  | 'equipment-windsock'
  | 'equipment-atc-beacon';

/**
 * Генерирует GeoJSON всех светосигнальных систем (ССО) и наземного оборудования ВПП аэропорта DAD:
 * - Направляющие огни захода на посадку (ALSF-2 / PALS: 450 м перед порогами + световые горизонты 150 м и 300 м);
 * - PAPI (4-огневые индикаторы угла глиссады слева от ВПП);
 * - Входные зелёные огни порогов и красные огни конца ВПП;
 * - HIRL боковые огни ВПП (белые + янтарная зона последних 600 м) каждые 60 м;
 * - Синие боковые и зелёные осевые огни рулёжных дорожек;
 * - Курсовые антенны ILS, ветроуказатели и маяк диспетчерской вышки КДП (ATC).
 */
export function buildDanangAirportLightsGeoJson() {
  const features: Array<{
    type: 'Feature';
    properties: { role: AirportLightRole; label?: string };
    geometry: { type: 'Point'; coordinates: [number, number] };
  }> = [];

  const pushLight = (role: AirportLightRole, coord: [number, number], label?: string) => {
    features.push({
      type: 'Feature',
      properties: label ? { role, label } : { role },
      geometry: { type: 'Point', coordinates: coord },
    });
  };

  for (const rwy of DANANG_RUNWAYS) {
    const f = createRunwayFrame(rwy);
    const hw = rwy.widthMeters * 0.5;

    // 1. Боковые огни ВПП (HIRL) каждые 60 м вдоль обеих кромок (последние 600 м — янтарные)
    for (let a = 30; a <= f.lengthM - 30; a += 65) {
      const isCautionZone = a < 580 || a > f.lengthM - 580;
      const role: AirportLightRole = isCautionZone ? 'edge-amber' : 'edge-white';
      pushLight(role, rwyPt(f, a, -(hw + 2.6)));
      pushLight(role, rwyPt(f, a, hw + 2.6));
    }

    // 2. Встроенные осевые огни ВПП (каждые 90 м)
    for (let a = 120; a <= f.lengthM - 120; a += 95) {
      pushLight('centerline-white', rwyPt(f, a, 0));
    }

    // 3. Огни обоих торцов: зелёные пороги, красные концы, PAPI глиссада, ALSF-2 направляющие огни захода
    for (const end of ['south', 'north'] as const) {
      const sign = end === 'south' ? -1 : 1;
      const baseAlong = end === 'south' ? 0 : f.lengthM;

      // Зелёная линия входных огней порога (7 огней поперёк торца)
      for (const off of [-21, -14, -7, 0, 7, 14, 21]) {
        pushLight('threshold-green', rwyPt(f, baseAlong - sign * 4, off));
      }
      // Красные огни конца ВПП (по краям торца)
      for (const off of [-18, -9, 9, 18]) {
        pushLight('end-red', rwyPt(f, baseAlong + sign * 6, off));
      }

      // Направляющие огни захода на посадку ALSF-2 (450 м перед торцом ВПП)
      for (let step = 45; step <= 450; step += 45) {
        const a = baseAlong + sign * step;
        pushLight('approach-white', rwyPt(f, a, 0));
        if (step <= 270) {
          pushLight('approach-red', rwyPt(f, a, -15));
          pushLight('approach-red', rwyPt(f, a, 15));
        }
        // Поперечные световые горизонты (Crossbars) на 135 м и 270 м
        if (step === 135 || step === 270) {
          const span = step === 270 ? [-32, -22, -12, 12, 22, 32] : [-24, -14, 14, 24];
          for (const off of span) {
            pushLight('approach-white', rwyPt(f, a, off));
          }
        }
      }

      // PAPI (4-огневой индикатор глиссады слева от зоны приземления: 2 белых + 2 красных)
      const papiAlong = end === 'south' ? 310 : f.lengthM - 310;
      const papiSide = end === 'south' ? -1 : 1;
      pushLight('papi-white', rwyPt(f, papiAlong, papiSide * (hw + 16)));
      pushLight('papi-white', rwyPt(f, papiAlong, papiSide * (hw + 24)));
      pushLight('papi-red', rwyPt(f, papiAlong, papiSide * (hw + 32)));
      pushLight('papi-red', rwyPt(f, papiAlong, papiSide * (hw + 40)));

      // Антенна курсового радиомаяка ILS Localizer за пределами blast pad
      pushLight('equipment-ils', rwyPt(f, baseAlong + sign * 80, 0), 'ILS');
    }

    // Ветроуказатель (Windsock) сбоку от полосы
    pushLight('equipment-windsock', rwyPt(f, f.lengthM * 0.28, hw + 52), 'WIND');
  }

  // Синие боковые и зелёные осевые огни магистральной РД E (точно по 150 м смещению)
  const eastFrame = createRunwayFrame(DANANG_RUNWAYS[0]);
  for (let a = 80; a <= eastFrame.lengthM - 40; a += 95) {
    pushLight('taxi-blue', rwyPt(eastFrame, a, TWY_EAST_RIGHT_M - 13));
    pushLight('taxi-blue', rwyPt(eastFrame, a, TWY_EAST_RIGHT_M + 13));
    pushLight('taxi-green', rwyPt(eastFrame, a, TWY_EAST_RIGHT_M));
  }

  // Маяк диспетчерской вышки аэропорта (ATC Control Tower)
  pushLight('equipment-atc-beacon', rwyPt(eastFrame, 2480, TWY_EAST_RIGHT_M + 260), 'ATC TOWER');

  return { type: 'FeatureCollection' as const, features };
}

/** Подписи аэропорта Дананга (DAD), ВПП, терминалов T1/T2 и вышки КДП. */
export function buildDanangAirportLabelsGeoJson(lang: 'ru' | 'en' | 'vi') {
  const eastFrame = createRunwayFrame(DANANG_RUNWAYS[0]);
  const westFrame = createRunwayFrame(DANANG_RUNWAYS[1]);

  return {
    type: 'FeatureCollection' as const,
    features: [
      {
        type: 'Feature' as const,
        properties: {
          role: 'airport-title',
          label:
            lang === 'ru'
              ? 'АЭРОПОРТ ДАНАНГ (DAD · VVDN)'
              : lang === 'vi'
                ? 'SÂN BAY QUỐC TẾ ĐÀ NẴNG (DAD)'
                : 'DA NANG INTL AIRPORT (DAD)',
        },
        geometry: { type: 'Point' as const, coordinates: rwyPt(eastFrame, 2660, 320) },
      },
      {
        type: 'Feature' as const,
        properties: {
          role: 'terminal-title',
          label: lang === 'ru' ? 'Терминал T1 / T2 · КДП' : 'Terminal T1 / T2 · ATC',
        },
        geometry: { type: 'Point' as const, coordinates: rwyPt(eastFrame, 2440, 370) },
      },
      {
        type: 'Feature' as const,
        properties: { role: 'rwy-code', label: '35R' },
        geometry: { type: 'Point' as const, coordinates: rwyPt(eastFrame, 85, 0) },
      },
      {
        type: 'Feature' as const,
        properties: { role: 'rwy-code', label: '17L' },
        geometry: { type: 'Point' as const, coordinates: rwyPt(eastFrame, eastFrame.lengthM - 85, 0) },
      },
      {
        type: 'Feature' as const,
        properties: { role: 'rwy-code', label: '35L' },
        geometry: { type: 'Point' as const, coordinates: rwyPt(westFrame, 85, 0) },
      },
      {
        type: 'Feature' as const,
        properties: { role: 'rwy-code', label: '17R' },
        geometry: { type: 'Point' as const, coordinates: rwyPt(westFrame, westFrame.lengthM - 85, 0) },
      },
    ],
  };
}
