import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ChevronDown,
  ChevronUp,
  Compass,
  Moon,
  Pause,
  Play,
  Sun,
  Sunrise,
  Sunset,
  Zap,
} from 'lucide-react';
import {
  buildLeAm198FacadeShell,
  buildLeAmStreetEnvironment,
  createStreetTexturePack,
  tagSubtree,
  type BiomeCategory,
  type HouseAtomicPart,
} from '@/src/shared/lib/three/leAm198Street';
import { createBareHumanoid } from '@/src/shared/lib/three/humanoidModel';
import { buildHouseThemeDecorations } from '@/src/shared/lib/three/houseThemes';
import {
  DEFAULT_THEME_EFFECTS,
  THEME_MAP,
  type AppThemeId,
  type ThemeEffectsState,
} from '@/src/app/providers/ThemeProvider';
import {
  applyMapsOverrideToSlot,
  disposeObject3DSubtree,
  loadAssetPackForSlot,
  type AssetPackManifest,
  type AssetSlotId,
} from '@/src/shared/lib/three/assetPackRegistry';
import {
  computeTimeOfDay,
  createDynamicSkyDome,
  createEmptySnapshot,
  formatHourClock,
  getPhaseFromHour,
  TIME_PRESET_HOURS,
  type TimePresetId,
} from '@/src/shared/lib/three/timeOfDay';
import { detectSoftwareWebGL } from '@/src/shared/lib/three/softwareGl';
import { SafeImage } from '@/src/shared/ui/SafeImage';
import { MEDIA_ASSETS } from '@/src/shared/config/media';
import { useI18n } from '@/src/shared/lib/i18n';

export type HeroViewMode = 'first' | 'fly';
export type HeroMaterialMode = 'model' | 'photo';
export type DprSetting = 'auto' | 1 | 1.5 | 2;
export type InputDeviceMode = 'auto' | 'mouse' | 'trackpad' | 'touch';
export type DetectedInputDevice = 'mouse' | 'trackpad' | 'touch';
export type ShadowQuality = 'off' | 'low' | 'medium' | 'high' | 'ultra';
export type ToneMappingMode = 'aces' | 'agx' | 'reinhard' | 'linear';
export type FpsLimitOption = 0 | 30 | 60 | 120;
export type CrouchMode = 'toggle' | 'hold';

export interface StreetGraphicsSettings {
  resolutionScale: number; // 0.5 .. 1.5
  fov: number; // 55 .. 95 degrees
  shadowQuality: ShadowQuality;
  toneMapping: ToneMappingMode;
  exposure: number; // 0.70 .. 1.45
  drawDistance: number; // 140 .. 450 meters
  fpsLimit: FpsLimitOption;
  dynamicSprintFov: boolean;
  frustumCulling: boolean;
  physicsHz: 60 | 120;
  showPerfHud: boolean;
}

export const DEFAULT_STREET_GRAPHICS: StreetGraphicsSettings = {
  resolutionScale: 1.0,
  fov: 60,
  shadowQuality: 'high',
  toneMapping: 'aces',
  exposure: 1.02,
  drawDistance: 280,
  fpsLimit: 0,
  dynamicSprintFov: true,
  frustumCulling: true,
  physicsHz: 60,
  showPerfHud: false,
};

export interface StreetControlsSettings {
  crouchMode: CrouchMode;
  headBob: boolean;
  jumpHeight: number; // 0.8 .. 1.8 meters
}

export const DEFAULT_STREET_CONTROLS: StreetControlsSettings = {
  crouchMode: 'toggle',
  headBob: true,
  jumpHeight: 1.15,
};

export interface StreetPerfStats {
  fps: number;
  frameMs: number;
  drawCalls: number;
  triangles: number;
  effectiveDpr: number;
  renderWidth: number;
  renderHeight: number;
  rendererName: string;
  isGrounded: boolean;
  isCrouching: boolean;
  isSprinting: boolean;
}

export interface BiomeLayersState {
  grid: boolean;
  roads: boolean;
  sidewalks: boolean;
  buildings: boolean;
  plants: boolean;
  vehicles: boolean;
  lighting: boolean;
}

export const DEFAULT_BIOME_LAYERS: BiomeLayersState = {
  grid: true,
  roads: true,
  sidewalks: true,
  buildings: true,
  plants: true,
  vehicles: true,
  lighting: true,
};

export interface HouseAtomicLayersState {
  doors: boolean;
  windows: boolean;
  floors: boolean;
  roofs: boolean;
  garage: boolean;
  signage: boolean;
}

export const DEFAULT_HOUSE_ATOMIC_LAYERS: HouseAtomicLayersState = {
  doors: true,
  windows: true,
  floors: true,
  roofs: true,
  garage: true,
  signage: true,
};

export interface SlotPackStatus {
  state: 'clay' | 'loading' | 'loaded' | 'fallback';
  packName?: string;
  message?: string;
}

interface Hero3DStageProps {
  viewMode: HeroViewMode;
  materialMode: HeroMaterialMode;
  showEdges: boolean;
  showGrid: boolean;
  moveSpeed: 1 | 2;
  timeHour: number;
  autoTime: boolean;
  appTheme?: AppThemeId;
  themeEffects?: ThemeEffectsState;
  biomeLayers?: BiomeLayersState;
  houseAtomicLayers?: HouseAtomicLayersState;
  dprSetting?: DprSetting;
  graphicsSettings?: StreetGraphicsSettings;
  controlsSettings?: StreetControlsSettings;
  controlsDisabled?: boolean;
  hudVisible?: boolean;
  autoFullscreenOnFirstClick?: boolean;
  cameraSensitivity?: number;
  inputDeviceMode?: InputDeviceMode;
  invertLookY?: boolean;
  onDetectedInputDevice?: (device: DetectedInputDevice) => void;
  onPerfStats?: (stats: StreetPerfStats) => void;
  activePacks?: Partial<Record<AssetSlotId, AssetPackManifest>>;
  onPackStatusChange?: (slot: AssetSlotId, status: SlotPackStatus) => void;
  onTimeHourChange?: (hour: number) => void;
  onToggleAutoTime?: () => void;
  resetTrigger?: number;
}

const VIEW_SPAWNS: Record<
  HeroViewMode,
  { pos: [number, number, number]; target: [number, number, number] }
> = {
  first: { pos: [-0.8, 1.81, 16.6], target: [0.4, 3.3, 4.4] },
  fly: { pos: [-14.0, 11.5, 26.5], target: [3.2, 3.8, 5.2] },
};

/**
 * Closed walkable location contour polygon in world (X, Z) meters along Đường Lê Ấm.
 * Both the masked GLSL world grid AND the character boundary clamp are bound strictly to this contour.
 */
const LOCATION_CONTOUR_POLYGON: Array<[number, number]> = [
  [-44.5, 5.35],
  [-16.8, 5.35],
  [-16.8, 5.05],
  [-6.6, 5.05],
  [-6.6, 5.3],
  [6.6, 5.3],
  [6.6, 5.35],
  [57.5, 5.35],
  [57.5, 21.1],
  [8.5, 21.1],
  [6.0, 21.25],
  [-6.0, 21.25],
  [-8.5, 21.1],
  [-44.5, 21.1],
];

function isPointInPolygon(x: number, z: number, poly: Array<[number, number]>): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0];
    const zi = poly[i][1];
    const xj = poly[j][0];
    const zj = poly[j][1];
    const intersect =
      zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi + 1e-12) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function clampPointToContourPolygon(
  pos: THREE.Vector3,
  poly: Array<[number, number]>,
  inset = 0.28,
): void {
  if (isPointInPolygon(pos.x, pos.z, poly)) return;

  let bestX = pos.x;
  let bestZ = pos.z;
  let bestDistSq = Infinity;
  let bestNx = 0;
  let bestNz = 0;

  for (let i = 0; i < poly.length; i++) {
    const [ax, az] = poly[i];
    const [bx, bz] = poly[(i + 1) % poly.length];
    const abx = bx - ax;
    const abz = bz - az;
    const lenSq = abx * abx + abz * abz;
    if (lenSq < 1e-8) continue;
    const t = THREE.MathUtils.clamp(((pos.x - ax) * abx + (pos.z - az) * abz) / lenSq, 0, 1);
    const px = ax + abx * t;
    const pz = az + abz * t;
    const dx = pos.x - px;
    const dz = pos.z - pz;
    const dSq = dx * dx + dz * dz;
    if (dSq < bestDistSq) {
      bestDistSq = dSq;
      bestX = px;
      bestZ = pz;
      const len = Math.sqrt(lenSq);
      // Inward normal for clockwise/counter-clockwise tested dynamically below
      bestNx = -abz / len;
      bestNz = abx / len;
    }
  }

  // Push slightly inward along the chosen normal direction that lands inside polygon
  const cand1X = bestX + bestNx * inset;
  const cand1Z = bestZ + bestNz * inset;
  if (isPointInPolygon(cand1X, cand1Z, poly)) {
    pos.x = cand1X;
    pos.z = cand1Z;
  } else {
    const cand2X = bestX - bestNx * inset;
    const cand2Z = bestZ - bestNz * inset;
    if (isPointInPolygon(cand2X, cand2Z, poly)) {
      pos.x = cand2X;
      pos.z = cand2Z;
    } else {
      pos.x = bestX;
      pos.z = bestZ;
    }
  }
}

// Parked vehicle, cart & sidewalk bench collision AABBs along Đường Lê Ấm (matching leAm198Street.ts)
const OBSTACLE_BOXES: Array<[number, number, number, number]> = [
  [16.0, 21.0, 9.4, 11.9], // carBlack
  [32.0, 37.0, 9.4, 11.9], // carRedNorth
  [11.5, 16.5, 14.8, 17.3], // carCovered
  [28.3, 33.3, 14.8, 17.3], // carRedOpp
  [-11.6, -5.6, 14.7, 17.4], // kiaTruck
  [-20.5, -15.5, 14.7, 17.2], // whiteSedan
  [-28.1, -22.7, 14.6, 17.3], // greySuv
  [-34.7, -29.7, 14.7, 17.2], // blackSedanLeft
  [-25.0, -20.0, 9.5, 11.9], // silverSedanRight
  [0.2, 2.7, 19.3, 21.0], // cartRed
  [3.3, 5.8, 19.3, 21.0], // cartWood
  [0.9, 3.2, 5.6, 7.0], // stoneBenchSet
];

// Utility pole LED streetlamp coordinates matching leAm198Street.ts
const STREETLAMP_XS = [-32, -13, 11.4, 30.2, 48];

/** Exact surface height matching sidewalks, curbs, vacant lot, and asphalt road in leAm198Street.ts */
function getGroundHeightAt(x: number, z: number): number {
  if (!Number.isFinite(x) || !Number.isFinite(z)) return 0.13;
  if (z >= 9.36 && z <= 17.44) return 0.008; // asphalt road
  if ((z >= 5.0 && z < 9.36) || (z > 17.44 && z <= 21.7)) return 0.13; // raised tiled sidewalks
  if (x >= -17.45 && x <= -6.95 && z >= -5.05 && z <= 5.45) return 0.06; // vacant lot
  return 0.0; // base grid plane
}

/** Human-readable zone label for player HUD */
function getZoneLabel(x: number, z: number, lang: string): string {
  const en = lang === 'en';
  const vi = lang === 'vi';
  if (x < -34) return en ? 'Thiều Chửu Intersection' : vi ? 'Ngã ba Thiều Chửu' : 'Перекрёсток Thiều Chửu';
  if (x > 46) return en ? 'East End · Đường Lê Ấm' : vi ? 'Cuối đường Lê Ấm' : 'Восток · Đường Lê Ấm';
  if (z >= 9.36 && z <= 17.44) return en ? 'Road · Đường Lê Ấm' : vi ? 'Lòng đường Lê Ấm' : 'Дорога · Đường Lê Ấm';
  if (z < 9.36) {
    if (x >= -6.5 && x <= 6.5) return en ? 'Sidewalk · 198 Lê Ấm' : vi ? 'Vỉa hè · 198 Lê Ấm' : 'Тротуар · 198 Lê Ấm';
    if (x < -6.5) return en ? 'Sidewalk · Vacant Lot / Cafe' : vi ? 'Vỉa hè · Quán cà phê' : 'Тротуар · Пустырь / Кафе';
    return en ? 'Sidewalk · Neighbors (+X)' : vi ? 'Vỉa hè · Nhà liền kề' : 'Тротуар · Соседние дома';
  }
  if (x >= -17 && x <= -5.5) return en ? 'Opposite · Corner Building' : vi ? 'Đối diện · Tòa góc' : 'Напротив · Угловой дом';
  if (x > -5.5 && x <= 5.5) return en ? 'Opposite · Garage & Carts' : vi ? 'Đối diện · Gara & Xe đẩy' : 'Напротив · Гараж и тележки';
  return en ? 'Opposite · Brown House & Bougainvillea' : vi ? 'Đối diện · Hoa giấy' : 'Напротив · Дом и бугенвиллея';
}

// Pre-allocated math helpers to keep render loop allocation-free
const _forwardVec = new THREE.Vector3();
const _rightVec = new THREE.Vector3();
const _moveVec = new THREE.Vector3();
const _upVec = new THREE.Vector3(0, 1, 0);
const _euler = new THREE.Euler(0, 0, 0, 'YXZ');
const _camGoal = new THREE.Vector3();
const _lookGoal = new THREE.Vector3();
const _lookCurrent = new THREE.Vector3();

interface MaterialBackup {
  mesh: THREE.Mesh;
  original: THREE.Material | THREE.Material[];
  clay: THREE.Material | THREE.Material[];
  edgeLine?: THREE.LineSegments;
  slotId?: AssetSlotId;
}

/** Anti-aliased procedural GLSL grid material (1m minor + 5m major + axis highlights + radial fade) */
function createBlenderGridMaterial(opacityScale = 1.0, fadeEnd = 120.0): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
    uniforms: {
      uMinorColor: { value: new THREE.Color('#64748B') },
      uMajorColor: { value: new THREE.Color('#334155') },
      uAxisXColor: { value: new THREE.Color('#C2414B') },
      uAxisZColor: { value: new THREE.Color('#2B6CB0') },
      uOpacity: { value: opacityScale },
      uFadeEnd: { value: fadeEnd },
      uCenter: { value: new THREE.Vector2(0, 10) },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uMinorColor;
      uniform vec3 uMajorColor;
      uniform vec3 uAxisXColor;
      uniform vec3 uAxisZColor;
      uniform float uOpacity;
      uniform float uFadeEnd;
      uniform vec2 uCenter;
      varying vec3 vWorldPos;

      float gridLine(vec2 coord, float spacing, float width) {
        vec2 p = coord / spacing;
        vec2 g = abs(fract(p - 0.5) - 0.5) / max(fwidth(p), vec2(0.0001));
        float line = min(g.x, g.y);
        return 1.0 - min(line / width, 1.0);
      }

      void main() {
        vec2 xz = vWorldPos.xz;
        float minor = gridLine(xz, 1.0, 1.1);
        float major = gridLine(xz, 5.0, 1.45);

        // Origin X (z == 0) & Z (x == 0) subtle Blender reference axes
        vec2 fw = max(fwidth(xz), vec2(0.0001));
        float axisX = 1.0 - clamp(abs(xz.y) / (fw.y * 1.9), 0.0, 1.0);
        float axisZ = 1.0 - clamp(abs(xz.x) / (fw.x * 1.9), 0.0, 1.0);

        vec3 col = mix(uMinorColor, uMajorColor, major);
        float alpha = max(minor * 0.28, major * 0.58);

        if (axisX > 0.01) {
          col = mix(col, uAxisXColor, axisX * 0.72);
          alpha = max(alpha, axisX * 0.65);
        }
        if (axisZ > 0.01) {
          col = mix(col, uAxisZColor, axisZ * 0.72);
          alpha = max(alpha, axisZ * 0.65);
        }

        float dist = length(xz - uCenter);
        float fade = 1.0 - smoothstep(uFadeEnd * 0.38, uFadeEnd, dist);
        alpha *= uOpacity * fade;

        if (alpha < 0.012) discard;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
}

function classifyClayMaterial(origMat: THREE.Material, name: string): THREE.Material {
  const matName = `${name} ${origMat.name}`.toLowerCase();
  const std = origMat as THREE.MeshStandardMaterial;
  const isTransparent = origMat.transparent || matName.includes('glass') || matName.includes('window');
  if (isTransparent && std.opacity < 0.92) {
    return new THREE.MeshPhysicalMaterial({
      color: '#AFC4D8',
      roughness: 0.08,
      metalness: 0.06,
      transparent: true,
      opacity: 0.45,
      ior: 1.52,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      envMapIntensity: 1.4,
      depthWrite: false,
    });
  }

  let baseColor = '#E6E9ED';
  let roughness = 0.86;
  let metalness = 0.0;

  if (std.color) {
    const lum = 0.2126 * std.color.r + 0.7152 * std.color.g + 0.0722 * std.color.b;
    const isGreenish = std.color.g > std.color.r * 1.1 && std.color.g > std.color.b * 1.08;
    if (isGreenish) {
      baseColor = lum < 0.28 ? '#B8C0BA' : '#C8D0CA';
      roughness = 0.94;
      metalness = 0.0;
    } else if (lum < 0.16) {
      baseColor = '#6E7681';
      roughness = 0.56;
      metalness = 0.18;
    } else if (lum < 0.34) {
      baseColor = '#9DA5AF';
      roughness = 0.72;
      metalness = 0.06;
    } else if (lum < 0.58) {
      baseColor = '#C4CBD3';
      roughness = 0.84;
    } else {
      baseColor = '#EAEDF0';
      roughness = 0.88;
    }
  }

  if (std.metalness > 0.45) {
    metalness = 0.55;
    roughness = 0.3;
    baseColor = '#B4BCC6';
  }

  return new THREE.MeshPhysicalMaterial({
    color: baseColor,
    roughness,
    metalness,
    side: origMat.side,
    envMapIntensity: metalness > 0.3 ? 1.15 : 0.65,
  });
}

function clampStreetWalker(pos: THREE.Vector3) {
  clampPointToContourPolygon(pos, LOCATION_CONTOUR_POLYGON, 0.28);

  for (const [minX, maxX, minZ, maxZ] of OBSTACLE_BOXES) {
    if (pos.x > minX && pos.x < maxX && pos.z > minZ && pos.z < maxZ) {
      const dLeft = Math.abs(pos.x - minX);
      const dRight = Math.abs(maxX - pos.x);
      const dBack = Math.abs(pos.z - minZ);
      const dFront = Math.abs(maxZ - pos.z);
      const m = Math.min(dLeft, dRight, dBack, dFront);
      if (m === dBack) pos.z = minZ;
      else if (m === dFront) pos.z = maxZ;
      else if (m === dLeft) pos.x = minX;
      else pos.x = maxX;
    }
  }

  // Re-verify strict contour containment after obstacle push-out
  clampPointToContourPolygon(pos, LOCATION_CONTOUR_POLYGON, 0.22);
}

interface PlayerHudSnapshot {
  x: number;
  z: number;
  headingDeg: number;
  stamina: number;
  hour: number;
  zone: string;
  isCrouching: boolean;
  isAirborne: boolean;
  fps: number;
  frameMs: number;
  drawCalls: number;
}

export function Hero3DStage({
  viewMode,
  materialMode,
  showEdges,
  showGrid,
  moveSpeed,
  timeHour,
  autoTime,
  appTheme = 'premium',
  themeEffects = DEFAULT_THEME_EFFECTS,
  biomeLayers = DEFAULT_BIOME_LAYERS,
  houseAtomicLayers = DEFAULT_HOUSE_ATOMIC_LAYERS,
  dprSetting = 'auto',
  graphicsSettings = DEFAULT_STREET_GRAPHICS,
  controlsSettings = DEFAULT_STREET_CONTROLS,
  controlsDisabled = false,
  hudVisible = false,
  autoFullscreenOnFirstClick = false,
  cameraSensitivity = 1.0,
  inputDeviceMode = 'auto',
  invertLookY = false,
  onDetectedInputDevice,
  onPerfStats,
  activePacks,
  onPackStatusChange,
  onTimeHourChange,
  onToggleAutoTime,
  resetTrigger = 0,
}: Hero3DStageProps) {
  const { lang } = useI18n();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [webglReady, setWebglReady] = useState(false);
  const [webglFailed, setWebglFailed] = useState(false);
  const [hud, setHud] = useState<PlayerHudSnapshot>({
    x: -1.4,
    z: 8.2,
    headingDeg: 180,
    stamina: 100,
    hour: timeHour,
    zone: getZoneLabel(-1.4, 8.2, lang),
    isCrouching: false,
    isAirborne: false,
    fps: 60,
    frameMs: 16.6,
    drawCalls: 0,
  });

  const viewModeRef = useRef<HeroViewMode>(viewMode);
  const materialModeRef = useRef<HeroMaterialMode>(materialMode);
  const showEdgesRef = useRef(showEdges);
  const showGridRef = useRef(showGrid);
  const moveSpeedRef = useRef(moveSpeed);
  const timeHourRef = useRef(timeHour);
  const autoTimeRef = useRef(autoTime);
  const appThemeRef = useRef<AppThemeId>(appTheme);
  const themeEffectsRef = useRef<ThemeEffectsState>(themeEffects);
  const biomeLayersRef = useRef<BiomeLayersState>(biomeLayers);
  const houseAtomicLayersRef = useRef<HouseAtomicLayersState>(houseAtomicLayers);
  const dprSettingRef = useRef<DprSetting>(dprSetting);
  const graphicsSettingsRef = useRef<StreetGraphicsSettings>(graphicsSettings);
  const controlsSettingsRef = useRef<StreetControlsSettings>(controlsSettings);
  const controlsDisabledRef = useRef<boolean>(controlsDisabled);
  const autoFullscreenRef = useRef<boolean>(autoFullscreenOnFirstClick);
  const cameraSensitivityRef = useRef<number>(cameraSensitivity);
  const inputDeviceModeRef = useRef<InputDeviceMode>(inputDeviceMode);
  const invertLookYRef = useRef<boolean>(invertLookY);
  const onDetectedInputDeviceRef = useRef(onDetectedInputDevice);
  const onPerfStatsRef = useRef(onPerfStats);
  const firstClickFullscreenAttemptedRef = useRef<boolean>(false);
  const langRef = useRef(lang);
  const onTimeHourChangeRef = useRef(onTimeHourChange);
  const onPackStatusChangeRef = useRef(onPackStatusChange);

  const applyVisualStateRef = useRef<(() => void) | null>(null);
  const applyDprRef = useRef<(() => void) | null>(null);
  const applyGraphicsRef = useRef<(() => void) | null>(null);
  const applyViewModeRef = useRef<((mode: HeroViewMode) => void) | null>(null);
  const syncPacksRef = useRef<((packs: Partial<Record<AssetSlotId, AssetPackManifest>>) => void) | null>(null);
  const triggerJumpRef = useRef<(() => void) | null>(null);
  const toggleCrouchRef = useRef<(() => void) | null>(null);
  const virtualKeysRef = useRef(new Set<string>());
  const inViewRef = useRef(true);

  useEffect(() => {
    appThemeRef.current = appTheme;
  }, [appTheme]);

  useEffect(() => {
    themeEffectsRef.current = themeEffects;
    applyVisualStateRef.current?.();
  }, [themeEffects]);

  useEffect(() => {
    biomeLayersRef.current = biomeLayers;
    houseAtomicLayersRef.current = houseAtomicLayers;
    applyVisualStateRef.current?.();
  }, [biomeLayers, houseAtomicLayers]);

  useEffect(() => {
    dprSettingRef.current = dprSetting;
    applyDprRef.current?.();
  }, [dprSetting]);

  useEffect(() => {
    graphicsSettingsRef.current = graphicsSettings;
    applyGraphicsRef.current?.();
  }, [graphicsSettings]);

  useEffect(() => {
    controlsSettingsRef.current = controlsSettings;
  }, [controlsSettings]);

  useEffect(() => {
    controlsDisabledRef.current = controlsDisabled;
    if (controlsDisabled && typeof document !== 'undefined' && document.pointerLockElement) {
      try {
        document.exitPointerLock?.();
      } catch {
        // ignore
      }
    }
  }, [controlsDisabled]);

  useEffect(() => {
    onPerfStatsRef.current = onPerfStats;
  }, [onPerfStats]);

  useEffect(() => {
    autoFullscreenRef.current = autoFullscreenOnFirstClick;
  }, [autoFullscreenOnFirstClick]);

  useEffect(() => {
    cameraSensitivityRef.current = cameraSensitivity;
  }, [cameraSensitivity]);

  useEffect(() => {
    inputDeviceModeRef.current = inputDeviceMode;
  }, [inputDeviceMode]);

  useEffect(() => {
    invertLookYRef.current = invertLookY;
  }, [invertLookY]);

  useEffect(() => {
    onDetectedInputDeviceRef.current = onDetectedInputDevice;
  }, [onDetectedInputDevice]);

  useEffect(() => {
    moveSpeedRef.current = moveSpeed;
  }, [moveSpeed]);

  useEffect(() => {
    langRef.current = lang;
  }, [lang]);

  useEffect(() => {
    onTimeHourChangeRef.current = onTimeHourChange;
  }, [onTimeHourChange]);

  useEffect(() => {
    onPackStatusChangeRef.current = onPackStatusChange;
  }, [onPackStatusChange]);

  useEffect(() => {
    timeHourRef.current = timeHour;
  }, [timeHour]);

  useEffect(() => {
    autoTimeRef.current = autoTime;
  }, [autoTime]);

  useEffect(() => {
    materialModeRef.current = materialMode;
    showEdgesRef.current = showEdges;
    showGridRef.current = showGrid;
    applyVisualStateRef.current?.();
  }, [materialMode, showEdges, showGrid]);

  useEffect(() => {
    viewModeRef.current = viewMode;
    applyViewModeRef.current?.(viewMode);
  }, [viewMode, resetTrigger]);

  useEffect(() => {
    if (activePacks) {
      syncPacksRef.current?.(activePacks);
    }
  }, [activePacks]);

  const setVirtualKey = (code: string, active: boolean) => {
    if (active) virtualKeysRef.current.add(code);
    else virtualKeysRef.current.delete(code);
  };

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
        alpha: false,
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    const width = container.clientWidth || 1280;
    const height = container.clientHeight || 560;
    const resolvePixelRatio = () => {
      if (isSoftwareGl) return 1;
      const d = dprSettingRef.current;
      const baseDpr = d === 'auto' ? Math.min(window.devicePixelRatio || 1, 2) : d;
      const scale = THREE.MathUtils.clamp(graphicsSettingsRef.current.resolutionScale, 0.5, 1.5);
      return THREE.MathUtils.clamp(baseDpr * scale, 0.5, 2.75);
    };
    renderer.setPixelRatio(resolvePixelRatio());
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl && graphicsSettingsRef.current.shadowQuality !== 'off';
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = graphicsSettingsRef.current.exposure;
    renderer.outputColorSpace = THREE.SRGBColorSpace;

    // Identify GPU renderer string for AAA Settings telemetry
    let rendererName = isSoftwareGl ? 'Software WebGL' : 'WebGL2 GPU';
    try {
      const gl = renderer.getContext();
      const dbg = gl.getExtension('WEBGL_debug_renderer_info');
      if (dbg) {
        const unmasked = gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL);
        if (typeof unmasked === 'string' && unmasked.trim()) {
          rendererName = unmasked.replace(/^ANGLE \((.*)\)$/, '$1').slice(0, 56);
        }
      }
    } catch {
      // ignore
    }
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.cursor = 'grab';
    renderer.domElement.style.touchAction = 'none';
    container.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglFailed(true);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);

    const scene = new THREE.Scene();
    const sceneFog = new THREE.Fog('#D5E7F5', 56, 185);
    scene.background = new THREE.Color('#D5E7F5');
    scene.fog = themeEffectsRef.current.fog ? sceneFog : null;

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnvTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = roomEnvTex;
    pmremGenerator.dispose();

    // Dynamic GLSL Sky Dome (Morning / Day / Evening / Night + Clouds + Sun/Moon + Stars)
    const skyRig = createDynamicSkyDome();
    scene.add(skyRig.mesh);

    // Dynamic Lighting Rig
    const hemiLight = new THREE.HemisphereLight('#E6F1FB', '#828B96', 1.08);
    hemiLight.position.set(0, 50, 0);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight('#FFF9EC', 2.2);
    sunLight.position.set(24, 38, 30);
    sunLight.castShadow = !isSoftwareGl;
    sunLight.shadow.mapSize.set(isSoftwareGl ? 1024 : 2048, isSoftwareGl ? 1024 : 2048);
    sunLight.shadow.camera.near = 2;
    sunLight.shadow.camera.far = 150;
    sunLight.shadow.camera.left = -56;
    sunLight.shadow.camera.right = 56;
    sunLight.shadow.camera.top = 34;
    sunLight.shadow.camera.bottom = -28;
    sunLight.shadow.bias = -0.0004;
    sunLight.shadow.normalBias = 0.025;
    scene.add(sunLight);

    const rimLight = new THREE.DirectionalLight('#C8DAEC', 0.62);
    rimLight.position.set(-28, 22, -18);
    scene.add(rimLight);

    // Night streetlamp PointLights mounted directly under the utility pole green LED lamps
    const streetPointLights: THREE.PointLight[] = [];
    for (const sx of STREETLAMP_XS) {
      const pl = new THREE.PointLight('#FFD79A', 0, 28, 1.5);
      pl.position.set(sx, 8.65, 10.9);
      scene.add(pl);
      streetPointLights.push(pl);
    }

    // Subtle warm porch light right under 198 Lê Ấm balcony soffit
    const porchLight = new THREE.PointLight('#FFE3B0', 0, 12, 1.8);
    porchLight.position.set(-1.5, 4.2, 6.2);
    scene.add(porchLight);

    // Base ground plane strictly at y = 0.0 so EVERYTHING sits flush on the grid
    const groundGeo = new THREE.PlaneGeometry(420, 420);
    groundGeo.rotateX(-Math.PI / 2);
    const groundMat = new THREE.MeshPhysicalMaterial({
      color: '#CDD3DA',
      roughness: 0.92,
      metalness: 0.0,
      envMapIntensity: 0.55,
    });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.position.y = 0.0;
    ground.receiveShadow = true;
    scene.add(ground);

    // CONTOUR-MASKED Anti-Aliased World Grid strictly clipped to LOCATION_CONTOUR_POLYGON!
    const gridGroup = new THREE.Group();
    gridGroup.name = 'contour_masked_world_grid';

    const contourShape = new THREE.Shape();
    LOCATION_CONTOUR_POLYGON.forEach(([cx, cz], idx) => {
      // Shape XY rotated by -PI/2 maps (x, -z, 0) -> (x, 0, z)
      if (idx === 0) contourShape.moveTo(cx, -cz);
      else contourShape.lineTo(cx, -cz);
    });
    contourShape.closePath();

    const baseGridGeo = new THREE.ShapeGeometry(contourShape);
    baseGridGeo.rotateX(-Math.PI / 2);
    const baseGridMat = createBlenderGridMaterial(0.88, 92.0);
    const baseGrid = new THREE.Mesh(baseGridGeo, baseGridMat);
    baseGrid.position.y = 0.005;
    baseGrid.renderOrder = 1;
    gridGroup.add(baseGrid);

    // Road-level & sidewalk-level overlays clipped to the exact same walkable contour mask
    const roadGridGeo = new THREE.ShapeGeometry(contourShape);
    roadGridGeo.rotateX(-Math.PI / 2);
    const roadGridMat = createBlenderGridMaterial(0.46, 86.0);
    const roadGrid = new THREE.Mesh(roadGridGeo, roadGridMat);
    roadGrid.position.y = 0.013;
    roadGrid.renderOrder = 2;
    gridGroup.add(roadGrid);

    const swGridGeoNear = new THREE.PlaneGeometry(102, 4.0);
    swGridGeoNear.rotateX(-Math.PI / 2);
    const swGridMat = createBlenderGridMaterial(0.38, 84.0);
    const swGridNear = new THREE.Mesh(swGridGeoNear, swGridMat);
    swGridNear.position.set(6.5, 0.134, 7.35);
    swGridNear.renderOrder = 2;
    gridGroup.add(swGridNear);

    const swGridGeoFar = new THREE.PlaneGeometry(102, 3.6);
    swGridGeoFar.rotateX(-Math.PI / 2);
    const swGridFar = new THREE.Mesh(swGridGeoFar, swGridMat);
    swGridFar.position.set(6.5, 0.134, 19.3);
    swGridFar.renderOrder = 2;
    gridGroup.add(swGridFar);

    // Crisp visible perimeter contour line tracing the exact walkable boundary mask
    const contourPts = LOCATION_CONTOUR_POLYGON.map(
      ([cx, cz]) => new THREE.Vector3(cx, 0.145, cz),
    );
    const contourLineGeo = new THREE.BufferGeometry().setFromPoints(contourPts);
    const contourLineMat = new THREE.LineBasicMaterial({
      color: '#10B981',
      transparent: true,
      opacity: 0.78,
    });
    const contourLine = new THREE.LineLoop(contourLineGeo, contourLineMat);
    contourLine.renderOrder = 4;
    gridGroup.add(contourLine);

    scene.add(gridGroup);

    // Soft contact shadow directly under 198 Lê Ấm
    const contactCanvas = document.createElement('canvas');
    contactCanvas.width = 256;
    contactCanvas.height = 256;
    const cCtx = contactCanvas.getContext('2d');
    if (cCtx) {
      const rGrad = cCtx.createRadialGradient(128, 128, 18, 128, 128, 124);
      rGrad.addColorStop(0, 'rgba(15, 23, 42, 0.34)');
      rGrad.addColorStop(1, 'rgba(15, 23, 42, 0.0)');
      cCtx.fillStyle = rGrad;
      cCtx.fillRect(0, 0, 256, 256);
    }
    const contactTex = new THREE.CanvasTexture(contactCanvas);
    const contactGeo = new THREE.PlaneGeometry(18, 18);
    contactGeo.rotateX(-Math.PI / 2);
    const contactMat = new THREE.MeshBasicMaterial({
      map: contactTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.4,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    });
    const contactShadow = new THREE.Mesh(contactGeo, contactMat);
    contactShadow.position.set(0, 0.005, 4.2);
    scene.add(contactShadow);

    // Real 3D geometry of 198 Lê Ấm + Đường Lê Ấm street
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const streetTextures = createStreetTexturePack(maxAniso);
    const facadeShell = buildLeAm198FacadeShell(streetTextures);
    const streetEnv = buildLeAmStreetEnvironment(streetTextures);

    // Cross-street intersection caps & crosswalk stripes grounded flush on y = 0.006..0.017
    const locationExtras = new THREE.Group();
    const extraDisposables: Array<THREE.BufferGeometry | THREE.Material> = [];
    const crossRoadMat = new THREE.MeshStandardMaterial({
      color: '#4B5563',
      roughness: 0.9,
      metalness: 0.04,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    });
    const stripeMat = new THREE.MeshStandardMaterial({
      color: '#F1F5F9',
      roughness: 0.85,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    });
    const distBlockMat = new THREE.MeshStandardMaterial({ color: '#D1D5DB', roughness: 0.9 });
    extraDisposables.push(crossRoadMat, stripeMat, distBlockMat);

    const crossGeo = new THREE.PlaneGeometry(10.5, 110);
    crossGeo.rotateX(-Math.PI / 2);
    extraDisposables.push(crossGeo);
    for (const cx of [-40.5, 66]) {
      const cross = tagSubtree(new THREE.Mesh(crossGeo, crossRoadMat), 'roads');
      cross.position.set(cx, 0.006, 13.4);
      cross.receiveShadow = true;
      locationExtras.add(cross);
    }

    const stripeGeo = new THREE.PlaneGeometry(2.6, 0.48);
    stripeGeo.rotateX(-Math.PI / 2);
    extraDisposables.push(stripeGeo);
    for (const sx of [-35.2, 58]) {
      for (let sz = 10.1; sz <= 16.7; sz += 1.05) {
        const st = tagSubtree(new THREE.Mesh(stripeGeo, stripeMat), 'roads');
        st.position.set(sx, 0.017, sz);
        locationExtras.add(st);
      }
    }

    const distSpecs: Array<[number, number, number, number, number]> = [
      [-42, -16, 12, 9, 11],
      [-22, -18, 10, 12, 10],
      [6, -19, 14, 10, 11],
      [28, -17, 12, 14, 10],
      [50, -18, 14, 11, 11],
      [-36, 44, 14, 9, 12],
      [-8, 46, 16, 12, 12],
      [20, 45, 14, 10, 12],
      [48, 44, 12, 11, 12],
    ];
    for (const [bx, bz, bw, bh, bd] of distSpecs) {
      const geo = new THREE.BoxGeometry(bw, bh, bd);
      extraDisposables.push(geo);
      const blk = tagSubtree(new THREE.Mesh(geo, distBlockMat), 'buildings');
      blk.position.set(bx, bh / 2, bz);
      blk.castShadow = true;
      blk.receiveShadow = true;
      locationExtras.add(blk);
    }

    scene.add(streetEnv.group);
    scene.add(locationExtras);
    scene.add(facadeShell.group);

    // Dedicated container for dynamically swapped folder/marketplace asset packs
    const packRootGroup = new THREE.Group();
    packRootGroup.name = 'swapped_asset_packs';
    scene.add(packRootGroup);

    const slotTargets: Record<AssetSlotId, THREE.Object3D> = {
      'hero-house': facadeShell.group,
      garage: streetEnv.slotRoots.garage,
      'neighbor-right': streetEnv.slotRoots.neighborRight,
      'street-vehicle': streetEnv.slotRoots.streetVehicle,
    };

    const hiddenByPackSlots = new Set<AssetSlotId>();
    const forcedClaySlots = new Set<AssetSlotId>();
    const activePackInstances = new Map<
      AssetSlotId,
      {
        manifestId: string;
        root?: THREE.Object3D;
        restoreMaps?: () => void;
      }
    >();
    const slotLoadToken = new Map<AssetSlotId, number>();

    // Tag slot root subtrees so every mesh knows which slot it belongs to
    (Object.keys(slotTargets) as AssetSlotId[]).forEach((slotId) => {
      slotTargets[slotId].traverse((o) => {
        o.userData.slotId = slotId;
      });
    });

    // Illuminated `198 LÊ ẤM` + HAVILAND sign, glowing blue address plaque, and New Year snow/trees/garlands
    const houseDecor = buildHouseThemeDecorations();
    scene.add(houseDecor.group);

    // Clean bare anatomical humanoid mannequin grounded precisely on the street/grid
    const humanoid = createBareHumanoid();
    humanoid.group.position.set(-1.4, getGroundHeightAt(-1.4, 8.2), 8.2);
    humanoid.group.rotation.y = Math.PI; // facing 198 Lê Ấm facade initially
    scene.add(humanoid.group);

    // Collect emissive materials (streetlamps, diamond soffit lights, car lights) for night glow
    const emissiveLamps: THREE.MeshStandardMaterial[] = [];
    const emissiveSoffits: THREE.MeshStandardMaterial[] = [];
    const emissiveSet = new Set<THREE.Material>();

    const collectEmissives = (root: THREE.Object3D) => {
      root.traverse((obj) => {
        if (!(obj instanceof THREE.Mesh)) return;
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const m of mats) {
          if (!(m instanceof THREE.MeshStandardMaterial) || emissiveSet.has(m)) continue;
          if (m.name === 'streetlamp_led_emissive') {
            emissiveLamps.push(m);
            emissiveSet.add(m);
          } else if (m.name === 'soffit_diamond_emissive') {
            emissiveSoffits.push(m);
            emissiveSet.add(m);
          } else if (m.emissive && m.emissiveIntensity > 0.15) {
            emissiveSoffits.push(m);
            emissiveSet.add(m);
          }
        }
      });
    };
    collectEmissives(streetEnv.group);
    collectEmissives(facadeShell.group);

    // Build Blender-style clay backups & crisp architectural crease edges
    const edgeLineMat = new THREE.LineBasicMaterial({
      color: '#2D3748',
      transparent: true,
      opacity: 0.34,
    });
    const backups: MaterialBackup[] = [];
    const createdDisposables: Array<THREE.BufferGeometry | THREE.Material> = [];

    const collectMeshes = (root: THREE.Object3D, edgeThreshold: number, allowEdges: boolean) => {
      root.traverse((obj) => {
        if (!(obj instanceof THREE.Mesh)) return;
        const orig = obj.material;
        const clay = Array.isArray(orig)
          ? orig.map((m) => classifyClayMaterial(m, obj.name))
          : classifyClayMaterial(orig, obj.name);

        if (Array.isArray(clay)) createdDisposables.push(...clay);
        else createdDisposables.push(clay);

        let edgeLine: THREE.LineSegments | undefined;
        if (
          allowEdges &&
          obj.geometry &&
          !(obj.geometry instanceof THREE.SphereGeometry) &&
          !(obj.geometry instanceof THREE.PlaneGeometry)
        ) {
          const verts = obj.geometry.attributes?.position?.count ?? 0;
          if (verts >= 8 && verts <= 3200) {
            const edgesGeo = new THREE.EdgesGeometry(obj.geometry, edgeThreshold);
            edgeLine = new THREE.LineSegments(edgesGeo, edgeLineMat);
            edgeLine.renderOrder = 3;
            obj.add(edgeLine);
            createdDisposables.push(edgesGeo);
          }
        }

        backups.push({
          mesh: obj,
          original: orig,
          clay,
          edgeLine,
          slotId: obj.userData.slotId as AssetSlotId | undefined,
        });
      });
    };

    collectMeshes(facadeShell.group, 24, true);
    collectMeshes(streetEnv.group, 30, true);
    collectMeshes(locationExtras, 28, true);

    const timeSnap = createEmptySnapshot();

    const applyVisualState = () => {
      const isClay = materialModeRef.current === 'model';
      const edgesVisible = isClay && showEdgesRef.current;
      const biome = biomeLayersRef.current;
      const atomic = houseAtomicLayersRef.current;
      const fx = themeEffectsRef.current;

      for (const b of backups) {
        const slotId = b.slotId;
        const slotReplaced = Boolean(slotId && hiddenByPackSlots.has(slotId));
        const slotForcedClay = Boolean(slotId && forcedClaySlots.has(slotId));
        const meshBiome = b.mesh.userData.biome as BiomeCategory | undefined;
        const meshAtomic = b.mesh.userData.atomic as HouseAtomicPart | undefined;

        const biomeOk = meshBiome ? biome[meshBiome] !== false : true;
        const atomicOk = meshAtomic ? atomic[meshAtomic] !== false : true;
        const visible = !slotReplaced && biomeOk && atomicOk;

        b.mesh.visible = visible;
        const useClay = isClay || slotForcedClay;
        // Skip overriding material if maps-override pack is currently applied on this slot in photo mode
        const hasMapsOverride =
          slotId && activePackInstances.get(slotId)?.restoreMaps && !useClay;
        if (!hasMapsOverride) {
          b.mesh.material = useClay ? b.clay : b.original;
        }
        if (b.edgeLine) {
          b.edgeLine.visible = visible && (edgesVisible || slotForcedClay);
        }
      }

      // Sync visibility of swapped full-pack meshes with their biome category
      for (const [slotId, inst] of activePackInstances.entries()) {
        if (inst.root) {
          if (slotId === 'street-vehicle') inst.root.visible = biome.vehicles;
          else if (slotId === 'garage') inst.root.visible = biome.buildings && atomic.garage;
          else inst.root.visible = biome.buildings;
        }
      }

      humanoid.setMaterialMode(materialModeRef.current, edgesVisible);
      gridGroup.visible = showGridRef.current && biome.grid;
      skyRig.mesh.visible = !isClay && fx.sky;
      scene.fog = fx.fog ? sceneFog : null;

      groundMat.color.set(isClay ? '#D2D7DE' : '#C7CDD4');
      groundMat.roughness = isClay ? 0.94 : 0.72;
      groundMat.metalness = 0.0;
      groundMat.envMapIntensity = isClay ? 0.5 : 0.72;
      groundMat.needsUpdate = true;

      scene.environment = roomEnvTex;
    };

    const disposeSlotPack = (slot: AssetSlotId) => {
      const existing = activePackInstances.get(slot);
      if (!existing) return;
      if (existing.root) {
        packRootGroup.remove(existing.root);
        disposeObject3DSubtree(existing.root);
      }
      if (existing.restoreMaps) {
        existing.restoreMaps();
      }
      activePackInstances.delete(slot);
      hiddenByPackSlots.delete(slot);
    };

    const syncPacks = (packs: Partial<Record<AssetSlotId, AssetPackManifest>>) => {
      const allSlots: AssetSlotId[] = ['hero-house', 'garage', 'neighbor-right', 'street-vehicle'];
      for (const slot of allSlots) {
        const nextPack = packs[slot];
        const prevInst = activePackInstances.get(slot);

        if (!nextPack) {
          if (prevInst || forcedClaySlots.has(slot)) {
            slotLoadToken.set(slot, (slotLoadToken.get(slot) ?? 0) + 1);
            disposeSlotPack(slot);
            forcedClaySlots.delete(slot);
            applyVisualState();
            onPackStatusChangeRef.current?.(slot, { state: 'clay' });
          }
          continue;
        }

        if (prevInst && prevInst.manifestId === nextPack.id) continue;

        const token = (slotLoadToken.get(slot) ?? 0) + 1;
        slotLoadToken.set(slot, token);
        disposeSlotPack(slot);
        forcedClaySlots.delete(slot);
        onPackStatusChangeRef.current?.(slot, {
          state: 'loading',
          packName: nextPack.name,
        });

        const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
        void loadAssetPackForSlot(nextPack, maxAniso)
          .then((handle) => {
            if (disposed || slotLoadToken.get(slot) !== token) {
              handle.dispose();
              return;
            }
            if (handle.mode === 'maps-override' && handle.resolvedMaps) {
              const restore = applyMapsOverrideToSlot(slotTargets[slot], handle.resolvedMaps);
              activePackInstances.set(slot, {
                manifestId: nextPack.id,
                restoreMaps: () => {
                  restore();
                  handle.dispose();
                },
              });
            } else if (handle.group) {
              packRootGroup.add(handle.group);
              activePackInstances.set(slot, {
                manifestId: nextPack.id,
                root: handle.group,
                restoreMaps: () => {
                  handle.textures.forEach((t) => t.dispose());
                },
              });
              hiddenByPackSlots.add(slot);
            } else {
              handle.dispose();
              throw new Error('Empty asset pack handle');
            }
            applyVisualState();
            onPackStatusChangeRef.current?.(slot, {
              state: 'loaded',
              packName: nextPack.name,
            });
          })
          .catch((err: unknown) => {
            if (disposed || slotLoadToken.get(slot) !== token) return;
            disposeSlotPack(slot);
            forcedClaySlots.add(slot);
            applyVisualState();
            onPackStatusChangeRef.current?.(slot, {
              state: 'fallback',
              packName: nextPack.name,
              message: err instanceof Error ? err.message : 'Fallback to Blender Clay',
            });
          });
      }
    };

    syncPacksRef.current = syncPacks;
    applyVisualStateRef.current = applyVisualState;
    applyVisualState();
    if (activePacks) {
      syncPacks(activePacks);
    }

    // Camera + Player state
    const camera = new THREE.PerspectiveCamera(
      graphicsSettingsRef.current.fov,
      width / height,
      0.2,
      graphicsSettingsRef.current.drawDistance,
    );

    const playerPos = new THREE.Vector3(-0.8, getGroundHeightAt(-0.8, 16.6), 16.6);
    let flyYaw = 0;
    let flyPitch = 0;
    let stamina = 100;
    let draggingLook = false;
    let lastPtrX = 0;
    let lastPtrY = 0;
    let walkBobPhase = 0;

    // Jump & Crouch vertical kinematics state
    let verticalOffset = 0; // height above ground surface in meters
    let verticalVelocity = 0;
    let isGrounded = true;
    let crouchToggled = false;
    let crouchBlend = 0; // 0 = standing, 1 = fully crouched
    let landingDip = 0; // subtle camera/hip recoil on landing
    let currentFov = graphicsSettingsRef.current.fov;
    let appliedShadowQuality: ShadowQuality = graphicsSettingsRef.current.shadowQuality;

    const pressedKeys = new Set<string>();

    const triggerJump = () => {
      if (controlsDisabledRef.current) return;
      if (viewModeRef.current === 'fly') return;
      if (!isGrounded) return;
      // Jumping from toggle-crouch cleanly stands the character up
      if (crouchToggled) crouchToggled = false;
      const jumpH = THREE.MathUtils.clamp(controlsSettingsRef.current.jumpHeight, 0.7, 2.0);
      const gravity = 19.5;
      verticalVelocity = Math.sqrt(2 * gravity * jumpH);
      isGrounded = false;
    };

    const toggleCrouch = () => {
      if (controlsDisabledRef.current) return;
      if (viewModeRef.current === 'fly') return;
      crouchToggled = !crouchToggled;
    };

    triggerJumpRef.current = triggerJump;
    toggleCrouchRef.current = toggleCrouch;

    const applyGraphicsSettings = () => {
      const gfx = graphicsSettingsRef.current;
      renderer.setPixelRatio(resolvePixelRatio());

      // Tone mapping
      const tmMap: Record<ToneMappingMode, THREE.ToneMapping> = {
        aces: THREE.ACESFilmicToneMapping,
        agx: THREE.AgXToneMapping,
        reinhard: THREE.ReinhardToneMapping,
        linear: THREE.LinearToneMapping,
      };
      renderer.toneMapping = tmMap[gfx.toneMapping] ?? THREE.ACESFilmicToneMapping;

      // Draw distance & fog range
      const drawDist = THREE.MathUtils.clamp(gfx.drawDistance, 120, 500);
      camera.far = drawDist;
      camera.updateProjectionMatrix();
      sceneFog.near = drawDist * 0.22;
      sceneFog.far = drawDist * 0.84;

      // Shadow quality (safe shadowMap disposal on resize)
      if (gfx.shadowQuality !== appliedShadowQuality) {
        appliedShadowQuality = gfx.shadowQuality;
        const sizeMap: Record<ShadowQuality, number> = {
          off: 0,
          low: 512,
          medium: 1024,
          high: 2048,
          ultra: 4096,
        };
        const sz = isSoftwareGl ? Math.min(1024, sizeMap[gfx.shadowQuality]) : sizeMap[gfx.shadowQuality];
        const enabled = sz > 0;
        renderer.shadowMap.enabled = enabled;
        sunLight.castShadow = enabled;
        if (enabled) {
          sunLight.shadow.mapSize.set(sz, sz);
          if (sunLight.shadow.map) {
            sunLight.shadow.map.dispose();
            sunLight.shadow.map = null;
          }
          sunLight.shadow.needsUpdate = true;
        }
        renderer.shadowMap.needsUpdate = true;
      }

      // Frustum culling toggle across environment meshes
      for (const b of backups) {
        b.mesh.frustumCulled = gfx.frustumCulling;
      }
    };

    applyGraphicsRef.current = applyGraphicsSettings;
    applyGraphicsSettings();

    const applyViewMode = (mode: HeroViewMode) => {
      verticalOffset = 0;
      verticalVelocity = 0;
      isGrounded = true;
      crouchToggled = false;
      crouchBlend = 0;
      landingDip = 0;

      if (mode === 'first') {
        const sp = VIEW_SPAWNS.first;
        playerPos.set(sp.pos[0], getGroundHeightAt(sp.pos[0], sp.pos[2]), sp.pos[2]);
        currentFov = graphicsSettingsRef.current.fov;
        camera.fov = currentFov;
        camera.updateProjectionMatrix();
        camera.position.set(playerPos.x, playerPos.y + 1.65, playerPos.z);
        camera.lookAt(sp.target[0], sp.target[1], sp.target[2]);
        _euler.setFromQuaternion(camera.quaternion, 'YXZ');
        flyYaw = _euler.y;
        flyPitch = _euler.x;
        humanoid.group.visible = false;
        walkBobPhase = 0;
      } else {
        const sp = VIEW_SPAWNS.fly;
        currentFov = Math.max(48, graphicsSettingsRef.current.fov - 6);
        camera.fov = currentFov;
        camera.updateProjectionMatrix();
        camera.position.set(sp.pos[0], sp.pos[1], sp.pos[2]);
        camera.lookAt(sp.target[0], sp.target[1], sp.target[2]);
        _euler.setFromQuaternion(camera.quaternion, 'YXZ');
        flyYaw = _euler.y;
        flyPitch = _euler.x;
        humanoid.group.visible = false;
      }
    };

    applyViewModeRef.current = applyViewMode;
    applyViewMode(viewModeRef.current);

    let activePointerId: number | null = null;
    let dragDistanceSq = 0;

    // Auto-detect input device (mouse / trackpad / touch) for calibrated sensitivity
    const isCoarsePointer =
      typeof window !== 'undefined' &&
      (window.matchMedia?.('(pointer: coarse)').matches || navigator.maxTouchPoints > 0);
    let detectedDevice: DetectedInputDevice = isCoarsePointer ? 'touch' : 'mouse';
    onDetectedInputDeviceRef.current?.(detectedDevice);

    const reportDevice = (next: DetectedInputDevice) => {
      if (detectedDevice !== next) {
        detectedDevice = next;
        onDetectedInputDeviceRef.current?.(next);
      }
    };

    const getDeviceMultiplier = (): number => {
      const effective: DetectedInputDevice =
        inputDeviceModeRef.current === 'auto' ? detectedDevice : inputDeviceModeRef.current;
      if (effective === 'touch') return 1.85;
      if (effective === 'trackpad') return 1.45;
      return 1.0;
    };

    const applyLookDelta = (rawDx: number, rawDy: number, pointerLockBoost = 1.0) => {
      // Clamp sudden spikes (e.g. window focus / pointer lock transition) so camera never whips
      const dx = THREE.MathUtils.clamp(rawDx, -90, 90);
      const dy = THREE.MathUtils.clamp(rawDy, -90, 90);
      const userSens = THREE.MathUtils.clamp(cameraSensitivityRef.current, 0.2, 3.0);
      const scale = userSens * getDeviceMultiplier() * pointerLockBoost;
      const ySign = invertLookYRef.current ? -1 : 1;

      const base = viewModeRef.current === 'first' ? 0.0042 : 0.0046;
      flyYaw -= dx * base * scale;
      flyPitch -= dy * base * scale * ySign;
      const maxP = viewModeRef.current === 'first' ? 1.05 : 1.3;
      const minP = viewModeRef.current === 'first' ? -0.82 : -1.35;
      flyPitch = Math.max(minP, Math.min(maxP, flyPitch));
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0 && e.button !== 2 && e.pointerType === 'mouse') return;
      if (e.pointerType === 'touch' || e.pointerType === 'pen') {
        reportDevice('touch');
      } else if (detectedDevice === 'touch') {
        reportDevice('mouse');
      }
      draggingLook = true;
      activePointerId = e.pointerId;
      dragDistanceSq = 0;
      lastPtrX = e.clientX;
      lastPtrY = e.clientY;
      renderer.domElement.style.cursor = 'grabbing';
      try {
        renderer.domElement.setPointerCapture(e.pointerId);
      } catch {
        // ignore
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      // Free mouse-look when Pointer Lock is active (zero need to hold LMB)
      if (document.pointerLockElement === renderer.domElement) {
        applyLookDelta(e.movementX, e.movementY, 0.72);
        return;
      }
      if (!draggingLook) return;
      if (activePointerId !== null && e.pointerId !== activePointerId) return;

      const dx = e.clientX - lastPtrX;
      const dy = e.clientY - lastPtrY;
      lastPtrX = e.clientX;
      lastPtrY = e.clientY;
      dragDistanceSq += dx * dx + dy * dy;

      applyLookDelta(dx, dy, 1.0);
    };

    const onPointerUp = (e: PointerEvent) => {
      if (activePointerId !== null && e.pointerId !== activePointerId) return;
      const wasTap = dragDistanceSq < 25;
      draggingLook = false;
      activePointerId = null;
      renderer.domElement.style.cursor = 'grab';
      try {
        renderer.domElement.releasePointerCapture(e.pointerId);
      } catch {
        // ignore
      }

      // Only trigger optional Fullscreen API on a pure click (never while dragging camera!)
      if (
        wasTap &&
        autoFullscreenRef.current &&
        !firstClickFullscreenAttemptedRef.current &&
        typeof document !== 'undefined' &&
        !document.fullscreenElement
      ) {
        firstClickFullscreenAttemptedRef.current = true;
        try {
          const req = document.documentElement.requestFullscreen?.();
          if (req && typeof req.catch === 'function') {
            req.catch(() => {
              // Safe fallback — viewport already fills 100vw x 100vh
            });
          }
        } catch {
          // Safe fallback
        }
      }
    };

    const onDoubleClick = () => {
      // Double-click toggles Pointer Lock free-look on desktop mouse/trackpad
      if (detectedDevice === 'touch') return;
      try {
        if (document.pointerLockElement === renderer.domElement) {
          document.exitPointerLock?.();
        } else {
          renderer.domElement.requestPointerLock?.();
        }
      } catch {
        // Safe fallback when pointer lock is unavailable
      }
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      // Distinguish laptop trackpad (fine pixel deltas / horizontal scroll) from discrete mouse wheel
      if (e.deltaMode === 0 && (Math.abs(e.deltaX) > 0 || (Math.abs(e.deltaY) > 0 && Math.abs(e.deltaY) < 42))) {
        reportDevice('trackpad');
      } else if (detectedDevice !== 'touch') {
        reportDevice('mouse');
      }

      const mult = moveSpeedRef.current;
      const step = -Math.sign(e.deltaY) * (viewModeRef.current === 'first' ? 1.6 : 3.2) * mult;
      camera.getWorldDirection(_forwardVec);
      if (viewModeRef.current === 'first') {
        _forwardVec.y = 0;
        if (_forwardVec.lengthSq() > 0.0001) _forwardVec.normalize();
        playerPos.addScaledVector(_forwardVec, step);
        clampStreetWalker(playerPos);
        playerPos.y = getGroundHeightAt(playerPos.x, playerPos.z);
        camera.position.set(playerPos.x, playerPos.y + 1.65, playerPos.z);
      } else {
        camera.position.addScaledVector(_forwardVec, step);
        camera.position.y = THREE.MathUtils.clamp(camera.position.y, 1.4, 52);
        camera.position.x = THREE.MathUtils.clamp(camera.position.x, -76, 76);
        camera.position.z = THREE.MathUtils.clamp(camera.position.z, -44, 58);
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (controlsDisabledRef.current) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (e.code === 'Space' && viewModeRef.current !== 'fly') {
        e.preventDefault();
        if (!e.repeat) triggerJump();
      }
      if (
        (e.code === 'KeyC' || e.code === 'ControlLeft' || e.code === 'ControlRight') &&
        viewModeRef.current !== 'fly'
      ) {
        if (controlsSettingsRef.current.crouchMode === 'toggle' && !e.repeat) {
          crouchToggled = !crouchToggled;
        }
      }
      pressedKeys.add(e.code);
    };
    const onKeyUp = (e: KeyboardEvent) => {
      pressedKeys.delete(e.code);
    };
    const onWindowBlur = () => {
      pressedKeys.clear();
      virtualKeysRef.current.clear();
      draggingLook = false;
      activePointerId = null;
    };

    renderer.domElement.style.touchAction = 'none';
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('pointercancel', onPointerUp);
    renderer.domElement.addEventListener('dblclick', onDoubleClick);
    renderer.domElement.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onWindowBlur);

    applyDprRef.current = () => {
      const nextRatio = resolvePixelRatio();
      renderer.setPixelRatio(nextRatio);
    };

    // Direct WebGL render with ZERO UnrealBloomPass / EffectComposer so there are zero glow halos or offset margins
    const renderFrame = () => {
      renderer.render(scene, camera);
    };

    const ro = new ResizeObserver(() => {
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (w < 10 || h < 10) return;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    ro.observe(container);

    const io = new IntersectionObserver(
      (entries) => {
        inViewRef.current = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.02 },
    );
    io.observe(container);

    let frameId = 0;
    let disposed = false;
    let lastTs = performance.now();
    let elapsedSec = 0;
    let hudTimer = 0;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      if (!sync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      gl.flush();
      const poll = () => {
        if (disposed) {
          gl.deleteSync(sync);
          return;
        }
        const status = gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (status === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    const hasKey = (code: string) =>
      pressedKeys.has(code) || virtualKeysRef.current.has(code);

    const updateLighting = (dt: number) => {
      if (autoTimeRef.current) {
        // Gentle full cycle (~1 game hour every 6 seconds)
        timeHourRef.current = (timeHourRef.current + dt * 0.16) % 24;
      }
      computeTimeOfDay(timeHourRef.current, timeSnap);

      // Blend active Theme sky background (Day / Night / Premium / New Year) onto the 3D scene sky!
      const themeSky = THEME_MAP[appThemeRef.current].sky;
      const themeBlend = appThemeRef.current === 'day' && !autoTimeRef.current ? 0.45 : autoTimeRef.current ? 0.38 : 0.85;
      timeSnap.zenithColor.lerp(new THREE.Color(themeSky.zenith), themeBlend);
      timeSnap.horizonColor.lerp(new THREE.Color(themeSky.horizon), themeBlend);
      timeSnap.fogColor.lerp(new THREE.Color(themeSky.fog), themeBlend);
      timeSnap.cloudTint.lerp(new THREE.Color(themeSky.cloud), themeBlend);
      timeSnap.sunColor.lerp(new THREE.Color(themeSky.sunColor), themeBlend * 0.8);
      timeSnap.hemiSky.lerp(new THREE.Color(themeSky.hemiSky), themeBlend * 0.8);
      timeSnap.hemiGround.lerp(new THREE.Color(themeSky.hemiGround), themeBlend * 0.8);
      timeSnap.rimColor.lerp(new THREE.Color(themeSky.rimColor), themeBlend * 0.85);
      timeSnap.starOpacity = THREE.MathUtils.lerp(timeSnap.starOpacity, themeSky.starOpacity, themeBlend);
      timeSnap.nightFactor = THREE.MathUtils.lerp(timeSnap.nightFactor, themeSky.nightFactor, themeBlend);
      timeSnap.sunIntensity = THREE.MathUtils.lerp(timeSnap.sunIntensity, themeSky.sunIntensity, themeBlend);
      timeSnap.hemiIntensity = THREE.MathUtils.lerp(timeSnap.hemiIntensity, themeSky.hemiIntensity, themeBlend);
      timeSnap.rimIntensity = THREE.MathUtils.lerp(timeSnap.rimIntensity, themeSky.rimIntensity, themeBlend);
      timeSnap.exposure = THREE.MathUtils.lerp(timeSnap.exposure, themeSky.exposure, themeBlend);

      const isClay = materialModeRef.current === 'model';
      const fx = themeEffectsRef.current;
      const biome = biomeLayersRef.current;
      const atomic = houseAtomicLayersRef.current;

      skyRig.mesh.visible = !isClay && fx.sky;
      if (skyRig.mesh.visible) {
        skyRig.update(timeSnap, elapsedSec);
      }

      const sunDist = 64;
      sunLight.position.set(
        timeSnap.sunDir.x * sunDist,
        timeSnap.sunDir.y * sunDist,
        timeSnap.sunDir.z * sunDist,
      );
      sunLight.color.copy(timeSnap.sunColor);
      sunLight.intensity = isClay ? Math.max(1.15, timeSnap.sunIntensity * 0.88) : Math.min(2.15, timeSnap.sunIntensity);

      hemiLight.color.copy(timeSnap.hemiSky);
      hemiLight.groundColor.copy(timeSnap.hemiGround);
      hemiLight.intensity = isClay ? Math.max(0.75, timeSnap.hemiIntensity * 0.92) : Math.min(1.15, timeSnap.hemiIntensity);

      rimLight.color.copy(timeSnap.rimColor);
      rimLight.intensity = timeSnap.rimIntensity;

      // Combine user exposure preference with time-of-day while preventing blown-out signage
      const userExp = THREE.MathUtils.clamp(graphicsSettingsRef.current.exposure, 0.7, 1.45);
      renderer.toneMappingExposure = Math.min(1.42, timeSnap.exposure * (userExp / 1.02));

      const bgColor = isClay
        ? timeSnap.fogColor.clone().lerp(new THREE.Color('#CFD5DD'), 0.55)
        : fx.sky
          ? timeSnap.fogColor
          : new THREE.Color('#1B2230');
      scene.background = bgColor;
      scene.fog = fx.fog ? sceneFog : null;
      sceneFog.color.copy(bgColor);

      const nf = timeSnap.nightFactor;
      baseGridMat.uniforms.uMinorColor.value.set(nf > 0.45 ? '#64748B' : '#64748B');
      baseGridMat.uniforms.uMajorColor.value.set(nf > 0.45 ? '#94A3B8' : '#334155');
      roadGridMat.uniforms.uMajorColor.value.set(nf > 0.45 ? '#CBD5E1' : '#334155');
      swGridMat.uniforms.uMajorColor.value.set(nf > 0.45 ? '#CBD5E1' : '#334155');

      // All glow point lights and emissive bloom sources remain strictly OFF (zero halos/glare)
      for (const pl of streetPointLights) {
        pl.intensity = 0;
      }
      porchLight.intensity = 0;

      for (const lm of emissiveLamps) {
        lm.emissiveIntensity = 0;
      }
      for (const sm of emissiveSoffits) {
        sm.emissiveIntensity = 0;
      }

      houseDecor.applyTheme(appThemeRef.current, nf, elapsedSec, fx, {
        signageVisible: biome.buildings && atomic.signage && !hiddenByPackSlots.has('hero-house'),
        plantsVisible: biome.plants,
        lightingVisible: biome.lighting,
      });
      houseDecor.update(dt, elapsedSec);
    };

    let lastRenderedTs = performance.now();
    let fpsSmoothed = 60;
    let frameMsSmoothed = 16.6;

    const animate = (ts: number) => {
      if (disposed) return;
      if (!inViewRef.current) {
        lastTs = ts;
        lastRenderedTs = ts;
        if (isSoftwareGl) frameId = window.setTimeout(() => animate(performance.now()), 120);
        else frameId = window.requestAnimationFrame(animate);
        return;
      }

      // Optional FPS limiter pacing gate
      const fpsCap = graphicsSettingsRef.current.fpsLimit;
      if (!isSoftwareGl && fpsCap > 0) {
        const minInterval = 1000 / fpsCap;
        if (ts - lastRenderedTs < minInterval - 1.4) {
          frameId = window.requestAnimationFrame(animate);
          return;
        }
      }

      const rawFrameMs = Math.max(0.5, ts - lastRenderedTs);
      lastRenderedTs = ts;
      const dt = Math.min((ts - lastTs) / 1000, 0.05);
      lastTs = ts;
      elapsedSec += dt;

      // Exponentially smoothed FPS & frame-time telemetry
      const instantFps = Math.min(240, 1000 / rawFrameMs);
      fpsSmoothed = fpsSmoothed * 0.88 + instantFps * 0.12;
      frameMsSmoothed = frameMsSmoothed * 0.88 + rawFrameMs * 0.12;

      updateLighting(dt);

      const mode = viewModeRef.current;
      const inputBlocked = controlsDisabledRef.current;
      const moveFwd = inputBlocked
        ? 0
        : (hasKey('KeyW') || hasKey('ArrowUp') ? 1 : 0) -
          (hasKey('KeyS') || hasKey('ArrowDown') ? 1 : 0);
      const moveRight = inputBlocked
        ? 0
        : (hasKey('KeyD') || hasKey('ArrowRight') ? 1 : 0) -
          (hasKey('KeyA') || hasKey('ArrowLeft') ? 1 : 0);
      const moveUp =
        !inputBlocked && mode === 'fly'
          ? (hasKey('KeyE') || hasKey('Space') ? 1 : 0) -
            (hasKey('KeyQ') || hasKey('KeyC') ? 1 : 0)
          : 0;

      // Crouch state (Toggle vs Hold)
      const crouchKeyHeld =
        !inputBlocked &&
        (hasKey('KeyC') || hasKey('ControlLeft') || hasKey('ControlRight'));
      const wantsCrouch =
        mode !== 'fly' &&
        (controlsSettingsRef.current.crouchMode === 'hold' ? crouchKeyHeld : crouchToggled);
      const isCrouching = wantsCrouch && isGrounded;

      const wantsSprint = !inputBlocked && (hasKey('ShiftLeft') || hasKey('ShiftRight'));
      const isMoving = moveFwd !== 0 || moveRight !== 0;
      // Sprinting cancels crouch or is disabled while crouching
      const isRunning = wantsSprint && isMoving && !isCrouching && stamina > 4 && mode !== 'fly';

      // Sub-stepped vertical jump & crouch physics (60 Hz / 120 Hz configurable)
      const physHz = graphicsSettingsRef.current.physicsHz || 60;
      const subStep = 1 / physHz;
      let rem = dt;
      const gravity = 19.5;
      while (rem > 1e-5) {
        const step = Math.min(rem, subStep);
        rem -= step;

        if (mode !== 'fly') {
          if (!isGrounded || verticalOffset > 0 || verticalVelocity > 0) {
            verticalVelocity -= gravity * step;
            verticalOffset += verticalVelocity * step;
            if (verticalOffset <= 0) {
              if (!isGrounded && verticalVelocity < -3.2) {
                landingDip = Math.max(-0.14, verticalVelocity * 0.012);
              }
              verticalOffset = 0;
              verticalVelocity = 0;
              isGrounded = true;
            }
          }
          landingDip = THREE.MathUtils.damp(landingDip, 0, 14, step);
          crouchBlend = THREE.MathUtils.damp(crouchBlend, isCrouching ? 1 : 0, 13, step);
        }
      }

      // Stamina drains gently while sprinting and recovers smoothly when walking/idle
      if (isRunning) {
        stamina = Math.max(0, stamina - dt * 24);
      } else {
        stamina = Math.min(100, stamina + dt * 18);
      }

      // Smooth live FOV + optional sprint FOV kick & crouch focus
      const baseFovSetting = THREE.MathUtils.clamp(graphicsSettingsRef.current.fov, 50, 95);
      const modeFovBase = mode === 'first' ? baseFovSetting : Math.max(46, baseFovSetting - 6);
      const sprintKick = isRunning && graphicsSettingsRef.current.dynamicSprintFov ? 4.5 : 0;
      const crouchFocus = crouchBlend * 2.2;
      const targetFov = THREE.MathUtils.clamp(modeFovBase + sprintKick - crouchFocus, 45, 102);
      if (Math.abs(currentFov - targetFov) > 0.04) {
        currentFov = THREE.MathUtils.damp(currentFov, targetFov, 9, dt);
        camera.fov = currentFov;
        camera.updateProjectionMatrix();
      }

      if (mode === 'first') {
        _euler.set(flyPitch, flyYaw, 0, 'YXZ');
        camera.quaternion.setFromEuler(_euler);

        _moveVec.set(0, 0, 0);
        camera.getWorldDirection(_forwardVec);
        _forwardVec.y = 0;
        if (_forwardVec.lengthSq() > 0.0001) _forwardVec.normalize();
        _rightVec.crossVectors(_forwardVec, _upVec).normalize();

        if (moveFwd !== 0) _moveVec.addScaledVector(_forwardVec, moveFwd);
        if (moveRight !== 0) _moveVec.addScaledVector(_rightVec, moveRight);

        if (_moveVec.lengthSq() > 0.0001) {
          _moveVec.normalize();
          const baseSpd = isRunning ? 8.2 : isCrouching ? 2.4 : 4.6;
          playerPos.addScaledVector(_moveVec, baseSpd * moveSpeedRef.current * dt);
          clampStreetWalker(playerPos);
          if (isGrounded) {
            walkBobPhase += dt * (isRunning ? 12.2 : isCrouching ? 5.8 : 8.2);
          }
        }
        playerPos.y = THREE.MathUtils.damp(playerPos.y, getGroundHeightAt(playerPos.x, playerPos.z), 16, dt);
        const bobAmp = controlsSettingsRef.current.headBob && isGrounded ? (isCrouching ? 0.018 : 0.032) : 0;
        const bob = isMoving ? Math.sin(walkBobPhase) * bobAmp : 0;
        const eyeHeight = 1.65 - crouchBlend * 0.62 + verticalOffset + landingDip + bob;
        camera.position.set(playerPos.x, playerPos.y + eyeHeight, playerPos.z);
        humanoid.group.visible = false;
      } else {
        // Free-flight architectural overview mode
        _euler.set(flyPitch, flyYaw, 0, 'YXZ');
        camera.quaternion.setFromEuler(_euler);

        _moveVec.set(0, 0, 0);
        camera.getWorldDirection(_forwardVec);
        _rightVec.crossVectors(_forwardVec, _upVec).normalize();

        if (moveFwd !== 0) _moveVec.addScaledVector(_forwardVec, moveFwd);
        if (moveRight !== 0) _moveVec.addScaledVector(_rightVec, moveRight);
        if (moveUp !== 0) _moveVec.y += moveUp;

        if (_moveVec.lengthSq() > 0.0001) {
          _moveVec.normalize();
          const baseSpd = wantsSprint ? 20.0 : 10.5;
          camera.position.addScaledVector(_moveVec, baseSpd * moveSpeedRef.current * dt);
          camera.position.y = THREE.MathUtils.clamp(camera.position.y, 1.4, 52);
          camera.position.x = THREE.MathUtils.clamp(camera.position.x, -76, 76);
          camera.position.z = THREE.MathUtils.clamp(camera.position.z, -44, 58);
        }

        humanoid.group.visible = false;
      }

      renderFrame();

      // Throttled HUD + Performance Telemetry sync (~6 Hz)
      hudTimer += dt;
      if (hudTimer >= 0.16) {
        hudTimer = 0;
        const activeHeading = ((flyYaw * 180) / Math.PI + 360) % 360;
        const roundedFps = Math.round(fpsSmoothed);
        const roundedMs = Number(frameMsSmoothed.toFixed(1));
        const drawCalls = renderer.info.render.calls;
        const triangles = renderer.info.render.triangles;

        setHud({
          x: Number(playerPos.x.toFixed(1)),
          z: Number(playerPos.z.toFixed(1)),
          headingDeg: Math.round(activeHeading),
          stamina: Math.round(stamina),
          hour: timeHourRef.current,
          zone: getZoneLabel(playerPos.x, playerPos.z, langRef.current),
          isCrouching: crouchBlend > 0.35,
          isAirborne: !isGrounded,
          fps: roundedFps,
          frameMs: roundedMs,
          drawCalls,
        });

        if (onPerfStatsRef.current) {
          const effDpr = renderer.getPixelRatio();
          onPerfStatsRef.current({
            fps: roundedFps,
            frameMs: roundedMs,
            drawCalls,
            triangles,
            effectiveDpr: Number(effDpr.toFixed(2)),
            renderWidth: renderer.domElement.width,
            renderHeight: renderer.domElement.height,
            rendererName,
            isGrounded,
            isCrouching: crouchBlend > 0.35,
            isSprinting: isRunning,
          });
        }

        if (autoTimeRef.current) {
          onTimeHourChangeRef.current?.(timeHourRef.current);
        }
      }

      if (isSoftwareGl) afterDraw(() => animate(performance.now()));
      else frameId = window.requestAnimationFrame(animate);
    };

    updateLighting(0);
    renderFrame();
    setWebglReady(true);
    if (isSoftwareGl) afterDraw(() => animate(performance.now()));
    else frameId = window.requestAnimationFrame(animate);

    return () => {
      disposed = true;
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      ro.disconnect();
      io.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointercancel', onPointerUp);
      renderer.domElement.removeEventListener('dblclick', onDoubleClick);
      renderer.domElement.removeEventListener('wheel', onWheel);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onWindowBlur);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      for (const slot of Array.from(activePackInstances.keys())) {
        disposeSlotPack(slot);
      }
      for (const b of backups) {
        if (b.edgeLine) b.mesh.remove(b.edgeLine);
      }
      for (const d of createdDisposables) d.dispose();
      for (const d of extraDisposables) d.dispose();
      edgeLineMat.dispose();
      contourLineGeo.dispose();
      contourLineMat.dispose();
      humanoid.dispose();
      houseDecor.dispose();
      facadeShell.dispose();
      streetEnv.dispose();
      streetTextures.dispose();
      skyRig.dispose();
      roomEnvTex.dispose();
      groundGeo.dispose();
      groundMat.dispose();
      baseGridGeo.dispose();
      baseGridMat.dispose();
      roadGridGeo.dispose();
      roadGridMat.dispose();
      swGridGeoNear.dispose();
      swGridGeoFar.dispose();
      swGridMat.dispose();
      contactGeo.dispose();
      contactMat.dispose();
      contactTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  const currentPhase = getPhaseFromHour(hud.hour);
  const phaseMeta: Record<TimePresetId, { label: string; icon: typeof Sun }> = {
    morning: {
      label: lang === 'en' ? 'Morning' : lang === 'vi' ? 'Buổi sáng' : 'Утро',
      icon: Sunrise,
    },
    day: {
      label: lang === 'en' ? 'Day' : lang === 'vi' ? 'Ban ngày' : 'День',
      icon: Sun,
    },
    evening: {
      label: lang === 'en' ? 'Evening' : lang === 'vi' ? 'Buổi tối' : 'Вечер',
      icon: Sunset,
    },
    night: {
      label: lang === 'en' ? 'Night' : lang === 'vi' ? 'Ban đêm' : 'Ночь',
      icon: Moon,
    },
  };
  const ActivePhaseIcon = phaseMeta[currentPhase].icon;

  // Minimap coordinate mapping (X: -48..+48, Z: -2..+26)
  const mapX = THREE.MathUtils.clamp(((hud.x + 48) / 96) * 124, 6, 118);
  const mapZ = THREE.MathUtils.clamp(((hud.z + 2) / 28) * 56, 6, 50);

  const padBtnCls =
    'w-9 h-9 rounded-lg bg-[#0B1220]/90 hover:bg-[#1E293B] active:bg-emerald-600 text-slate-100 border border-white/15 inline-flex items-center justify-center cursor-pointer select-none touch-none transition-colors';

  const compactHint =
    viewMode === 'first'
      ? lang === 'en'
        ? 'Drag to look · WASD walk · Space jump · C crouch · Shift sprint'
        : lang === 'vi'
          ? 'Kéo nhìn · WASD đi · Space nhảy · C ngồi · Shift chạy'
          : 'Мышь — осмотр · WASD — идти · Space — прыжок · C — присед · Shift — бег'
      : lang === 'en'
        ? 'Drag to look · WASD fly · Q/E height · Shift boost'
        : lang === 'vi'
          ? 'Kéo để nhìn · WASD bay · Q/E độ cao · Shift tăng tốc'
          : 'Мышь — обзор · WASD — полёт · Q/E — высота · Shift — быстрее';

  return (
    <div className="absolute inset-0">
      <SafeImage
        src={MEDIA_ASSETS.facadeFront}
        alt="198 Lê Ấm, Da Nang"
        className={`absolute inset-0 w-full h-full object-cover object-center transition-opacity duration-500 ${
          webglReady && !webglFailed ? 'opacity-0 pointer-events-none' : 'opacity-100'
        }`}
      />

      {!webglFailed && (
        <div
          ref={containerRef}
          className="absolute inset-0 w-full h-full"
          aria-label="Interactive 3D street of 198 Lê Ấm with humanoid character and day-night cycle"
        />
      )}

      {/* Optional compact Performance Telemetry bar (top-center, solid surface, zero blur) */}
      {!webglFailed && webglReady && graphicsSettings.showPerfHud && (
        <div className="pointer-events-none fixed top-3 left-1/2 -translate-x-1/2 z-20 flex items-center gap-3 px-3 h-8 rounded-md bg-[#0A0D14] border border-slate-700/90 text-[11px] font-mono text-slate-200 shadow-lg">
          <span className={hud.fps >= 50 ? 'text-emerald-400 font-bold' : hud.fps >= 30 ? 'text-amber-400 font-bold' : 'text-rose-400 font-bold'}>
            {hud.fps} FPS
          </span>
          <span className="text-slate-500">|</span>
          <span className="text-slate-300">{hud.frameMs} ms</span>
          <span className="text-slate-500">|</span>
          <span className="text-sky-400">{hud.drawCalls} DC</span>
        </div>
      )}

      {/* Subtle crosshair only in 1st-person mode */}
      {!webglFailed && webglReady && viewMode === 'first' && (
        <div className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-10 w-1.5 h-1.5 rounded-full bg-white/80 ring-1 ring-slate-900/60" />
      )}

      {/* TOP-LEFT: In-game Clock & Day-Night Lighting Controls (only when HUD expanded!) */}
      {!webglFailed && webglReady && hudVisible && (
        <div className="absolute top-14 left-3 z-20 rounded-xl bg-[#0B1220]/90 border border-white/15 px-3 py-2.5 text-slate-100 shadow-xl w-[228px] space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <ActivePhaseIcon className="w-4 h-4 text-amber-400 shrink-0" />
              <span className="font-mono text-base font-bold tracking-wide leading-none">
                {formatHourClock(hud.hour)}
              </span>
              <span className="text-[11px] font-medium text-slate-300 truncate">
                {phaseMeta[currentPhase].label}
              </span>
            </div>
            <button
              type="button"
              onClick={onToggleAutoTime}
              className={`w-6 h-6 rounded-md inline-flex items-center justify-center border cursor-pointer transition-colors ${
                autoTime
                  ? 'bg-emerald-600 border-emerald-500 text-white'
                  : 'bg-slate-800 border-slate-700 text-slate-300 hover:text-white'
              }`}
              title={autoTime ? 'Pause time' : 'Auto day/night cycle'}
            >
              {autoTime ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
            </button>
          </div>

          <input
            type="range"
            min={0}
            max={23.95}
            step={0.05}
            value={timeHour}
            onChange={(e) => {
              const val = Number(e.target.value);
              timeHourRef.current = val;
              onTimeHourChange?.(val);
            }}
            aria-label="Time of day"
            className="w-full h-1.5 accent-amber-400 cursor-pointer"
          />

          <div className="grid grid-cols-4 gap-1">
            {(['morning', 'day', 'evening', 'night'] as TimePresetId[]).map((preset) => {
              const active = currentPhase === preset;
              return (
                <button
                  key={preset}
                  type="button"
                  onClick={() => {
                    const targetH = TIME_PRESET_HOURS[preset];
                    timeHourRef.current = targetH;
                    onTimeHourChange?.(targetH);
                  }}
                  className={`h-6 rounded-md text-[10px] font-semibold cursor-pointer transition-colors border ${
                    active
                      ? 'bg-amber-400 text-[#0B1220] border-amber-300'
                      : 'bg-slate-800/90 text-slate-300 border-slate-700 hover:text-white'
                  }`}
                >
                  {phaseMeta[preset].label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* TOP-RIGHT: Compact Minimap & Compass (only when HUD expanded!) */}
      {!webglFailed && webglReady && hudVisible && (
        <div className="hidden sm:block absolute top-14 right-3 z-20 rounded-xl bg-[#0B1220]/90 border border-white/15 p-2 text-slate-100 shadow-xl w-[144px] space-y-1.5">
          <div className="flex items-center justify-between text-[10px] font-semibold text-slate-300 px-0.5">
            <span className="inline-flex items-center gap-1">
              <Compass className="w-3 h-3 text-emerald-400" />
              <span>Lê Ấm</span>
            </span>
            <span className="font-mono text-slate-400">
              {hud.headingDeg}°
            </span>
          </div>
          <svg
            viewBox="0 0 124 56"
            className="w-full h-[56px] rounded-md bg-slate-900 border border-slate-700/80 block"
            aria-label="Street minimap"
          >
            <path d="M31 0V56M62 0V56M93 0V56M0 28H124" stroke="#1E293B" strokeWidth="1" />
            <rect x="0" y="14" width="124" height="9" fill="#334155" />
            <rect x="0" y="23" width="124" height="16" fill="#475569" />
            <line x1="0" y1="31" x2="124" y2="31" stroke="#EAB308" strokeWidth="1" strokeDasharray="4 4" />
            <rect x="0" y="39" width="124" height="9" fill="#334155" />
            <rect x="54" y="4" width="16" height="10" rx="1.5" fill="#10B981" opacity="0.9" />
            <text x="62" y="11" textAnchor="middle" fill="#0B1220" fontSize="5.5" fontWeight="700">
              198
            </text>
            <g transform={`translate(${mapX}, ${mapZ}) rotate(${-hud.headingDeg + 180})`}>
              <path d="M0 0 L-5 -10 L5 -10 Z" fill="#38BDF8" opacity="0.32" />
              <circle cx="0" cy="0" r="3" fill="#38BDF8" stroke="#0B1220" strokeWidth="1" />
            </g>
          </svg>
          <div className="flex items-center justify-between font-mono text-[9.5px] text-slate-400 px-0.5">
            <span>X:{hud.x}m</span>
            <span>Z:{hud.z}m</span>
          </div>
        </div>
      )}

      {/* BOTTOM-LEFT: Compact Walk / Sprint / Height Touch Pad (only when HUD expanded!) */}
      {!webglFailed && webglReady && hudVisible && (
        <div className="absolute bottom-4 left-4 z-10 flex items-end gap-2">
          <div className="grid grid-cols-3 gap-1">
            <span />
            <button
              type="button"
              className={padBtnCls}
              aria-label="Forward"
              onPointerDown={() => setVirtualKey('KeyW', true)}
              onPointerUp={() => setVirtualKey('KeyW', false)}
              onPointerLeave={() => setVirtualKey('KeyW', false)}
              onPointerCancel={() => setVirtualKey('KeyW', false)}
            >
              <ArrowUp className="w-4 h-4" />
            </button>
            <button
              type="button"
              className={padBtnCls}
              aria-label="Sprint"
              title="Shift"
              onPointerDown={() => setVirtualKey('ShiftLeft', true)}
              onPointerUp={() => setVirtualKey('ShiftLeft', false)}
              onPointerLeave={() => setVirtualKey('ShiftLeft', false)}
              onPointerCancel={() => setVirtualKey('ShiftLeft', false)}
            >
              <Zap className="w-3.5 h-3.5 text-amber-400" />
            </button>
            <button
              type="button"
              className={padBtnCls}
              aria-label="Left"
              onPointerDown={() => setVirtualKey('KeyA', true)}
              onPointerUp={() => setVirtualKey('KeyA', false)}
              onPointerLeave={() => setVirtualKey('KeyA', false)}
              onPointerCancel={() => setVirtualKey('KeyA', false)}
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              className={padBtnCls}
              aria-label="Back"
              onPointerDown={() => setVirtualKey('KeyS', true)}
              onPointerUp={() => setVirtualKey('KeyS', false)}
              onPointerLeave={() => setVirtualKey('KeyS', false)}
              onPointerCancel={() => setVirtualKey('KeyS', false)}
            >
              <ArrowDown className="w-4 h-4" />
            </button>
            <button
              type="button"
              className={padBtnCls}
              aria-label="Right"
              onPointerDown={() => setVirtualKey('KeyD', true)}
              onPointerUp={() => setVirtualKey('KeyD', false)}
              onPointerLeave={() => setVirtualKey('KeyD', false)}
              onPointerCancel={() => setVirtualKey('KeyD', false)}
            >
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          {viewMode === 'fly' ? (
            <div className="flex flex-col gap-1">
              <button
                type="button"
                className={padBtnCls}
                aria-label="Up"
                title="E / Space"
                onPointerDown={() => setVirtualKey('KeyE', true)}
                onPointerUp={() => setVirtualKey('KeyE', false)}
                onPointerLeave={() => setVirtualKey('KeyE', false)}
                onPointerCancel={() => setVirtualKey('KeyE', false)}
              >
                <ChevronUp className="w-4 h-4" />
              </button>
              <button
                type="button"
                className={padBtnCls}
                aria-label="Down"
                title="Q / C"
                onPointerDown={() => setVirtualKey('KeyQ', true)}
                onPointerUp={() => setVirtualKey('KeyQ', false)}
                onPointerLeave={() => setVirtualKey('KeyQ', false)}
                onPointerCancel={() => setVirtualKey('KeyQ', false)}
              >
                <ChevronDown className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-1">
              <button
                type="button"
                className={`${padBtnCls} ${hud.isAirborne ? 'border-sky-400 text-sky-300' : ''}`}
                aria-label="Jump"
                title="Space — Прыжок"
                onPointerDown={() => triggerJumpRef.current?.()}
              >
                <ChevronUp className="w-4 h-4" />
              </button>
              <button
                type="button"
                className={`${padBtnCls} ${hud.isCrouching ? 'bg-sky-600 border-sky-400 text-white' : ''}`}
                aria-label="Crouch"
                title="C / Ctrl — Присесть"
                onPointerDown={() => {
                  if (controlsSettingsRef.current.crouchMode === 'hold') {
                    setVirtualKey('KeyC', true);
                  } else {
                    toggleCrouchRef.current?.();
                  }
                }}
                onPointerUp={() => setVirtualKey('KeyC', false)}
                onPointerLeave={() => setVirtualKey('KeyC', false)}
                onPointerCancel={() => setVirtualKey('KeyC', false)}
              >
                <ChevronDown className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      )}

      {/* BOTTOM-CENTER: Minimal Player Status HUD (only when HUD expanded!) */}
      {!webglFailed && webglReady && hudVisible && (
        <div className="pointer-events-none hidden md:flex flex-col items-center gap-1.5 absolute bottom-4 left-1/2 -translate-x-1/2 z-10">
          <div className="flex items-center gap-3 px-3.5 py-1.5 rounded-md bg-[#0A0D14] border border-white/15 text-[11px] font-medium text-slate-200 whitespace-nowrap">
            <span className="text-emerald-400 font-semibold">{hud.zone}</span>
            {viewMode !== 'fly' && (
              <>
                <span className="text-[10px] font-mono uppercase tracking-wider px-1.5 py-0.5 rounded bg-slate-800 text-sky-300 border border-slate-700">
                  {hud.isAirborne
                    ? lang === 'en'
                      ? 'AIR'
                      : lang === 'vi'
                        ? 'NHẢY'
                        : 'ПРЫЖОК'
                    : hud.isCrouching
                      ? lang === 'en'
                        ? 'CROUCH'
                        : lang === 'vi'
                          ? 'NGỒI'
                          : 'ПРИСЕД'
                      : lang === 'en'
                        ? 'STAND'
                        : lang === 'vi'
                          ? 'ĐỨNG'
                          : 'СТОЯ'}
                </span>
                <span className="flex items-center gap-1.5">
                  <Zap className="w-3 h-3 text-amber-400" />
                  <span className="w-16 h-1.5 rounded-sm bg-slate-800 overflow-hidden block">
                    <span
                      className={`h-full block transition-all duration-100 ${
                        hud.stamina > 25 ? 'bg-amber-400' : 'bg-rose-500'
                      }`}
                      style={{ width: `${hud.stamina}%` }}
                    />
                  </span>
                </span>
              </>
            )}
          </div>
          <div className="px-3 py-1 rounded-md bg-[#0A0D14] border border-white/10 text-[10.5px] font-medium text-slate-300 whitespace-nowrap">
            {compactHint}
          </div>
        </div>
      )}
    </div>
  );
}
