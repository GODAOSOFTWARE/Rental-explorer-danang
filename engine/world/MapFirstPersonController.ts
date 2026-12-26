/**
 * @module engine/world/MapFirstPersonController
 * @layer Game & World Engine (First-Person Walk 1.7m + Free Fly on Live MapLibre 3D World)
 * @responsibility
 * Управляет режимами камеры `Orbit | Walk (1.7 м) | Fly` непосредственно внутри
 * единой 3D-карты Дананга (MapLibre GL JS 6.x `calculateCameraOptionsFromTo`) без
 * отдельной сцены-коробки:
 * - Стартовая точка по умолчанию: южный порог ВПП 35R аэропорта DAD с обзором полосы,
 *   терминалов T1/T2, огней ALSF-2/PAPI и 12 биомов Дананга;
 * - Walk (1.7 м): WASD / стрелки / тач-стик + drag-to-look / Pointer Lock, привязка к
 *   поверхности полосы/2.5D-плиты (невозможно провалиться под карту) и базовое скольжение
 *   по стенам 3D-зданий OSM;
 * - Fly: свободный 3D-полёт по всему Данангу (WASD + Space/E вверх, C/Q вниз, Shift ускорение)
 *   с мгновенным возвратом в Walk прямо под текущей точкой.
 */
import * as maplibregl from 'maplibre-gl';
import type { FeatureCollection } from 'geojson';
import { HERO_COORDS } from '@engine/world/danangDistricts';

export type MapCameraMode = 'orbit' | 'walk' | 'fly';

export interface MapPlayerPose {
  lng: number;
  lat: number;
  altitudeM: number;
  /** Азимут взгляда в градусах (0 = Север, 90 = Восток, -8 = ось ВПП 35R) */
  yawDeg: number;
  /** Наклон камеры от надира в градусах (MapLibre pitch: 15° сверху .. 84.5° к горизонту) */
  pitchDeg: number;
  speedMps: number;
  isGrounded: boolean;
  colliding: boolean;
}

/**
 * Точка спавна по умолчанию: осевая ВПП 35R международного аэропорта Дананга (DAD),
 * взгляд вдоль 3500-метровой полосы на север (курс 352° / -8°) на терминал T1/T2, огни и центр города.
 */
export const DAD_RUNWAY_SPAWN: Readonly<MapPlayerPose> = {
  lng: 108.20224,
  lat: 16.03135,
  altitudeM: 1.7,
  yawDeg: -8,
  pitchDeg: 82.5,
  speedMps: 0,
  isGrounded: true,
  colliding: false,
};

/** Обзорная орбитальная камера над полосой DAD при входе на карту. */
export const DAD_ORBIT_START = {
  center: [108.20105, 16.0388] as [number, number],
  zoom: 15.1,
  pitch: 62,
  bearing: -8,
};

const METERS_PER_DEG_LAT = 111_132;
const METERS_PER_DEG_LNG = 111_320 * Math.cos((HERO_COORDS[1] * Math.PI) / 180);

const WORLD_BOUNDS = {
  minLng: 108.116,
  maxLng: 108.304,
  minLat: 15.966,
  maxLat: 16.134,
};

export const WALK_EYE_HEIGHT_M = 1.7;
const MIN_FLY_ALTITUDE_M = 4.2;
const MAX_FLY_ALTITUDE_M = 2400;
const MAX_MAP_PITCH_DEG = 84.6;
const MIN_WALK_PITCH_DEG = 46;
const MIN_FLY_PITCH_DEG = 12;

export function clampWorldLngLat(lng: number, lat: number): [number, number] {
  return [
    Math.min(WORLD_BOUNDS.maxLng, Math.max(WORLD_BOUNDS.minLng, lng)),
    Math.min(WORLD_BOUNDS.maxLat, Math.max(WORLD_BOUNDS.minLat, lat)),
  ];
}

export function normalizeDeg(deg: number): number {
  let d = deg % 360;
  if (d > 180) d -= 360;
  if (d < -180) d += 360;
  return d;
}

/**
 * Возвращает базовую высоту поверхности под точкой `(lng, lat)` в метрах.
 * Удерживает игрока строго на плоскости ВПП/улиц и не даёт проваливаться под 2.5D-плиту.
 */
export function sampleSurfaceElevationM(_lng: number, _lat: number): number {
  return 0;
}

/**
 * Базовая коллизия с 3D-зданиями OSM на карте (для режима Walk):
 * проверяет, попадает ли целевая точка шага в контур отрендеренного здания выше 2.5 м.
 */
export function isBlockedByBuilding(
  map: maplibregl.Map,
  lng: number,
  lat: number,
): boolean {
  if (!map.getLayer('osm-3d-buildings')) return false;
  try {
    const pt = map.project([lng, lat]);
    const canvas = map.getCanvas();
    const w = canvas.clientWidth || canvas.width;
    const h = canvas.clientHeight || canvas.height;
    if (pt.x < 4 || pt.y < 4 || pt.x > w - 4 || pt.y > h - 4) {
      return false;
    }
    const pad = 6;
    const hits = map.queryRenderedFeatures(
      [
        [pt.x - pad, pt.y - pad],
        [pt.x + pad, pt.y + pad],
      ],
      { layers: ['osm-3d-buildings'] },
    );
    return hits.some((f) => {
      const hVal = Number(f.properties?.render_height ?? 10);
      return Number.isFinite(hVal) && hVal > 2.5;
    });
  } catch {
    return false;
  }
}

export interface StepInputState {
  forward: number; // -1..+1
  right: number; // -1..+1
  vertical: number; // -1..+1 (Fly only)
  yawDeltaKeys: number; // -1..+1 (Q/E in Walk)
  sprint: boolean;
}

/**
 * Интегрирует один кадр движения игрока в Walk (1.7 м) или Fly и применяет камеру к MapLibre.
 */
export function stepFirstPersonPose(
  map: maplibregl.Map,
  mode: Exclude<MapCameraMode, 'orbit'>,
  pose: MapPlayerPose,
  input: StepInputState,
  dtSec: number,
  bobPhaseSec: number,
): MapPlayerPose {
  const dt = Math.min(0.06, Math.max(0.001, dtSec));
  let yawDeg = normalizeDeg(pose.yawDeg + input.yawDeltaKeys * 82 * dt);
  const yawRad = (yawDeg * Math.PI) / 180;

  const baseSpeed = mode === 'walk' ? (input.sprint ? 16 : 6.8) : (input.sprint ? 165 : 52);

  // Forward vector on ground plane (0° = North, +90° = East)
  const fwdEast = Math.sin(yawRad);
  const fwdNorth = Math.cos(yawRad);
  const rightEast = Math.cos(yawRad);
  const rightNorth = -Math.sin(yawRad);

  const rawEast = fwdEast * input.forward + rightEast * input.right;
  const rawNorth = fwdNorth * input.forward + rightNorth * input.right;
  const planarMag = Math.hypot(rawEast, rawNorth);
  const normEast = planarMag > 1 ? rawEast / planarMag : rawEast;
  const normNorth = planarMag > 1 ? rawNorth / planarMag : rawNorth;

  const dEastM = normEast * baseSpeed * dt;
  const dNorthM = normNorth * baseSpeed * dt;

  const dLng = dEastM / METERS_PER_DEG_LNG;
  const dLat = dNorthM / METERS_PER_DEG_LAT;

  let nextLng = pose.lng;
  let nextLat = pose.lat;
  let colliding = false;

  if (mode === 'walk' && (Math.abs(dLng) > 1e-10 || Math.abs(dLat) > 1e-10)) {
    const [candLng, candLat] = clampWorldLngLat(pose.lng + dLng, pose.lat + dLat);
    if (!isBlockedByBuilding(map, candLng, candLat)) {
      nextLng = candLng;
      nextLat = candLat;
    } else {
      colliding = true;
      // Slide along X or Y axis cleanly
      const [slideLng] = clampWorldLngLat(pose.lng + dLng, pose.lat);
      const [, slideLat] = clampWorldLngLat(pose.lng, pose.lat + dLat);
      if (!isBlockedByBuilding(map, slideLng, pose.lat)) {
        nextLng = slideLng;
      } else if (!isBlockedByBuilding(map, pose.lng, slideLat)) {
        nextLat = slideLat;
      }
    }
  } else {
    const [candLng, candLat] = clampWorldLngLat(pose.lng + dLng, pose.lat + dLat);
    nextLng = candLng;
    nextLat = candLat;
  }

  const surfaceM = sampleSurfaceElevationM(nextLng, nextLat);
  let nextAlt = pose.altitudeM;

  if (mode === 'walk') {
    nextAlt = surfaceM + WALK_EYE_HEIGHT_M;
  } else {
    const climbSpeed = input.sprint ? 92 : 38;
    nextAlt = Math.min(
      MAX_FLY_ALTITUDE_M,
      Math.max(surfaceM + MIN_FLY_ALTITUDE_M, pose.altitudeM + input.vertical * climbSpeed * dt),
    );
  }

  const minPitch = mode === 'walk' ? MIN_WALK_PITCH_DEG : MIN_FLY_PITCH_DEG;
  const pitchDeg = Math.min(MAX_MAP_PITCH_DEG, Math.max(minPitch, pose.pitchDeg));
  const moveSpeedMps =
    planarMag > 0.02 || Math.abs(input.vertical) > 0.02
      ? Math.round(Math.hypot(dEastM, dNorthM) / dt)
      : 0;

  const updated: MapPlayerPose = {
    lng: nextLng,
    lat: nextLat,
    altitudeM: nextAlt,
    yawDeg,
    pitchDeg,
    speedMps: moveSpeedMps,
    isGrounded: mode === 'walk',
    colliding,
  };

  applyPoseToMapCamera(map, mode, updated, bobPhaseSec);
  return updated;
}

/**
 * Применяет точную позицию глаз `(lng, lat, altitudeM)` и направление взгляда `(yawDeg, pitchDeg)`
 * к камере MapLibre GL JS 6.x через `calculateCameraOptionsFromTo`.
 */
export function applyPoseToMapCamera(
  map: maplibregl.Map,
  mode: Exclude<MapCameraMode, 'orbit'>,
  pose: MapPlayerPose,
  bobPhaseSec = 0,
): void {
  const surfaceM = sampleSurfaceElevationM(pose.lng, pose.lat);
  const headBob =
    mode === 'walk' && pose.speedMps > 0.5 ? Math.sin(bobPhaseSec * 10.5) * 0.055 : 0;
  const eyeAlt = Math.max(surfaceM + (mode === 'walk' ? WALK_EYE_HEIGHT_M : MIN_FLY_ALTITUDE_M), pose.altitudeM) + headBob;

  const pitchRad = (Math.min(MAX_MAP_PITCH_DEG, Math.max(10, pose.pitchDeg)) * Math.PI) / 180;
  const yawRad = (pose.yawDeg * Math.PI) / 180;

  // Distance on ground plane corresponding to exact MapLibre pitch angle from nadir
  const heightAboveGround = Math.max(1.2, eyeAlt - surfaceM);
  const lookDistM = Math.max(3.5, Math.min(1800, heightAboveGround * Math.tan(pitchRad)));

  const targetLng = pose.lng + (Math.sin(yawRad) * lookDistM) / METERS_PER_DEG_LNG;
  const targetLat = pose.lat + (Math.cos(yawRad) * lookDistM) / METERS_PER_DEG_LAT;

  try {
    const camOpts = map.calculateCameraOptionsFromTo(
      new maplibregl.LngLat(pose.lng, pose.lat),
      eyeAlt,
      new maplibregl.LngLat(targetLng, targetLat),
      surfaceM,
    );
    map.jumpTo({
      center: camOpts.center,
      zoom: camOpts.zoom,
      bearing: pose.yawDeg,
      pitch: Math.min(MAX_MAP_PITCH_DEG, Math.max(10, pose.pitchDeg)),
    });
  } catch {
    // Fallback if style is mid-transition
    map.jumpTo({
      center: [targetLng, targetLat],
      bearing: pose.yawDeg,
      pitch: Math.min(MAX_MAP_PITCH_DEG, Math.max(10, pose.pitchDeg)),
      zoom: mode === 'walk' ? 19.6 : 16.5,
    });
  }
}

/**
 * Генерирует GeoJSON-маркер игрока (точка + конус направления взгляда), чтобы в режимах
 * Orbit и Fly видеть точное положение персонажа на ВПП DAD или в любом районе Дананга.
 */
export function buildPlayerAvatarGeoJson(pose: MapPlayerPose): FeatureCollection {
  const yawRad = (pose.yawDeg * Math.PI) / 180;
  const coneLenM = 28;
  const coneHalfSpreadRad = (22 * Math.PI) / 180;

  const leftLng = pose.lng + (Math.sin(yawRad - coneHalfSpreadRad) * coneLenM) / METERS_PER_DEG_LNG;
  const leftLat = pose.lat + (Math.cos(yawRad - coneHalfSpreadRad) * coneLenM) / METERS_PER_DEG_LAT;
  const rightLng = pose.lng + (Math.sin(yawRad + coneHalfSpreadRad) * coneLenM) / METERS_PER_DEG_LNG;
  const rightLat = pose.lat + (Math.cos(yawRad + coneHalfSpreadRad) * coneLenM) / METERS_PER_DEG_LAT;

  return {
    type: 'FeatureCollection',
    features: [
      {
        type: 'Feature',
        properties: { kind: 'cone' },
        geometry: {
          type: 'Polygon',
          coordinates: [
            [
              [pose.lng, pose.lat],
              [leftLng, leftLat],
              [rightLng, rightLat],
              [pose.lng, pose.lat],
            ],
          ],
        },
      },
      {
        type: 'Feature',
        properties: { kind: 'dot', alt: Math.round(pose.altitudeM) },
        geometry: {
          type: 'Point',
          coordinates: [pose.lng, pose.lat],
        },
      },
    ],
  };
}
