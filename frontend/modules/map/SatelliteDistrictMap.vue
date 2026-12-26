<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import * as maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { doc, setDoc } from 'firebase/firestore';
import {
  ArrowDown,
  ArrowUp,
  Compass,
  Crosshair,
  Footprints,
  Globe,
  Grid3X3,
  MapPin,
  Minus,
  MousePointerClick,
  PanelLeftOpen,
  Plane,
  Plus,
  Radar,
  X,
} from 'lucide-vue-next';
import {
  buildDistrictFillColorExpr,
  buildDistrictFillOpacityExpr,
  buildDrawnShapesGeoJson,
  buildHoaXuanFillOpacityExpr,
  buildViewportMetricGridGeoJson,
  computeAltitudeTelemetry,
  DEFAULT_MAP_BIOMES,
  parseStoredDrawnShapes,
  worldBiomeRegistry,
  type AltitudeTelemetry,
  type MapBiomesState,
  type MapDrawTool,
  type MapDrawnShape,
} from '@engine/index';
import {
  buildAllDistrictsGeoJson,
  buildDistrictLabelsGeoJson,
  buildHoaXuanWardGeoJson,
  DANANG_DISTRICTS,
  getAllRealDistrictRings,
  HERO_COORDS,
  type DistrictDefinition,
} from '@engine/world/danangDistricts';
import {
  createVolumetricFogLayer,
  type VolumetricFogController,
} from '@engine/world/VolumetricFogLayer';
import {
  buildDioramaSlabRimGeoJson,
  buildExtrudedGridRibsGeoJson,
  buildGeoOverridesGeoJson,
  buildGridSectorsGeoJson,
  buildSectorExportGeoJson,
  generateDanangGridSectors,
  loadGeoCalibrationBundle,
  saveGeoCalibrationBundle,
  type GeoCalibrationBundle,
  type GridCellSizeMeters,
  type GridSectorCell,
  type SectorOverrideAction,
  type SectorOverrideRecord,
} from '@engine/world/GridScannerEngine';
import {
  applyPoseToMapCamera,
  buildPlayerAvatarGeoJson,
  DAD_ORBIT_START,
  DAD_RUNWAY_SPAWN,
  normalizeDeg,
  stepFirstPersonPose,
  WALK_EYE_HEIGHT_M,
  type MapCameraMode,
  type MapPlayerPose,
} from '@engine/world/MapFirstPersonController';
import { db } from '@frontend/lib/firebase';
import { useAppI18n } from '@frontend/i18n';
import { useThemeStore } from '@frontend/base/themeStore';
import MapControlSidebar from '@frontend/modules/map/MapControlSidebar.vue';
import GridScannerPanel from '@frontend/modules/map/GridScannerPanel.vue';
import { mapClasses } from '@frontend/modules/map/mapClasses';
import type { MapFocusTarget } from '@frontend/modules/search/omniSearchIndex';

if (typeof window !== 'undefined') {
  maplibregl.setWorkerUrl('/maplibre-gl-worker.js');
}

const props = defineProps<{
  focusTarget?: MapFocusTarget | null;
}>();

const emit = defineEmits<{
  (e: 'openBuilding3D'): void;
  (e: 'openSettings'): void;
  (e: 'clearFocus'): void;
}>();

const { lang } = useAppI18n();
const { meta: themeMeta, effects: themeEffects } = useThemeStore();

const BIOMES_KEY = 'leam_map_biomes_v3';
const MARKUP_KEY = 'leam_custom_markup_v2';

function loadBiomes(): MapBiomesState {
  const base: MapBiomesState = { ...DEFAULT_MAP_BIOMES };
  if (typeof window === 'undefined') return base;
  try {
    const raw = window.localStorage.getItem(BIOMES_KEY);
    if (!raw) return base;
    const parsed = JSON.parse(raw) as Partial<MapBiomesState>;
    return { ...base, ...parsed };
  } catch {
    return base;
  }
}

function loadShapes(): MapDrawnShape[] {
  if (typeof window === 'undefined') return [];
  try {
    return parseStoredDrawnShapes(window.localStorage.getItem(MARKUP_KEY));
  } catch {
    return [];
  }
}

const initialCalibration = loadGeoCalibrationBundle();

const mapContainer = ref<HTMLDivElement | null>(null);
const sidebarOpen = ref(typeof window !== 'undefined' ? window.innerWidth >= 1120 : true);
const is3D = ref(true);
const showGrid = ref(true);
const activeDistrictId = ref<DistrictDefinition['id']>('all-danang');
const drawTool = ref<MapDrawTool>('none');
const biomes = ref<MapBiomesState>(loadBiomes());
const drawnShapes = ref<MapDrawnShape[]>(loadShapes());
const draftPoints = ref<Array<[number, number]>>([]);
const telemetry = ref<AltitudeTelemetry>(computeAltitudeTelemetry(DAD_ORBIT_START.zoom));
const gridScaleLabel = ref('500 м / 100 м');

// ── Walk (1.7m) + Fly + Orbit Mode on Unified Map ──────────────────────────
const cameraMode = ref<MapCameraMode>(props.focusTarget ? 'orbit' : 'walk');
const playerPose = ref<MapPlayerPose>({ ...DAD_RUNWAY_SPAWN });
const pointerLocked = ref(false);
const joystickKnob = ref({ x: 0, y: 0, active: false });
const touchVerticalInput = ref(0); // -1 descend, +1 climb

// ── Grid Scanner & Geo Override + 2.5D Diorama Packaging State ─────────────
const scannerPanelOpen = ref(false);
const scannerEnabled = ref(false);
const cellSizeM = ref<GridCellSizeMeters>(initialCalibration.cellSizeM);
const dadWaterProtection = ref<boolean>(initialCalibration.dadWaterProtection);
const dioramaExtrusion = ref<boolean>(initialCalibration.dioramaExtrusion);
const sectorOverrides = ref<Record<string, SectorOverrideRecord>>({
  ...initialCalibration.overrides,
});
const selectedSectorId = ref<string | null>(null);
const hoveredSectorId = ref<string | null>(null);
const maskDrawMode = ref(false);
const maskDraftCorner = ref<[number, number] | null>(null);
const cloudSyncLabel = ref('');

const gridCells = computed<GridSectorCell[]>(() =>
  generateDanangGridSectors(cellSizeM.value, sectorOverrides.value, dadWaterProtection.value),
);

const selectedSector = computed<GridSectorCell | null>(
  () => gridCells.value.find((c) => c.id === selectedSectorId.value) ?? null,
);

const hoveredSector = computed<GridSectorCell | null>(
  () => gridCells.value.find((c) => c.id === hoveredSectorId.value) ?? null,
);

const selectedOverride = computed<SectorOverrideRecord | undefined>(() =>
  selectedSectorId.value ? sectorOverrides.value[selectedSectorId.value] : undefined,
);

const currentPlayerSector = computed<GridSectorCell | null>(() => {
  const { lng, lat } = playerPose.value;
  return (
    gridCells.value.find(
      (c) => lng >= c.bbox[0] && lng <= c.bbox[2] && lat >= c.bbox[1] && lat <= c.bbox[3],
    ) ?? null
  );
});

const headingCompass = computed(() => {
  const h = ((Math.round(playerPose.value.yawDeg) % 360) + 360) % 360;
  return `${String(h).padStart(3, '0')}°`;
});

let map: maplibregl.Map | null = null;
let mapLoaded = false;
let focusMarker: maplibregl.Marker | null = null;
let fogController: VolumetricFogController | null = null;
let rafLoop = 0;
let lastFrameMs = 0;
let bobPhaseSec = 0;
let dragLooking = false;
let lastLookX = 0;
let lastLookY = 0;
let joyPointerId: number | null = null;
let joyOrigin = { x: 0, y: 0 };
const pressedKeys = new Set<string>();

// ── Calibration Persistence ────────────────────────────────────────────────
function persistCalibration(): void {
  const bundle: GeoCalibrationBundle = {
    version: 1,
    cellSizeM: cellSizeM.value,
    dadWaterProtection: dadWaterProtection.value,
    dioramaExtrusion: dioramaExtrusion.value,
    overrides: sectorOverrides.value,
  };
  saveGeoCalibrationBundle(bundle);
}

async function syncCalibrationToCloud(): Promise<void> {
  if (!db) {
    cloudSyncLabel.value = 'Локально';
    window.setTimeout(() => {
      cloudSyncLabel.value = '';
    }, 1800);
    return;
  }
  cloudSyncLabel.value = '...';
  try {
    await setDoc(
      doc(db, 'mapCalibration', 'danang_v1'),
      {
        version: 1,
        cellSizeM: cellSizeM.value,
        dadWaterProtection: dadWaterProtection.value,
        dioramaExtrusion: dioramaExtrusion.value,
        overrides: sectorOverrides.value,
        updatedAt: new Date().toISOString(),
      },
      { merge: true },
    );
    cloudSyncLabel.value = 'OK';
  } catch {
    cloudSyncLabel.value = 'Local OK';
  }
  window.setTimeout(() => {
    cloudSyncLabel.value = '';
  }, 2200);
}

// ── Map Layer Sync Helpers ─────────────────────────────────────────────────
function updateMetricGrid(): void {
  if (!map || !map.isStyleLoaded()) return;
  const src = map.getSource('viewport-metric-grid') as maplibregl.GeoJSONSource | undefined;
  if (!src) return;
  const b = map.getBounds();
  const res = buildViewportMetricGridGeoJson(
    { west: b.getWest(), south: b.getSouth(), east: b.getEast(), north: b.getNorth() },
    map.getZoom(),
  );
  src.setData(res.geojson);
  gridScaleLabel.value = res.meta.tierLabel;
  for (const id of ['viewport-grid-sub', 'viewport-grid-major', 'viewport-grid-labels']) {
    if (map.getLayer(id)) {
      map.setLayoutProperty(id, 'visibility', showGrid.value ? 'visible' : 'none');
    }
  }
}

function updateDrawnSource(): void {
  if (!map || !map.isStyleLoaded()) return;
  const src = map.getSource('custom-drawn-shapes') as maplibregl.GeoJSONSource | undefined;
  if (!src) return;
  src.setData(buildDrawnShapesGeoJson(drawnShapes.value, draftPoints.value, drawTool.value));
}

function updateGridScannerLayers(): void {
  if (!map || !mapLoaded) return;
  const sectorsSrc = map.getSource('grid-scanner-source') as maplibregl.GeoJSONSource | undefined;
  if (sectorsSrc) {
    sectorsSrc.setData(
      buildGridSectorsGeoJson(gridCells.value, selectedSectorId.value, hoveredSectorId.value),
    );
  }
  const ribsSrc = map.getSource('grid-scanner-ribs-source') as maplibregl.GeoJSONSource | undefined;
  if (ribsSrc) {
    ribsSrc.setData(buildExtrudedGridRibsGeoJson(gridCells.value, selectedSectorId.value));
  }
  const vis = scannerEnabled.value ? 'visible' : 'none';
  for (const id of [
    'grid-scanner-fill',
    'grid-scanner-line',
    'grid-scanner-labels',
    'grid-scanner-3d-ribs',
  ]) {
    if (map.getLayer(id)) {
      const layerVis =
        id === 'grid-scanner-3d-ribs'
          ? scannerEnabled.value && dioramaExtrusion.value
            ? 'visible'
            : 'none'
          : vis;
      map.setLayoutProperty(id, 'visibility', layerVis);
    }
  }
}

function updateGeoOverridesLayers(): void {
  if (!map || !mapLoaded) return;
  const src = map.getSource('geo-overrides-source') as maplibregl.GeoJSONSource | undefined;
  if (src) {
    src.setData(
      buildGeoOverridesGeoJson(gridCells.value, sectorOverrides.value, dadWaterProtection.value),
    );
  }
}

function updateDioramaSlabVisibility(): void {
  if (!map || !mapLoaded) return;
  const vis = dioramaExtrusion.value ? 'visible' : 'none';
  for (const id of ['danang-diorama-shadow', 'danang-diorama-rim']) {
    if (map.getLayer(id)) {
      map.setLayoutProperty(id, 'visibility', vis);
    }
  }
  updateGridScannerLayers();
}

function updatePlayerAvatarLayer(): void {
  if (!map || !mapLoaded) return;
  const src = map.getSource('player-avatar-source') as maplibregl.GeoJSONSource | undefined;
  if (src) {
    src.setData(buildPlayerAvatarGeoJson(playerPose.value));
  }
  const showAvatar = cameraMode.value === 'orbit' ? 'visible' : 'none';
  for (const id of ['player-avatar-cone', 'player-avatar-dot']) {
    if (map.getLayer(id)) {
      map.setLayoutProperty(id, 'visibility', showAvatar);
    }
  }
}

function syncBiomesToMap(): void {
  if (!map || !map.isStyleLoaded()) return;
  worldBiomeRegistry.syncToMap(map, biomes.value, {
    showBlocksZone: true,
    showRoadsZone: true,
    showBuildingsZone: true,
    showLabels: true,
    is3D: is3D.value || cameraMode.value !== 'orbit',
    buildingHeightScale: 1,
  });
}

// ── Camera Mode Switching: Orbit | Walk (1.7m) | Fly ───────────────────────
function setMapNativeInteractions(enabled: boolean): void {
  if (!map) return;
  if (enabled) {
    map.dragPan.enable();
    map.dragRotate.enable();
    map.scrollZoom.enable();
    map.doubleClickZoom.enable();
    map.touchZoomRotate.enable();
    map.keyboard.enable();
  } else {
    map.dragPan.disable();
    map.dragRotate.disable();
    map.scrollZoom.disable();
    map.doubleClickZoom.disable();
    map.touchZoomRotate.disable();
    map.keyboard.disable();
  }
}

function exitPointerLockIfNeeded(): void {
  if (typeof document !== 'undefined' && document.pointerLockElement) {
    try {
      document.exitPointerLock();
    } catch {
      // ignore
    }
  }
  pointerLocked.value = false;
}

function requestCanvasPointerLock(): void {
  if (!map || cameraMode.value === 'orbit') return;
  const canvas = map.getCanvas();
  if (typeof document !== 'undefined' && document.pointerLockElement === canvas) {
    exitPointerLockIfNeeded();
    return;
  }
  try {
    canvas.requestPointerLock?.();
  } catch {
    // fallback drag-to-look remains active
  }
}

function setCameraMode(next: MapCameraMode, snapPose?: Partial<MapPlayerPose>): void {
  const prev = cameraMode.value;
  cameraMode.value = next;

  if (!map || !mapLoaded) {
    if (snapPose) playerPose.value = { ...playerPose.value, ...snapPose };
    return;
  }

  if (next === 'orbit') {
    exitPointerLockIfNeeded();
    setMapNativeInteractions(true);
    updatePlayerAvatarLayer();
    map.easeTo({
      center: [playerPose.value.lng, playerPose.value.lat],
      zoom: Math.min(16.2, Math.max(13.8, map.getZoom() - 2.6)),
      pitch: is3D.value ? 56 : 0,
      bearing: playerPose.value.yawDeg,
      duration: 650,
    });
    return;
  }

  // Entering Walk (1.7m) or Fly
  is3D.value = true;
  setMapNativeInteractions(false);
  syncBiomesToMap();

  const center = map.getCenter();
  const distFromPoseDeg = Math.hypot(
    center.lng - playerPose.value.lng,
    center.lat - playerPose.value.lat,
  );

  // If user panned far away while in Orbit, drop player at the current map focus (unless explicit snapPose)
  const useCenter = prev === 'orbit' && !snapPose && distFromPoseDeg > 0.008;
  const nextLng = snapPose?.lng ?? (useCenter ? center.lng : playerPose.value.lng);
  const nextLat = snapPose?.lat ?? (useCenter ? center.lat : playerPose.value.lat);
  const nextYaw = snapPose?.yawDeg ?? (prev === 'orbit' ? normalizeDeg(map.getBearing()) : playerPose.value.yawDeg);
  const nextAlt =
    next === 'walk'
      ? WALK_EYE_HEIGHT_M
      : snapPose?.altitudeM ?? (prev === 'walk' ? 44 : Math.max(24, playerPose.value.altitudeM));
  const nextPitch =
    snapPose?.pitchDeg ?? (next === 'walk' ? 82.5 : Math.min(76, Math.max(48, playerPose.value.pitchDeg)));

  playerPose.value = {
    lng: nextLng,
    lat: nextLat,
    altitudeM: nextAlt,
    yawDeg: nextYaw,
    pitchDeg: nextPitch,
    speedMps: 0,
    isGrounded: next === 'walk',
    colliding: false,
  };

  applyPoseToMapCamera(map, next, playerPose.value, bobPhaseSec);
  updatePlayerAvatarLayer();
}

function respawnOnDadRunway(targetMode: MapCameraMode = 'walk'): void {
  playerPose.value = { ...DAD_RUNWAY_SPAWN };
  if (targetMode === 'orbit') {
    cameraMode.value = 'orbit';
    exitPointerLockIfNeeded();
    setMapNativeInteractions(true);
    updatePlayerAvatarLayer();
    map?.flyTo({
      center: DAD_ORBIT_START.center,
      zoom: DAD_ORBIT_START.zoom,
      pitch: is3D.value ? DAD_ORBIT_START.pitch : 0,
      bearing: DAD_ORBIT_START.bearing,
      duration: 850,
    });
  } else {
    setCameraMode(targetMode, {
      ...DAD_RUNWAY_SPAWN,
      altitudeM: targetMode === 'walk' ? WALK_EYE_HEIGHT_M : 46,
      pitchDeg: targetMode === 'walk' ? 82.5 : 74,
    });
  }
}

// ── Biomes & Districts ─────────────────────────────────────────────────────
function toggleBiome(key: keyof MapBiomesState): void {
  biomes.value = { ...biomes.value, [key]: !biomes.value[key] };
}

function setAllBiomes(enabled: boolean): void {
  const next = { ...biomes.value };
  (Object.keys(next) as Array<keyof MapBiomesState>).forEach((k) => {
    next[k] = enabled;
  });
  biomes.value = next;
}

function syncDistrictFillZones(): void {
  if (!map || !mapLoaded || !map.getLayer('all-districts-fill')) return;
  const lod = worldBiomeRegistry.getLodProfile();
  const isSpecificUrban =
    activeDistrictId.value !== 'all-danang' && activeDistrictId.value !== 'all-10km';
  map.setPaintProperty(
    'all-districts-fill',
    'fill-color',
    buildDistrictFillColorExpr(activeDistrictId.value, '#0F172A'),
  );
  map.setPaintProperty(
    'all-districts-fill',
    'fill-opacity',
    buildDistrictFillOpacityExpr({
      activeDistrictId: activeDistrictId.value,
      hoveredDistrictId: null,
      isSpecificUrban,
      zoneIntensity: 0.35,
      lod,
    }),
  );
}

function selectDistrict(id: DistrictDefinition['id']): void {
  activeDistrictId.value = id;
  syncDistrictFillZones();
  const dist = DANANG_DISTRICTS.find((d) => d.id === id);
  if (!dist || !map) return;

  if (cameraMode.value !== 'orbit') {
    exitPointerLockIfNeeded();
    cameraMode.value = 'orbit';
    setMapNativeInteractions(true);
    updatePlayerAvatarLayer();
  }
  map.flyTo({
    center: dist.center,
    zoom: dist.zoom,
    pitch: is3D.value ? 52 : 0,
    duration: 900,
  });
}

function flyAirport(): void {
  respawnOnDadRunway(cameraMode.value === 'orbit' ? 'walk' : cameraMode.value);
}

function applyFocusTarget(target: MapFocusTarget | null): void {
  if (focusMarker) {
    focusMarker.remove();
    focusMarker = null;
  }
  if (!target || !map || !mapLoaded) return;

  if (cameraMode.value !== 'orbit') {
    exitPointerLockIfNeeded();
    cameraMode.value = 'orbit';
    setMapNativeInteractions(true);
    updatePlayerAvatarLayer();
  }

  if (!biomes.value.cityPoiBiomes) {
    biomes.value = { ...biomes.value, cityPoiBiomes: true };
  }

  const el = document.createElement('div');
  el.className =
    'flex items-center gap-1.5 rounded-lg border border-sky-300 bg-[#0B1220]/95 px-2.5 py-1 text-[11px] font-semibold text-white shadow-2xl backdrop-blur';
  const dot = document.createElement('span');
  dot.className = 'size-2 shrink-0 rounded-full bg-sky-400';
  const label = document.createElement('span');
  label.textContent = target.title;
  el.appendChild(dot);
  el.appendChild(label);

  focusMarker = new maplibregl.Marker({ element: el, anchor: 'bottom' })
    .setLngLat(target.coords)
    .addTo(map);

  map.flyTo({
    center: target.coords,
    zoom: target.zoom,
    pitch: is3D.value ? 54 : 0,
    duration: 950,
  });
}

function toggle3D(): void {
  if (cameraMode.value !== 'orbit') {
    setCameraMode('orbit');
    return;
  }
  is3D.value = !is3D.value;
  map?.easeTo({ pitch: is3D.value ? 52 : 0, duration: 450 });
  syncBiomesToMap();
}

function clearDrawn(): void {
  drawnShapes.value = [];
  draftPoints.value = [];
  updateDrawnSource();
}

function finishDraft(): void {
  if (drawTool.value === 'zone' && draftPoints.value.length >= 3) {
    drawnShapes.value = [
      ...drawnShapes.value,
      {
        id: `zone-${Date.now()}`,
        kind: 'zone',
        name: `Zone ${drawnShapes.value.length + 1}`,
        color: '#38BDF8',
        points: [...draftPoints.value],
      },
    ];
  } else if (drawTool.value === 'road' && draftPoints.value.length >= 2) {
    drawnShapes.value = [
      ...drawnShapes.value,
      {
        id: `road-${Date.now()}`,
        kind: 'road',
        name: `Road ${drawnShapes.value.length + 1}`,
        color: '#FACC15',
        points: [...draftPoints.value],
      },
    ];
  }
  draftPoints.value = [];
  updateDrawnSource();
}

// ── Grid Scanner Actions ───────────────────────────────────────────────────
function toggleScannerDock(): void {
  scannerPanelOpen.value = !scannerPanelOpen.value;
  if (scannerPanelOpen.value && !scannerEnabled.value) {
    scannerEnabled.value = true;
  }
}

function flyToSector(cell: GridSectorCell): void {
  selectedSectorId.value = cell.id;
  updateGridScannerLayers();
  if (!map) return;

  if (cameraMode.value !== 'orbit') {
    playerPose.value = {
      ...playerPose.value,
      lng: cell.center[0],
      lat: cell.center[1],
    };
    applyPoseToMapCamera(map, cameraMode.value, playerPose.value, bobPhaseSec);
    return;
  }

  const targetZoom = cell.cellSizeM === 250 ? 15.8 : cell.cellSizeM === 500 ? 14.8 : 13.8;
  map.flyTo({
    center: cell.center,
    zoom: targetZoom,
    pitch: is3D.value ? 52 : 0,
    duration: 700,
  });
}

function stepSector(delta: -1 | 1): void {
  const list = gridCells.value;
  if (!list.length) return;
  if (!scannerEnabled.value) scannerEnabled.value = true;
  const idx = list.findIndex((c) => c.id === selectedSectorId.value);
  const nextIdx = idx < 0 ? 0 : (idx + delta + list.length) % list.length;
  flyToSector(list[nextIdx]);
}

function jumpNextConflict(): void {
  const conflicts = gridCells.value.filter((c) => c.hasConflict);
  if (!conflicts.length) return;
  if (!scannerEnabled.value) scannerEnabled.value = true;
  const idx = conflicts.findIndex((c) => c.id === selectedSectorId.value);
  const next = conflicts[(idx + 1) % conflicts.length];
  flyToSector(next);
}

function applySectorAction(action: SectorOverrideAction): void {
  if (!selectedSectorId.value) return;
  const id = selectedSectorId.value;
  const prev = sectorOverrides.value[id];
  sectorOverrides.value = {
    ...sectorOverrides.value,
    [id]: {
      sectorId: id,
      status: 'override',
      action,
      customMasks: prev?.customMasks ?? [],
      updatedAt: new Date().toISOString(),
    },
  };
}

function markSelectedSectorOk(): void {
  if (!selectedSectorId.value) return;
  const id = selectedSectorId.value;
  const prev = sectorOverrides.value[id];
  sectorOverrides.value = {
    ...sectorOverrides.value,
    [id]: {
      sectorId: id,
      status: 'ok',
      action: prev?.action ?? 'none',
      customMasks: prev?.customMasks ?? [],
      updatedAt: new Date().toISOString(),
    },
  };
}

function clearSelectedSectorOverride(): void {
  if (!selectedSectorId.value) return;
  const next = { ...sectorOverrides.value };
  delete next[selectedSectorId.value];
  sectorOverrides.value = next;
  maskDrawMode.value = false;
  maskDraftCorner.value = null;
}

function clearSelectedSectorMasks(): void {
  if (!selectedSectorId.value) return;
  const prev = sectorOverrides.value[selectedSectorId.value];
  if (!prev) return;
  sectorOverrides.value = {
    ...sectorOverrides.value,
    [selectedSectorId.value]: {
      ...prev,
      customMasks: [],
      updatedAt: new Date().toISOString(),
    },
  };
}

function handleMaskDrawClick(lng: number, lat: number): void {
  if (!selectedSectorId.value) return;
  if (!maskDraftCorner.value) {
    maskDraftCorner.value = [lng, lat];
    return;
  }
  const [x1, y1] = maskDraftCorner.value;
  const w = Math.min(x1, lng);
  const e = Math.max(x1, lng);
  const s = Math.min(y1, lat);
  const n = Math.max(y1, lat);
  if (Math.abs(e - w) < 1e-6 || Math.abs(n - s) < 1e-6) {
    maskDraftCorner.value = null;
    return;
  }
  const id = selectedSectorId.value;
  const prev = sectorOverrides.value[id];
  const mask = {
    id: `mask-${Date.now()}`,
    label: `Маска ${(prev?.customMasks.length ?? 0) + 1}`,
    ring: [
      [w, s],
      [e, s],
      [e, n],
      [w, n],
      [w, s],
    ] as Array<[number, number]>,
  };
  sectorOverrides.value = {
    ...sectorOverrides.value,
    [id]: {
      sectorId: id,
      status: 'override',
      action: prev?.action ?? 'hide_water',
      customMasks: [...(prev?.customMasks ?? []), mask],
      updatedAt: new Date().toISOString(),
    },
  };
  maskDraftCorner.value = null;
  maskDrawMode.value = false;
}

async function copySelectedGeoJson(): Promise<void> {
  if (!selectedSector.value) return;
  const json = buildSectorExportGeoJson(selectedSector.value, selectedOverride.value);
  try {
    await navigator.clipboard.writeText(json);
  } catch {
    // ignore clipboard fallback
  }
}

function exportCalibrationJson(): void {
  const bundle: GeoCalibrationBundle = {
    version: 1,
    cellSizeM: cellSizeM.value,
    dadWaterProtection: dadWaterProtection.value,
    dioramaExtrusion: dioramaExtrusion.value,
    overrides: sectorOverrides.value,
  };
  const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `danang-geo-overrides-${cellSizeM.value}m.json`;
  a.click();
  URL.revokeObjectURL(url);
}

function importCalibrationJson(raw: string): void {
  try {
    const parsed = JSON.parse(raw) as Partial<GeoCalibrationBundle>;
    if (parsed.cellSizeM === 250 || parsed.cellSizeM === 500 || parsed.cellSizeM === 1000) {
      cellSizeM.value = parsed.cellSizeM;
    }
    if (typeof parsed.dadWaterProtection === 'boolean') {
      dadWaterProtection.value = parsed.dadWaterProtection;
    }
    if (typeof parsed.dioramaExtrusion === 'boolean') {
      dioramaExtrusion.value = parsed.dioramaExtrusion;
    }
    if (parsed.overrides && typeof parsed.overrides === 'object') {
      sectorOverrides.value = parsed.overrides;
    }
  } catch {
    // ignore malformed json
  }
}

// ── Watchers ───────────────────────────────────────────────────────────────
watch(
  biomes,
  (val) => {
    try {
      window.localStorage.setItem(BIOMES_KEY, JSON.stringify(val));
    } catch {
      // ignore
    }
    syncBiomesToMap();
  },
  { deep: true },
);

watch(showGrid, () => updateMetricGrid());

watch(
  drawnShapes,
  (val) => {
    try {
      window.localStorage.setItem(MARKUP_KEY, JSON.stringify(val));
    } catch {
      // ignore
    }
    updateDrawnSource();
  },
  { deep: true },
);

watch([scannerEnabled, cellSizeM, selectedSectorId, hoveredSectorId], () => {
  updateGridScannerLayers();
});

watch(
  [cellSizeM, dadWaterProtection, dioramaExtrusion, sectorOverrides],
  () => {
    persistCalibration();
    updateGeoOverridesLayers();
    updateDioramaSlabVisibility();
    updateGridScannerLayers();
  },
  { deep: true },
);

watch(
  () => props.focusTarget,
  (target) => {
    applyFocusTarget(target ?? null);
  },
);

watch(lang, (nextLang) => {
  if (!map || !mapLoaded) return;
  worldBiomeRegistry.updateLocalizedLabels(map, nextLang);
  const distLabelsSrc = map.getSource('district-labels') as maplibregl.GeoJSONSource | undefined;
  distLabelsSrc?.setData(buildDistrictLabelsGeoJson(nextLang));
});

watch(
  [themeMeta, () => themeEffects.value.fog],
  ([nextMeta, fogOn]) => {
    if (!map || !mapLoaded) return;
    fogController?.setPalette(nextMeta.fog, fogOn);
    if (map.getLayer('all-districts-line')) {
      map.setPaintProperty('all-districts-line', 'line-color', nextMeta.fog.outlineColor);
    }
    if (map.getLayer('district-labels-layer')) {
      map.setPaintProperty('district-labels-layer', 'text-color', nextMeta.fog.labelColor);
      map.setPaintProperty('district-labels-layer', 'text-halo-color', nextMeta.fog.labelHalo);
    }
  },
);

// ── Main Keyboard + Walk/Fly Animation Loop ────────────────────────────────
function startMainLoop(): void {
  lastFrameMs = performance.now();
  const step = (now: number) => {
    const dtSec = Math.min(0.05, Math.max(0.001, (now - lastFrameMs) / 1000));
    lastFrameMs = now;

    if (map && mapLoaded) {
      if (cameraMode.value === 'orbit') {
        if (pressedKeys.size > 0) {
          const speed = pressedKeys.has('ShiftLeft') || pressedKeys.has('ShiftRight') ? 22 : 10;
          let dx = 0;
          let dy = 0;
          if (pressedKeys.has('KeyW') || pressedKeys.has('ArrowUp')) dy -= speed;
          if (pressedKeys.has('KeyS') || pressedKeys.has('ArrowDown')) dy += speed;
          if (pressedKeys.has('KeyA') || pressedKeys.has('ArrowLeft')) dx -= speed;
          if (pressedKeys.has('KeyD') || pressedKeys.has('ArrowRight')) dx += speed;
          if (dx !== 0 || dy !== 0) map.panBy([dx, dy], { animate: false });
          if (pressedKeys.has('KeyQ')) map.setBearing(map.getBearing() - 1.4);
          if (pressedKeys.has('KeyE')) map.setBearing(map.getBearing() + 1.4);
          if (pressedKeys.has('KeyR')) map.setPitch(Math.min(82, map.getPitch() + 1.1));
          if (pressedKeys.has('KeyF')) map.setPitch(Math.max(0, map.getPitch() - 1.1));
        }
      } else {
        // First-Person Walk (1.7m) or Fly directly on the live 3D map
        let forward = 0;
        let right = 0;
        let vertical = touchVerticalInput.value;
        let yawDeltaKeys = 0;

        if (pressedKeys.has('KeyW') || pressedKeys.has('ArrowUp')) forward += 1;
        if (pressedKeys.has('KeyS') || pressedKeys.has('ArrowDown')) forward -= 1;
        if (pressedKeys.has('KeyD') || pressedKeys.has('ArrowRight')) right += 1;
        if (pressedKeys.has('KeyA') || pressedKeys.has('ArrowLeft')) right -= 1;

        if (cameraMode.value === 'fly') {
          if (pressedKeys.has('Space') || pressedKeys.has('KeyE')) vertical += 1;
          if (pressedKeys.has('KeyC') || pressedKeys.has('KeyQ') || pressedKeys.has('ControlLeft')) {
            vertical -= 1;
          }
        } else {
          if (pressedKeys.has('KeyQ')) yawDeltaKeys -= 1;
          if (pressedKeys.has('KeyE')) yawDeltaKeys += 1;
        }

        if (joystickKnob.value.active) {
          forward += -joystickKnob.value.y;
          right += joystickKnob.value.x;
        }

        const sprint = pressedKeys.has('ShiftLeft') || pressedKeys.has('ShiftRight');
        const hasMovement =
          Math.abs(forward) > 0.01 ||
          Math.abs(right) > 0.01 ||
          Math.abs(vertical) > 0.01 ||
          Math.abs(yawDeltaKeys) > 0.01;

        if (hasMovement) {
          bobPhaseSec += dtSec;
          playerPose.value = stepFirstPersonPose(
            map,
            cameraMode.value,
            playerPose.value,
            { forward, right, vertical, yawDeltaKeys, sprint },
            dtSec,
            bobPhaseSec,
          );
          if (scannerEnabled.value && currentPlayerSector.value) {
            hoveredSectorId.value = currentPlayerSector.value.id;
            if (!selectedSectorId.value) {
              selectedSectorId.value = currentPlayerSector.value.id;
            }
          }
        } else if (playerPose.value.speedMps !== 0) {
          playerPose.value = { ...playerPose.value, speedMps: 0, colliding: false };
        }
      }
    }

    rafLoop = window.requestAnimationFrame(step);
  };
  rafLoop = window.requestAnimationFrame(step);
}

// ── Mouse / Touch Drag-to-Look & Pointer Lock ──────────────────────────────
function applyLookDelta(dx: number, dy: number): void {
  if (!map || !mapLoaded || cameraMode.value === 'orbit') return;
  const sensitivity = pointerLocked.value ? 0.14 : 0.24;
  const minPitch = cameraMode.value === 'walk' ? 46 : 12;
  const nextYaw = normalizeDeg(playerPose.value.yawDeg + dx * sensitivity);
  const nextPitch = Math.min(84.6, Math.max(minPitch, playerPose.value.pitchDeg - dy * sensitivity));
  playerPose.value = {
    ...playerPose.value,
    yawDeg: nextYaw,
    pitchDeg: nextPitch,
  };
  applyPoseToMapCamera(map, cameraMode.value, playerPose.value, bobPhaseSec);
}

function onCanvasPointerDown(e: PointerEvent): void {
  if (cameraMode.value === 'orbit' || maskDrawMode.value || drawTool.value !== 'none') return;
  if (e.button !== 0 && e.pointerType === 'mouse') return;
  dragLooking = true;
  lastLookX = e.clientX;
  lastLookY = e.clientY;
}

function onWindowPointerMove(e: PointerEvent): void {
  if (cameraMode.value === 'orbit') return;
  if (pointerLocked.value) {
    applyLookDelta(e.movementX, e.movementY);
    return;
  }
  if (!dragLooking) return;
  const dx = e.clientX - lastLookX;
  const dy = e.clientY - lastLookY;
  lastLookX = e.clientX;
  lastLookY = e.clientY;
  applyLookDelta(dx, dy);
}

function onWindowPointerUp(): void {
  dragLooking = false;
}

function onPointerLockChange(): void {
  if (!map) {
    pointerLocked.value = false;
    return;
  }
  pointerLocked.value = document.pointerLockElement === map.getCanvas();
}

// ── Virtual Touch Joystick ─────────────────────────────────────────────────
function onJoyPointerDown(e: PointerEvent): void {
  e.stopPropagation();
  const target = e.currentTarget as HTMLElement;
  target.setPointerCapture(e.pointerId);
  joyPointerId = e.pointerId;
  const rect = target.getBoundingClientRect();
  joyOrigin = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
  joystickKnob.value = { x: 0, y: 0, active: true };
}

function onJoyPointerMove(e: PointerEvent): void {
  if (joyPointerId !== e.pointerId) return;
  const maxR = 34;
  const dx = e.clientX - joyOrigin.x;
  const dy = e.clientY - joyOrigin.y;
  const dist = Math.hypot(dx, dy);
  const clamped = Math.min(maxR, dist);
  const angle = Math.atan2(dy, dx);
  const nx = dist > 1 ? (Math.cos(angle) * clamped) / maxR : 0;
  const ny = dist > 1 ? (Math.sin(angle) * clamped) / maxR : 0;
  joystickKnob.value = { x: nx, y: ny, active: true };
}

function onJoyPointerUp(e: PointerEvent): void {
  if (joyPointerId !== e.pointerId) return;
  joyPointerId = null;
  joystickKnob.value = { x: 0, y: 0, active: false };
}

function onKeyDown(e: KeyboardEvent): void {
  const tag = (e.target as HTMLElement | null)?.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

  if (e.code === 'Escape') {
    if (maskDrawMode.value) {
      maskDrawMode.value = false;
      maskDraftCorner.value = null;
      return;
    }
    if (drawTool.value !== 'none') {
      drawTool.value = 'none';
      draftPoints.value = [];
      updateDrawnSource();
      return;
    }
    exitPointerLockIfNeeded();
    emit('openSettings');
    return;
  }

  if (e.code === 'KeyV') {
    setCameraMode(cameraMode.value === 'fly' ? 'walk' : 'fly');
    return;
  }

  if (e.code === 'Enter' && drawTool.value !== 'none') {
    finishDraft();
    return;
  }

  if (
    cameraMode.value !== 'orbit' &&
    (e.code === 'Space' ||
      e.code === 'ArrowUp' ||
      e.code === 'ArrowDown' ||
      e.code === 'ArrowLeft' ||
      e.code === 'ArrowRight')
  ) {
    e.preventDefault();
  }

  pressedKeys.add(e.code);
}

function onKeyUp(e: KeyboardEvent): void {
  pressedKeys.delete(e.code);
}

onMounted(() => {
  if (!mapContainer.value) return;
  void worldBiomeRegistry.hydrateFromBackend();

  map = new maplibregl.Map({
    container: mapContainer.value,
    style: 'https://tiles.openfreemap.org/styles/positron',
    center: DAD_ORBIT_START.center,
    zoom: DAD_ORBIT_START.zoom,
    pitch: DAD_ORBIT_START.pitch,
    bearing: DAD_ORBIT_START.bearing,
    maxPitch: 85,
    attributionControl: false,
  });

  const canvas = map.getCanvas();
  canvas.addEventListener('pointerdown', onCanvasPointerDown);
  canvas.addEventListener('dblclick', () => {
    if (cameraMode.value !== 'orbit') requestCanvasPointerLock();
  });

  map.on('load', () => {
    if (!map) return;
    const lod = worldBiomeRegistry.getLodProfile();

    // 0. Ensure the 'openfreemap' vector tile source exists
    if (!map.getSource('openfreemap')) {
      map.addSource('openfreemap', {
        type: 'vector',
        url: 'https://tiles.openfreemap.org/planet',
      });
    }

    // 1. District zones source & Altitude-LOD colored fills
    map.addSource('all-districts', {
      type: 'geojson',
      data: buildAllDistrictsGeoJson(null),
    });
    map.addLayer({
      id: 'all-districts-fill',
      type: 'fill',
      source: 'all-districts',
      paint: {
        'fill-color': buildDistrictFillColorExpr(activeDistrictId.value, '#0F172A'),
        'fill-opacity': buildDistrictFillOpacityExpr({
          activeDistrictId: activeDistrictId.value,
          hoveredDistrictId: null,
          isSpecificUrban: false,
          zoneIntensity: 0.35,
          lod,
        }),
      },
    });

    // 1b. Accent Ward Hòa Xuân (178/198 Lê Ấm)
    map.addSource('hoa-xuan-ward', {
      type: 'geojson',
      data: buildHoaXuanWardGeoJson(),
    });
    map.addLayer({
      id: 'hoa-xuan-ward-fill',
      type: 'fill',
      source: 'hoa-xuan-ward',
      paint: {
        'fill-color': '#2563EB',
        'fill-opacity': buildHoaXuanFillOpacityExpr(0.35, lod),
      },
    });
    map.addLayer({
      id: 'hoa-xuan-ward-outline',
      type: 'line',
      source: 'hoa-xuan-ward',
      paint: {
        'line-color': '#60A5FA',
        'line-width': 2.0,
        'line-dasharray': [3, 2],
        'line-opacity': 0.9,
      },
    });

    // 2. Mount Surface Biomes (3 km East Sea, beaches, grass, parks, forests, mountains, Han River)
    worldBiomeRegistry.mountSurfaceBiomes(map, 'all-districts-fill', lang.value);

    // 2b. 2D & 3D OSM Buildings
    map.addLayer({
      id: 'osm-2d-buildings-grey',
      type: 'fill',
      source: 'openfreemap',
      'source-layer': 'building',
      minzoom: 12.2,
      paint: {
        'fill-color': '#CBD5E1',
        'fill-opacity': 0.16,
      },
    });
    map.addLayer({
      id: 'osm-2d-buildings-outline',
      type: 'line',
      source: 'openfreemap',
      'source-layer': 'building',
      minzoom: 13.0,
      paint: {
        'line-color': '#475569',
        'line-width': 0.65,
        'line-opacity': 0.55,
      },
    });
    map.addLayer({
      id: 'osm-3d-buildings',
      type: 'fill-extrusion',
      source: 'openfreemap',
      'source-layer': 'building',
      minzoom: 12.4,
      paint: {
        'fill-extrusion-color': [
          'interpolate',
          ['linear'],
          ['coalesce', ['get', 'render_height'], 10],
          6,
          '#DFC8AB',
          16,
          '#D4A985',
          30,
          '#9FC5D6',
          55,
          '#6FA6C9',
          95,
          '#F59E0B',
        ],
        'fill-extrusion-height': ['coalesce', ['get', 'render_height'], 11],
        'fill-extrusion-base': ['coalesce', ['get', 'render_min_height'], 0],
        'fill-extrusion-opacity': 0.9,
      },
    });

    // 2c. Mount Roads, Exact Da Nang Airport (DAD) Runways & Lights, 2D Roofs & Streetlamps
    worldBiomeRegistry.mountRoadAndBuildingBiomes(
      map,
      'osm-3d-buildings',
      'osm-2d-buildings-outline',
    );

    // 2c-override. Geo Overrides & DAD Airport Water Auto-Protection strictly BELOW DAD Runways
    map.addSource('geo-overrides-source', {
      type: 'geojson',
      data: buildGeoOverridesGeoJson(
        gridCells.value,
        sectorOverrides.value,
        dadWaterProtection.value,
      ),
    });
    const overrideAnchorLayer = map.getLayer('biome-airport-apron')
      ? 'biome-airport-apron'
      : 'osm-3d-buildings';
    map.addLayer(
      {
        id: 'geo-overrides-fill',
        type: 'fill',
        source: 'geo-overrides-source',
        paint: {
          'fill-color': ['coalesce', ['get', 'color'], '#243041'],
          'fill-opacity': ['coalesce', ['get', 'opacity'], 0.9],
        },
      },
      overrideAnchorLayer,
    );
    map.addLayer(
      {
        id: 'geo-overrides-outline',
        type: 'line',
        source: 'geo-overrides-source',
        filter: ['!=', ['get', 'kind'], 'dad_auto_mask'],
        paint: {
          'line-color': '#F59E0B',
          'line-width': 1.5,
          'line-dasharray': [3, 2],
          'line-opacity': 0.85,
        },
      },
      overrideAnchorLayer,
    );

    // 2d. WebGL Even-Odd Stencil Volumetric Fog of War strictly outside Da Nang
    const districtRings = getAllRealDistrictRings();
    fogController = createVolumetricFogLayer(
      'danang-volumetric-fog',
      districtRings,
      themeMeta.value.fog,
      themeEffects.value.fog,
    );
    map.addLayer(fogController.layer);

    // 2d-slab. 2.5D Diorama Tabletop Drop-Shadow + Extruded Beveled Rim floating above Fog of War
    map.addLayer({
      id: 'danang-diorama-shadow',
      type: 'line',
      source: 'all-districts',
      paint: {
        'line-color': '#020617',
        'line-width': 16,
        'line-blur': 12,
        'line-opacity': 0.72,
      },
    });
    map.addSource('danang-diorama-rim-source', {
      type: 'geojson',
      data: buildDioramaSlabRimGeoJson(districtRings),
    });
    map.addLayer({
      id: 'danang-diorama-rim',
      type: 'fill-extrusion',
      source: 'danang-diorama-rim-source',
      paint: {
        'fill-extrusion-color': '#2B3A55',
        'fill-extrusion-height': ['coalesce', ['get', 'height'], 36],
        'fill-extrusion-base': 0,
        'fill-extrusion-opacity': 0.88,
      },
    });

    // 2e. Crisp district outlines on top of fog & slab rim
    map.addLayer({
      id: 'all-districts-line',
      type: 'line',
      source: 'all-districts',
      paint: {
        'line-color': themeMeta.value.fog.outlineColor,
        'line-width': 2.0,
        'line-opacity': 0.88,
      },
    });

    // 2f. Mount Coastal, Mountain, Airport DAD & Curated GTA City POI labels
    worldBiomeRegistry.mountCoastalAndAirportLabels(map, lang.value);

    // 3. District labels
    map.addSource('district-labels', {
      type: 'geojson',
      data: buildDistrictLabelsGeoJson(lang.value),
    });
    map.addLayer({
      id: 'district-labels-layer',
      type: 'symbol',
      source: 'district-labels',
      layout: {
        'text-field': ['get', 'label'],
        'text-size': ['interpolate', ['linear'], ['zoom'], 10, 12, 14, 15],
        'text-font': ['Noto Sans Bold'],
      },
      paint: {
        'text-color': '#FFFFFF',
        'text-halo-color': '#090D16',
        'text-halo-width': 2,
      },
    });

    // 4. Infinite full-screen hierarchical metric grid
    const initialGrid = buildViewportMetricGridGeoJson(
      {
        west: map.getBounds().getWest(),
        south: map.getBounds().getSouth(),
        east: map.getBounds().getEast(),
        north: map.getBounds().getNorth(),
      },
      map.getZoom(),
    );
    gridScaleLabel.value = initialGrid.meta.tierLabel;

    map.addSource('viewport-metric-grid', {
      type: 'geojson',
      data: initialGrid.geojson,
    });
    map.addLayer({
      id: 'viewport-grid-sub',
      type: 'line',
      source: 'viewport-metric-grid',
      filter: ['==', ['get', 'kind'], 'sub'],
      paint: {
        'line-color': '#38BDF8',
        'line-width': 0.75,
        'line-opacity': 0.24,
      },
    });
    map.addLayer({
      id: 'viewport-grid-major',
      type: 'line',
      source: 'viewport-metric-grid',
      filter: ['==', ['get', 'kind'], 'major'],
      paint: {
        'line-color': '#7DD3FC',
        'line-width': 1.25,
        'line-opacity': 0.45,
      },
    });
    map.addLayer({
      id: 'viewport-grid-labels',
      type: 'symbol',
      source: 'viewport-metric-grid',
      filter: ['==', ['get', 'kind'], 'label'],
      layout: {
        'text-field': ['get', 'label'],
        'text-size': 10,
        'text-font': ['Noto Sans Regular'],
      },
      paint: {
        'text-color': '#BAE6FD',
        'text-halo-color': '#090D16',
        'text-halo-width': 1.2,
      },
    });

    // 4b. Single-Batch GPU Grid Scanner & 3D Extruded Sector Ribs (zero per-cell DOM nodes!)
    map.addSource('grid-scanner-source', {
      type: 'geojson',
      data: buildGridSectorsGeoJson(gridCells.value, selectedSectorId.value, hoveredSectorId.value),
    });
    map.addLayer({
      id: 'grid-scanner-fill',
      type: 'fill',
      source: 'grid-scanner-source',
      filter: ['==', ['get', 'kind'], 'cell'],
      paint: {
        'fill-color': [
          'case',
          ['==', ['get', 'isSelected'], 1],
          '#38BDF8',
          ['==', ['get', 'hasConflict'], 1],
          '#FB7185',
          ['==', ['get', 'status'], 'override'],
          '#F59E0B',
          ['==', ['get', 'status'], 'ok'],
          '#10B981',
          '#64748B',
        ],
        'fill-opacity': [
          'case',
          ['==', ['get', 'isSelected'], 1],
          0.26,
          ['==', ['get', 'isHovered'], 1],
          0.18,
          ['==', ['get', 'hasConflict'], 1],
          0.18,
          ['==', ['get', 'status'], 'override'],
          0.14,
          ['==', ['get', 'status'], 'ok'],
          0.11,
          0.04,
        ],
      },
    });
    map.addLayer({
      id: 'grid-scanner-line',
      type: 'line',
      source: 'grid-scanner-source',
      filter: ['==', ['get', 'kind'], 'cell'],
      paint: {
        'line-color': [
          'case',
          ['==', ['get', 'isSelected'], 1],
          '#7DD3FC',
          ['==', ['get', 'hasConflict'], 1],
          '#FDA4AF',
          ['==', ['get', 'status'], 'override'],
          '#FCD34D',
          ['==', ['get', 'status'], 'ok'],
          '#34D399',
          '#38BDF8',
        ],
        'line-width': ['case', ['==', ['get', 'isSelected'], 1], 2.6, 1.0],
        'line-opacity': ['case', ['==', ['get', 'isSelected'], 1], 0.95, 0.5],
      },
    });
    map.addSource('grid-scanner-ribs-source', {
      type: 'geojson',
      data: buildExtrudedGridRibsGeoJson(gridCells.value, selectedSectorId.value),
    });
    map.addLayer({
      id: 'grid-scanner-3d-ribs',
      type: 'fill-extrusion',
      source: 'grid-scanner-ribs-source',
      paint: {
        'fill-extrusion-color': ['coalesce', ['get', 'color'], '#38BDF8'],
        'fill-extrusion-height': ['coalesce', ['get', 'height'], 16],
        'fill-extrusion-base': 0,
        'fill-extrusion-opacity': 0.55,
      },
    });
    map.addLayer({
      id: 'grid-scanner-labels',
      type: 'symbol',
      source: 'grid-scanner-source',
      filter: ['==', ['get', 'kind'], 'label'],
      layout: {
        'text-field': ['get', 'label'],
        'text-size': 10,
        'text-font': ['Noto Sans Bold'],
      },
      paint: {
        'text-color': '#F8FAFC',
        'text-halo-color': '#090D16',
        'text-halo-width': 1.5,
      },
    });

    // 5. Drawn shapes layer
    map.addSource('custom-drawn-shapes', {
      type: 'geojson',
      data: buildDrawnShapesGeoJson(drawnShapes.value, draftPoints.value, drawTool.value),
    });
    map.addLayer({
      id: 'custom-drawn-fill',
      type: 'fill',
      source: 'custom-drawn-shapes',
      filter: ['==', ['geometry-type'], 'Polygon'],
      paint: { 'fill-color': '#38BDF8', 'fill-opacity': 0.25 },
    });
    map.addLayer({
      id: 'custom-drawn-line',
      type: 'line',
      source: 'custom-drawn-shapes',
      paint: { 'line-color': '#FACC15', 'line-width': 2.5 },
    });

    // 5b. Player Avatar Ground Marker (visible in Orbit so you see where your character stands)
    map.addSource('player-avatar-source', {
      type: 'geojson',
      data: buildPlayerAvatarGeoJson(playerPose.value),
    });
    map.addLayer({
      id: 'player-avatar-cone',
      type: 'fill',
      source: 'player-avatar-source',
      filter: ['==', ['get', 'kind'], 'cone'],
      paint: {
        'fill-color': '#38BDF8',
        'fill-opacity': 0.35,
      },
    });
    map.addLayer({
      id: 'player-avatar-dot',
      type: 'circle',
      source: 'player-avatar-source',
      filter: ['==', ['get', 'kind'], 'dot'],
      paint: {
        'circle-radius': 7,
        'circle-color': '#FACC15',
        'circle-stroke-width': 2.5,
        'circle-stroke-color': '#090D16',
      },
    });

    // 6. Hero building marker 178/198 Lê Ấm
    const el = document.createElement('button');
    el.type = 'button';
    el.className =
      'rounded-xl border border-amber-300 bg-[#0B0F1A]/90 px-2.5 py-1 text-[11px] font-bold text-amber-200 shadow-xl backdrop-blur hover:bg-amber-400 hover:text-black transition';
    el.textContent = '198 Lê Ấm · 3D';
    el.addEventListener('click', () => emit('openBuilding3D'));
    new maplibregl.Marker({ element: el }).setLngLat(HERO_COORDS).addTo(map);

    mapLoaded = true;
    syncBiomesToMap();
    updateMetricGrid();
    updateDioramaSlabVisibility();
    updateGridScannerLayers();
    updateGeoOverridesLayers();
    updatePlayerAvatarLayer();

    if (props.focusTarget) {
      applyFocusTarget(props.focusTarget);
    } else {
      // Default spawn: standing at 1.7m eye height on DAD Runway 35R looking down the strip!
      setCameraMode('walk', { ...DAD_RUNWAY_SPAWN });
    }
  });

  map.on('move', () => {
    if (!map) return;
    telemetry.value = computeAltitudeTelemetry(map.getZoom());
    updateMetricGrid();
  });

  map.on('mousemove', (ev) => {
    if (!scannerEnabled.value) return;
    const { lng, lat } = ev.lngLat;
    const hit = gridCells.value.find(
      (c) => lng >= c.bbox[0] && lng <= c.bbox[2] && lat >= c.bbox[1] && lat <= c.bbox[3],
    );
    const nextHoverId = hit?.id ?? null;
    if (nextHoverId !== hoveredSectorId.value) {
      hoveredSectorId.value = nextHoverId;
    }
  });

  map.on('click', (ev) => {
    if (maskDrawMode.value && selectedSectorId.value) {
      handleMaskDrawClick(ev.lngLat.lng, ev.lngLat.lat);
      return;
    }

    if (drawTool.value !== 'none') {
      draftPoints.value = [...draftPoints.value, [ev.lngLat.lng, ev.lngLat.lat]];
      updateDrawnSource();
      return;
    }

    if (scannerEnabled.value && cameraMode.value === 'orbit') {
      const { lng, lat } = ev.lngLat;
      const hit = gridCells.value.find(
        (c) => lng >= c.bbox[0] && lng <= c.bbox[2] && lat >= c.bbox[1] && lat <= c.bbox[3],
      );
      if (hit) {
        flyToSector(hit);
      }
    }
  });

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('pointermove', onWindowPointerMove);
  window.addEventListener('pointerup', onWindowPointerUp);
  document.addEventListener('pointerlockchange', onPointerLockChange);
  startMainLoop();
});

onUnmounted(() => {
  exitPointerLockIfNeeded();
  window.removeEventListener('keydown', onKeyDown);
  window.removeEventListener('keyup', onKeyUp);
  window.removeEventListener('pointermove', onWindowPointerMove);
  window.removeEventListener('pointerup', onWindowPointerUp);
  document.removeEventListener('pointerlockchange', onPointerLockChange);
  if (rafLoop) window.cancelAnimationFrame(rafLoop);
  focusMarker?.remove();
  focusMarker = null;
  mapLoaded = false;
  map?.remove();
  map = null;
});
</script>

<template>
  <div :class="mapClasses.shell">
    <MapControlSidebar
      v-if="sidebarOpen"
      :biomes="biomes"
      :telemetry="telemetry"
      :active-district-id="activeDistrictId"
      :draw-tool="drawTool"
      :drawn-count="drawnShapes.length"
      :show-grid="showGrid"
      @toggle-biome="toggleBiome"
      @set-all-biomes="setAllBiomes"
      @select-district="selectDistrict"
      @fly-airport="flyAirport"
      @open-building3-d="emit('openBuilding3D')"
      @set-draw-tool="(tool) => { drawTool = tool; draftPoints = []; updateDrawnSource(); }"
      @clear-drawn="clearDrawn"
      @toggle-grid="showGrid = !showGrid"
      @close="sidebarOpen = false"
    />

    <div :class="mapClasses.canvasHost">
      <div ref="mapContainer" class="h-full w-full" />

      <!-- Subtle First-Person Crosshair in Walk / Fly Mode -->
      <div
        v-if="cameraMode !== 'orbit'"
        class="pointer-events-none absolute inset-0 z-10 flex items-center justify-center"
      >
        <div class="relative flex size-5 items-center justify-center">
          <span class="size-1.5 rounded-full bg-white/85 shadow-[0_0_8px_rgba(56,189,248,0.95)]" />
        </div>
      </div>

      <!-- Top Floating Bar (Biomes Toggle + Active Mode Telemetry + Focus Banner) -->
      <div :class="mapClasses.topFloatingBar">
        <div class="flex flex-wrap items-center gap-2">
          <button
            v-if="!sidebarOpen"
            type="button"
            :class="mapClasses.hudPill"
            @click="sidebarOpen = true"
          >
            <PanelLeftOpen class="size-4 text-amber-300" />
            <span>Биомы (12)</span>
          </button>

          <!-- Compact Live Walk / Fly Telemetry Pill -->
          <div
            v-if="cameraMode !== 'orbit'"
            class="pointer-events-auto inline-flex items-center gap-2 rounded-full border border-sky-400/40 bg-[#0B0F1A]/88 px-3 py-1.5 text-[11px] font-medium text-slate-100 shadow-lg backdrop-blur-xl"
          >
            <Footprints v-if="cameraMode === 'walk'" class="size-3.5 text-emerald-300" />
            <Plane v-else class="size-3.5 text-sky-300" />
            <span class="font-mono font-bold text-white">
              {{ cameraMode === 'walk' ? '1.7 м' : `${Math.round(playerPose.altitudeM)} м` }}
            </span>
            <span class="text-slate-500">·</span>
            <span class="font-mono text-sky-200">{{ headingCompass }}</span>
            <span class="hidden text-slate-500 sm:inline">·</span>
            <span class="hidden max-w-[160px] truncate text-slate-300 sm:inline">
              {{ currentPlayerSector?.districtName ?? 'ВПП DAD · Дананг' }}
            </span>
            <button
              type="button"
              class="ml-1 inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold transition"
              :class="
                pointerLocked
                  ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                  : 'border-white/15 bg-white/[0.06] text-slate-300 hover:border-sky-300/60 hover:text-white'
              "
              title="Включить захват мыши (FPS)"
              @click="requestCanvasPointerLock"
            >
              <MousePointerClick class="size-3" />
              <span class="hidden sm:inline">{{ pointerLocked ? 'Захват ON' : 'Мышь' }}</span>
            </button>
          </div>

          <div v-if="props.focusTarget" :class="mapClasses.focusBanner">
            <MapPin class="size-4 shrink-0 text-[#8AB4F8]" />
            <div :class="mapClasses.focusTextWrap">
              <div :class="mapClasses.focusTitle">{{ props.focusTarget.title }}</div>
              <div :class="mapClasses.focusSub">{{ props.focusTarget.subtitle }}</div>
            </div>
            <button
              type="button"
              :class="mapClasses.focusActionBtn"
              @click="applyFocusTarget(props.focusTarget)"
            >
              <Crosshair class="size-3.5" />
              <span>Центр</span>
            </button>
            <button
              type="button"
              :class="mapClasses.focusCloseBtn"
              aria-label="Снять выделение"
              @click="emit('clearFocus')"
            >
              <X class="size-3.5" />
            </button>
          </div>
        </div>

        <div v-if="drawTool !== 'none'" :class="mapClasses.hudPill">
          <span>Кликайте по карте ({{ draftPoints.length }} точек)</span>
          <button
            type="button"
            class="rounded-md bg-amber-400 px-2 py-0.5 text-[11px] font-bold text-black"
            @click="finishDraft"
          >
            Сохранить (Enter)
          </button>
        </div>
      </div>

      <!-- Right Map Controls -->
      <div :class="mapClasses.rightControls">
        <button
          type="button"
          :class="is3D ? mapClasses.ctrlBtnActive : mapClasses.ctrlBtn"
          title="3D / Обзор"
          @click="toggle3D"
        >
          3D
        </button>
        <button
          type="button"
          :class="mapClasses.ctrlBtn"
          title="Спавн на ВПП DAD"
          @click="respawnOnDadRunway(cameraMode === 'orbit' ? 'walk' : cameraMode)"
        >
          <Plane class="size-4 text-sky-300" />
        </button>
        <button
          type="button"
          :class="mapClasses.ctrlBtn"
          title="Север"
          @click="
            cameraMode === 'orbit'
              ? map?.easeTo({ bearing: 0, duration: 350 })
              : setCameraMode(cameraMode, { yawDeg: -8 })
          "
        >
          <Compass class="size-4" />
        </button>
        <button
          v-if="cameraMode === 'orbit'"
          type="button"
          :class="mapClasses.ctrlBtn"
          @click="map?.zoomIn()"
        >
          <Plus class="size-4" />
        </button>
        <button
          v-if="cameraMode === 'orbit'"
          type="button"
          :class="mapClasses.ctrlBtn"
          @click="map?.zoomOut()"
        >
          <Minus class="size-4" />
        </button>
      </div>

      <!-- Touch / Virtual Joystick for Walk (1.7m) & Fly -->
      <div
        v-if="cameraMode !== 'orbit'"
        class="pointer-events-auto absolute bottom-20 right-3 z-20 flex items-end gap-2 md:bottom-16"
      >
        <!-- Fly Climb / Descend Buttons -->
        <div v-if="cameraMode === 'fly'" class="flex flex-col gap-1.5">
          <button
            type="button"
            class="inline-flex size-10 items-center justify-center rounded-xl border border-sky-400/40 bg-[#0B0F1A]/85 text-sky-200 shadow-lg backdrop-blur active:bg-sky-500/30"
            aria-label="Выше"
            @pointerdown.prevent="touchVerticalInput = 1"
            @pointerup="touchVerticalInput = 0"
            @pointercancel="touchVerticalInput = 0"
            @pointerleave="touchVerticalInput = 0"
          >
            <ArrowUp class="size-4" />
          </button>
          <button
            type="button"
            class="inline-flex size-10 items-center justify-center rounded-xl border border-sky-400/40 bg-[#0B0F1A]/85 text-sky-200 shadow-lg backdrop-blur active:bg-sky-500/30"
            aria-label="Ниже"
            @pointerdown.prevent="touchVerticalInput = -1"
            @pointerup="touchVerticalInput = 0"
            @pointercancel="touchVerticalInput = 0"
            @pointerleave="touchVerticalInput = 0"
          >
            <ArrowDown class="size-4" />
          </button>
        </div>

        <!-- Circular Virtual Stick -->
        <div
          class="relative flex size-24 touch-none select-none items-center justify-center rounded-full border border-white/20 bg-[#0B0F1A]/75 shadow-2xl backdrop-blur-md"
          @pointerdown="onJoyPointerDown"
          @pointermove="onJoyPointerMove"
          @pointerup="onJoyPointerUp"
          @pointercancel="onJoyPointerUp"
        >
          <div class="pointer-events-none size-10 rounded-full border border-dashed border-white/15" />
          <div
            class="pointer-events-none absolute size-10 rounded-full border border-sky-300/80 bg-sky-400/35 shadow-[0_0_16px_rgba(56,189,248,0.5)] transition-transform duration-75"
            :style="{
              transform: `translate(${joystickKnob.x * 32}px, ${joystickKnob.y * 32}px)`,
            }"
          />
        </div>
      </div>

      <!-- Compact Floating Grid Scanner & Geo Override Dock -->
      <GridScannerPanel
        v-if="scannerPanelOpen"
        :enabled="scannerEnabled"
        :cell-size-m="cellSizeM"
        :dad-water-protection="dadWaterProtection"
        :diorama-extrusion="dioramaExtrusion"
        :cells="gridCells"
        :selected-sector="selectedSector"
        :hovered-sector="hoveredSector"
        :selected-override="selectedOverride"
        :mask-draw-mode="maskDrawMode"
        :mask-draft-count="maskDraftCorner ? 1 : 0"
        :cloud-sync-label="cloudSyncLabel"
        @toggle-enabled="scannerEnabled = !scannerEnabled"
        @set-cell-size="(sz) => { cellSizeM = sz; selectedSectorId = null; }"
        @toggle-dad-protection="dadWaterProtection = !dadWaterProtection"
        @toggle-diorama-extrusion="dioramaExtrusion = !dioramaExtrusion"
        @step-sector="stepSector"
        @jump-next-conflict="jumpNextConflict"
        @apply-action="applySectorAction"
        @mark-ok="markSelectedSectorOk"
        @clear-override="clearSelectedSectorOverride"
        @toggle-mask-draw="() => { maskDrawMode = !maskDrawMode; maskDraftCorner = null; }"
        @clear-sector-masks="clearSelectedSectorMasks"
        @copy-geo-json="copySelectedGeoJson"
        @export-json="exportCalibrationJson"
        @import-json="importCalibrationJson"
        @sync-cloud="syncCalibrationToCloud"
        @close="scannerPanelOpen = false"
      />

      <!-- Bottom HUD: Orbit | Walk 1.7m | Fly + Grid + Grid Scanner + Controls Hint -->
      <div :class="mapClasses.bottomHud">
        <div class="flex flex-wrap items-center gap-1.5">
          <!-- Mode Switcher: Orbit | Walk (1.7 м) | Fly -->
          <div class="pointer-events-auto inline-flex h-9 items-center gap-0.5 rounded-xl border border-white/15 bg-[#0B0F1A]/90 p-1 shadow-lg backdrop-blur-xl">
            <button
              type="button"
              class="inline-flex h-7 items-center gap-1 rounded-lg px-2.5 text-[11px] font-semibold transition"
              :class="
                cameraMode === 'orbit'
                  ? 'bg-amber-400 text-[#0B0D12] shadow'
                  : 'text-slate-300 hover:bg-white/10 hover:text-white'
              "
              @click="setCameraMode('orbit')"
            >
              <Globe class="size-3.5" />
              <span>Orbit</span>
            </button>
            <button
              type="button"
              class="inline-flex h-7 items-center gap-1 rounded-lg px-2.5 text-[11px] font-semibold transition"
              :class="
                cameraMode === 'walk'
                  ? 'bg-emerald-400 text-[#07110D] shadow'
                  : 'text-slate-300 hover:bg-white/10 hover:text-white'
              "
              @click="setCameraMode('walk')"
            >
              <Footprints class="size-3.5" />
              <span>Walk 1.7м</span>
            </button>
            <button
              type="button"
              class="inline-flex h-7 items-center gap-1 rounded-lg px-2.5 text-[11px] font-semibold transition"
              :class="
                cameraMode === 'fly'
                  ? 'bg-sky-400 text-[#06101B] shadow'
                  : 'text-slate-300 hover:bg-white/10 hover:text-white'
              "
              @click="setCameraMode('fly')"
            >
              <Plane class="size-3.5" />
              <span>Fly</span>
            </button>
          </div>

          <button
            type="button"
            :class="showGrid ? mapClasses.gridToggleOn : mapClasses.gridToggleOff"
            @click="showGrid = !showGrid"
          >
            <Grid3X3 class="size-3.5" />
            <span class="hidden sm:inline">Сетка</span>
          </button>

          <button
            type="button"
            :class="
              scannerPanelOpen || scannerEnabled
                ? 'pointer-events-auto inline-flex h-9 items-center gap-1.5 rounded-xl border border-sky-400/70 bg-sky-500/20 px-3 text-xs font-semibold text-sky-100 shadow-lg backdrop-blur transition hover:bg-sky-500/30'
                : mapClasses.gridToggleOff
            "
            @click="toggleScannerDock"
          >
            <Radar class="size-3.5 text-sky-300" />
            <span>Сканер</span>
          </button>

          <div v-if="showGrid" :class="mapClasses.scaleBadge" class="hidden md:inline-flex">
            <span>ШАГ:</span>
            <strong>{{ gridScaleLabel }}</strong>
          </div>
        </div>

        <div :class="mapClasses.keysHint">
          <template v-if="cameraMode === 'walk'">
            <span><strong>WASD</strong> шаг</span>
            <span>·</span>
            <span><strong>Мышь</strong> обзор</span>
            <span>·</span>
            <span><strong>Shift</strong> бег</span>
            <span>·</span>
            <span><strong>V</strong> полёт</span>
            <span>·</span>
            <span><strong>ESC</strong> настройки</span>
          </template>
          <template v-else-if="cameraMode === 'fly'">
            <span><strong>WASD</strong> полёт</span>
            <span>·</span>
            <span><strong>Space / C</strong> высота</span>
            <span>·</span>
            <span><strong>Shift</strong> турбо</span>
            <span>·</span>
            <span><strong>V</strong> на землю (1.7м)</span>
          </template>
          <template v-else>
            <span><strong>WASD</strong> камера</span>
            <span>·</span>
            <span><strong>Q/E</strong> поворот</span>
            <span>·</span>
            <span><strong>R/F</strong> наклон</span>
            <span>·</span>
            <span><strong>ESC</strong> настройки</span>
          </template>
        </div>
      </div>
    </div>
  </div>
</template>
