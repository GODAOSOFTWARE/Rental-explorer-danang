/**
 * @module widgets/satellite-map/MapControlSidebar
 * @layer Frontend Map Widget (Left Control Panel)
 * @responsibility Левая боковая панель управления картой Дананга:
 * - Переключатели всех 8 биомов движка (Асфальт, Плитка, Бетон + Аэропорт DAD, Парки, Лес, Песок/Пляжи, Вода/Море 3 км, Дома);
 * - Телеметрия высоты подлёта (`Altitude Fly-In LOD`: плотность зон % / проявление биомов %);
 * - Слои зон, проекция 2D/3D, радиус поиска;
 * - Инструменты рисования «Зона (охват домов)» и «Проезд» + встроенная пошаговая Инструкция;
 * - Нижняя полоса статуса с переключателем «Разметка» (просто вкл/выкл координатной сетки и подсветки размечённого).
 */

import { useState } from 'react';
import {
  BookOpen,
  Box,
  Building2,
  Check,
  ChevronDown,
  ChevronUp,
  Coins,
  Compass,
  Footprints,
  Globe,
  Grid3x3,
  Layers,
  Maximize2,
  PanelLeftClose,
  Pentagon,
  Plane,
  Route,
  Satellite,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Undo2,
  UserRound,
} from 'lucide-react';
import {
  DANANG_DISTRICTS,
  type DistrictDefinition,
} from '@/src/entities/district/model/danangDistricts';
import {
  DEFAULT_MAP_BIOMES,
  type AltitudeTelemetry,
  type MapBiomesState,
  type MapDrawTool,
} from '@/src/engine';
import type { ExplorerMapView } from '@/src/widgets/bottom-dock/BottomDock';
import { MusicSettingsSection } from '@/src/shared/ui/MusicSettingsSection';
import { useI18n } from '@/src/shared/lib/i18n';

const NEAR_ME_RADII = [1000, 3000, 5000, 10000] as const;

const ALL_BIOMES_ON: MapBiomesState = {
  roadsAsphalt: true,
  secondaryRoads: true,
  blocksSidewalk: true,
  concreteIndustrial: true,
  parksGrass: true,
  forestCanopy: true,
  mountainsTerrain: true,
  sandBeach: true,
  waterRiver: true,
  buildingsMaterial: true,
  streetPropsLighting: true,
  cityPoiBiomes: true,
};

const PURE_SCHEMA_BIOMES: MapBiomesState = {
  roadsAsphalt: false,
  secondaryRoads: false,
  blocksSidewalk: false,
  concreteIndustrial: false,
  parksGrass: false,
  forestCanopy: false,
  mountainsTerrain: false,
  sandBeach: false,
  waterRiver: false,
  buildingsMaterial: false,
  streetPropsLighting: false,
  cityPoiBiomes: false,
};

export interface MapControlSidebarProps {
  isDarkTheme: boolean;
  onCollapse: () => void;
  onOpenFullSettings: () => void;

  // View mode
  mapView: ExplorerMapView;
  onChangeMapView?: (view: ExplorerMapView) => void;
  onEnterBuilding3D: () => void;

  // Biomes & Engine LOD telemetry
  biomes: MapBiomesState;
  onChangeBiomes: (patch: Partial<MapBiomesState>) => void;
  onSetBiomes: (next: MapBiomesState) => void;
  altitudeTelemetry: AltitudeTelemetry;
  engineSourceLabel: string;

  // Zones & layers
  activeDistrictId: DistrictDefinition['id'];
  selectedDistrictLabel: string;
  onSelectDistrict: (district: DistrictDefinition) => void;
  showDistrictZones: boolean;
  onChangeShowDistrictZones: (v: boolean) => void;
  showDistrictBoundaries: boolean;
  onChangeShowDistrictBoundaries: (v: boolean) => void;
  zoneOpacity: number;
  onChangeZoneOpacity: (v: number) => void;
  showBuildingsZone: boolean;
  onChangeShowBuildingsZone: (v: boolean) => void;
  showRoadsZone: boolean;
  onChangeShowRoadsZone: (v: boolean) => void;
  showBlocksZone: boolean;
  onChangeShowBlocksZone: (v: boolean) => void;
  showLabels: boolean;
  onChangeShowLabels: (v: boolean) => void;

  // Camera & 3D
  is3D: boolean;
  onChangeIs3D: (v: boolean) => void;
  buildingHeightScale: number;
  onChangeBuildingHeightScale: (v: number) => void;

  // Search radius
  showSearchRadius: boolean;
  onChangeShowSearchRadius: (v: boolean) => void;
  nearMeRadius: number;
  onSelectNearMeRadius: (radiusMeters: number) => void;

  // Markup Grid (simple ON/OFF showing mapped objects & CAD coordinate grid)
  showAlignmentGrid: boolean;
  onToggleAlignmentGrid: () => void;

  // Authoring tools inside Control Panel (Zones & Driveways)
  showMarkupLayer: boolean;
  onChangeShowMarkupLayer: (v: boolean) => void;
  activeDrawTool: MapDrawTool;
  onSelectDrawTool: (tool: MapDrawTool) => void;
  onFinishCurrentShape: () => void;
  drawnZoneCount: number;
  drawnRouteCount: number;
  markupPointCount: number;
  onUndoMarkupPoint: () => void;
  onClearMarkup: () => void;

  // Navigation & actions
  onReturnToAnchor: () => void;
  onFlyToAirport: () => void;
  onFlyToBeach: () => void;
  onOpenStreetTour?: () => void;
  onOpenFpsTour?: () => void;
  onOpenCharacter?: () => void;
  onOpenGraphics?: () => void;
  onOpenCurrency?: () => void;

  // Bottom bar telemetry
  buildingsCount: number;
  rejectedCount: number;
  buildingsSourceLabel: string;
  buildingsRadiusMeters: number;
  geoSourceLabel: string;
}

export function MapControlSidebar(props: MapControlSidebarProps) {
  const { lang } = useI18n();
  const isEn = lang === 'en';
  const isVi = lang === 'vi';
  const [guideOpen, setGuideOpen] = useState(false);

  const activeBiomeCount = Object.values(props.biomes).filter(Boolean).length;
  const totalBiomesCount = 12;

  const phaseLabel =
    props.altitudeTelemetry.phase === 'orbit'
      ? isEn ? 'City Orbit' : isVi ? 'Toàn cảnh' : 'Обзор города'
      : props.altitudeTelemetry.phase === 'descent'
        ? isEn ? 'Fly-In Descent' : isVi ? 'Đang hạ độ cao' : 'Подлёт'
        : isEn ? 'Street Level' : isVi ? 'Mức đường phố' : 'Улица';

  return (
    <aside
      className="w-[310px] sm:w-[336px] shrink-0 h-full flex flex-col gap-2 p-2.5 bg-[var(--t-canvas)] border-r border-[var(--t-border)] text-[var(--t-ink)] select-none z-20"
      aria-label={isEn ? 'Map control panel' : isVi ? 'Bảng điều khiển bản đồ' : 'Панель управления картой'}
    >
      {/* Main full-height Control Card (stretches from header down to bottom legend bar) */}
      <div className="flex-1 min-h-0 flex flex-col rounded-xl bg-[var(--t-surface)] border border-[var(--t-border)] shadow-xl overflow-hidden">
        {/* Card Header */}
        <div className="shrink-0 px-3 py-2.5 border-b border-[var(--t-border)] bg-[var(--t-elevated)] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <SlidersHorizontal className="w-4 h-4 text-[var(--t-accent)] shrink-0" />
            <div className="min-w-0">
              <div className="text-xs font-bold text-[var(--t-ink)] leading-tight truncate">
                {isEn ? 'Control Panel' : isVi ? 'Bảng điều khiển' : 'Панель управления'}
              </div>
              <div className="text-[10px] text-[var(--t-muted)] leading-tight truncate">
                {isEn
                  ? `Biomes (${activeBiomeCount}/${totalBiomesCount}) · Zones · Tools`
                  : isVi
                    ? `Sinh cảnh (${activeBiomeCount}/${totalBiomesCount}) · Vùng · Công cụ`
                    : `Биомы (${activeBiomeCount}/${totalBiomesCount}) · Зоны · Инструменты`}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={props.onOpenFullSettings}
              className="h-7 px-2 rounded-md bg-[var(--t-surface)] hover:border-[var(--t-accent)] border border-[var(--t-border)] text-[10px] font-bold text-[var(--t-ink)] inline-flex items-center gap-1 cursor-pointer transition-colors"
              title={isEn ? 'Open full-screen settings (Esc)' : 'Открыть полноэкранные настройки (Esc)'}
            >
              <Maximize2 className="w-3 h-3 text-[var(--t-accent)]" />
              <span>{isEn ? 'Full' : 'Экран'}</span>
            </button>
            <button
              type="button"
              onClick={props.onCollapse}
              className="h-7 w-7 rounded-md bg-[var(--t-surface)] hover:border-[var(--t-accent)] border border-[var(--t-border)] text-[var(--t-muted)] hover:text-[var(--t-ink)] inline-flex items-center justify-center cursor-pointer transition-colors"
              title={isEn ? 'Collapse sidebar' : 'Свернуть панель'}
              aria-label="Collapse sidebar"
            >
              <PanelLeftClose className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Scrollable Control Sections */}
        <div className="flex-1 min-h-0 overflow-y-auto p-3 space-y-3.5">
          {/* 0. LIVE ALTITUDE FLY-IN LOD TELEMETRY */}
          <section className="rounded-lg bg-[var(--t-canvas)] border border-[var(--t-border)] p-2.5 space-y-1.5">
            <div className="flex items-center justify-between text-[10px]">
              <span className="font-bold uppercase tracking-wider text-[var(--t-accent)]">
                {isEn ? 'Altitude Fly-In LOD' : isVi ? 'Độ cao & LOD' : 'Высота подлёта (LOD)'}
              </span>
              <span className="font-mono font-bold text-[var(--t-ink)]">
                Z {props.altitudeTelemetry.zoom.toFixed(1)} · {phaseLabel}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-1.5 text-[10px] font-mono">
              <div className="space-y-0.5">
                <div className="flex justify-between text-[var(--t-muted)]">
                  <span>{isEn ? 'Zone tint' : 'Зоны'}</span>
                  <span className="text-[var(--t-ink)] font-bold">{props.altitudeTelemetry.zoneDensityPct}%</span>
                </div>
                <div className="h-1.5 rounded-full bg-[var(--t-elevated)] overflow-hidden">
                  <div
                    className="h-full bg-[#3B82F6] transition-all duration-150"
                    style={{ width: `${props.altitudeTelemetry.zoneDensityPct}%` }}
                  />
                </div>
              </div>
              <div className="space-y-0.5">
                <div className="flex justify-between text-[var(--t-muted)]">
                  <span>{isEn ? 'Biomes' : 'Биомы'}</span>
                  <span className="text-[var(--t-ink)] font-bold">{props.altitudeTelemetry.biomeRevealPct}%</span>
                </div>
                <div className="h-1.5 rounded-full bg-[var(--t-elevated)] overflow-hidden">
                  <div
                    className="h-full bg-[#10B981] transition-all duration-150"
                    style={{ width: `${props.altitudeTelemetry.biomeRevealPct}%` }}
                  />
                </div>
              </div>
            </div>
          </section>

          {/* 1. ALL 12 GTA-GRADE WORLD BIOMES */}
          <section className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--t-accent)] flex items-center gap-1">
                <Sparkles className="w-3 h-3" />
                <span>{isEn ? 'World Biomes (12 GTA)' : isVi ? 'Sinh cảnh (12 lớp)' : 'Биомы мира (12 слоёв)'}</span>
              </span>
              <span className="text-[10px] font-mono text-[var(--t-muted)]">
                {activeBiomeCount}/{totalBiomesCount}
              </span>
            </div>

            {/* Primary Road Asphalt Biome Toggle */}
            <button
              type="button"
              onClick={() => props.onChangeBiomes({ roadsAsphalt: !props.biomes.roadsAsphalt })}
              className="w-full px-3 py-2 rounded-lg border text-left transition-all cursor-pointer flex items-center justify-between gap-2"
              style={
                props.biomes.roadsAsphalt
                  ? { background: '#181C24', color: '#F8FAFC', borderColor: '#E4BD48' }
                  : { background: 'var(--t-canvas)', color: 'var(--t-ink)', borderColor: 'var(--t-border)' }
              }
            >
              <div className="min-w-0">
                <div className="text-xs font-bold leading-tight flex items-center gap-1.5">
                  <span
                    className="w-2.5 h-2.5 rounded-xs shrink-0 border"
                    style={{
                      background: props.biomes.roadsAsphalt ? '#50545A' : '#FFFFFF',
                      borderColor: props.biomes.roadsAsphalt ? '#E4BD48' : '#64748B',
                    }}
                  />
                  <span className="truncate">
                    {isEn ? 'Highways: Asphalt 3D' : isVi ? 'Đường chính nhựa 3D' : 'Магистрали: Асфальт 3D'}
                  </span>
                </div>
                <div className="text-[10px] opacity-75 mt-0.5 truncate">
                  {isEn ? 'Asphalt texture, curbs & yellow dashes' : 'Асфальт проспектов, бордюр и жёлтый пунктир'}
                </div>
              </div>
              <span
                className="px-2 py-0.5 rounded text-[10px] font-bold shrink-0"
                style={
                  props.biomes.roadsAsphalt
                    ? { background: '#E4BD48', color: '#111827' }
                    : { background: 'var(--t-elevated)', color: 'var(--t-muted)' }
                }
              >
                {props.biomes.roadsAsphalt ? (isEn ? 'ON' : 'ВКЛ') : (isEn ? 'OFF' : 'ВЫКЛ')}
              </span>
            </button>

            {/* Other 11 GTA Biomes Grid */}
            <div className="grid grid-cols-2 gap-1.5">
              {(
                [
                  {
                    key: 'secondaryRoads',
                    ru: 'Улицы и переулки',
                    en: 'Secondary roads',
                    vi: 'Đường nhánh',
                    swatch: '#6A717B',
                  },
                  {
                    key: 'concreteIndustrial',
                    ru: 'ВПП DAD + Огни',
                    en: 'DAD Runways',
                    vi: 'Đường băng DAD',
                    swatch: '#9EA4AC',
                  },
                  {
                    key: 'mountainsTerrain',
                    ru: 'Горы и хребты',
                    en: 'Mountains 3D',
                    vi: 'Núi & địa hình',
                    swatch: '#6B7268',
                  },
                  {
                    key: 'cityPoiBiomes',
                    ru: 'Город: Кафе/Больн.',
                    en: 'City POIs (GTA)',
                    vi: 'Tiện ích đô thị',
                    swatch: '#EC4899',
                  },
                  {
                    key: 'streetPropsLighting',
                    ru: 'Фонари и знаки',
                    en: 'Lights & Signs',
                    vi: 'Đèn & biển báo',
                    swatch: '#FBBF24',
                  },
                  {
                    key: 'sandBeach',
                    ru: 'Песок: пляжи',
                    en: 'Sand: beaches',
                    vi: 'Cát bãi biển',
                    swatch: '#E6D2A6',
                  },
                  {
                    key: 'waterRiver',
                    ru: 'Вода + 3 км море',
                    en: 'Water + 3km Sea',
                    vi: 'Sông & Biển 3km',
                    swatch: '#1D749E',
                  },
                  {
                    key: 'forestCanopy',
                    ru: 'Лес и джунгли',
                    en: 'Rainforest',
                    vi: 'Rừng Sơn Trà',
                    swatch: '#2D5236',
                  },
                  {
                    key: 'parksGrass',
                    ru: 'Парки и пальмы',
                    en: 'Parks & Palms',
                    vi: 'Công viên cỏ',
                    swatch: '#5D8C57',
                  },
                  {
                    key: 'blocksSidewalk',
                    ru: 'Кварталы: плитка',
                    en: 'Blocks: tile',
                    vi: 'Vỉa hè gạch',
                    swatch: '#B9B5AC',
                  },
                  {
                    key: 'buildingsMaterial',
                    ru: 'Дома: Скайлайн',
                    en: '3D Skyline',
                    vi: 'Tòa nhà 3D',
                    swatch: '#D4A985',
                  },
                ] as const
              ).map((item) => {
                const on = props.biomes[item.key];
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => props.onChangeBiomes({ [item.key]: !on })}
                    className="h-8 px-2 rounded-lg border text-[11px] font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                    style={
                      on
                        ? { background: 'var(--t-btn-bg)', color: 'var(--t-btn-ink)', borderColor: 'var(--t-accent)' }
                        : { background: 'var(--t-canvas)', color: 'var(--t-ink)', borderColor: 'var(--t-border)' }
                    }
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-xs shrink-0 border border-black/25"
                      style={{ background: item.swatch }}
                    />
                    <span className="truncate">{isEn ? item.en : isVi ? item.vi : item.ru}</span>
                  </button>
                );
              })}
            </div>

            {/* Quick Biome Presets */}
            <div className="grid grid-cols-3 gap-1">
              <button
                type="button"
                onClick={() => props.onSetBiomes({ ...ALL_BIOMES_ON })}
                className="h-7 rounded-md bg-[var(--t-canvas)] hover:bg-[var(--t-elevated)] border border-[var(--t-border)] text-[10px] font-semibold text-[var(--t-ink)] cursor-pointer"
              >
                {isEn ? 'All 12 GTA' : 'Все 12 GTA'}
              </button>
              <button
                type="button"
                onClick={() => props.onSetBiomes({ ...DEFAULT_MAP_BIOMES })}
                className="h-7 rounded-md bg-[var(--t-canvas)] hover:bg-[var(--t-elevated)] border border-[var(--t-border)] text-[10px] font-semibold text-[var(--t-ink)] cursor-pointer"
              >
                {isEn ? 'Living World' : 'Живой мир'}
              </button>
              <button
                type="button"
                onClick={() => props.onSetBiomes({ ...PURE_SCHEMA_BIOMES })}
                className="h-7 rounded-md bg-[var(--t-canvas)] hover:bg-[var(--t-elevated)] border border-[var(--t-border)] text-[10px] font-semibold text-[var(--t-muted)] hover:text-[var(--t-ink)] cursor-pointer"
              >
                {isEn ? 'Schema' : 'Схема'}
              </button>
            </div>
          </section>

          {/* 2. AUTHORING TOOLS INSIDE CONTROL PANEL: ZONES (HOUSE OUTLINES) & PASSAGES + INSTRUCTION */}
          <section className="pt-2.5 border-t border-[var(--t-border)] space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--t-accent)] flex items-center gap-1">
                <Pentagon className="w-3 h-3" />
                <span>
                  {isEn ? 'Drawing Tools (Zones)' : isVi ? 'Công cụ vẽ vùng' : 'Инструменты: Зоны и проезды'}
                </span>
              </span>
              <button
                type="button"
                onClick={() => setGuideOpen((v) => !v)}
                className="h-5 px-1.5 rounded bg-[var(--t-canvas)] hover:bg-[var(--t-elevated)] border border-[var(--t-border)] text-[10px] font-semibold text-[var(--t-ink)] inline-flex items-center gap-1 cursor-pointer"
              >
                <BookOpen className="w-2.5 h-2.5 text-[var(--t-accent)]" />
                <span>{isEn ? 'Guide' : 'Инструкция'}</span>
                {guideOpen ? <ChevronUp className="w-2.5 h-2.5" /> : <ChevronDown className="w-2.5 h-2.5" />}
              </button>
            </div>

            {guideOpen && (
              <div className="rounded-lg bg-[var(--t-canvas)] border border-[var(--t-accent)]/40 p-2.5 text-[11px] text-[var(--t-ink)] space-y-1.5 leading-snug">
                <div className="font-bold text-[var(--t-accent)]">
                  {isEn ? 'How Map Markup & Zone Tools Work' : 'Как правильно работать с разметкой и зонами'}
                </div>
                <p className="text-[var(--t-muted)]">
                  <strong className="text-[var(--t-ink)]">
                    {isEn ? '1. Markup button (bottom):' : '1. Кнопка «Разметка» внизу:'}
                  </strong>{' '}
                  {isEn
                    ? 'Simply toggles the coordinate grid & shows which real objects (houses, roads, runways, beaches) are mapped by WGS84 coordinates. It never starts drawing.'
                    : 'Просто включает/выключает координатную сетку и показывает, что уже размечено на карте по координатам (дома, дороги, ВПП, пляжи). Ничего чертить там не нужно.'}
                </p>
                <p className="text-[var(--t-muted)]">
                  <strong className="text-[var(--t-ink)]">
                    {isEn ? '2. Zone tool (here):' : '2. Инструмент «Зона» (здесь):'}
                  </strong>{' '}
                  {isEn
                    ? 'Draws a closed polygon to group houses, yards, residential blocks, or plots. Click corners with LMB, then press "Close Zone" or Enter.'
                    : 'Рисует замкнутый контур (полигон), которым можно охватить отдельный дом, группу домов, ЖК или участок. Ставьте углы ЛКМ, затем нажмите «Замкнуть» (или Enter).'}
                </p>
                <p className="text-[var(--t-muted)]">
                  <strong className="text-[var(--t-ink)]">
                    {isEn ? '3. Passage tool:' : '3. Инструмент «Проезд»:'}
                  </strong>{' '}
                  {isEn
                    ? 'Draws a polyline for an access road, driveway, or walkway between zones.'
                    : 'Рисует линию подъезда, переулка или маршрута между домами и зонами.'}
                </p>
                <p className="text-[10px] font-mono text-[var(--t-accent)] pt-0.5">
                  {isEn
                    ? 'WASD/Arrows move · Q/E or RMB rotate · R/F pitch · Ctrl+Z undo · Esc stop'
                    : 'WASD движение · Q/E или ПКМ поворот · R/F наклон · Ctrl+Z отмена · Esc стоп'}
                </p>
              </div>
            )}

            {/* Primary Draw Mode Buttons */}
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => props.onSelectDrawTool(props.activeDrawTool === 'zone' ? 'none' : 'zone')}
                className="h-8 px-2 rounded-lg text-[11px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer border transition-colors"
                style={
                  props.activeDrawTool === 'zone'
                    ? { background: '#E83E8C', color: '#FFFFFF', borderColor: '#E83E8C' }
                    : { background: 'var(--t-canvas)', color: 'var(--t-ink)', borderColor: 'var(--t-border)' }
                }
                title={isEn ? 'Draw a closed zone polygon around houses/blocks' : 'Нарисовать замкнутую зону (охват домов/участка)'}
              >
                <Pentagon className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">
                  {props.activeDrawTool === 'zone'
                    ? isEn ? 'Drawing zone…' : 'Рисую зону…'
                    : isEn ? 'Draw Zone' : 'Зона (дома)'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => props.onSelectDrawTool(props.activeDrawTool === 'route' ? 'none' : 'route')}
                className="h-8 px-2 rounded-lg text-[11px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer border transition-colors"
                style={
                  props.activeDrawTool === 'route'
                    ? { background: '#0EA5E9', color: '#FFFFFF', borderColor: '#0EA5E9' }
                    : { background: 'var(--t-canvas)', color: 'var(--t-ink)', borderColor: 'var(--t-border)' }
                }
                title={isEn ? 'Draw an access passage line' : 'Провести линию проезда или прохода'}
              >
                <Route className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">
                  {props.activeDrawTool === 'route'
                    ? isEn ? 'Drawing line…' : 'Рисую…'
                    : isEn ? 'Passage' : 'Проезд'}
                </span>
              </button>
            </div>

            {/* Action strip: Finish/Close + Undo + Clear */}
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={props.onFinishCurrentShape}
                disabled={props.activeDrawTool === 'none'}
                className="flex-1 h-7 px-2 rounded-md bg-[var(--t-canvas)] hover:bg-[var(--t-elevated)] disabled:opacity-40 border border-[var(--t-border)] text-[10px] font-semibold text-[var(--t-ink)] inline-flex items-center justify-center gap-1 cursor-pointer"
              >
                <Check className="w-3 h-3 text-[#10B981]" />
                <span>{isEn ? 'Close / New' : 'Замкнуть / Новая'}</span>
              </button>
              <button
                type="button"
                onClick={props.onUndoMarkupPoint}
                disabled={props.markupPointCount === 0}
                className="h-7 w-7 rounded-md bg-[var(--t-canvas)] hover:bg-[var(--t-elevated)] disabled:opacity-40 border border-[var(--t-border)] text-[var(--t-ink)] inline-flex items-center justify-center cursor-pointer"
                title={isEn ? 'Undo point (Ctrl+Z)' : 'Отменить точку (Ctrl+Z)'}
              >
                <Undo2 className="w-3 h-3" />
              </button>
              <button
                type="button"
                onClick={props.onClearMarkup}
                disabled={props.markupPointCount === 0}
                className="h-7 w-7 rounded-md bg-[var(--t-canvas)] hover:bg-[var(--t-elevated)] disabled:opacity-40 border border-[var(--t-border)] text-[var(--t-ink)] inline-flex items-center justify-center cursor-pointer"
                title={isEn ? 'Clear all zones & lines' : 'Очистить все зоны и проезды'}
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </div>

            <div className="flex items-center justify-between text-[11px]">
              <label className="inline-flex items-center gap-1.5 text-[var(--t-ink)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={props.showMarkupLayer}
                  onChange={(e) => props.onChangeShowMarkupLayer(e.target.checked)}
                  className="accent-[#E83E8C] w-3.5 h-3.5 cursor-pointer"
                />
                <span>{isEn ? 'Show drawn zones' : 'Показать мои зоны'}</span>
              </label>
              <span className="font-mono text-[10px] text-[var(--t-muted)]">
                {props.drawnZoneCount} {isEn ? 'z' : 'з'} · {props.drawnRouteCount} {isEn ? 'l' : 'л'}
              </span>
            </div>
          </section>

          {/* 3. DISTRICT ZONES & LAYERS */}
          <section className="pt-2.5 border-t border-[var(--t-border)] space-y-2">
            <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--t-muted)] flex items-center gap-1">
              <Layers className="w-3 h-3 text-[var(--t-accent)]" />
              <span>{isEn ? 'Zones & Map Layers' : isVi ? 'Vùng & lớp bản đồ' : 'Зоны и слои карты'}</span>
            </div>

            <label className="flex items-center justify-between gap-2 text-xs text-[var(--t-ink)] cursor-pointer">
              <span className="inline-flex items-center gap-1.5 font-medium">
                <span
                  className="w-2.5 h-2.5 rounded-xs shrink-0"
                  style={{
                    background:
                      'conic-gradient(#7C3AED 0deg 60deg, #DC2626 60deg 120deg, #4F46E5 120deg 180deg, #D97706 180deg 240deg, #0E7490 240deg 300deg, #059669 300deg 360deg)',
                  }}
                />
                <span>{isEn ? 'Colored district zones' : isVi ? 'Màu vùng quận' : 'Цветные зоны районов'}</span>
              </span>
              <input
                type="checkbox"
                checked={props.showDistrictZones}
                onChange={(e) => props.onChangeShowDistrictZones(e.target.checked)}
                className="accent-[var(--t-accent)] w-3.5 h-3.5 cursor-pointer"
              />
            </label>

            <div className="space-y-1">
              <div className="flex items-center justify-between text-[11px] text-[var(--t-muted)]">
                <span>{isEn ? 'Far-zoom fill density' : isVi ? 'Độ đậm vùng' : 'Плотность окраски зон'}</span>
                <span className="font-mono tabular-nums font-bold text-[var(--t-accent)]">
                  {Math.round(props.zoneOpacity * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={5}
                max={55}
                step={1}
                value={Math.round(props.zoneOpacity * 100)}
                onChange={(e) => props.onChangeZoneOpacity(Number(e.target.value) / 100)}
                className="w-full accent-[var(--t-accent)] cursor-pointer h-1.5"
              />
            </div>

            <label className="flex items-center justify-between gap-2 text-xs text-[var(--t-ink)] cursor-pointer">
              <span>{isEn ? 'District boundaries' : isVi ? 'Ranh giới quận' : 'Границы районов'}</span>
              <input
                type="checkbox"
                checked={props.showDistrictBoundaries}
                onChange={(e) => props.onChangeShowDistrictBoundaries(e.target.checked)}
                className="accent-[#E83E8C] w-3.5 h-3.5 cursor-pointer"
              />
            </label>
            <label className="flex items-center justify-between gap-2 text-xs text-[var(--t-ink)] cursor-pointer">
              <span>{isEn ? 'Buildings zone (coords & 3D)' : isVi ? 'Khu nhà (tọa độ & 3D)' : 'Зона домов (координаты и 3D)'}</span>
              <input
                type="checkbox"
                checked={props.showBuildingsZone}
                onChange={(e) => props.onChangeShowBuildingsZone(e.target.checked)}
                className="accent-[#0F52BA] w-3.5 h-3.5 cursor-pointer"
              />
            </label>
            <label className="flex items-center justify-between gap-2 text-xs text-[var(--t-ink)] cursor-pointer">
              <span>{isEn ? 'Roads zone (vector)' : isVi ? 'Khu đường (vector)' : 'Зона дорог (вектор)'}</span>
              <input
                type="checkbox"
                checked={props.showRoadsZone}
                onChange={(e) => props.onChangeShowRoadsZone(e.target.checked)}
                className="accent-[#F59E0B] w-3.5 h-3.5 cursor-pointer"
              />
            </label>
            <label className="flex items-center justify-between gap-2 text-xs text-[var(--t-ink)] cursor-pointer">
              <span>{isEn ? 'Blocks, parks & forest' : isVi ? 'Khu phố, công viên & rừng' : 'Кварталы, парки и лес'}</span>
              <input
                type="checkbox"
                checked={props.showBlocksZone}
                onChange={(e) => props.onChangeShowBlocksZone(e.target.checked)}
                className="accent-[#10B981] w-3.5 h-3.5 cursor-pointer"
              />
            </label>
            <label className="flex items-center justify-between gap-2 text-xs text-[var(--t-ink)] cursor-pointer">
              <span>{isEn ? 'Street & coast labels' : isVi ? 'Tên đường & bãi biển' : 'Подписи улиц, пляжей и ВПП'}</span>
              <input
                type="checkbox"
                checked={props.showLabels}
                onChange={(e) => props.onChangeShowLabels(e.target.checked)}
                className="accent-[var(--t-accent)] w-3.5 h-3.5 cursor-pointer"
              />
            </label>
          </section>

          {/* 4. VIEW MODE & 3D BUILDINGS */}
          <section className="pt-2.5 border-t border-[var(--t-border)] space-y-2">
            <div className="grid grid-cols-3 gap-1 bg-[var(--t-canvas)] p-1 rounded-lg border border-[var(--t-border)]">
              <button
                type="button"
                onClick={() => props.onChangeMapView?.('satellite')}
                className="h-7 rounded-md text-[11px] font-semibold inline-flex items-center justify-center gap-1 cursor-pointer transition-colors"
                style={
                  props.mapView === 'satellite'
                    ? { background: 'var(--t-btn-bg)', color: 'var(--t-btn-ink)' }
                    : { color: 'var(--t-muted)' }
                }
              >
                <Satellite className="w-3 h-3" />
                <span>{isEn ? 'Map' : isVi ? 'Bản đồ' : 'Карта'}</span>
              </button>
              <button
                type="button"
                onClick={() => props.onChangeMapView?.('diorama')}
                className="h-7 rounded-md text-[11px] font-semibold inline-flex items-center justify-center gap-1 cursor-pointer transition-colors"
                style={
                  props.mapView === 'diorama'
                    ? { background: 'var(--t-btn-bg)', color: 'var(--t-btn-ink)' }
                    : { color: 'var(--t-muted)' }
                }
              >
                <Globe className="w-3 h-3" />
                <span>{isEn ? 'Diorama' : isVi ? 'Sa bàn' : 'Диорама'}</span>
              </button>
              <button
                type="button"
                onClick={() => (props.onChangeMapView ? props.onChangeMapView('building') : props.onEnterBuilding3D())}
                className="h-7 rounded-md text-[11px] font-semibold inline-flex items-center justify-center gap-1 cursor-pointer transition-colors"
                style={
                  props.mapView === 'building'
                    ? { background: 'var(--t-btn-bg)', color: 'var(--t-btn-ink)' }
                    : { color: 'var(--t-muted)' }
                }
              >
                <Building2 className="w-3 h-3" />
                <span>3D</span>
              </button>
            </div>

            <div className="flex items-center justify-between gap-2 text-xs">
              <span>{isEn ? 'Camera perspective' : 'Режим камеры'}</span>
              <div className="inline-flex rounded-md border border-[var(--t-border)] overflow-hidden">
                <button
                  type="button"
                  onClick={() => props.onChangeIs3D(false)}
                  className="px-2.5 h-6 text-[11px] font-bold cursor-pointer"
                  style={
                    !props.is3D
                      ? { background: 'var(--t-btn-bg)', color: 'var(--t-btn-ink)' }
                      : { background: 'var(--t-canvas)', color: 'var(--t-muted)' }
                  }
                >
                  2D
                </button>
                <button
                  type="button"
                  onClick={() => props.onChangeIs3D(true)}
                  className="px-2.5 h-6 text-[11px] font-bold cursor-pointer"
                  style={
                    props.is3D
                      ? { background: 'var(--t-btn-bg)', color: 'var(--t-btn-ink)' }
                      : { background: 'var(--t-canvas)', color: 'var(--t-muted)' }
                  }
                >
                  3D
                </button>
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between text-[11px] text-[var(--t-muted)]">
                <span>{isEn ? '3D building height' : 'Высота 3D-домов'}</span>
                <span className="font-mono tabular-nums font-bold text-[var(--t-accent)]">
                  {props.buildingHeightScale.toFixed(1)}×
                </span>
              </div>
              <input
                type="range"
                min={5}
                max={20}
                step={1}
                value={Math.round(props.buildingHeightScale * 10)}
                onChange={(e) => props.onChangeBuildingHeightScale(Number(e.target.value) / 10)}
                className="w-full accent-[var(--t-accent)] cursor-pointer h-1.5"
              />
            </div>
          </section>

          {/* 5. DISTANCE FROM ME FILTER */}
          <section className="pt-2.5 border-t border-[var(--t-border)] space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--t-muted)]">
                {isEn ? 'Distance from me' : isVi ? 'Khoảng cách từ tôi' : 'Удалённость от меня'}
              </span>
              {props.activeDistrictId === 'all-10km' && props.showSearchRadius ? (
                <button
                  type="button"
                  onClick={() => props.onSelectDistrict(DANANG_DISTRICTS[0])}
                  className="text-[10px] font-semibold text-[#E83E8C] hover:underline cursor-pointer"
                >
                  {isEn ? 'Reset' : isVi ? 'Đặt lại' : 'Сброс'}
                </button>
              ) : (
                <span className="text-[10px] font-mono text-[var(--t-muted)]">
                  {isEn ? 'off' : isVi ? 'tắt' : 'выкл'}
                </span>
              )}
            </div>
            <div className="grid grid-cols-4 gap-1">
              {NEAR_ME_RADII.map((r) => {
                const active = props.activeDistrictId === 'all-10km' && props.nearMeRadius === r && props.showSearchRadius;
                return (
                  <button
                    key={r}
                    type="button"
                    onClick={() => props.onSelectNearMeRadius(r)}
                    className="py-1 rounded-md text-[11px] font-mono tabular-nums font-semibold transition-colors cursor-pointer border"
                    style={
                      active
                        ? { background: '#E83E8C', color: '#FFFFFF', borderColor: '#E83E8C' }
                        : { background: 'var(--t-canvas)', color: 'var(--t-ink)', borderColor: 'var(--t-border)' }
                    }
                  >
                    {r / 1000} {isEn ? 'km' : 'км'}
                  </button>
                );
              })}
            </div>
            <label className="flex items-center justify-between gap-2 text-xs text-[var(--t-ink)] cursor-pointer pt-0.5">
              <span>{isEn ? 'Show radius ring' : isVi ? 'Hiện vòng bán kính' : 'Показать радиус поиска'}</span>
              <input
                type="checkbox"
                checked={props.showSearchRadius}
                onChange={(e) => props.onChangeShowSearchRadius(e.target.checked)}
                className="accent-[#E83E8C] w-3.5 h-3.5 cursor-pointer"
              />
            </label>
          </section>

          {/* 6. QUICK LANDMARK FLIGHTS & AUDIO */}
          <section className="pt-2.5 border-t border-[var(--t-border)] space-y-2">
            <button
              type="button"
              onClick={props.onReturnToAnchor}
              className="w-full h-8 rounded-lg hover:brightness-105 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-all"
              style={{ background: 'var(--t-btn-bg)', color: 'var(--t-btn-ink)' }}
            >
              <Compass className="w-3.5 h-3.5" />
              <span>{isEn ? 'Fly to 198 Lê Ấm' : isVi ? 'Đến 198 Lê Ấm' : 'Подлёт к 198 Lê Ấm'}</span>
            </button>

            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={props.onFlyToBeach}
                className="h-8 px-2 rounded-lg bg-[var(--t-canvas)] hover:bg-[var(--t-elevated)] border border-[var(--t-border)] text-[var(--t-ink)] text-[11px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <span className="w-2.5 h-2.5 rounded-xs bg-[#E6D2A6] border border-[#D4A359] shrink-0" />
                <span className="truncate">{isEn ? 'My Khe Beach' : 'Пляж и море'}</span>
              </button>
              <button
                type="button"
                onClick={props.onFlyToAirport}
                className="h-8 px-2 rounded-lg bg-[var(--t-canvas)] hover:bg-[var(--t-elevated)] border border-[var(--t-border)] text-[var(--t-ink)] text-[11px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Plane className="w-3.5 h-3.5 text-[#FACC15] shrink-0" />
                <span className="truncate">{isEn ? 'Airport DAD' : 'Аэропорт DAD'}</span>
              </button>

              {props.onOpenStreetTour && (
                <button
                  type="button"
                  onClick={props.onOpenStreetTour}
                  className="h-8 px-2 rounded-lg bg-[var(--t-canvas)] hover:bg-[var(--t-elevated)] border border-[var(--t-border)] text-[var(--t-ink)] text-[11px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Footprints className="w-3.5 h-3.5 text-[#E83E8C]" />
                  <span>{isEn ? 'Street 3D' : isVi ? 'Phố 3D' : 'Улица 3D'}</span>
                </button>
              )}
              {props.onOpenFpsTour && (
                <button
                  type="button"
                  onClick={props.onOpenFpsTour}
                  className="h-8 px-2 rounded-lg bg-[var(--t-canvas)] hover:bg-[var(--t-elevated)] border border-[var(--t-border)] text-[var(--t-ink)] text-[11px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Box className="w-3.5 h-3.5 text-[var(--t-accent)]" />
                  <span>{isEn ? 'Tour' : isVi ? 'Tour nhà' : 'Тур дома'}</span>
                </button>
              )}
              {props.onOpenCharacter && (
                <button
                  type="button"
                  onClick={props.onOpenCharacter}
                  className="h-8 px-2 rounded-lg bg-[var(--t-canvas)] hover:bg-[var(--t-elevated)] border border-[var(--t-border)] text-[var(--t-ink)] text-[11px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <UserRound className="w-3.5 h-3.5 text-[var(--t-muted)]" />
                  <span>{isEn ? 'Avatar' : isVi ? 'Nhân vật' : 'Персонаж'}</span>
                </button>
              )}
              {props.onOpenGraphics && (
                <button
                  type="button"
                  onClick={props.onOpenGraphics}
                  className="h-8 px-2 rounded-lg bg-[var(--t-canvas)] hover:bg-[var(--t-elevated)] border border-[var(--t-border)] text-[var(--t-ink)] text-[11px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[var(--t-accent)]" />
                  <span>{isEn ? 'Graphics' : isVi ? 'Đồ họa' : 'Графика'}</span>
                </button>
              )}
              {props.onOpenCurrency && (
                <button
                  type="button"
                  onClick={props.onOpenCurrency}
                  className="h-8 px-2 rounded-lg bg-[var(--t-canvas)] hover:bg-[var(--t-elevated)] border border-[var(--t-border)] text-[var(--t-ink)] text-[11px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Coins className="w-3.5 h-3.5 text-[var(--t-accent)]" />
                  <span>{isEn ? 'Currency' : isVi ? 'Tiền tệ' : 'Валюта'}</span>
                </button>
              )}
            </div>

            <div className="pt-2 border-t border-[var(--t-border)]">
              <MusicSettingsSection theme={props.isDarkTheme ? 'dark' : 'light'} />
            </div>

            {/* Compact engine & map telemetry */}
            <div className="rounded-lg bg-[var(--t-canvas)] border border-[var(--t-border)] p-2 text-[10px] font-mono text-[var(--t-muted)] space-y-0.5">
              <div className="truncate text-[var(--t-ink)] font-semibold">
                {props.buildingsSourceLabel} ({props.buildingsRadiusMeters}m)
              </div>
              <div className="flex items-center justify-between gap-2">
                <span>
                  {isEn ? 'Houses' : 'Домов'}: <strong className="text-[var(--t-accent)]">{props.buildingsCount}</strong>
                </span>
                <span>
                  {isEn ? 'Engine' : 'Движок'}: <strong className="text-[var(--t-ink)]">{props.engineSourceLabel}</strong>
                </span>
              </div>
              <div className="truncate opacity-80">
                GeoJSON: {props.geoSourceLabel} · {props.selectedDistrictLabel}
              </div>
            </div>
          </section>
        </div>
      </div>

      {/* Pinned bottom status strip directly underneath the Left Control Card */}
      <div className="shrink-0 flex items-center gap-1.5">
        <div className="flex-1 min-w-0 h-8 px-2.5 rounded-lg border border-[var(--t-border)] bg-[var(--t-surface)] text-[11px] font-mono text-[var(--t-ink)] shadow-lg inline-flex items-center gap-2 overflow-hidden">
          <span className="inline-flex items-center gap-1 shrink-0">
            <span className="w-2 h-2 rounded-xs bg-[#9EB4CA] border border-[#334155]" />
            <span>
              {isEn ? 'Houses' : 'Дома'}: <strong className="text-[var(--t-accent)]">{props.buildingsCount}</strong>
            </span>
          </span>
          <span className="inline-flex items-center gap-1 shrink-0">
            <span
              className="w-2 h-2 rounded-xs border"
              style={{
                background: props.biomes.roadsAsphalt ? '#50545A' : '#FFFFFF',
                borderColor: props.biomes.roadsAsphalt ? '#E4BD48' : '#64748B',
              }}
            />
            <span>{isEn ? 'Roads' : 'Дороги'}</span>
          </span>
          <span className="inline-flex items-center gap-1 shrink-0 hidden sm:inline-flex">
            <span className="w-2 h-2 rounded-xs bg-[#E6D2A6] border border-[#D4A359]" />
            <span>{isEn ? 'Beach' : 'Пляж'}</span>
          </span>
        </div>

        {/* Simple Markup Grid ON/OFF switch (shows coordinate grid & what is mapped — NEVER starts drawing!) */}
        <button
          type="button"
          onClick={props.onToggleAlignmentGrid}
          className="h-8 px-2.5 rounded-lg border text-[11px] font-semibold inline-flex items-center gap-1.5 shadow-lg cursor-pointer transition-colors shrink-0"
          style={
            props.showAlignmentGrid
              ? { background: 'var(--t-btn-bg)', color: 'var(--t-btn-ink)', borderColor: 'var(--t-accent)' }
              : { background: 'var(--t-surface)', color: 'var(--t-ink)', borderColor: 'var(--t-border)' }
          }
          title={
            isEn
              ? 'Toggle coordinate markup grid (shows mapped houses, roads, zones & coordinates)'
              : 'Вкл/выкл координатную сетку разметки (показывает, что размечено на карте по координатам)'
          }
        >
          <Grid3x3 className="w-3.5 h-3.5 shrink-0" />
          <span>{isEn ? 'Grid' : isVi ? 'Lưới' : 'Разметка'}</span>
        </button>
      </div>
    </aside>
  );
}
