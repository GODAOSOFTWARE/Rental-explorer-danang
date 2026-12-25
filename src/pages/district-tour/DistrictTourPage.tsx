import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Grid,
  Layers,
  Maximize2,
  Minimize2,
  SlidersHorizontal,
} from 'lucide-react';
import {
  DEFAULT_BIOME_LAYERS,
  DEFAULT_HOUSE_ATOMIC_LAYERS,
  DEFAULT_STREET_CONTROLS,
  DEFAULT_STREET_GRAPHICS,
  Hero3DStage,
  type BiomeLayersState,
  type DetectedInputDevice,
  type DprSetting,
  type HeroMaterialMode,
  type HeroViewMode,
  type HouseAtomicLayersState,
  type InputDeviceMode,
  type SlotPackStatus,
  type StreetControlsSettings,
  type StreetGraphicsSettings,
  type StreetPerfStats,
} from '@/src/widgets/hero-3d-stage/Hero3DStage';
import {
  ASSET_SLOT_FOOTPRINTS,
  buildPackFromLocalFiles,
  scanFolderAssetPacks,
  type AssetPackManifest,
  type AssetSlotId,
} from '@/src/shared/lib/three/assetPackRegistry';
import type { GraphicsPresetId } from '@/src/shared/lib/graphics/presets';
import { PlayStationSettingsPage } from '@/src/widgets/street-settings/PlayStationSettingsPage';
import { useTheme } from '@/src/app/providers/ThemeProvider';
import { useI18n } from '@/src/shared/lib/i18n';

interface DistrictTourPageProps {
  graphicsPreset: GraphicsPresetId;
  onSelectGraphicsPreset?: (preset: GraphicsPresetId) => void;
  onBackHome: () => void;
  onOpenSatelliteMap: () => void;
  onOpenBuilding3D: () => void;
  onOpenGraphics: () => void;
}

const GFX_STORAGE_KEY = 'leam_street_gfx_v1';
const CTRL_STORAGE_KEY = 'leam_street_ctrl_v1';

function loadStreetGraphics(): StreetGraphicsSettings {
  try {
    const raw = window.localStorage.getItem(GFX_STORAGE_KEY);
    if (!raw) return DEFAULT_STREET_GRAPHICS;
    const parsed = JSON.parse(raw) as Partial<StreetGraphicsSettings>;
    return {
      ...DEFAULT_STREET_GRAPHICS,
      ...parsed,
    };
  } catch {
    return DEFAULT_STREET_GRAPHICS;
  }
}

function loadStreetControls(): StreetControlsSettings {
  try {
    const raw = window.localStorage.getItem(CTRL_STORAGE_KEY);
    if (!raw) return DEFAULT_STREET_CONTROLS;
    const parsed = JSON.parse(raw) as Partial<StreetControlsSettings>;
    return {
      ...DEFAULT_STREET_CONTROLS,
      ...parsed,
    };
  } catch {
    return DEFAULT_STREET_CONTROLS;
  }
}

/**
 * Full-viewport (100vw x 100vh) walkable 3D district location ("198 Lê Ấm · Đường Lê Ấm").
 * Defaults to Blender Clay reference shading with a clean collapsed HUD and a full-page
 * AAA PlayStation-style Settings screen (Graphics, Controls/Jump/Crouch, World & Layers,
 * Folder Asset Packs, and Audio & System).
 */
export function DistrictTourPage({
  graphicsPreset,
  onSelectGraphicsPreset,
  onBackHome,
  onOpenSatelliteMap,
  onOpenBuilding3D,
}: DistrictTourPageProps) {
  const { lang } = useI18n();
  const { theme, effects, setEffect, resetEffects } = useTheme();

  // Base default shading mode = Blender Clay ('model'), camera = First-Person ('first')
  const [viewMode, setViewMode] = useState<HeroViewMode>('first');
  const [materialMode, setMaterialMode] = useState<HeroMaterialMode>('model');
  const [showEdges, setShowEdges] = useState(true);
  const [moveSpeed, setMoveSpeed] = useState<1 | 2>(1);
  const [timeHour, setTimeHour] = useState<number>(13.5);
  const [autoTime, setAutoTime] = useState<boolean>(false);
  const [resetTrigger, setResetTrigger] = useState(0);

  // Clean game viewport by default: HUD collapsed, full-page AAA settings closed
  const [hudVisible, setHudVisible] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [dprSetting, setDprSetting] = useState<DprSetting>('auto');
  const [autoFullscreenOnFirstClick, setAutoFullscreenOnFirstClick] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(() =>
    typeof document !== 'undefined' ? Boolean(document.fullscreenElement) : false,
  );

  // Advanced AAA Three.js Graphics & Movement Controls (persisted)
  const [graphicsSettings, setGraphicsSettings] = useState<StreetGraphicsSettings>(() => loadStreetGraphics());
  const [controlsSettings, setControlsSettings] = useState<StreetControlsSettings>(() => loadStreetControls());
  const [perfStats, setPerfStats] = useState<StreetPerfStats>({
    fps: 60,
    frameMs: 16.6,
    drawCalls: 0,
    triangles: 0,
    effectiveDpr: 1,
    renderWidth: 1280,
    renderHeight: 720,
    rendererName: 'WebGL2 GPU',
    isGrounded: true,
    isCrouching: false,
    isSprinting: false,
  });

  // Camera sensitivity & automatic input device detection (persisted)
  const [cameraSensitivity, setCameraSensitivity] = useState<number>(() => {
    try {
      const raw = window.localStorage.getItem('leam_cam_sens_v1');
      const val = raw ? Number(raw) : 1.0;
      return Number.isFinite(val) && val >= 0.2 && val <= 3.0 ? val : 1.0;
    } catch {
      return 1.0;
    }
  });
  const [inputDeviceMode, setInputDeviceMode] = useState<InputDeviceMode>(() => {
    try {
      const raw = window.localStorage.getItem('leam_input_device_v1');
      if (raw === 'auto' || raw === 'mouse' || raw === 'trackpad' || raw === 'touch') return raw;
    } catch {
      // ignore
    }
    return 'auto';
  });
  const [invertLookY, setInvertLookY] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem('leam_invert_y_v1') === '1';
    } catch {
      return false;
    }
  });
  const [detectedDevice, setDetectedDevice] = useState<DetectedInputDevice>(() =>
    typeof window !== 'undefined' &&
    (window.matchMedia?.('(pointer: coarse)').matches || navigator.maxTouchPoints > 0)
      ? 'touch'
      : 'mouse',
  );

  useEffect(() => {
    try {
      window.localStorage.setItem('leam_cam_sens_v1', String(cameraSensitivity));
      window.localStorage.setItem('leam_input_device_v1', inputDeviceMode);
      window.localStorage.setItem('leam_invert_y_v1', invertLookY ? '1' : '0');
    } catch {
      // ignore
    }
  }, [cameraSensitivity, inputDeviceMode, invertLookY]);

  useEffect(() => {
    try {
      window.localStorage.setItem(GFX_STORAGE_KEY, JSON.stringify(graphicsSettings));
    } catch {
      // ignore
    }
  }, [graphicsSettings]);

  useEffect(() => {
    try {
      window.localStorage.setItem(CTRL_STORAGE_KEY, JSON.stringify(controlsSettings));
    } catch {
      // ignore
    }
  }, [controlsSettings]);

  // Biome categories & house atomic parts
  const [biomeLayers, setBiomeLayers] = useState<BiomeLayersState>(DEFAULT_BIOME_LAYERS);
  const [houseAtomicLayers, setHouseAtomicLayers] = useState<HouseAtomicLayersState>(
    DEFAULT_HOUSE_ATOMIC_LAYERS,
  );

  // Asset packs registry (build-time folder scan + live local folder/file upload)
  const scannedPacks = useMemo(() => scanFolderAssetPacks(), []);
  const [uploadedPacks, setUploadedPacks] = useState<AssetPackManifest[]>([]);
  const [selectedSlot, setSelectedSlot] = useState<AssetSlotId>('hero-house');
  const [activePacks, setActivePacks] = useState<Partial<Record<AssetSlotId, AssetPackManifest>>>(() => {
    const initial: Partial<Record<AssetSlotId, AssetPackManifest>> = {};
    for (const pack of scannedPacks) {
      if (!initial[pack.slot]) initial[pack.slot] = pack;
    }
    return initial;
  });
  const [packStatuses, setPackStatuses] = useState<Partial<Record<AssetSlotId, SlotPackStatus>>>({});
  const [uploadNotice, setUploadNotice] = useState<string | null>(null);

  const rootRef = useRef<HTMLElement | null>(null);
  const uploadedUrlsRef = useRef<string[]>([]);

  // Revoke any local Object URLs when unmounting
  useEffect(() => {
    return () => {
      for (const url of uploadedUrlsRef.current) {
        URL.revokeObjectURL(url);
      }
      uploadedUrlsRef.current = [];
    };
  }, []);

  // Track Fullscreen API state safely
  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Open AAA Settings page on Escape when not in pointer lock (PlayStationSettingsPage handles Escape to close)
  useEffect(() => {
    if (settingsOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (document.pointerLockElement) return;
      setSettingsOpen(true);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [settingsOpen]);

  const toggleFullscreen = useCallback(async () => {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        const target = rootRef.current ?? document.documentElement;
        if (target?.requestFullscreen) {
          await target.requestFullscreen();
        }
      }
    } catch {
      // Safe fallback when iframe permissions disallow native Fullscreen API
    }
  }, []);

  const handlePackStatusChange = useCallback((slot: AssetSlotId, status: SlotPackStatus) => {
    setPackStatuses((prev) => ({ ...prev, [slot]: status }));
  }, []);

  const handleLocalPackFiles = useCallback(
    async (files: FileList | null) => {
      if (!files || files.length === 0) return;
      setUploadNotice(null);
      const pack = await buildPackFromLocalFiles(files, selectedSlot);
      if (!pack) {
        setUploadNotice(
          lang === 'en'
            ? 'No .glb/.gltf model or PBR maps found in selection. Fallback: Blender Clay.'
            : lang === 'vi'
              ? 'Không tìm thấy tệp .glb/.gltf hoặc bản đồ PBR. Giữ nguyên Blender Clay.'
              : 'В выбранной папке нет .glb/.gltf или PBR-карт. Оставлен базовый Blender Clay.',
        );
        return;
      }
      if (pack.objectUrls?.length) {
        uploadedUrlsRef.current.push(...pack.objectUrls);
      }
      setUploadedPacks((prev) => [pack, ...prev]);
      setActivePacks((prev) => ({ ...prev, [pack.slot]: pack }));
      setSelectedSlot(pack.slot);
      setUploadNotice(
        lang === 'en'
          ? `Loaded "${pack.name}" → ${ASSET_SLOT_FOOTPRINTS[pack.slot].label.en}`
          : lang === 'vi'
            ? `Đã nạp "${pack.name}" → ${ASSET_SLOT_FOOTPRINTS[pack.slot].label.vi}`
            : `Подключён пак «${pack.name}» → ${ASSET_SLOT_FOOTPRINTS[pack.slot].label.ru}`,
      );
    },
    [lang, selectedSlot],
  );

  const handleSelectPreset = useCallback(
    (preset: GraphicsPresetId) => {
      onSelectGraphicsPreset?.(preset);
      if (preset === 'low') {
        setDprSetting(1);
        setGraphicsSettings((prev) => ({
          ...prev,
          resolutionScale: 0.75,
          shadowQuality: 'off',
          drawDistance: 170,
          physicsHz: 60,
        }));
      } else if (preset === 'medium') {
        setDprSetting(1.5);
        setGraphicsSettings((prev) => ({
          ...prev,
          resolutionScale: 0.9,
          shadowQuality: 'medium',
          drawDistance: 230,
          physicsHz: 60,
        }));
      } else if (preset === 'high') {
        setDprSetting('auto');
        setGraphicsSettings((prev) => ({
          ...prev,
          resolutionScale: 1.0,
          shadowQuality: 'high',
          drawDistance: 290,
          physicsHz: 60,
        }));
      } else {
        setDprSetting(2);
        setGraphicsSettings((prev) => ({
          ...prev,
          resolutionScale: 1.15,
          shadowQuality: 'ultra',
          drawDistance: 400,
          physicsHz: 120,
        }));
      }
    },
    [onSelectGraphicsPreset],
  );

  const allAvailablePacks = useMemo(
    () => [...uploadedPacks, ...scannedPacks],
    [uploadedPacks, scannedPacks],
  );

  const toggleBiomeLayer = (key: keyof BiomeLayersState) => {
    setBiomeLayers((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const toggleHouseAtom = (key: keyof HouseAtomicLayersState) => {
    setHouseAtomicLayers((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const t =
    lang === 'en'
      ? {
          back: 'Home',
          gridOn: 'Grid',
          gridOff: 'No Grid',
          hud: 'HUD',
          fullscreen: 'Fullscreen',
          exitFullscreen: 'Exit Fullscreen',
          settings: 'Settings',
        }
      : lang === 'vi'
        ? {
            back: 'Trang chủ',
            gridOn: 'Lưới',
            gridOff: 'Không lưới',
            hud: 'HUD',
            fullscreen: 'Toàn màn hình',
            exitFullscreen: 'Thoát toàn màn hình',
            settings: 'Cài đặt',
          }
        : {
            back: 'На главную',
            gridOn: 'Сетка',
            gridOff: 'Не сетка',
            hud: 'HUD',
            fullscreen: 'Во весь экран',
            exitFullscreen: 'Выйти из полного экрана',
            settings: 'Настройки',
          };

  return (
    <main
      ref={rootRef}
      className="fixed inset-0 w-screen h-screen overflow-hidden bg-[#CFD5DD] text-[var(--t-ink)] select-none"
    >
      {/* Full-viewport 100vw x 100vh 3D canvas */}
      <Hero3DStage
        viewMode={viewMode}
        materialMode={materialMode}
        showEdges={showEdges}
        showGrid={biomeLayers.grid}
        moveSpeed={moveSpeed}
        timeHour={timeHour}
        autoTime={autoTime}
        appTheme={theme}
        themeEffects={effects}
        biomeLayers={biomeLayers}
        houseAtomicLayers={houseAtomicLayers}
        dprSetting={dprSetting}
        graphicsSettings={graphicsSettings}
        controlsSettings={controlsSettings}
        controlsDisabled={settingsOpen}
        hudVisible={hudVisible}
        autoFullscreenOnFirstClick={autoFullscreenOnFirstClick}
        cameraSensitivity={cameraSensitivity}
        inputDeviceMode={inputDeviceMode}
        invertLookY={invertLookY}
        onDetectedInputDevice={setDetectedDevice}
        onPerfStats={setPerfStats}
        activePacks={activePacks}
        onPackStatusChange={handlePackStatusChange}
        onTimeHourChange={setTimeHour}
        onToggleAutoTime={() => setAutoTime((v) => !v)}
        resetTrigger={resetTrigger}
      />

      {/* Minimal top-left corner controls (solid surface, zero blur, never obstructs walking) */}
      <div className="fixed top-3 left-3 z-30 flex items-center gap-1.5">
        <button
          type="button"
          onClick={onBackHome}
          className="h-9 px-2.5 rounded-lg bg-[var(--t-surface)] hover:brightness-110 border border-[var(--t-border)] text-[var(--t-ink)] text-xs font-semibold inline-flex items-center gap-1.5 shadow-lg cursor-pointer transition-all"
          title={t.back}
        >
          <ArrowLeft className="w-3.5 h-3.5 text-[var(--t-accent)]" />
          <span className="hidden sm:inline">{t.back}</span>
        </button>

        <div className="hidden md:flex items-center gap-2 h-9 px-3 rounded-lg bg-[var(--t-surface)] border border-[var(--t-border)] shadow-lg">
          <span className="text-xs font-bold text-[var(--t-ink)]">198 Lê Ấm</span>
          <span className="text-[10px] font-mono uppercase tracking-wide text-[var(--t-accent)]">
            {materialMode === 'model' ? 'Clay' : 'PBR'}
          </span>
        </div>

        <button
          type="button"
          onClick={() => toggleBiomeLayer('grid')}
          className="h-9 px-2.5 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 shadow-lg cursor-pointer transition-all"
          style={
            biomeLayers.grid
              ? {
                  background: 'var(--t-btn-bg)',
                  color: 'var(--t-btn-ink)',
                  borderColor: 'var(--t-accent)',
                }
              : {
                  background: 'var(--t-surface)',
                  color: 'var(--t-ink)',
                  borderColor: 'var(--t-border)',
                }
          }
          title={biomeLayers.grid ? t.gridOn : t.gridOff}
        >
          <Grid className="w-3.5 h-3.5" />
          <span>{biomeLayers.grid ? t.gridOn : t.gridOff}</span>
        </button>
      </div>

      {/* Minimal top-right corner controls (HUD collapse, Fullscreen, Full-Page AAA Settings) */}
      <div className="fixed top-3 right-3 z-30 flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => setHudVisible((v) => !v)}
          className="h-9 px-2.5 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 shadow-lg cursor-pointer transition-all"
          style={
            hudVisible
              ? {
                  background: 'var(--t-btn-bg)',
                  color: 'var(--t-btn-ink)',
                  borderColor: 'var(--t-accent)',
                }
              : {
                  background: 'var(--t-surface)',
                  color: 'var(--t-ink)',
                  borderColor: 'var(--t-border)',
                }
          }
          title={t.hud}
        >
          <Layers className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">{t.hud}</span>
        </button>

        <button
          type="button"
          onClick={() => void toggleFullscreen()}
          className="h-9 w-9 rounded-lg bg-[var(--t-surface)] hover:brightness-110 border border-[var(--t-border)] text-[var(--t-ink)] inline-flex items-center justify-center shadow-lg cursor-pointer transition-all"
          title={isFullscreen ? t.exitFullscreen : t.fullscreen}
          aria-label={isFullscreen ? t.exitFullscreen : t.fullscreen}
        >
          {isFullscreen ? (
            <Minimize2 className="w-4 h-4 text-[var(--t-accent)]" />
          ) : (
            <Maximize2 className="w-4 h-4 text-[var(--t-accent)]" />
          )}
        </button>

        <button
          type="button"
          onClick={() => setSettingsOpen(true)}
          aria-expanded={settingsOpen}
          className="h-9 px-3 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 shadow-lg cursor-pointer transition-all"
          style={{
            background: 'var(--t-surface)',
            color: 'var(--t-ink)',
            borderColor: 'var(--t-border)',
          }}
          title={`${t.settings} (Esc)`}
        >
          <SlidersHorizontal className="w-3.5 h-3.5 text-[var(--t-accent)]" />
          <span className="hidden sm:inline">{t.settings}</span>
        </button>
      </div>

      {/* Full-Page AAA PlayStation-Style Settings Screen */}
      {settingsOpen && (
        <PlayStationSettingsPage
          onClose={() => setSettingsOpen(false)}
          onBackHome={onBackHome}
          onOpenSatelliteMap={onOpenSatelliteMap}
          onOpenBuilding3D={onOpenBuilding3D}
          graphicsPreset={graphicsPreset}
          onSelectGraphicsPreset={handleSelectPreset}
          materialMode={materialMode}
          onChangeMaterialMode={setMaterialMode}
          showEdges={showEdges}
          onChangeShowEdges={setShowEdges}
          dprSetting={dprSetting}
          onChangeDprSetting={setDprSetting}
          graphicsSettings={graphicsSettings}
          onChangeGraphicsSettings={(patch) =>
            setGraphicsSettings((prev) => ({ ...prev, ...patch }))
          }
          onResetGraphicsSettings={() => setGraphicsSettings(DEFAULT_STREET_GRAPHICS)}
          viewMode={viewMode}
          onChangeViewMode={setViewMode}
          moveSpeed={moveSpeed}
          onChangeMoveSpeed={setMoveSpeed}
          cameraSensitivity={cameraSensitivity}
          onChangeCameraSensitivity={setCameraSensitivity}
          inputDeviceMode={inputDeviceMode}
          onChangeInputDeviceMode={setInputDeviceMode}
          detectedDevice={detectedDevice}
          invertLookY={invertLookY}
          onChangeInvertLookY={setInvertLookY}
          controlsSettings={controlsSettings}
          onChangeControlsSettings={(patch) =>
            setControlsSettings((prev) => ({ ...prev, ...patch }))
          }
          onResetControlsSettings={() => setControlsSettings(DEFAULT_STREET_CONTROLS)}
          onResetCameraPosition={() => setResetTrigger((n) => n + 1)}
          biomeLayers={biomeLayers}
          onToggleBiomeLayer={toggleBiomeLayer}
          onSetBiomeLayers={setBiomeLayers}
          houseAtomicLayers={houseAtomicLayers}
          onToggleHouseAtom={toggleHouseAtom}
          onSetHouseAtomicLayers={setHouseAtomicLayers}
          timeHour={timeHour}
          onChangeTimeHour={setTimeHour}
          autoTime={autoTime}
          onToggleAutoTime={() => setAutoTime((v) => !v)}
          themeEffects={effects}
          onSetThemeEffect={setEffect}
          onResetThemeEffects={resetEffects}
          selectedSlot={selectedSlot}
          onSelectSlot={setSelectedSlot}
          activePacks={activePacks}
          onActivatePack={(slot, pack) =>
            setActivePacks((prev) => {
              const next = { ...prev };
              if (pack) next[slot] = pack;
              else delete next[slot];
              return next;
            })
          }
          availablePacks={allAvailablePacks}
          packStatuses={packStatuses}
          uploadNotice={uploadNotice}
          onPickPackFiles={(files) => void handleLocalPackFiles(files)}
          hudVisible={hudVisible}
          onChangeHudVisible={setHudVisible}
          isFullscreen={isFullscreen}
          onToggleFullscreen={() => void toggleFullscreen()}
          autoFullscreenOnFirstClick={autoFullscreenOnFirstClick}
          onChangeAutoFullscreen={setAutoFullscreenOnFirstClick}
          perfStats={perfStats}
        />
      )}
    </main>
  );
}
