import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Building2,
  Cpu,
  Eye,
  FolderOpen,
  Footprints,
  Gamepad2,
  Gauge,
  Globe,
  Grid,
  Layers,
  MapPin,
  Maximize2,
  Minimize2,
  Monitor,
  Package,
  Plane,
  RotateCcw,
  Server,
  SlidersHorizontal,
  Upload,
  Volume2,
  X,
} from 'lucide-react';
import {
  DEFAULT_BIOME_LAYERS,
  DEFAULT_HOUSE_ATOMIC_LAYERS,
  DEFAULT_STREET_CONTROLS,
  DEFAULT_STREET_GRAPHICS,
  type BiomeLayersState,
  type CrouchMode,
  type DetectedInputDevice,
  type DprSetting,
  type FpsLimitOption,
  type HeroMaterialMode,
  type HeroViewMode,
  type HouseAtomicLayersState,
  type InputDeviceMode,
  type ShadowQuality,
  type SlotPackStatus,
  type StreetControlsSettings,
  type StreetGraphicsSettings,
  type StreetPerfStats,
  type ToneMappingMode,
} from '@/src/widgets/hero-3d-stage/Hero3DStage';
import {
  ASSET_SLOT_FOOTPRINTS,
  type AssetPackManifest,
  type AssetSlotId,
} from '@/src/shared/lib/three/assetPackRegistry';
import {
  GRAPHICS_PRESETS,
  GRAPHICS_PRESET_ORDER,
  type GraphicsPresetId,
} from '@/src/shared/lib/graphics/presets';
import { MusicSettingsSection } from '@/src/shared/ui/MusicSettingsSection';
import { ThemeSwitcher } from '@/src/shared/ui/ThemeSwitcher';
import { LanguageSwitcher } from '@/src/shared/ui/LanguageSwitcher';
import type { ThemeEffectsState } from '@/src/app/providers/ThemeProvider';
import { useI18n } from '@/src/shared/lib/i18n';

export type SettingsTabId = 'graphics' | 'controls' | 'world' | 'assets' | 'system';

interface InspectorInfo {
  title: string;
  description: string;
  impact: 'low' | 'medium' | 'high';
  techTag: string;
}

export interface PlayStationSettingsPageProps {
  // Navigation
  onClose: () => void;
  onBackHome: () => void;
  onOpenSatelliteMap: () => void;
  onOpenBuilding3D: () => void;

  // Graphics & Rendering
  graphicsPreset: GraphicsPresetId;
  onSelectGraphicsPreset: (preset: GraphicsPresetId) => void;
  materialMode: HeroMaterialMode;
  onChangeMaterialMode: (mode: HeroMaterialMode) => void;
  showEdges: boolean;
  onChangeShowEdges: (v: boolean) => void;
  dprSetting: DprSetting;
  onChangeDprSetting: (dpr: DprSetting) => void;
  graphicsSettings: StreetGraphicsSettings;
  onChangeGraphicsSettings: (patch: Partial<StreetGraphicsSettings>) => void;
  onResetGraphicsSettings: () => void;

  // Controls & Movement
  viewMode: HeroViewMode;
  onChangeViewMode: (mode: HeroViewMode) => void;
  moveSpeed: 1 | 2;
  onChangeMoveSpeed: (speed: 1 | 2) => void;
  cameraSensitivity: number;
  onChangeCameraSensitivity: (val: number) => void;
  inputDeviceMode: InputDeviceMode;
  onChangeInputDeviceMode: (mode: InputDeviceMode) => void;
  detectedDevice: DetectedInputDevice;
  invertLookY: boolean;
  onChangeInvertLookY: (v: boolean) => void;
  controlsSettings: StreetControlsSettings;
  onChangeControlsSettings: (patch: Partial<StreetControlsSettings>) => void;
  onResetControlsSettings: () => void;
  onResetCameraPosition: () => void;

  // World & Layers
  biomeLayers: BiomeLayersState;
  onToggleBiomeLayer: (key: keyof BiomeLayersState) => void;
  onSetBiomeLayers: (layers: BiomeLayersState) => void;
  houseAtomicLayers: HouseAtomicLayersState;
  onToggleHouseAtom: (key: keyof HouseAtomicLayersState) => void;
  onSetHouseAtomicLayers: (layers: HouseAtomicLayersState) => void;
  timeHour: number;
  onChangeTimeHour: (hour: number) => void;
  autoTime: boolean;
  onToggleAutoTime: () => void;
  themeEffects: ThemeEffectsState;
  onSetThemeEffect: (key: keyof ThemeEffectsState, val: boolean) => void;
  onResetThemeEffects: () => void;

  // Asset Packs
  selectedSlot: AssetSlotId;
  onSelectSlot: (slot: AssetSlotId) => void;
  activePacks: Partial<Record<AssetSlotId, AssetPackManifest>>;
  onActivatePack: (slot: AssetSlotId, pack?: AssetPackManifest) => void;
  availablePacks: AssetPackManifest[];
  packStatuses: Partial<Record<AssetSlotId, SlotPackStatus>>;
  uploadNotice: string | null;
  onPickPackFiles: (files: FileList | null) => void;

  // System
  hudVisible: boolean;
  onChangeHudVisible: (v: boolean) => void;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  autoFullscreenOnFirstClick: boolean;
  onChangeAutoFullscreen: (v: boolean) => void;

  // Live Telemetry
  perfStats: StreetPerfStats;
}

const TAB_ORDER: SettingsTabId[] = ['graphics', 'controls', 'world', 'assets', 'system'];
const ALL_SLOTS: AssetSlotId[] = ['hero-house', 'garage', 'neighbor-right', 'street-vehicle'];
const DPR_OPTIONS: DprSetting[] = ['auto', 1, 1.5, 2];
const SHADOW_OPTIONS: ShadowQuality[] = ['off', 'low', 'medium', 'high', 'ultra'];
const TONE_OPTIONS: ToneMappingMode[] = ['aces', 'agx', 'reinhard', 'linear'];
const FPS_OPTIONS: FpsLimitOption[] = [0, 30, 60, 120];

/**
 * Full-screen AAA PlayStation-inspired Settings page for Street 3D.
 * Solid dark obsidian surfaces (zero backdrop-blur over WebGL), top horizontal L1/R1 tabs,
 * two-column setting rows + live Inspector & Three.js/Rust Engine Telemetry panel.
 */
export function PlayStationSettingsPage(props: PlayStationSettingsPageProps) {
  const { lang } = useI18n();
  const isEn = lang === 'en';
  const isVi = lang === 'vi';

  const [activeTab, setActiveTab] = useState<SettingsTabId>('graphics');
  const [inspector, setInspector] = useState<InspectorInfo>({
    title: isEn ? 'Graphics & Engine Pipeline' : isVi ? 'Đồ họa & Engine' : 'Графика и рендер-конвейер',
    description: isEn
      ? 'Hover or select any parameter on the left to inspect its visual effect, GPU cost, and engine integration.'
      : isVi
        ? 'Di chuột hoặc chọn bất kỳ thông số nào bên trái để xem mô tả chi tiết và mức tải GPU.'
        : 'Наведите на любой параметр слева, чтобы увидеть его влияние на картинку, нагрузку GPU и работу движка.',
    impact: 'low',
    techTag: 'Three.js WebGL2 · Rust Axum',
  });

  const folderInputRef = useRef<HTMLInputElement | null>(null);
  const filesInputRef = useRef<HTMLInputElement | null>(null);

  // Imperatively bind webkitdirectory for local folder pack import
  useEffect(() => {
    const input = folderInputRef.current;
    if (!input) return;
    input.setAttribute('webkitdirectory', '');
    input.setAttribute('directory', '');
  }, [activeTab]);

  // Console-style keyboard shortcuts: Q/E switch tabs, R resets current tab, Esc closes
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isFormInput =
        target?.tagName === 'INPUT' || target?.tagName === 'TEXTAREA' || target?.tagName === 'SELECT';

      if (e.key === 'Escape') {
        e.preventDefault();
        props.onClose();
        return;
      }
      if (isFormInput) return;

      if (e.code === 'KeyQ') {
        e.preventDefault();
        setActiveTab((cur) => {
          const idx = TAB_ORDER.indexOf(cur);
          return TAB_ORDER[(idx - 1 + TAB_ORDER.length) % TAB_ORDER.length];
        });
      } else if (e.code === 'KeyE') {
        e.preventDefault();
        setActiveTab((cur) => {
          const idx = TAB_ORDER.indexOf(cur);
          return TAB_ORDER[(idx + 1) % TAB_ORDER.length];
        });
      } else if (e.code === 'KeyR') {
        e.preventDefault();
        handleResetActiveTab();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab]);

  const handleResetActiveTab = () => {
    if (activeTab === 'graphics') {
      props.onResetGraphicsSettings();
      props.onChangeMaterialMode('model');
      props.onChangeShowEdges(true);
      props.onChangeDprSetting('auto');
    } else if (activeTab === 'controls') {
      props.onResetControlsSettings();
      props.onChangeCameraSensitivity(1.0);
      props.onChangeInputDeviceMode('auto');
      props.onChangeInvertLookY(false);
      props.onChangeMoveSpeed(1);
    } else if (activeTab === 'world') {
      props.onSetBiomeLayers(DEFAULT_BIOME_LAYERS);
      props.onSetHouseAtomicLayers(DEFAULT_HOUSE_ATOMIC_LAYERS);
      props.onResetThemeEffects();
    } else if (activeTab === 'assets') {
      props.onActivatePack(props.selectedSlot, undefined);
    }
  };

  const tabMeta: Record<SettingsTabId, { label: string; icon: typeof Monitor }> = useMemo(
    () => ({
      graphics: {
        label: isEn ? 'Graphics' : isVi ? 'Đồ họa' : 'Графика',
        icon: Monitor,
      },
      controls: {
        label: isEn ? 'Controls' : isVi ? 'Điều khiển' : 'Управление',
        icon: Gamepad2,
      },
      world: {
        label: isEn ? 'World & Layers' : isVi ? 'Thế giới & Lớp' : 'Мир и слои',
        icon: Layers,
      },
      assets: {
        label: isEn ? 'Asset Packs' : isVi ? 'Gói tài sản' : 'Ассеты и паки',
        icon: Package,
      },
      system: {
        label: isEn ? 'Audio & System' : isVi ? 'Âm thanh & Hệ thống' : 'Звук и система',
        icon: Volume2,
      },
    }),
    [isEn, isVi],
  );

  const presetLabels: Record<GraphicsPresetId, string> = isEn
    ? { low: 'Low', medium: 'Medium', high: 'High', ultra: 'Ultra' }
    : isVi
      ? { low: 'Thấp', medium: 'Trung bình', high: 'Cao', ultra: 'Ultra' }
      : { low: 'Низкое', medium: 'Среднее', high: 'Высокое', ultra: 'Ультра' };

  const shadowLabels: Record<ShadowQuality, string> = isEn
    ? { off: 'Off', low: '512px', medium: '1024px', high: '2048px', ultra: '4096px' }
    : isVi
      ? { off: 'Tắt', low: '512px', medium: '1024px', high: '2048px', ultra: '4096px' }
      : { off: 'Выкл', low: '512px', medium: '1024px', high: '2048px', ultra: '4096px' };

  const toneLabels: Record<ToneMappingMode, string> = {
    aces: 'ACES Filmic',
    agx: 'AgX',
    reinhard: 'Reinhard',
    linear: 'Linear',
  };

  const deviceLabels: Record<InputDeviceMode, string> = isEn
    ? { auto: 'Auto', mouse: 'Mouse', trackpad: 'Trackpad', touch: 'Touch' }
    : isVi
      ? { auto: 'Tự động', mouse: 'Chuột', trackpad: 'Trackpad', touch: 'Cảm ứng' }
      : { auto: 'Авто', mouse: 'Мышь', trackpad: 'Тачпад', touch: 'Сенсор' };

  const impactLabel = (lvl: InspectorInfo['impact']) => {
    if (lvl === 'high') return isEn ? 'High GPU Impact' : isVi ? 'Tải GPU cao' : 'Высокая нагрузка GPU';
    if (lvl === 'medium') return isEn ? 'Medium Impact' : isVi ? 'Tải trung bình' : 'Средняя нагрузка';
    return isEn ? 'Low / Negligible' : isVi ? 'Tải thấp' : 'Минимальная нагрузка';
  };

  const rowCls =
    'group relative flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3.5 bg-[#101520] hover:bg-[#151D2D] border border-slate-800/90 hover:border-sky-500/50 transition-colors';

  const segBtnCls = (active: boolean) =>
    `h-8 px-3 text-xs font-semibold tracking-wide transition-colors cursor-pointer border ${
      active
        ? 'bg-sky-500 text-[#070B12] border-sky-400 font-bold'
        : 'bg-[#0B0F18] text-slate-300 border-slate-800 hover:text-white hover:border-slate-600'
    }`;

  const inspect = (title: string, description: string, impact: InspectorInfo['impact'], techTag: string) => () => {
    setInspector({ title, description, impact, techTag });
  };

  const { graphicsSettings: gfx, controlsSettings: ctrl, perfStats } = props;

  const selectedSlotStatus = props.packStatuses[props.selectedSlot] ?? { state: 'clay' };
  const selectedSlotActivePack = props.activePacks[props.selectedSlot];

  return (
    <div
      className="fixed inset-0 z-50 bg-[#090C12] text-slate-100 flex flex-col select-none"
      role="dialog"
      aria-modal="true"
      aria-label="PlayStation AAA Simulation Settings"
    >
      {/* TOP CONSOLE HEADER & HORIZONTAL TABS */}
      <header className="shrink-0 bg-[#0D111A] border-b border-slate-800">
        {/* Title Row */}
        <div className="max-w-[1440px] mx-auto px-4 sm:px-8 pt-4 pb-2 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-8 h-8 bg-sky-500 text-[#070B12] flex items-center justify-center shrink-0">
              <SlidersHorizontal className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="text-sm sm:text-base font-bold uppercase tracking-[0.14em] text-white truncate">
                  {isEn ? 'Simulation Settings' : isVi ? 'Cài đặt mô phỏng 3D' : 'Настройки симуляции'}
                </h1>
                <span className="hidden sm:inline-block text-[10px] font-mono uppercase tracking-widest px-1.5 py-0.5 bg-slate-800 text-sky-300 border border-slate-700">
                  198 Lê Ấm · Hòa Xuân
                </span>
              </div>
              <p className="text-[11px] text-slate-400 truncate">
                {isEn
                  ? 'Three.js WebGL2 Renderer · Rust Axum Backend Sync · Real-Time Kinematics'
                  : isVi
                    ? 'Three.js WebGL2 · Máy chủ Rust Axum · Vật lý thời gian thực'
                    : 'Движок Three.js WebGL2 · Rust Axum сервер · Физика движения и рендер'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={props.onClose}
            className="h-9 px-3.5 bg-[#151C2B] hover:bg-slate-800 border border-slate-700 text-xs font-semibold uppercase tracking-wider text-slate-200 inline-flex items-center gap-2 cursor-pointer transition-colors"
          >
            <span className="hidden sm:inline font-mono text-[10px] px-1.5 py-0.5 bg-slate-900 border border-slate-700 text-sky-400">
              ESC
            </span>
            <span>{isEn ? 'Resume' : isVi ? 'Quay lại' : 'В улицу 3D'}</span>
            <X className="w-4 h-4 text-slate-400" />
          </button>
        </div>

        {/* PlayStation-style L1 / Tabs / R1 Navigation Strip */}
        <div className="max-w-[1440px] mx-auto px-4 sm:px-8 flex items-center gap-2 overflow-x-auto">
          <button
            type="button"
            onClick={() => {
              const idx = TAB_ORDER.indexOf(activeTab);
              setActiveTab(TAB_ORDER[(idx - 1 + TAB_ORDER.length) % TAB_ORDER.length]);
            }}
            className="hidden md:inline-flex items-center justify-center h-7 px-2 mb-1 bg-[#141A27] hover:bg-slate-800 border border-slate-700 text-[10px] font-mono font-bold text-sky-400 cursor-pointer shrink-0"
            title="Previous tab (Q)"
          >
            L1 / Q
          </button>

          <nav className="flex items-stretch gap-1 flex-1 min-w-max" aria-label="Settings sections">
            {TAB_ORDER.map((id) => {
              const active = activeTab === id;
              const Icon = tabMeta[id].icon;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveTab(id)}
                  className={`relative h-12 px-4 sm:px-5 inline-flex items-center gap-2 text-xs sm:text-[13px] font-bold uppercase tracking-[0.11em] cursor-pointer transition-colors ${
                    active ? 'text-white bg-[#131A29]' : 'text-slate-400 hover:text-slate-200 hover:bg-[#111622]'
                  }`}
                >
                  <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-sky-400' : 'text-slate-500'}`} />
                  <span>{tabMeta[id].label}</span>
                  {active && <span className="absolute bottom-0 left-0 right-0 h-[3px] bg-sky-400" />}
                </button>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={() => {
              const idx = TAB_ORDER.indexOf(activeTab);
              setActiveTab(TAB_ORDER[(idx + 1) % TAB_ORDER.length]);
            }}
            className="hidden md:inline-flex items-center justify-center h-7 px-2 mb-1 bg-[#141A27] hover:bg-slate-800 border border-slate-700 text-[10px] font-mono font-bold text-sky-400 cursor-pointer shrink-0"
            title="Next tab (E)"
          >
            E / R1
          </button>
        </div>
      </header>

      {/* MAIN TWO-COLUMN AAA BODY */}
      <div className="flex-1 min-h-0 overflow-hidden">
        <div className="max-w-[1440px] mx-auto h-full px-4 sm:px-8 py-5 flex gap-6">
          {/* LEFT SCROLLABLE SETTINGS LIST */}
          <section className="flex-1 min-w-0 overflow-y-auto pr-1 space-y-6 pb-8">
            {/* ==================== TAB 1: GRAPHICS ==================== */}
            {activeTab === 'graphics' && (
              <>
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <h2 className="text-[11px] font-bold uppercase tracking-[0.16em] text-sky-400">
                      {isEn ? 'Quality Preset & Display Scaling' : isVi ? 'Cấu hình & Tỷ lệ hiển thị' : 'Профиль качества и масштабирование'}
                    </h2>
                    <span className="text-[11px] font-mono text-slate-500">
                      {perfStats.renderWidth}×{perfStats.renderHeight} · DPR {perfStats.effectiveDpr}×
                    </span>
                  </div>

                  {/* Global Preset */}
                  <div
                    className={rowCls}
                    onMouseEnter={inspect(
                      isEn ? 'Graphics Preset' : 'Пресет качества графики',
                      GRAPHICS_PRESETS[props.graphicsPreset].requirements[lang === 'en' ? 'en' : lang === 'vi' ? 'vi' : 'ru'].summary,
                      'high',
                      'Preset Profile',
                    )}
                  >
                    <span className="absolute left-0 top-0 bottom-0 w-0.5 bg-transparent group-hover:bg-sky-400" />
                    <div>
                      <div className="text-sm font-semibold text-white">
                        {isEn ? 'Graphics Quality Preset' : isVi ? 'Mức đồ họa tổng thể' : 'Общий пресет графики'}
                      </div>
                      <div className="text-xs text-slate-400">
                        {isEn ? 'Auto-tunes shadow map, DPR cap & draw distance' : 'Автоматически настраивает тени, масштаб рендера и дальность'}
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {GRAPHICS_PRESET_ORDER.map((presetId) => (
                        <button
                          key={presetId}
                          type="button"
                          onClick={() => props.onSelectGraphicsPreset(presetId)}
                          className={segBtnCls(props.graphicsPreset === presetId)}
                        >
                          {presetLabels[presetId]}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Resolution Scale */}
                  <div
                    className={rowCls}
                    onMouseEnter={inspect(
                      isEn ? 'Internal Render Scale (Supersampling / Upscaling)' : 'Масштаб рендера (Resolution Scale)',
                      isEn
                        ? 'Scales the Three.js WebGL internal framebuffer between 50% (performance boost) and 150% (SSAA crispness).'
                        : 'Масштабирует внутренний буфер рендера Three.js от 50% (максимум FPS) до 150% (суперсэмплинг SSAA для сверхчётких граней).',
                      'high',
                      'renderer.setPixelRatio',
                    )}
                  >
                    <span className="absolute left-0 top-0 bottom-0 w-0.5 bg-transparent group-hover:bg-sky-400" />
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-white">
                        {isEn ? 'Render Resolution Scale' : isVi ? 'Tỷ lệ độ phân giải 3D' : 'Масштабирование рендера'}
                      </div>
                      <div className="text-xs text-slate-400">
                        {isEn ? '50% performance ↔ 100% native ↔ 150% SSAA' : '50% производительность ↔ 100% натив ↔ 150% SSAA'}
                      </div>
                    </div>
                    <div className="flex items-center gap-3 w-full sm:w-64">
                      <input
                        type="range"
                        min={0.5}
                        max={1.5}
                        step={0.05}
                        value={gfx.resolutionScale}
                        onChange={(e) => props.onChangeGraphicsSettings({ resolutionScale: Number(e.target.value) })}
                        className="flex-1 accent-sky-400 cursor-pointer"
                      />
                      <span className="w-12 text-right font-mono text-xs font-bold text-sky-300 tabular-nums">
                        {Math.round(gfx.resolutionScale * 100)}%
                      </span>
                    </div>
                  </div>

                  {/* Max DPR */}
                  <div
                    className={rowCls}
                    onMouseEnter={inspect(
                      isEn ? 'Pixel Density Cap (DPR)' : 'Лимит плотности пикселей (DPR)',
                      isEn
                        ? 'Caps HiDPI / Retina display multiplier before Resolution Scale is applied.'
                        : 'Ограничивает базовый коэффициент Retina/HiDPI экрана до применения масштаба рендера.',
                      'medium',
                      'DevicePixelRatio',
                    )}
                  >
                    <span className="absolute left-0 top-0 bottom-0 w-0.5 bg-transparent group-hover:bg-sky-400" />
                    <div>
                      <div className="text-sm font-semibold text-white">
                        {isEn ? 'Base DPR Multiplier' : isVi ? 'Hệ số DPR cơ bản' : 'Базовый DPR экрана'}
                      </div>
                      <div className="text-xs text-slate-400">
                        {isEn ? 'Lower DPR stabilizes frame pacing on 4K/Retina displays' : 'Снижение DPR выравнивает фреймтайм на 4K/Retina экранах'}
                      </div>
                    </div>
                    <div className="flex gap-1">
                      {DPR_OPTIONS.map((opt) => (
                        <button
                          key={String(opt)}
                          type="button"
                          onClick={() => props.onChangeDprSetting(opt)}
                          className={segBtnCls(props.dprSetting === opt)}
                        >
                          {opt === 'auto' ? (isEn ? 'Auto' : 'Авто') : `${opt}×`}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Shading Mode */}
                  <div
                    className={rowCls}
                    onMouseEnter={inspect(
                      isEn ? 'Viewport Shading Mode' : 'Режим шейдинга (Blender Clay / PBR)',
                      isEn
                        ? 'Blender Clay is the clean architectural reference default; PBR Textures restores full diffuse, roughness and street material maps.'
                        : 'Blender Clay — эталонный матовый шейдинг для проверки объёмов и контуров. PBR текстуры включают полные материалы улицы и фасада.',
                      'medium',
                      'MeshPhysicalMaterial',
                    )}
                  >
                    <span className="absolute left-0 top-0 bottom-0 w-0.5 bg-transparent group-hover:bg-sky-400" />
                    <div>
                      <div className="text-sm font-semibold text-white">
                        {isEn ? 'Material Shading Mode' : isVi ? 'Chế độ vật liệu' : 'Базовый режим шейдинга'}
                      </div>
                      <div className="text-xs text-slate-400">
                        {isEn ? 'Blender Clay reference default or textured PBR' : 'Эталон Blender Clay по умолчанию или полные PBR-текстуры'}
                      </div>
                    </div>
                    <div className="flex gap-1">
                      <button
                        type="button"
                        onClick={() => props.onChangeMaterialMode('model')}
                        className={segBtnCls(props.materialMode === 'model')}
                      >
                        Blender Clay
                      </button>
                      <button
                        type="button"
                        onClick={() => props.onChangeMaterialMode('photo')}
                        className={segBtnCls(props.materialMode === 'photo')}
                      >
                        <span className="inline-flex items-center gap-1.5">
                          <Eye className="w-3.5 h-3.5" />
                          PBR
                        </span>
                      </button>
                    </div>
                  </div>

                  {/* Crease Edges */}
                  <div
                    className={rowCls}
                    onMouseEnter={inspect(
                      isEn ? 'Architectural Crease Edges' : 'Архитектурные рёбра (Crease Edges)',
                      isEn
                        ? 'Draws sharp wireframe crease lines over geometry in Blender Clay mode for inspecting building proportions.'
                        : 'Отрисовывает чёткие грани геометрии поверх Blender Clay для визуального контроля пропорций и контуров.',
                      'low',
                      'THREE.EdgesGeometry',
                    )}
                  >
                    <span className="absolute left-0 top-0 bottom-0 w-0.5 bg-transparent group-hover:bg-sky-400" />
                    <div>
                      <div className="text-sm font-semibold text-white">
                        {isEn ? 'Crease Edges (Clay Mode)' : isVi ? 'Viền cạnh hình khối' : 'Подсветка рёбер (Clay)'}
                      </div>
                      <div className="text-xs text-slate-400">
                        {isEn ? 'Active when Blender Clay mode is selected' : 'Работает в эталонном режиме Blender Clay'}
                      </div>
                    </div>
                    <div className="flex gap-1">
                      <button
                        type="button"
                        disabled={props.materialMode !== 'model'}
                        onClick={() => props.onChangeShowEdges(true)}
                        className={`${segBtnCls(props.showEdges && props.materialMode === 'model')} disabled:opacity-40`}
                      >
                        {isEn ? 'On' : 'Вкл'}
                      </button>
                      <button
                        type="button"
                        disabled={props.materialMode !== 'model'}
                        onClick={() => props.onChangeShowEdges(false)}
                        className={`${segBtnCls(!props.showEdges && props.materialMode === 'model')} disabled:opacity-40`}
                      >
                        {isEn ? 'Off' : 'Выкл'}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Camera Optics & Lighting Pipeline */}
                <div className="space-y-2">
                  <h2 className="text-[11px] font-bold uppercase tracking-[0.16em] text-sky-400">
                    {isEn ? 'Camera Optics, Shadows & Color Pipeline' : isVi ? 'Ống kính, Bóng đổ & Màu sắc' : 'Оптика камеры, тени и цветокоррекция'}
                  </h2>

                  {/* FOV */}
                  <div
                    className={rowCls}
                    onMouseEnter={inspect(
                      isEn ? 'Field of View (FOV)' : 'Угол обзора камеры (FOV)',
                      isEn
                        ? 'Adjusts vertical camera perspective from narrow architectural framing (55°) to wide action view (95°).'
                        : 'Меняет вертикальный угол обзора камеры от узкого архитектурного кадра (55°) до широкого игрового обзора (95°).',
                      'low',
                      'camera.fov',
                    )}
                  >
                    <span className="absolute left-0 top-0 bottom-0 w-0.5 bg-transparent group-hover:bg-sky-400" />
                    <div>
                      <div className="text-sm font-semibold text-white">
                        {isEn ? 'Field of View (FOV)' : isVi ? 'Góc nhìn camera (FOV)' : 'Угол обзора (FOV)'}
                      </div>
                      <div className="text-xs text-slate-400">55° — 95°</div>
                    </div>
                    <div className="flex items-center gap-3 w-full sm:w-64">
                      <input
                        type="range"
                        min={55}
                        max={95}
                        step={1}
                        value={gfx.fov}
                        onChange={(e) => props.onChangeGraphicsSettings({ fov: Number(e.target.value) })}
                        className="flex-1 accent-sky-400 cursor-pointer"
                      />
                      <span className="w-12 text-right font-mono text-xs font-bold text-sky-300 tabular-nums">
                        {gfx.fov}°
                      </span>
                    </div>
                  </div>

                  {/* Dynamic Sprint FOV */}
                  <div
                    className={rowCls}
                    onMouseEnter={inspect(
                      isEn ? 'Dynamic Sprint FOV' : 'Динамический FOV при беге',
                      isEn
                        ? 'Subtly widens FOV (+4.5°) while sprinting and tightens slightly (-2.2°) while crouching for tactile AAA motion feel.'
                        : 'Плавно расширяет угол обзора (+4.5°) во время бега на Shift и слегка фокусирует кадр при приседании.',
                      'low',
                      'Damped Projection',
                    )}
                  >
                    <span className="absolute left-0 top-0 bottom-0 w-0.5 bg-transparent group-hover:bg-sky-400" />
                    <div>
                      <div className="text-sm font-semibold text-white">
                        {isEn ? 'Dynamic Sprint & Crouch FOV' : 'Динамический FOV (бег / присед)'}
                      </div>
                      <div className="text-xs text-slate-400">
                        {isEn ? 'Smooth perspective kick on sprint & crouch' : 'Плавный отклик оптики при ускорении и приседании'}
                      </div>
                    </div>
                    <div className="flex gap-1">
                      <button
                        type="button"
                        onClick={() => props.onChangeGraphicsSettings({ dynamicSprintFov: true })}
                        className={segBtnCls(gfx.dynamicSprintFov)}
                      >
                        {isEn ? 'On' : 'Вкл'}
                      </button>
                      <button
                        type="button"
                        onClick={() => props.onChangeGraphicsSettings({ dynamicSprintFov: false })}
                        className={segBtnCls(!gfx.dynamicSprintFov)}
                      >
                        {isEn ? 'Off' : 'Выкл'}
                      </button>
                    </div>
                  </div>

                  {/* Shadow Map Quality */}
                  <div
                    className={rowCls}
                    onMouseEnter={inspect(
                      isEn ? 'Real-Time Shadow Map Resolution' : 'Разрешение карт теней (PCFSoftShadowMap)',
                      isEn
                        ? 'Controls directional sun shadow texture resolution with safe GPU resource disposal on switch.'
                        : 'Задаёт разрешение карты теней солнца (от отключения до 4096px) с корректной очисткой VRAM при переключении.',
                      'high',
                      'sunLight.shadow.mapSize',
                    )}
                  >
                    <span className="absolute left-0 top-0 bottom-0 w-0.5 bg-transparent group-hover:bg-sky-400" />
                    <div>
                      <div className="text-sm font-semibold text-white">
                        {isEn ? 'Shadow Map Quality' : isVi ? 'Chất lượng đổ bóng' : 'Качество теней'}
                      </div>
                      <div className="text-xs text-slate-400">PCFSoftShadowMap</div>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {SHADOW_OPTIONS.map((opt) => (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => props.onChangeGraphicsSettings({ shadowQuality: opt })}
                          className={segBtnCls(gfx.shadowQuality === opt)}
                        >
                          {shadowLabels[opt]}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Tone Mapping */}
                  <div
                    className={rowCls}
                    onMouseEnter={inspect(
                      isEn ? 'HDR Tone Mapping Curve' : 'Тонмаппинг (HDR → sRGB)',
                      isEn
                        ? 'ACES Filmic delivers cinema contrast; AgX preserves saturated highlights cleanly without bloom or glare.'
                        : 'ACES Filmic даёт кинематографичный контраст, AgX бережно сохраняет светлые фасады без пересвета и ореолов.',
                      'low',
                      'renderer.toneMapping',
                    )}
                  >
                    <span className="absolute left-0 top-0 bottom-0 w-0.5 bg-transparent group-hover:bg-sky-400" />
                    <div>
                      <div className="text-sm font-semibold text-white">
                        {isEn ? 'Tone Mapping' : 'Тонмаппинг (Tone Mapping)'}
                      </div>
                      <div className="text-xs text-slate-400">
                        {isEn ? 'Zero bloom/glow pipeline — pure filmic curve' : 'Без свечения и bloom — чистая тональная кривая'}
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {TONE_OPTIONS.map((tm) => (
                        <button
                          key={tm}
                          type="button"
                          onClick={() => props.onChangeGraphicsSettings({ toneMapping: tm })}
                          className={segBtnCls(gfx.toneMapping === tm)}
                        >
                          {toneLabels[tm]}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Exposure */}
                  <div
                    className={rowCls}
                    onMouseEnter={inspect(
                      isEn ? 'Scene Exposure' : 'Экспозиция сцены',
                      isEn
                        ? 'Fine-tunes overall luminance while clamping peaks to keep street signage crisp and readable.'
                        : 'Тонкая подстройка яркости кадра с защитой от пересвета вывесок и светлой штукатурки.',
                      'low',
                      'toneMappingExposure',
                    )}
                  >
                    <span className="absolute left-0 top-0 bottom-0 w-0.5 bg-transparent group-hover:bg-sky-400" />
                    <div>
                      <div className="text-sm font-semibold text-white">
                        {isEn ? 'Exposure' : 'Экспозиция'}
                      </div>
                      <div className="text-xs text-slate-400">0.70 — 1.45 EV</div>
                    </div>
                    <div className="flex items-center gap-3 w-full sm:w-64">
                      <input
                        type="range"
                        min={0.7}
                        max={1.45}
                        step={0.02}
                        value={gfx.exposure}
                        onChange={(e) => props.onChangeGraphicsSettings({ exposure: Number(e.target.value) })}
                        className="flex-1 accent-sky-400 cursor-pointer"
                      />
                      <span className="w-12 text-right font-mono text-xs font-bold text-sky-300 tabular-nums">
                        {gfx.exposure.toFixed(2)}
                      </span>
                    </div>
                  </div>

                  {/* Draw Distance */}
                  <div
                    className={rowCls}
                    onMouseEnter={inspect(
                      isEn ? 'Draw Distance & Fog Horizon' : 'Дальность прорисовки (Draw Distance)',
                      isEn
                        ? 'Sets camera far clip plane and atmospheric fog falloff horizon.'
                        : 'Задаёт дальность отсечения камеры (camera.far) и дистанцию растворения дальних кварталов.',
                      'medium',
                      'camera.far + Fog',
                    )}
                  >
                    <span className="absolute left-0 top-0 bottom-0 w-0.5 bg-transparent group-hover:bg-sky-400" />
                    <div>
                      <div className="text-sm font-semibold text-white">
                        {isEn ? 'Draw Distance' : 'Дальность прорисовки'}
                      </div>
                      <div className="text-xs text-slate-400">140 м — 450 м</div>
                    </div>
                    <div className="flex items-center gap-3 w-full sm:w-64">
                      <input
                        type="range"
                        min={140}
                        max={450}
                        step={10}
                        value={gfx.drawDistance}
                        onChange={(e) => props.onChangeGraphicsSettings({ drawDistance: Number(e.target.value) })}
                        className="flex-1 accent-sky-400 cursor-pointer"
                      />
                      <span className="w-12 text-right font-mono text-xs font-bold text-sky-300 tabular-nums">
                        {gfx.drawDistance}m
                      </span>
                    </div>
                  </div>
                </div>

                {/* Engine & Performance Pacing */}
                <div className="space-y-2">
                  <h2 className="text-[11px] font-bold uppercase tracking-[0.16em] text-sky-400">
                    {isEn ? 'Performance, Simulation Tick & Telemetry' : 'Производительность, тикрейт и движок'}
                  </h2>

                  {/* FPS Limit */}
                  <div
                    className={rowCls}
                    onMouseEnter={inspect(
                      isEn ? 'Frame Rate Limiter' : 'Ограничитель частоты кадров (FPS Limit)',
                      isEn
                        ? 'Stabilizes frame pacing and lowers laptop/GPU heat by capping maximum rendered FPS.'
                        : 'Выравнивает время кадра и снижает нагрев видеокарты, фиксируя потолок FPS.',
                      'low',
                      'Frame Pacing Gate',
                    )}
                  >
                    <span className="absolute left-0 top-0 bottom-0 w-0.5 bg-transparent group-hover:bg-sky-400" />
                    <div>
                      <div className="text-sm font-semibold text-white">
                        {isEn ? 'Max Frame Rate' : 'Лимит FPS'}
                      </div>
                      <div className="text-xs text-slate-400">
                        {isEn ? 'Cap FPS for consistent frametime' : 'Стабилизация фреймтайма и энергопотребления'}
                      </div>
                    </div>
                    <div className="flex gap-1">
                      {FPS_OPTIONS.map((cap) => (
                        <button
                          key={cap}
                          type="button"
                          onClick={() => props.onChangeGraphicsSettings({ fpsLimit: cap })}
                          className={segBtnCls(gfx.fpsLimit === cap)}
                        >
                          {cap === 0 ? (isEn ? 'Unlimited' : 'Без лимита') : `${cap}`}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Physics Tick Rate */}
                  <div
                    className={rowCls}
                    onMouseEnter={inspect(
                      isEn ? 'Kinematics Physics Tick Rate' : 'Частота расчёта физики (Tick Rate)',
                      isEn
                        ? 'Sub-steps jump gravity, landing impulse, and crouch interpolation at 60 Hz or 120 Hz.'
                        : 'Фиксированный шаг интеграции прыжков, гравитации, приседаний и границ полигона (60 Гц или 120 Гц).',
                      'low',
                      'Sub-Step Integrator',
                    )}
                  >
                    <span className="absolute left-0 top-0 bottom-0 w-0.5 bg-transparent group-hover:bg-sky-400" />
                    <div>
                      <div className="text-sm font-semibold text-white">
                        {isEn ? 'Physics Sub-Step Rate' : 'Тикрейт физики персонажа'}
                      </div>
                      <div className="text-xs text-slate-400">
                        {isEn ? 'Jump arcs, landing recoil & contour collisions' : 'Прыжки, приземление и коллизия с контуром сетки'}
                      </div>
                    </div>
                    <div className="flex gap-1">
                      {([60, 120] as const).map((hz) => (
                        <button
                          key={hz}
                          type="button"
                          onClick={() => props.onChangeGraphicsSettings({ physicsHz: hz })}
                          className={segBtnCls(gfx.physicsHz === hz)}
                        >
                          {hz} Hz
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Frustum Culling */}
                  <div
                    className={rowCls}
                    onMouseEnter={inspect(
                      isEn ? 'Frustum Culling' : 'Отсечение невидимого (Frustum Culling)',
                      isEn
                        ? 'Skips GPU draw calls for buildings and props outside the camera frustum. Keep On for best performance.'
                        : 'Пропускает отрисовку объектов вне поля зрения камеры, снижая число Draw Calls в WebGL2.',
                      'medium',
                      'mesh.frustumCulled',
                    )}
                  >
                    <span className="absolute left-0 top-0 bottom-0 w-0.5 bg-transparent group-hover:bg-sky-400" />
                    <div>
                      <div className="text-sm font-semibold text-white">
                        {isEn ? 'Frustum Culling' : 'Отсечение за камерой (Frustum Culling)'}
                      </div>
                      <div className="text-xs text-slate-400">
                        {isEn ? 'Reduces GPU draw calls outside viewport' : 'Уменьшает число Draw Calls вне обзора камеры'}
                      </div>
                    </div>
                    <div className="flex gap-1">
                      <button
                        type="button"
                        onClick={() => props.onChangeGraphicsSettings({ frustumCulling: true })}
                        className={segBtnCls(gfx.frustumCulling)}
                      >
                        {isEn ? 'On' : 'Вкл'}
                      </button>
                      <button
                        type="button"
                        onClick={() => props.onChangeGraphicsSettings({ frustumCulling: false })}
                        className={segBtnCls(!gfx.frustumCulling)}
                      >
                        {isEn ? 'Off' : 'Выкл'}
                      </button>
                    </div>
                  </div>

                  {/* On-Screen FPS Counter */}
                  <div
                    className={rowCls}
                    onMouseEnter={inspect(
                      isEn ? 'On-Screen Performance Counter' : 'Счётчик FPS и Draw Calls на экране',
                      isEn
                        ? 'Displays a compact top-center FPS, frame time (ms), and WebGL draw calls readout while walking.'
                        : 'Выводит компактную строку FPS, фреймтайма (ms) и Draw Calls вверху экрана во время прогулки.',
                      'low',
                      'renderer.info.render',
                    )}
                  >
                    <span className="absolute left-0 top-0 bottom-0 w-0.5 bg-transparent group-hover:bg-sky-400" />
                    <div>
                      <div className="text-sm font-semibold text-white">
                        {isEn ? 'Performance Overlay (FPS / ms / DC)' : 'Монитор FPS / ms / Draw Calls'}
                      </div>
                      <div className="text-xs text-slate-400">
                        {isEn ? 'Compact real-time telemetry strip' : 'Компактная строка телеметрии поверх сцены'}
                      </div>
                    </div>
                    <div className="flex gap-1">
                      <button
                        type="button"
                        onClick={() => props.onChangeGraphicsSettings({ showPerfHud: true })}
                        className={segBtnCls(gfx.showPerfHud)}
                      >
                        {isEn ? 'On' : 'Вкл'}
                      </button>
                      <button
                        type="button"
                        onClick={() => props.onChangeGraphicsSettings({ showPerfHud: false })}
                        className={segBtnCls(!gfx.showPerfHud)}
                      >
                        {isEn ? 'Off' : 'Выкл'}
                      </button>
                    </div>
                  </div>
                </div>
              </>
            )}

            {/* ==================== TAB 2: CONTROLS ==================== */}
            {activeTab === 'controls' && (
              <>
                <div className="space-y-2">
                  <h2 className="text-[11px] font-bold uppercase tracking-[0.16em] text-sky-400">
                    {isEn ? 'Camera & Aiming' : 'Камера и обзор'}
                  </h2>

                  {/* Camera Mode */}
                  <div
                    className={rowCls}
                    onMouseEnter={inspect(
                      isEn ? 'Camera Perspective' : 'Режим камеры',
                      isEn
                        ? 'Switch between 1st-person street walkthrough (with Jump & Crouch) and free architectural flight.'
                        : 'Переключение между видом от 1-го лица (с прыжками и приседаниями) и свободным полётом над кварталом.',
                      'low',
                      'PerspectiveCamera',
                    )}
                  >
                    <span className="absolute left-0 top-0 bottom-0 w-0.5 bg-transparent group-hover:bg-sky-400" />
                    <div>
                      <div className="text-sm font-semibold text-white">
                        {isEn ? 'Camera Mode' : 'Режим камеры'}
                      </div>
                      <div className="text-xs text-slate-400">
                        {isEn ? '1st Person walkthrough or Free Flight' : 'От 1-го лица (с прыжками/приседом) или Полёт'}
                      </div>
                    </div>
                    <div className="flex gap-1">
                      {(
                        [
                          { id: 'first', label: isEn ? '1st Person' : '1-е лицо', icon: Footprints },
                          { id: 'fly', label: isEn ? 'Flight' : 'Полёт', icon: Plane },
                        ] as const
                      ).map(({ id, label, icon: Icon }) => (
                        <button
                          key={id}
                          type="button"
                          onClick={() => props.onChangeViewMode(id)}
                          className={segBtnCls(props.viewMode === id)}
                        >
                          <span className="inline-flex items-center gap-1.5">
                            <Icon className="w-3.5 h-3.5" />
                            {label}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Sensitivity */}
                  <div
                    className={rowCls}
                    onMouseEnter={inspect(
                      isEn ? 'Camera Look Sensitivity' : 'Чувствительность камеры (Сенса)',
                      isEn
                        ? 'Multiplies mouse drag, pointer-lock free-look, trackpad, and touch rotation speed.'
                        : 'Регулирует скорость поворота камеры мышью, тачпадом, в режиме свободного обзора (2×клик) и на сенсоре.',
                      'low',
                      'Pointer Events + Lock',
                    )}
                  >
                    <span className="absolute left-0 top-0 bottom-0 w-0.5 bg-transparent group-hover:bg-sky-400" />
                    <div>
                      <div className="text-sm font-semibold text-white">
                        {isEn ? 'Look Sensitivity' : 'Сенса камеры'}
                      </div>
                      <div className="text-xs text-slate-400">0.20× — 3.00×</div>
                    </div>
                    <div className="flex items-center gap-3 w-full sm:w-64">
                      <input
                        type="range"
                        min={0.2}
                        max={3.0}
                        step={0.05}
                        value={props.cameraSensitivity}
                        onChange={(e) => props.onChangeCameraSensitivity(Number(e.target.value))}
                        className="flex-1 accent-sky-400 cursor-pointer"
                      />
                      <span className="w-12 text-right font-mono text-xs font-bold text-sky-300 tabular-nums">
                        {props.cameraSensitivity.toFixed(2)}×
                      </span>
                    </div>
                  </div>

                  {/* Input Device Detection */}
                  <div
                    className={rowCls}
                    onMouseEnter={inspect(
                      isEn ? 'Input Device Calibration' : 'Профиль устройства ввода',
                      isEn
                        ? 'Automatically distinguishes Mouse, Laptop Trackpad, and Touchscreens to apply calibrated sensitivity curves.'
                        : 'Автоматически определяет мышь, тачпад ноутбука или сенсорный экран и подбирает оптимальную кривую чувствительности.',
                      'low',
                      `Detected: ${deviceLabels[props.detectedDevice]}`,
                    )}
                  >
                    <span className="absolute left-0 top-0 bottom-0 w-0.5 bg-transparent group-hover:bg-sky-400" />
                    <div>
                      <div className="text-sm font-semibold text-white flex items-center gap-2">
                        <span>{isEn ? 'Input Device Profile' : 'Устройство ввода'}</span>
                        <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 bg-slate-800 border border-slate-700 text-emerald-400">
                          {isEn ? 'Detected: ' : 'Определено: '}
                          {deviceLabels[props.detectedDevice]}
                        </span>
                      </div>
                      <div className="text-xs text-slate-400">
                        {isEn ? 'Auto-detects hardware or force a manual curve' : 'Автоопределение или ручной выбор кривой'}
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {(['auto', 'mouse', 'trackpad', 'touch'] as const).map((dev) => (
                        <button
                          key={dev}
                          type="button"
                          onClick={() => props.onChangeInputDeviceMode(dev)}
                          className={segBtnCls(props.inputDeviceMode === dev)}
                        >
                          {deviceLabels[dev]}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Invert Y */}
                  <div
                    className={rowCls}
                    onMouseEnter={inspect(
                      isEn ? 'Invert Vertical Look (Y-Axis)' : 'Инверсия вертикальной оси Y',
                      isEn
                        ? 'Flips up/down camera pitch movement for flight-style look preference.'
                        : 'Меняет направление наклона камеры вверх/вниз на противоположное.',
                      'low',
                      'Pitch Inversion',
                    )}
                  >
                    <span className="absolute left-0 top-0 bottom-0 w-0.5 bg-transparent group-hover:bg-sky-400" />
                    <div>
                      <div className="text-sm font-semibold text-white">
                        {isEn ? 'Invert Y Axis' : 'Инверсия оси Y'}
                      </div>
                      <div className="text-xs text-slate-400">
                        {isEn ? 'Reverse vertical camera look' : 'Обратный наклон камеры по вертикали'}
                      </div>
                    </div>
                    <div className="flex gap-1">
                      <button
                        type="button"
                        onClick={() => props.onChangeInvertLookY(true)}
                        className={segBtnCls(props.invertLookY)}
                      >
                        {isEn ? 'On' : 'Вкл'}
                      </button>
                      <button
                        type="button"
                        onClick={() => props.onChangeInvertLookY(false)}
                        className={segBtnCls(!props.invertLookY)}
                      >
                        {isEn ? 'Off' : 'Выкл'}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Movement, Jump & Crouch */}
                <div className="space-y-2">
                  <h2 className="text-[11px] font-bold uppercase tracking-[0.16em] text-sky-400">
                    {isEn ? 'Movement, Jump & Crouch Kinematics' : 'Движение, прыжки и приседания'}
                  </h2>

                  {/* Crouch Mode */}
                  <div
                    className={rowCls}
                    onMouseEnter={inspect(
                      isEn ? 'Crouch Behavior (C / Ctrl)' : 'Режим приседания (C / Ctrl)',
                      isEn
                        ? 'Toggle switches stance on tap; Hold crouches only while C or Ctrl is held down. Lowers eye-level & bends avatar knees smoothly.'
                        : '«Переключение» меняет стойку по нажатию, «Удержание» приседает пока зажата клавиша C или Ctrl. Плавно опускает камеру и сгибает колени персонажа.',
                      'low',
                      'Stance State Machine',
                    )}
                  >
                    <span className="absolute left-0 top-0 bottom-0 w-0.5 bg-transparent group-hover:bg-sky-400" />
                    <div>
                      <div className="text-sm font-semibold text-white">
                        {isEn ? 'Crouch Mode (C / Ctrl)' : 'Режим приседания (C / Ctrl)'}
                      </div>
                      <div className="text-xs text-slate-400">
                        {isEn ? 'Lowers camera height and slows stride cleanly' : 'Снижает уровень глаз и замедляет шаг'}
                      </div>
                    </div>
                    <div className="flex gap-1">
                      {(['toggle', 'hold'] as CrouchMode[]).map((cm) => (
                        <button
                          key={cm}
                          type="button"
                          onClick={() => props.onChangeControlsSettings({ crouchMode: cm })}
                          className={segBtnCls(ctrl.crouchMode === cm)}
                        >
                          {cm === 'toggle'
                            ? isEn
                              ? 'Toggle'
                              : 'Переключение'
                            : isEn
                              ? 'Hold'
                              : 'Удержание'}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Jump Height */}
                  <div
                    className={rowCls}
                    onMouseEnter={inspect(
                      isEn ? 'Jump Height (Space)' : 'Высота прыжка (Space)',
                      isEn
                        ? 'Sets peak vertical jump height under 19.5 m/s² gravity with grounded contour-safe landing and subtle camera recoil.'
                        : 'Задаёт максимальную высоту прыжка с гравитацией 19.5 м/с², мягким приземлением и строгой привязкой к опорной поверхности сетки.',
                      'low',
                      'v = √(2·g·h)',
                    )}
                  >
                    <span className="absolute left-0 top-0 bottom-0 w-0.5 bg-transparent group-hover:bg-sky-400" />
                    <div>
                      <div className="text-sm font-semibold text-white">
                        {isEn ? 'Jump Height (Space)' : 'Высота прыжка (Space)'}
                      </div>
                      <div className="text-xs text-slate-400">0.80 м — 1.80 м</div>
                    </div>
                    <div className="flex items-center gap-3 w-full sm:w-64">
                      <input
                        type="range"
                        min={0.8}
                        max={1.8}
                        step={0.05}
                        value={ctrl.jumpHeight}
                        onChange={(e) => props.onChangeControlsSettings({ jumpHeight: Number(e.target.value) })}
                        className="flex-1 accent-sky-400 cursor-pointer"
                      />
                      <span className="w-12 text-right font-mono text-xs font-bold text-sky-300 tabular-nums">
                        {ctrl.jumpHeight.toFixed(2)}m
                      </span>
                    </div>
                  </div>

                  {/* Head Bob */}
                  <div
                    className={rowCls}
                    onMouseEnter={inspect(
                      isEn ? 'First-Person Head Bob' : 'Покачивание камеры при ходьбе (Head Bob)',
                      isEn
                        ? 'Adds subtle realistic stride motion in 1st-person view. Disable for rock-steady architectural walkthroughs.'
                        : 'Добавляет естественное покачивание шага от 1-го лица. Отключите для идеально ровной архитектурной съёмки.',
                      'low',
                      '1st-Person Stride',
                    )}
                  >
                    <span className="absolute left-0 top-0 bottom-0 w-0.5 bg-transparent group-hover:bg-sky-400" />
                    <div>
                      <div className="text-sm font-semibold text-white">
                        {isEn ? 'Camera Head Bob (1st Person)' : 'Покачивание при шаге (1-е лицо)'}
                      </div>
                      <div className="text-xs text-slate-400">
                        {isEn ? 'Subtle stride motion while grounded' : 'Мягкий ритм шага при ходьбе и беге'}
                      </div>
                    </div>
                    <div className="flex gap-1">
                      <button
                        type="button"
                        onClick={() => props.onChangeControlsSettings({ headBob: true })}
                        className={segBtnCls(ctrl.headBob)}
                      >
                        {isEn ? 'On' : 'Вкл'}
                      </button>
                      <button
                        type="button"
                        onClick={() => props.onChangeControlsSettings({ headBob: false })}
                        className={segBtnCls(!ctrl.headBob)}
                      >
                        {isEn ? 'Off' : 'Выкл'}
                      </button>
                    </div>
                  </div>

                  {/* Walk Speed Multiplier & Reset Spawn */}
                  <div
                    className={rowCls}
                    onMouseEnter={inspect(
                      isEn ? 'Movement Speed Scale' : 'Множитель скорости передвижения',
                      isEn
                        ? 'Switches between realistic architectural walk speed (1×) and fast inspection stride (2×).'
                        : 'Переключает между реалистичной скоростью прогулки (1×) и ускоренным осмотром улицы (2×).',
                      'low',
                      'Character Controller',
                    )}
                  >
                    <span className="absolute left-0 top-0 bottom-0 w-0.5 bg-transparent group-hover:bg-sky-400" />
                    <div>
                      <div className="text-sm font-semibold text-white">
                        {isEn ? 'Base Movement Speed' : 'Скорость перемещения'}
                      </div>
                      <div className="text-xs text-slate-400">
                        {isEn ? 'Applies to walk, sprint, crouch & flight' : 'Применяется к шагу, бегу, приседу и полёту'}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="flex gap-1">
                        {([1, 2] as const).map((spd) => (
                          <button
                            key={spd}
                            type="button"
                            onClick={() => props.onChangeMoveSpeed(spd)}
                            className={segBtnCls(props.moveSpeed === spd)}
                          >
                            {spd}×
                          </button>
                        ))}
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          props.onResetCameraPosition();
                          props.onClose();
                        }}
                        className="h-8 px-3 bg-[#151C2B] hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-slate-200 inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5 text-sky-400" />
                        <span>{isEn ? 'Reset Spawn' : 'Сброс позиции'}</span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* Keybind Reference Board */}
                <div className="space-y-2">
                  <h2 className="text-[11px] font-bold uppercase tracking-[0.16em] text-sky-400">
                    {isEn ? 'Control Scheme (Keyboard & Mouse)' : 'Раскладка управления'}
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2">
                    {[
                      { keys: 'W A S D', label: isEn ? 'Move / Strafe' : 'Ходьба / Движение' },
                      { keys: 'SPACE', label: isEn ? 'Jump (Ascend in Flight)' : 'Прыжок (вверх в полёте)' },
                      { keys: 'C / CTRL', label: isEn ? 'Crouch (Descend in Flight)' : 'Присесть (вниз в полёте)' },
                      { keys: 'SHIFT', label: isEn ? 'Sprint / Boost' : 'Бег / Ускорение' },
                      { keys: 'ЛКМ / 2×КЛИК', label: isEn ? 'Orbit / Free Mouse Look' : 'Обзор / Свободная мышь' },
                      { keys: 'КОЛЁСИКО', label: isEn ? 'Camera Zoom' : 'Приближение камеры' },
                    ].map((b) => (
                      <div
                        key={b.keys}
                        className="flex items-center justify-between gap-3 px-3.5 py-2.5 bg-[#0E131E] border border-slate-800"
                      >
                        <span className="text-xs text-slate-300">{b.label}</span>
                        <kbd className="px-2 py-0.5 bg-[#182032] border border-slate-700 font-mono text-[11px] font-bold text-sky-300 shrink-0">
                          {b.keys}
                        </kbd>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}

            {/* ==================== TAB 3: WORLD & LAYERS ==================== */}
            {activeTab === 'world' && (
              <>
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <h2 className="text-[11px] font-bold uppercase tracking-[0.16em] text-sky-400">
                      {isEn ? 'Biome Categories & Contour Grid' : 'Биом / Слои и маска сетки'}
                    </h2>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => props.onSetBiomeLayers(DEFAULT_BIOME_LAYERS)}
                        className="text-xs font-semibold text-sky-400 hover:underline cursor-pointer"
                      >
                        {isEn ? 'All On' : 'Включить все'}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          props.onSetBiomeLayers({
                            grid: true,
                            roads: false,
                            sidewalks: false,
                            buildings: false,
                            plants: false,
                            vehicles: false,
                            lighting: true,
                          })
                        }
                        className="text-xs font-semibold text-slate-400 hover:text-white cursor-pointer"
                      >
                        {isEn ? 'Grid Only' : 'Только сетка'}
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {(
                      [
                        { key: 'grid', label: isEn ? 'Contour Grid' : 'Сетка под маской' },
                        { key: 'roads', label: isEn ? 'Roads' : 'Дороги' },
                        { key: 'sidewalks', label: isEn ? 'Sidewalks' : 'Тротуары' },
                        { key: 'buildings', label: isEn ? 'Buildings' : 'Дома и здания' },
                        { key: 'plants', label: isEn ? 'Plants & Trees' : 'Растения' },
                        { key: 'vehicles', label: isEn ? 'Vehicles' : 'Транспорт' },
                        { key: 'lighting', label: isEn ? 'Street Lighting' : 'Освещение (опоры)' },
                      ] as Array<{ key: keyof BiomeLayersState; label: string }>
                    ).map(({ key, label }) => {
                      const on = props.biomeLayers[key];
                      return (
                        <button
                          key={key}
                          type="button"
                          onClick={() => props.onToggleBiomeLayer(key)}
                          onMouseEnter={inspect(
                            label,
                            isEn
                              ? 'Independently toggles visibility of this entire biome category without rebuilding geometry.'
                              : 'Независимо скрывает или показывает всю категорию биома без пересоздания 3D-геометрии.',
                            'low',
                            `biome:${key}`,
                          )}
                          className={`flex items-center justify-between px-4 py-3 border text-left cursor-pointer transition-colors ${
                            on
                              ? 'bg-[#121A2A] border-sky-500/45 text-white'
                              : 'bg-[#0C1018] border-slate-800/80 text-slate-500 hover:text-slate-300'
                          }`}
                        >
                          <span className="text-sm font-semibold inline-flex items-center gap-2">
                            <Grid className={`w-3.5 h-3.5 ${on ? 'text-sky-400' : 'text-slate-600'}`} />
                            {label}
                          </span>
                          <span
                            className={`text-[11px] font-mono font-bold uppercase px-2 py-0.5 ${
                              on ? 'bg-sky-500 text-[#070B12]' : 'bg-slate-800 text-slate-400'
                            }`}
                          >
                            {on ? (isEn ? 'ON' : 'ВКЛ') : isEn ? 'OFF' : 'ВЫКЛ'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Atomic House Parts */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <h2 className="text-[11px] font-bold uppercase tracking-[0.16em] text-sky-400">
                      {isEn ? 'House Atomic Sub-Levels (198 Lê Ấm)' : 'Атомы дома (198 Lê Ấm)'}
                    </h2>
                    <button
                      type="button"
                      onClick={() => props.onSetHouseAtomicLayers(DEFAULT_HOUSE_ATOMIC_LAYERS)}
                      className="text-xs font-semibold text-sky-400 hover:underline cursor-pointer"
                    >
                      {isEn ? 'Show All Atoms' : 'Показать все'}
                    </button>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {(
                      [
                        { key: 'doors', label: isEn ? 'Doors' : 'Двери' },
                        { key: 'windows', label: isEn ? 'Windows' : 'Окна' },
                        { key: 'floors', label: isEn ? 'Floors' : 'Этажи' },
                        { key: 'roofs', label: isEn ? 'Roofs' : 'Крыши' },
                        { key: 'garage', label: isEn ? 'Garage' : 'Гараж' },
                        { key: 'signage', label: isEn ? 'Signage' : 'Вывески' },
                      ] as Array<{ key: keyof HouseAtomicLayersState; label: string }>
                    ).map(({ key, label }) => {
                      const on = props.houseAtomicLayers[key];
                      return (
                        <button
                          key={key}
                          type="button"
                          onClick={() => props.onToggleHouseAtom(key)}
                          onMouseEnter={inspect(
                            `${isEn ? 'House Atom' : 'Атом дома'}: ${label}`,
                            isEn
                              ? 'Isolate or hide individual architectural sub-assemblies on 198 Lê Ấm.'
                              : 'Позволяет скрывать и проверять отдельные конструктивные подуровни фасада 198 Lê Ấm.',
                            'low',
                            `atomic:${key}`,
                          )}
                          className={`flex items-center justify-between px-3.5 py-2.5 border cursor-pointer transition-colors ${
                            on
                              ? 'bg-[#121A2A] border-sky-500/45 text-white'
                              : 'bg-[#0C1018] border-slate-800/80 text-slate-500 hover:text-slate-300'
                          }`}
                        >
                          <span className="text-xs font-semibold">{label}</span>
                          <span className={`w-2 h-2 ${on ? 'bg-sky-400' : 'bg-slate-700'}`} />
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Time of Day & Isolated Theme Effects (NO glow/bloom!) */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <h2 className="text-[11px] font-bold uppercase tracking-[0.16em] text-sky-400">
                      {isEn ? 'Atmosphere & Isolated Effects' : 'Время суток и изолированные эффекты'}
                    </h2>
                    <button
                      type="button"
                      onClick={props.onResetThemeEffects}
                      className="text-xs font-semibold text-sky-400 hover:underline cursor-pointer"
                    >
                      {isEn ? 'Reset Effects' : 'Сбросить эффекты'}
                    </button>
                  </div>

                  <div className={rowCls}>
                    <div>
                      <div className="text-sm font-semibold text-white">
                        {isEn ? 'Time of Day' : 'Время суток'}
                      </div>
                      <div className="text-xs text-slate-400">
                        {isEn ? 'Sun azimuth & sky color cycle' : 'Положение солнца и освещение улицы'}
                      </div>
                    </div>
                    <div className="flex items-center gap-3 w-full sm:w-72">
                      <input
                        type="range"
                        min={0}
                        max={23.95}
                        step={0.05}
                        value={props.timeHour}
                        onChange={(e) => props.onChangeTimeHour(Number(e.target.value))}
                        className="flex-1 accent-sky-400 cursor-pointer"
                      />
                      <button
                        type="button"
                        onClick={props.onToggleAutoTime}
                        className={segBtnCls(props.autoTime)}
                      >
                        {props.autoTime ? (isEn ? 'Auto' : 'Авто') : `${Math.floor(props.timeHour).toString().padStart(2, '0')}:00`}
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {(
                      [
                        { key: 'snow', label: isEn ? 'Snowfall' : 'Снег' },
                        { key: 'fog', label: isEn ? 'Distance Fog' : 'Туман' },
                        { key: 'sky', label: isEn ? 'Sky Dome' : 'Небо' },
                      ] as Array<{ key: keyof ThemeEffectsState; label: string }>
                    ).map(({ key, label }) => {
                      const on = props.themeEffects[key];
                      return (
                        <button
                          key={key}
                          type="button"
                          onClick={() => props.onSetThemeEffect(key, !on)}
                          className={`flex items-center justify-between px-4 py-3 border cursor-pointer transition-colors ${
                            on
                              ? 'bg-[#121A2A] border-sky-500/45 text-white'
                              : 'bg-[#0C1018] border-slate-800/80 text-slate-500 hover:text-slate-300'
                          }`}
                        >
                          <span className="text-sm font-semibold">{label}</span>
                          <span
                            className={`text-[11px] font-mono font-bold uppercase px-2 py-0.5 ${
                              on ? 'bg-sky-500 text-[#070B12]' : 'bg-slate-800 text-slate-400'
                            }`}
                          >
                            {on ? (isEn ? 'ON' : 'ВКЛ') : isEn ? 'OFF' : 'ВЫКЛ'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </>
            )}

            {/* ==================== TAB 4: ASSET PACKS ==================== */}
            {activeTab === 'assets' && (
              <div className="space-y-4">
                <h2 className="text-[11px] font-bold uppercase tracking-[0.16em] text-sky-400">
                  {isEn ? 'Folder Asset Pack Swapper (Model + Materials)' : 'Подмена паков «модель + материалы» по слотам'}
                </h2>

                {/* Target Slot Selector */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {ALL_SLOTS.map((slotId) => {
                    const active = props.selectedSlot === slotId;
                    const hasPack = Boolean(props.activePacks[slotId]);
                    const label = ASSET_SLOT_FOOTPRINTS[slotId].label[lang === 'en' ? 'en' : lang === 'vi' ? 'vi' : 'ru'];
                    return (
                      <button
                        key={slotId}
                        type="button"
                        onClick={() => props.onSelectSlot(slotId)}
                        className={`px-3 py-3 border text-left cursor-pointer transition-colors ${
                          active
                            ? 'bg-[#142034] border-sky-400 text-white'
                            : 'bg-[#101520] border-slate-800 text-slate-300 hover:border-slate-600'
                        }`}
                      >
                        <div className="text-xs font-bold truncate">{label}</div>
                        <div className="text-[10px] font-mono mt-1 text-slate-400">
                          {hasPack ? '● Custom Pack' : '○ Blender Clay'}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Slot Status & Actions */}
                <div className="p-4 bg-[#101520] border border-slate-800 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="text-xs font-mono uppercase tracking-wider text-slate-400">
                        {isEn ? 'Active Slot Status' : 'Статус выбранного слота'}
                      </div>
                      <div className="text-sm font-bold text-white mt-0.5">
                        {selectedSlotStatus.state === 'loading'
                          ? isEn
                            ? 'Loading pack…'
                            : 'Загрузка пака…'
                          : selectedSlotStatus.state === 'loaded'
                            ? `✓ ${selectedSlotStatus.packName}`
                            : selectedSlotStatus.state === 'fallback'
                              ? `⚠ Fallback → Blender Clay (${selectedSlotStatus.message ?? 'Error'})`
                              : isEn
                                ? 'Base Blender Clay Reference'
                                : 'Эталон Blender Clay (по умолчанию)'}
                      </div>
                    </div>

                    {selectedSlotActivePack && (
                      <button
                        type="button"
                        onClick={() => props.onActivatePack(props.selectedSlot, undefined)}
                        className="h-8 px-3 bg-slate-800 hover:bg-slate-700 border border-slate-600 text-xs font-semibold text-white cursor-pointer"
                      >
                        {isEn ? 'Revert to Blender Clay' : 'Вернуть Blender Clay'}
                      </button>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => folderInputRef.current?.click()}
                      className="h-9 px-4 bg-sky-500 hover:bg-sky-400 text-[#070B12] text-xs font-bold uppercase tracking-wider inline-flex items-center gap-2 cursor-pointer"
                    >
                      <FolderOpen className="w-4 h-4" />
                      <span>{isEn ? 'Load Folder Pack' : 'Выбрать папку пака'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => filesInputRef.current?.click()}
                      className="h-9 px-4 bg-[#172033] hover:bg-slate-800 border border-slate-700 text-slate-100 text-xs font-bold uppercase tracking-wider inline-flex items-center gap-2 cursor-pointer"
                    >
                      <Upload className="w-4 h-4 text-sky-400" />
                      <span>{isEn ? 'Load .GLB / PBR Maps' : 'Выбрать .GLB / Карты'}</span>
                    </button>
                  </div>

                  <input
                    ref={folderInputRef}
                    type="file"
                    multiple
                    className="hidden"
                    onChange={(e) => {
                      props.onPickPackFiles(e.target.files);
                      e.target.value = '';
                    }}
                  />
                  <input
                    ref={filesInputRef}
                    type="file"
                    multiple
                    accept=".glb,.gltf,.json,.png,.jpg,.jpeg,.webp"
                    className="hidden"
                    onChange={(e) => {
                      props.onPickPackFiles(e.target.files);
                      e.target.value = '';
                    }}
                  />

                  {props.uploadNotice && (
                    <div className="text-xs px-3 py-2 bg-[#0B101A] border border-sky-500/40 text-sky-200">
                      {props.uploadNotice}
                    </div>
                  )}

                  {props.availablePacks.length > 0 ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2">
                      {props.availablePacks.map((pack) => {
                        const isActive = props.activePacks[pack.slot]?.id === pack.id;
                        return (
                          <button
                            key={pack.id}
                            type="button"
                            onClick={() => props.onActivatePack(pack.slot, pack)}
                            className={`p-3 border text-left cursor-pointer transition-colors ${
                              isActive
                                ? 'bg-[#142338] border-sky-400 text-white'
                                : 'bg-[#0C111B] border-slate-800 text-slate-300 hover:border-slate-600'
                            }`}
                          >
                            <div className="text-xs font-bold truncate">{pack.name}</div>
                            <div className="text-[10px] font-mono text-slate-400 mt-0.5">
                              {pack.slot} · {pack.mode}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-400">
                      {isEn
                        ? 'Drop any Blender/Marketplace pack into /src/assets/packs/<slot>/ or load a local folder above. Failed packs automatically fall back to Blender Clay with full GPU memory disposal.'
                        : 'Положите готовый пак из Blender/маркетплейса в /src/assets/packs/<slot>/ или загрузите папку кнопкой выше. При ошибке срабатывает безопасный откат на Blender Clay с очисткой памяти GPU.'}
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* ==================== TAB 5: AUDIO & SYSTEM ==================== */}
            {activeTab === 'system' && (
              <>
                <div className="space-y-2">
                  <h2 className="text-[11px] font-bold uppercase tracking-[0.16em] text-sky-400">
                    {isEn ? 'Display, HUD & Navigation' : 'Экран, HUD и быстрые переходы'}
                  </h2>

                  <div className={rowCls}>
                    <div>
                      <div className="text-sm font-semibold text-white">
                        {isEn ? 'Fullscreen Viewport' : 'Полноэкранный режим'}
                      </div>
                      <div className="text-xs text-slate-400">
                        {isEn ? 'Browser Fullscreen API with safe iframe fallback' : 'Fullscreen API с безопасным fallback'}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={props.onToggleFullscreen}
                      className={segBtnCls(props.isFullscreen)}
                    >
                      <span className="inline-flex items-center gap-1.5">
                        {props.isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
                        {props.isFullscreen ? (isEn ? 'Exit Fullscreen' : 'Выйти') : isEn ? 'Enter Fullscreen' : 'Во весь экран'}
                      </span>
                    </button>
                  </div>

                  <div className={rowCls}>
                    <div>
                      <div className="text-sm font-semibold text-white">
                        {isEn ? 'Auto Fullscreen on 1st Click' : 'Полный экран по 1-му клику'}
                      </div>
                      <div className="text-xs text-slate-400">
                        {isEn ? 'Optional automatic fullscreen when clicking the 3D street' : 'Опционально разворачивает экран при первом клике по сцене'}
                      </div>
                    </div>
                    <div className="flex gap-1">
                      <button
                        type="button"
                        onClick={() => props.onChangeAutoFullscreen(true)}
                        className={segBtnCls(props.autoFullscreenOnFirstClick)}
                      >
                        {isEn ? 'On' : 'Вкл'}
                      </button>
                      <button
                        type="button"
                        onClick={() => props.onChangeAutoFullscreen(false)}
                        className={segBtnCls(!props.autoFullscreenOnFirstClick)}
                      >
                        {isEn ? 'Off' : 'Выкл'}
                      </button>
                    </div>
                  </div>

                  <div className={rowCls}>
                    <div>
                      <div className="text-sm font-semibold text-white">
                        {isEn ? 'In-Game Street HUD' : 'Игровой HUD на экране'}
                      </div>
                      <div className="text-xs text-slate-400">
                        {isEn ? 'Minimap, stamina bar, posture badge & touch controls' : 'Миникарта, выносливость, стойка и сенсорный джойстик'}
                      </div>
                    </div>
                    <div className="flex gap-1">
                      <button
                        type="button"
                        onClick={() => props.onChangeHudVisible(true)}
                        className={segBtnCls(props.hudVisible)}
                      >
                        {isEn ? 'Shown' : 'Показан'}
                      </button>
                      <button
                        type="button"
                        onClick={() => props.onChangeHudVisible(false)}
                        className={segBtnCls(!props.hudVisible)}
                      >
                        {isEn ? 'Clean Screen' : 'Чистый экран'}
                      </button>
                    </div>
                  </div>

                  {/* Quick Navigation */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        props.onClose();
                        props.onOpenSatelliteMap();
                      }}
                      className="h-11 px-4 bg-[#121928] hover:bg-[#192338] border border-slate-700 text-xs font-bold uppercase tracking-wider text-white inline-flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <MapPin className="w-4 h-4 text-sky-400" />
                      <span>{isEn ? 'District Schema Map' : 'Схема района'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        props.onClose();
                        props.onOpenBuilding3D();
                      }}
                      className="h-11 px-4 bg-sky-500 hover:bg-sky-400 text-[#070B12] text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Building2 className="w-4 h-4" />
                      <span>{isEn ? '3D Apartments' : 'Квартиры 3D'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        props.onClose();
                        props.onBackHome();
                      }}
                      className="h-11 px-4 bg-[#121928] hover:bg-[#192338] border border-slate-700 text-xs font-bold uppercase tracking-wider text-slate-200 inline-flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Globe className="w-4 h-4 text-slate-400" />
                      <span>{isEn ? 'Home Portal' : 'На главную'}</span>
                    </button>
                  </div>
                </div>

                {/* Audio, Theme & Language */}
                <div className="space-y-3">
                  <h2 className="text-[11px] font-bold uppercase tracking-[0.16em] text-sky-400">
                    {isEn ? 'Audio, Visual Theme & Language' : 'Звук, тема оформления и язык'}
                  </h2>
                  <div className="p-4 bg-[#101520] border border-slate-800 space-y-4">
                    <MusicSettingsSection />
                    <div className="pt-3 border-t border-slate-800 space-y-3">
                      <ThemeSwitcher variant="grid" />
                      <LanguageSwitcher variant="grid" />
                    </div>
                  </div>
                </div>
              </>
            )}
          </section>

          {/* RIGHT COLUMN: AAA INSPECTOR + LIVE TELEMETRY + RUST/THREE.JS ENGINE CAPABILITIES */}
          <aside className="hidden lg:flex flex-col gap-4 w-[350px] xl:w-[390px] shrink-0 overflow-y-auto pb-8">
            {/* 1. Contextual Setting Inspector */}
            <div className="p-5 bg-[#101520] border border-slate-800 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-mono uppercase tracking-[0.16em] text-sky-400">
                  {isEn ? 'Setting Inspector' : 'Описание параметра'}
                </span>
                <span className="text-[10px] font-mono text-slate-400 px-1.5 py-0.5 bg-[#0A0D14] border border-slate-800">
                  {inspector.techTag}
                </span>
              </div>

              <h3 className="text-base font-bold text-white leading-snug">{inspector.title}</h3>
              <p className="text-xs text-slate-300 leading-relaxed">{inspector.description}</p>

              {/* GPU Impact Meter */}
              <div className="pt-2 border-t border-slate-800/90 space-y-1.5">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-slate-400">{isEn ? 'Performance Impact' : 'Влияние на FPS'}</span>
                  <span
                    className={`font-semibold ${
                      inspector.impact === 'high'
                        ? 'text-amber-400'
                        : inspector.impact === 'medium'
                          ? 'text-sky-300'
                          : 'text-emerald-400'
                    }`}
                  >
                    {impactLabel(inspector.impact)}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-1 h-1.5">
                  <div
                    className={
                      inspector.impact === 'low'
                        ? 'bg-emerald-400'
                        : inspector.impact === 'medium'
                          ? 'bg-sky-400'
                          : 'bg-amber-400'
                    }
                  />
                  <div
                    className={
                      inspector.impact === 'medium'
                        ? 'bg-sky-400'
                        : inspector.impact === 'high'
                          ? 'bg-amber-400'
                          : 'bg-slate-800'
                    }
                  />
                  <div className={inspector.impact === 'high' ? 'bg-amber-400' : 'bg-slate-800'} />
                </div>
              </div>
            </div>

            {/* 2. Live Three.js WebGL2 Telemetry */}
            <div className="p-5 bg-[#101520] border border-slate-800 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-mono uppercase tracking-[0.16em] text-sky-400 inline-flex items-center gap-1.5">
                  <Gauge className="w-3.5 h-3.5" />
                  {isEn ? 'Live Three.js Telemetry' : 'Живая телеметрия Three.js'}
                </span>
                <span
                  className={`text-xs font-mono font-bold ${
                    perfStats.fps >= 50 ? 'text-emerald-400' : perfStats.fps >= 30 ? 'text-amber-400' : 'text-rose-400'
                  }`}
                >
                  {perfStats.fps} FPS
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="p-2.5 bg-[#0A0E16] border border-slate-800">
                  <div className="text-[10px] uppercase tracking-wider text-slate-500">Frame Time</div>
                  <div className="text-sm font-mono font-bold text-white mt-0.5">{perfStats.frameMs} ms</div>
                </div>
                <div className="p-2.5 bg-[#0A0E16] border border-slate-800">
                  <div className="text-[10px] uppercase tracking-wider text-slate-500">Draw Calls</div>
                  <div className="text-sm font-mono font-bold text-sky-300 mt-0.5">{perfStats.drawCalls}</div>
                </div>
                <div className="p-2.5 bg-[#0A0E16] border border-slate-800">
                  <div className="text-[10px] uppercase tracking-wider text-slate-500">Triangles</div>
                  <div className="text-sm font-mono font-bold text-white mt-0.5">
                    {perfStats.triangles.toLocaleString()}
                  </div>
                </div>
                <div className="p-2.5 bg-[#0A0E16] border border-slate-800">
                  <div className="text-[10px] uppercase tracking-wider text-slate-500">Framebuffer</div>
                  <div className="text-sm font-mono font-bold text-white mt-0.5">
                    {perfStats.renderWidth}×{perfStats.renderHeight}
                  </div>
                </div>
              </div>

              <div className="text-[11px] font-mono text-slate-400 truncate pt-1 border-t border-slate-800/80">
                GPU: {perfStats.rendererName}
              </div>
            </div>

            {/* 3. Engine Stack: Three.js + Rust Backend Capabilities */}
            <div className="p-5 bg-[#101520] border border-slate-800 space-y-3">
              <div className="text-[10px] font-mono uppercase tracking-[0.16em] text-sky-400 inline-flex items-center gap-1.5">
                <Cpu className="w-3.5 h-3.5" />
                {isEn ? 'Three.js + Rust Engine Stack' : 'Возможности Three.js + Rust'}
              </div>

              <div className="space-y-2 text-xs">
                <div className="p-2.5 bg-[#0A0E16] border border-slate-800 space-y-1">
                  <div className="font-semibold text-white flex items-center justify-between">
                    <span>WebGL2 / Three.js Client</span>
                    <span className="text-[10px] font-mono text-emerald-400">ACTIVE</span>
                  </div>
                  <p className="text-[11px] text-slate-400 leading-snug">
                    {isEn
                      ? 'SSAA/Upscale buffer, ACES/AgX HDR tone mapping, PCFSoftShadowMap (up to 4K), 60/120 Hz jump/crouch kinematics, GLSL contour-masked grid & automatic GPU dispose.'
                      : 'Масштабирование буфера 50–150%, ACES/AgX тонмаппинг, тени до 4K, физика 60/120 Гц (прыжки/присед), GLSL-сетка по маске и очистка VRAM.'}
                  </p>
                </div>

                <div className="p-2.5 bg-[#0A0E16] border border-slate-800 space-y-1">
                  <div className="font-semibold text-white flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5">
                      <Server className="w-3.5 h-3.5 text-amber-400" />
                      Rust Backend (Axum + Tokio)
                    </span>
                    <span className="text-[10px] font-mono text-sky-300">WS READY</span>
                  </div>
                  <p className="text-[11px] text-slate-400 leading-snug">
                    {isEn
                      ? 'Low-latency Rust Axum 0.7 + Tokio async runtime with WebSocket state sync, multi-user chat/bookings, and zero-overhead asset delivery.'
                      : 'Асинхронный сервер на Rust (Axum 0.7 + Tokio) с WebSocket-синхронизацией состояния, многопользовательскими событиями и быстрой отдачей ассетов.'}
                  </p>
                </div>
              </div>
            </div>
          </aside>
        </div>
      </div>

      {/* BOTTOM PLAYSTATION ACTION BAR */}
      <footer className="shrink-0 bg-[#0D111A] border-t border-slate-800">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-8 h-14 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4 text-xs text-slate-400">
            <span className="hidden sm:inline-flex items-center gap-1.5">
              <kbd className="px-1.5 py-0.5 bg-[#161E2E] border border-slate-700 font-mono text-[10px] text-sky-300">
                Q / E
              </kbd>
              <span>{isEn ? 'Switch Tab' : 'Разделы'}</span>
            </span>
            <button
              type="button"
              onClick={handleResetActiveTab}
              className="inline-flex items-center gap-1.5 text-slate-300 hover:text-white cursor-pointer"
            >
              <kbd className="px-1.5 py-0.5 bg-[#161E2E] border border-slate-700 font-mono text-[10px] text-amber-300">
                R
              </kbd>
              <span>{isEn ? 'Reset Tab Defaults' : 'Сбросить раздел'}</span>
            </button>
          </div>

          <button
            type="button"
            onClick={props.onClose}
            className="h-9 px-5 bg-sky-500 hover:bg-sky-400 text-[#070B12] text-xs font-bold uppercase tracking-[0.12em] inline-flex items-center gap-2 cursor-pointer transition-colors"
          >
            <span>{isEn ? 'Apply & Return to 3D' : 'Применить и вернуться в 3D'}</span>
            <kbd className="px-1.5 py-0.5 bg-[#070B12]/20 font-mono text-[10px] font-bold">ESC</kbd>
          </button>
        </div>
      </footer>
    </div>
  );
}
