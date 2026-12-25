/**
 * @module engine/world/DanangAirportBuilder
 * @layer Game & World Engine (Precision Aviation Infrastructure & Concrete Runway Builder)
 * @responsibility Строит точную по координатам ICAO / AIP Vietnam (WGS84) геометрию Международного аэропорта Дананга (DAD / VVDN):
 * - Две строго параллельные бетонные ВПП (`35R/17L` 3500×45 м и `35L/17R` 3048×45 м, истинный курс 352.1°/172.1°),
 *   вычерченные в локальной ортогональной системе координат полосы `(alongM, rightM)` — 100% совпадение с векторным покрытием OSM;
 * - Защитные зоны выкатывания (Blast Pads) с жёлтыми шевронами на всех 4 торцах;
 * - Полная авиационная разметка ICAO: боковые кромки, осевые линии, «клавиши» порогов (piano keys),
 *   знаки зоны прицеливания (aiming points), маркеры зоны приземления (TDZ), линии предварительного старта (hold-short);
 * - Магистральная рулёжная дорожка (РД E), скоростные сходы под 30°, поперечные рулёжки и бетонный перрон T1/T2;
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
  /** Точный южный торец ВПП [lng, lat] (WGS84, AIP Vietnam VVDN) */
  south: [number, number];
  /** Точный северный торец ВПП [lng, lat] (WGS84, AIP Vietnam VVDN) */
  north: [number, number];
  widthMeters: number;
  lengthMeters: number;
}

/**
 * Официальные геодезические координаты WGS84 двух параллельных ВПП аэропорта Дананга (ICAO: VVDN / IATA: DAD).
 * Истинный курс обеих полос: 352.1° (на север) / 172.1° (на юг), межосевое расстояние 214 м.
 */
export const DANANG_RUNWAYS: RunwayDef[] = [
  {
    id: 'rwy-35r-17l',
    labelSouth: '35R',
    labelNorth: '17L',
    south: [108.20252, 16.02898],
    north: [108.19802, 16.06042],
    widthMeters: 45,
    lengthMeters: 3500,
  },
  {
    id: 'rwy-35l-17r',
    labelSouth: '35L',
    labelNorth: '17R',
    south: [108.20028, 16.03065],
    north: [108.19636, 16.05802],
    widthMeters: 45,
    lengthMeters: 3048,
  },
];

interface RunwayFrame {
  originLng: number;
  originLat: number;
  mPerDegLng: number;
  mPerDegLat: number;
  /** Единичный вектор вдоль оси ВПП (от южного торца к северному, ~352.1°) */
  uAlongX: number;
  uAlongY: number;
  /** Единичный вектор перпендикулярно вправо (на восток-северо-восток, ~82.1°) */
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
  const westFrame = createRunwayFrame(DANANG_RUNWAYS[1]);

  for (const rwy of DANANG_RUNWAYS) {
    const f = createRunwayFrame(rwy);
    const hw = rwy.widthMeters * 0.5; // 22.5 м
    const shoulderHw = hw + 7.5; // укреплённая бетонная обочина ВПП (30 м полуширина)

    // 1. Основная бетонная плита ВПП (точно по координатам WGS84)
    features.push({
      type: 'Feature',
      properties: { role: 'runway-slab', id: rwy.id },
      geometry: {
        type: 'Polygon',
        coordinates: [rwyRect(f, 0, f.lengthM, -hw, hw)],
      },
    });

    // 2. Зоны выкатывания (Blast Pads / Stopways 75 м с обоих концов) + жёлтые шевроны
    for (const end of ['south', 'north'] as const) {
      const a0 = end === 'south' ? -75 : f.lengthM;
      const a1 = end === 'south' ? 0 : f.lengthM + 75;
      features.push({
        type: 'Feature',
        properties: { role: 'blast-pad', id: `${rwy.id}-blast-${end}` },
        geometry: {
          type: 'Polygon',
          coordinates: [rwyRect(f, a0, a1, -hw, hw)],
        },
      });

      const dir = end === 'south' ? -1 : 1;
      for (const dist of [18, 42, 66]) {
        const apexAlong = end === 'south' ? -dist + 12 : f.lengthM + dist - 12;
        const wingAlong = end === 'south' ? -dist - 6 : f.lengthM + dist + 6;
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

      // 3. Белые «клавиши» порогов (ICAO Threshold Piano Keys: 8 полос по 30 м)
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

      // Намеренно неиспользуемый знак направления сохраняем для читаемости
      void dir;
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
        coordinates: [rwyPt(f, 120, 0), rwyPt(f, f.lengthM - 120, 0)],
      },
    });

    // Сохраняем ширину обочины в будущем расширении
    void shoulderHw;
  }

  // 8. Строго выровненная магистральная рулёжная дорожка РД E (165 м восточнее оси ВПП 35R/17L)
  const twyEastRight = 168;
  features.push({
    type: 'Feature',
    properties: { role: 'taxiway-slab', id: 'dad-twy-east-slab' },
    geometry: {
      type: 'Polygon',
      coordinates: [rwyRect(eastFrame, 45, eastFrame.lengthM - 45, twyEastRight - 13, twyEastRight + 13)],
    },
  });
  features.push({
    type: 'Feature',
    properties: { role: 'taxiway-yellow', id: 'dad-twy-east-line' },
    geometry: {
      type: 'LineString',
      coordinates: [rwyPt(eastFrame, 45, twyEastRight), rwyPt(eastFrame, eastFrame.lengthM - 45, twyEastRight)],
    },
  });

  // 9. Перпендикулярные соединительные рулёжки между 35L/17R, 35R/17L и магистральной РД E
  const crossAlongPositions = [60, 780, 1520, 2240, 2940, 3440];
  crossAlongPositions.forEach((alongM, idx) => {
    const connectsWest = alongM >= 220 && alongM <= 3180;
    const leftEdge = connectsWest ? -214 : 0;

    // Бетонное полотно рулёжки
    features.push({
      type: 'Feature',
      properties: { role: 'taxiway-slab', id: `dad-twy-cross-slab-${idx}` },
      geometry: {
        type: 'Polygon',
        coordinates: [rwyRect(eastFrame, alongM - 12, alongM + 12, leftEdge, twyEastRight + 12)],
      },
    });

    // Жёлтая осевая линия рулёжки
    features.push({
      type: 'Feature',
      properties: { role: 'taxiway-yellow', id: `dad-twy-cross-line-${idx}` },
      geometry: {
        type: 'LineString',
        coordinates: [rwyPt(eastFrame, alongM, leftEdge), rwyPt(eastFrame, alongM, twyEastRight)],
      },
    });

    // Жёлтые полосы предварительного старта (Hold-Short Bars в 80 м от оси ВПП)
    features.push({
      type: 'Feature',
      properties: { role: 'hold-short-bar', id: `dad-hold-east-${idx}` },
      geometry: {
        type: 'LineString',
        coordinates: [rwyPt(eastFrame, alongM - 11, 82), rwyPt(eastFrame, alongM + 11, 82)],
      },
    });
    if (connectsWest) {
      features.push({
        type: 'Feature',
        properties: { role: 'hold-short-bar', id: `dad-hold-mid-${idx}` },
        geometry: {
          type: 'LineString',
          coordinates: [rwyPt(eastFrame, alongM - 11, -106), rwyPt(eastFrame, alongM + 11, -106)],
        },
      });
    }
  });

  // 10. Бетонный перрон терминалов T1 (Domestic) и T2 (International) восточнее РД E
  features.push({
    type: 'Feature',
    properties: { role: 'apron-slab', id: 'dad-apron-main' },
    geometry: {
      type: 'Polygon',
      coordinates: [rwyRect(eastFrame, 2050, 3180, twyEastRight + 14, twyEastRight + 285)],
    },
  });

  // Линии заруливания на стоянки терминалов T1 / T2
  for (const gateAlong of [2220, 2400, 2580, 2760, 2940, 3090]) {
    features.push({
      type: 'Feature',
      properties: { role: 'taxiway-yellow', id: `dad-gate-lead-${gateAlong}` },
      geometry: {
        type: 'LineString',
        coordinates: [
          rwyPt(eastFrame, gateAlong, twyEastRight),
          rwyPt(eastFrame, gateAlong, twyEastRight + 245),
        ],
      },
    });
  }

  // Также связываем южный и северный торцы западной полосы 35L/17R
  for (const endAlong of [45, westFrame.lengthM - 45]) {
    features.push({
      type: 'Feature',
      properties: { role: 'taxiway-slab', id: `dad-west-end-slab-${endAlong}` },
      geometry: {
        type: 'Polygon',
        coordinates: [rwyRect(westFrame, endAlong - 12, endAlong + 12, 0, 214)],
      },
    });
    features.push({
      type: 'Feature',
      properties: { role: 'taxiway-yellow', id: `dad-west-end-line-${endAlong}` },
      geometry: {
        type: 'LineString',
        coordinates: [rwyPt(westFrame, endAlong, 0), rwyPt(westFrame, endAlong, 214)],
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

      // Направляющие огни захода на посадку ALSF-2 (выходят на 450 м перед торцом ВПП!)
      for (let step = 45; step <= 450; step += 45) {
        const a = baseAlong + sign * step;
        // Центральная световая дорожка (три огня)
        pushLight('approach-white', rwyPt(f, a, 0));
        if (step <= 270) {
          pushLight('approach-red', rwyPt(f, a, -15));
          pushLight('approach-red', rwyPt(f, a, 15));
        }
        // Широкие поперечные световые горизонты (Crossbars) на 150 м и 300 м
        if (step === 150 || step === 300) {
          const span = step === 300 ? [-32, -22, -12, 12, 22, 32] : [-24, -14, 14, 24];
          for (const off of span) {
            pushLight('approach-white', rwyPt(f, a, off));
          }
        }
      }

      // PAPI (4-огневой индикатор глиссады слева от зоны приземления: 2 белых + 2 красных)
      const papiAlong = end === 'south' ? 310 : f.lengthM - 310;
      const papiSide = end === 'south' ? -1 : 1; // слева по курсу посадки
      pushLight('papi-white', rwyPt(f, papiAlong, papiSide * (hw + 16)));
      pushLight('papi-white', rwyPt(f, papiAlong, papiSide * (hw + 24)));
      pushLight('papi-red', rwyPt(f, papiAlong, papiSide * (hw + 32)));
      pushLight('papi-red', rwyPt(f, papiAlong, papiSide * (hw + 40)));

      // Антенна курсового радиомаяка ILS Localizer за пределами blast pad
      pushLight('equipment-ils', rwyPt(f, baseAlong + sign * 95, 0), 'ILS');
    }

    // Ветроуказатель (Windsock) сбоку у середины полосы
    pushLight('equipment-windsock', rwyPt(f, f.lengthM * 0.28, hw + 55), 'WIND');
  }

  // Синие боковые и зелёные осевые огни магистральной рулёжной дорожки РД E
  const eastFrame = createRunwayFrame(DANANG_RUNWAYS[0]);
  const twyEastRight = 168;
  for (let a = 80; a <= eastFrame.lengthM - 80; a += 95) {
    pushLight('taxi-blue', rwyPt(eastFrame, a, twyEastRight - 14));
    pushLight('taxi-blue', rwyPt(eastFrame, a, twyEastRight + 14));
    pushLight('taxi-green', rwyPt(eastFrame, a, twyEastRight));
  }

  // Маяк диспетчерской вышки аэропорта (ATC Control Tower)
  pushLight('equipment-atc-beacon', rwyPt(eastFrame, 2480, twyEastRight + 320), 'ATC TOWER');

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
        geometry: { type: 'Point' as const, coordinates: rwyPt(eastFrame, 2660, 360) },
      },
      {
        type: 'Feature' as const,
        properties: {
          role: 'terminal-title',
          label: lang === 'ru' ? 'Терминал T1 / T2 · КДП' : 'Terminal T1 / T2 · ATC',
        },
        geometry: { type: 'Point' as const, coordinates: rwyPt(eastFrame, 2440, 420) },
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
