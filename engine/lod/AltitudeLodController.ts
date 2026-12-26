/**
 * Модуль AltitudeLodController — контроллер высоты подлёта камеры (Altitude Fly-In LOD) для 3D-карты Дананга.
 *
 * Как работает:
 * - На орбитальном зуме (`zoom <= 11.2`) районы Дананга плотно закрашены в цвета своих бейджей (`~86%`).
 * - При приближении камеры (`zoom 11.2 -> 15.8`) прозрачность заливки районов плавно падает до `4%`,
 *   одновременно проявляя 12 текстурных GTA-биомов (дороги, ВПП DAD, парки, пляжи, река Хан, здания).
 * - Не зависит от Vue/React: возвращает чистые MapLibre GL `ExpressionSpecification` и телеметрию для HUD.
 */

import type { ExpressionSpecification } from 'maplibre-gl';
import type { AltitudeLodProfile, AltitudePhase, AltitudeTelemetry } from '@engine/types/world';

// Эталонный профиль порогов зума и кривой прозрачности (синхронизируется с GET /api/v1/engine/config).
export const DEFAULT_ALTITUDE_LOD: AltitudeLodProfile = {
  farZoom: 11.2,
  midZoom: 12.8,
  nearZoom: 14.3,
  groundZoom: 15.8,
  zoneFarOpacity: 0.86,
  zoneMidOpacity: 0.52,
  zoneNearOpacity: 0.18,
  zoneGroundOpacity: 0.04,
  selectedFarOpacity: 0.92,
  selectedGroundOpacity: 0.11,
  biomeFadeStartZoom: 12.2,
  biomeFadeEndZoom: 14.8,
};

/**
 * Ограничивает числовое значение диапазоном `[0, 1]`.
 *
 * @param {number} v исходное значение прозрачности или коэффициента интерполяции
 * @returns {number} нормализованное число в пределах `0..1`
 */
function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

/**
 * Строит MapLibre-выражение `fill-color` для полигонов 7 округов Дананга.
 *
 * Как работает: возвращает `case`-выражение — активный район `activeDistrictId` окрашивается в тёмный акцент
 * `selectedDarkHex`, остальные районы берут свой `accentHex` из свойств GeoJSON (fallback `#3B82F6`).
 * Роль: визуальное выделение выбранного округа на 3D-карте.
 * Связи: вызывается из `frontend/modules/map/SatelliteDistrictMap.vue`.
 *
 * @param {string} activeDistrictId идентификатор выбранного округа Дананга
 * @param {string} [selectedDarkHex='#0F172A'] HEX-цвет заливки выбранного района
 * @returns {ExpressionSpecification} выражение MapLibre GL для свойства `fill-color`
 */
export function buildDistrictFillColorExpr(
  activeDistrictId: string,
  selectedDarkHex = '#0F172A',
): ExpressionSpecification {
  return [
    'case',
    ['==', ['get', 'id'], activeDistrictId],
    selectedDarkHex,
    ['coalesce', ['get', 'accentHex'], '#3B82F6'],
  ];
}

/**
 * Строит MapLibre-выражение `fill-opacity` для районов с кривой Altitude Fly-In LOD.
 *
 * Как работает: масштабирует контрольные точки `far/mid/near/ground` профиля `lod` через слайдер `zoneIntensity`
 * (`0.05..0.55`, дефолт `0.35`), учитывает активный и наведённый район, и формирует линейную интерполяцию по `['zoom']`.
 * Роль: плавное раскрытие текстурных биомов при снижении камеры от орбиты к улицам.
 * Связи: вызывается из `SatelliteDistrictMap.vue` и покрывается тестом в `tests/engine.test.ts`.
 *
 * @param {{ activeDistrictId: string; hoveredDistrictId: string | null; isSpecificUrban: boolean; zoneIntensity: number; lod?: AltitudeLodProfile }} params параметры состояния карты и профиль LOD
 * @returns {ExpressionSpecification} выражение MapLibre GL для свойства `fill-opacity`
 */
export function buildDistrictFillOpacityExpr(params: {
  activeDistrictId: string;
  hoveredDistrictId: string | null;
  isSpecificUrban: boolean;
  zoneIntensity: number;
  lod?: AltitudeLodProfile;
}): ExpressionSpecification {
  const lod = params.lod ?? DEFAULT_ALTITUDE_LOD;
  // Нормализация слайдера интенсивности (0.35 -> 1.0; 0.05 -> 0.22; 0.55 -> 1.18).
  const scale = Math.max(0.22, Math.min(1.18, params.zoneIntensity / 0.35));

  const farBase = clamp01(lod.zoneFarOpacity * scale);
  const midBase = clamp01(lod.zoneMidOpacity * scale);
  const nearBase = clamp01(lod.zoneNearOpacity * scale);
  const groundBase = clamp01(lod.zoneGroundOpacity * scale);

  const farSelected = clamp01(lod.selectedFarOpacity * Math.min(1.08, scale));
  const midSelected = clamp01((lod.zoneMidOpacity + 0.16) * scale);
  const nearSelected = clamp01((lod.zoneNearOpacity + 0.12) * scale);
  const groundSelected = clamp01(lod.selectedGroundOpacity * scale);

  const farHover = clamp01(farBase + 0.08);
  const midHover = clamp01(midBase + 0.1);
  const nearHover = clamp01(nearBase + 0.08);
  const groundHover = clamp01(groundBase + 0.04);

  const stopExpr = (selectedVal: number, hoverVal: number, baseVal: number): ExpressionSpecification =>
    params.isSpecificUrban
      ? [
          'case',
          ['==', ['get', 'id'], params.activeDistrictId],
          selectedVal,
          ['==', ['get', 'id'], params.hoveredDistrictId ?? ''],
          hoverVal,
          baseVal,
        ]
      : [
          'case',
          ['==', ['get', 'id'], params.hoveredDistrictId ?? ''],
          hoverVal,
          baseVal,
        ];

  return [
    'interpolate',
    ['linear'],
    ['zoom'],
    lod.farZoom,
    stopExpr(farSelected, farHover, farBase),
    lod.midZoom,
    stopExpr(midSelected, midHover, midBase),
    lod.nearZoom,
    stopExpr(nearSelected, nearHover, nearBase),
    lod.groundZoom,
    stopExpr(groundSelected, groundHover, groundBase),
  ];
}

/**
 * Строит кривую высоты `fill-opacity` для фокусного квартала Hòa Xuân (178 Lê Ấm).
 *
 * Как работает: интерполирует плотность заливки квартала от `0.76` на дальнем зуме до `0.06` на уровне улицы,
 * масштабируя значения коэффициентом `zoneIntensity / 0.35`.
 * Роль: акцентная подсветка целевого жилого квартала без перекрытия 3D-зданий при приближении.
 * Связи: используется в слое квартала Hòa Xuân в `SatelliteDistrictMap.vue`.
 *
 * @param {number} zoneIntensity текущая интенсивность заливки зон (`0.05..0.55`)
 * @param {AltitudeLodProfile} [lod=DEFAULT_ALTITUDE_LOD] профиль порогов высоты
 * @returns {ExpressionSpecification} выражение MapLibre GL для `fill-opacity`
 */
export function buildHoaXuanFillOpacityExpr(
  zoneIntensity: number,
  lod: AltitudeLodProfile = DEFAULT_ALTITUDE_LOD,
): ExpressionSpecification {
  const scale = Math.max(0.25, Math.min(1.18, zoneIntensity / 0.35));
  return [
    'interpolate',
    ['linear'],
    ['zoom'],
    lod.farZoom,
    clamp01(0.76 * scale),
    lod.midZoom,
    clamp01(0.46 * scale),
    lod.nearZoom,
    clamp01(0.2 * scale),
    lod.groundZoom,
    clamp01(0.06 * scale),
  ];
}

/**
 * Строит выражение плавного проявления текстурных биомов при снижении камеры.
 *
 * Как работает: на зуме ниже `biomeFadeStartZoom + startOffset` возвращает `0.0` (убирает шум на орбите),
 * а к `biomeFadeEndZoom` плавно поднимает прозрачность до `maxOpacity`.
 * Роль: синхронизация появления текстур плитки/бетона/травы с растворением цветных зон районов.
 * Связи: вызывается в `engine/biomes/BiomeRegistry.ts` (`mountSurfaceBiomes`).
 *
 * @param {number} maxOpacity целевая непрозрачность биома на уличном масштабе (`0..1`)
 * @param {AltitudeLodProfile} [lod=DEFAULT_ALTITUDE_LOD] профиль кривой высоты
 * @param {number} [startOffset=0] смещение стартового зума проявления для отдельных слоёв
 * @returns {ExpressionSpecification} выражение MapLibre GL для `fill-opacity`
 */
export function buildBiomeRevealOpacityExpr(
  maxOpacity: number,
  lod: AltitudeLodProfile = DEFAULT_ALTITUDE_LOD,
  startOffset = 0,
): ExpressionSpecification {
  const zStart = Math.max(10.5, lod.biomeFadeStartZoom + startOffset);
  const zMid = zStart + (lod.biomeFadeEndZoom - zStart) * 0.45;
  const zEnd = Math.max(zStart + 0.6, lod.biomeFadeEndZoom);
  return [
    'interpolate',
    ['linear'],
    ['zoom'],
    zStart,
    0.0,
    zMid,
    Number((maxOpacity * 0.45).toFixed(3)),
    zEnd,
    maxOpacity,
  ];
}

/**
 * Вычисляет текущую телеметрию высоты для HUD карты (фаза подлёта, % плотности зон, % проявления биомов).
 *
 * Как работает: кусочно-линейно интерполирует `zoneOpacity` по 4 сегментам профиля `lod`,
 * вычисляет прогресс `biomeT` и определяет дискретную фазу `'orbit' | 'descent' | 'street'`.
 * Роль: детерминированный расчёт состояния камеры без обращения к DOM/MapLibre.
 * Связи: используется в `SatelliteDistrictMap.vue` и проверяется в `tests/engine.test.ts`.
 *
 * @param {number} zoom текущий зум камеры MapLibre GL
 * @param {AltitudeLodProfile} [lod=DEFAULT_ALTITUDE_LOD] профиль порогов высоты
 * @returns {AltitudeTelemetry} объект `{ zoom, phase, zoneDensityPct, biomeRevealPct }`
 */
export function computeAltitudeTelemetry(
  zoom: number,
  lod: AltitudeLodProfile = DEFAULT_ALTITUDE_LOD,
): AltitudeTelemetry {
  let zoneOpacity = lod.zoneFarOpacity;
  if (zoom <= lod.farZoom) {
    zoneOpacity = lod.zoneFarOpacity;
  } else if (zoom <= lod.midZoom) {
    const t = (zoom - lod.farZoom) / (lod.midZoom - lod.farZoom);
    zoneOpacity = lod.zoneFarOpacity + (lod.zoneMidOpacity - lod.zoneFarOpacity) * t;
  } else if (zoom <= lod.nearZoom) {
    const t = (zoom - lod.midZoom) / (lod.nearZoom - lod.midZoom);
    zoneOpacity = lod.zoneMidOpacity + (lod.zoneNearOpacity - lod.zoneMidOpacity) * t;
  } else if (zoom <= lod.groundZoom) {
    const t = (zoom - lod.nearZoom) / (lod.groundZoom - lod.nearZoom);
    zoneOpacity = lod.zoneNearOpacity + (lod.zoneGroundOpacity - lod.zoneNearOpacity) * t;
  } else {
    zoneOpacity = lod.zoneGroundOpacity;
  }

  const biomeT = clamp01((zoom - lod.biomeFadeStartZoom) / (lod.biomeFadeEndZoom - lod.biomeFadeStartZoom));
  const phase: AltitudePhase =
    zoom < lod.midZoom ? 'orbit' : zoom < lod.nearZoom + 0.5 ? 'descent' : 'street';

  return {
    zoom: Number(zoom.toFixed(1)),
    phase,
    zoneDensityPct: Math.round(clamp01(zoneOpacity) * 100),
    biomeRevealPct: Math.round(biomeT * 100),
  };
}
