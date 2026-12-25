/**
 * @module engine/lod/AltitudeLodController
 * @layer Game & World Engine (Altitude Fly-In LOD)
 * @responsibility Управляет плавной имитацией подлёта к карте:
 * - На дальнем масштабе (zoom <= 11.4) все районы Дананга плотно закрашены в цвета своих бейджей (`~86%`).
 * - По мере приближения камеры (zoom 11.4 -> 15.8) прозрачность зон плавно растёт,
 *   а текстурные биомы (асфальт, бетон, лес, вода, парки, здания) плавно проявляются из-под вуали.
 */

import type { ExpressionSpecification } from 'maplibre-gl';
import type { AltitudeLodProfile, AltitudePhase, AltitudeTelemetry } from '@/src/engine/types/world';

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

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

/**
 * Выражение `fill-color` для полигонов районов:
 * выбранный район окрашивается в акцентный тёмный (`#0F172A`),
 * а все остальные районы сохраняют точный цвет своего бейджа (`accentHex`).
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
 * Выражение `fill-opacity` для районов с плавной кривой высоты (Altitude Fly-In LOD).
 * На отдалении все районы плотно закрашены, при приближении прозрачность плавно растёт,
 * открывая детальные биомы дорог, бетона, леса, воды и домов.
 *
 * `zoneIntensity` (0.05..0.55 с дефолтом ~0.35) масштабирует плотность кривой.
 */
export function buildDistrictFillOpacityExpr(params: {
  activeDistrictId: string;
  hoveredDistrictId: string | null;
  isSpecificUrban: boolean;
  zoneIntensity: number;
  lod?: AltitudeLodProfile;
}): ExpressionSpecification {
  const lod = params.lod ?? DEFAULT_ALTITUDE_LOD;
  // Normalize slider (default 0.35 -> multiplier 1.0; min 0.05 -> 0.25; max 0.55 -> 1.18)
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
 * Кривая высоты для выделенного квартала Hòa Xuân (178 Lê Ấm):
 * отчётливый тёмный акцент на среднем масштабе и мягкая прозрачность при подлёте к улицам.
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
 * Выражение плавного проявления биомов при снижении (zoom `biomeFadeStartZoom` -> `biomeFadeEndZoom`).
 * На орбитальном виде города биомы не создают визуальный шум под плотной заливкой районов,
 * а при приближении мягко проявляются до `maxOpacity`.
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
 * Вычисляет текущую телеметрию высоты для HUD (фаза подлёта, % плотности зон, % проявления биомов).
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
