import { useEffect, useMemo, useState } from 'react';
import {
  Box,
  Compass,
  Cpu,
  Footprints,
  Globe,
  Layers,
  Map as MapIcon,
  MapPin,
  Monitor,
  Pencil,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Undo2,
  Volume2,
  X,
} from 'lucide-react';
import {
  DANANG_DISTRICTS,
  type DistrictDefinition,
} from '@/src/entities/district/model/danangDistricts';
import {
  DEFAULT_MAP_BIOMES,
  type MapBiomesState,
} from '@/src/widgets/satellite-map/mapBiomeTextures';
import type { GraphicsPresetId } from '@/src/shared/lib/graphics/presets';
import { MusicSettingsSection } from '@/src/shared/ui/MusicSettingsSection';
import { ThemeSwitcher } from '@/src/shared/ui/ThemeSwitcher';
import { LanguageSwitcher } from '@/src/shared/ui/LanguageSwitcher';
import { useI18n } from '@/src/shared/lib/i18n';

export type MapSettingsTabId = 'biomes' | 'zones' | 'camera' | 'system';

interface MapInspectorInfo {
  title: string;
  description: string;
  impact: 'low' | 'medium' | 'high';
  techTag: string;
}

export interface PlayStationMapSettingsPageProps {
  onClose: () => void;

  // Biomes (textured street asphalt, sidewalks, parks, water, buildings)
  biomes: MapBiomesState;
  onChangeBiomes: (patch: Partial<MapBiomesState>) => void;
  onSetBiomes: (next: MapBiomesState) => void;

  // Districts & Zones
  activeDistrictId: DistrictDefinition['id'];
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

  // Search Radius
  showSearchRadius: boolean;
  onChangeShowSearchRadius: (v: boolean) => void;
  nearMeRadius: number;
  onSelectNearMeRadius: (radiusMeters: number) => void;

  // Camera & 3D Graphics
  is3D: boolean;
  onChangeIs3D: (v: boolean) => void;
  buildingHeightScale: number;
  onChangeBuildingHeightScale: (v: number) => void;
  graphicsPreset: GraphicsPresetId;
  onOpenGraphics?: () => void;

  // Markup Grid & Drawn Zones
  showAlignmentGrid: boolean;
  onToggleAlignmentGrid: () => void;
  showMarkupLayer: boolean;
  onChangeShowMarkupLayer: (v: boolean) => void;
  isDrawingMarkup: boolean;
  onToggleDrawingMarkup: () => void;
  markupPointCount: number;
  onUndoMarkupPoint: () => void;
  onClearMarkup: () => void;

  // Navigation & Telemetry
  buildingsCount: number;
  buildingsSourceLabel: string;
  geoSourceLabel: string;
  onReturnToAnchor: () => void;
  onOpenStreetTour?: () => void;
  onEnterBuilding3D: () => void;
  onBackHome?: () => void;
}

const TAB_ORDER: MapSettingsTabId[] = ['biomes', 'zones', 'camera', 'system'];
const RADIUS_OPTIONS = [1000, 3000, 5000, 10000];

/**
 * Full-screen AAA PlayStation-style Map Settings screen matching Street 3D Settings.
 * Zero backdrop-blur over WebGL, top horizontal L1/R1 tabs, live Inspector & Map Biomes preview.
 */
export function PlayStationMapSettingsPage(props: PlayStationMapSettingsPageProps) {
  const { lang } = useI18n();
  const isEn = lang === 'en';
  const isVi = lang === 'vi';

  const [activeTab, setActiveTab] = useState<MapSettingsTabId>('biomes');
  const [inspector, setInspector] = useState<MapInspectorInfo>({
    title: isEn ? 'Interactive Map Biomes' : isVi ? 'Sinh cảnh bản đồ' : 'Биомы и текстуры карты',
    description: isEn
      ? 'Apply real procedural textures from the 3D Street (asphalt + yellow dashed markings, concrete sidewalks, tropical parks, river water) directly onto the vector map geometry.'
      : isVi
        ? 'Áp dụng trực tiếp kết cấu đường nhựa, vỉa hè, cây xanh và mặt nước từ phố 3D lên hình học vector của bản đồ.'
        : 'Накладывает процедурные текстуры из 3D-улицы (асфальт с жёлтой разметкой, тротуарную плитку, парки, реку и крыши) прямо поверх векторной геометрии карты.',
    impact: 'low',
    techTag: 'MapLibre WebGL2 · Canvas Pattern',
  });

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
        setActiveTab((cur) => TAB_ORDER[(TAB_ORDER.indexOf(cur) - 1 + TAB_ORDER.length) % TAB_ORDER.length]);
      } else if (e.code === 'KeyE') {
        e.preventDefault();
        setActiveTab((cur) => TAB_ORDER[(TAB_ORDER.indexOf(cur) + 1) % TAB_ORDER.length]);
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
    if (activeTab === 'biomes') {
      props.onSetBiomes(DEFAULT_MAP_BIOMES);
    } else if (activeTab === 'zones') {
      props.onChangeShowDistrictZones(true);
      props.onChangeShowDistrictBoundaries(true);
      props.onChangeZoneOpacity(0.28);
      props.onChangeShowBuildingsZone(true);
      props.onChangeShowRoadsZone(true);
      props.onChangeShowBlocksZone(true);
      props.onChangeShowLabels(true);
      props.onChangeShowSearchRadius(false);
    } else if (activeTab === 'camera') {
      props.onChangeIs3D(true);
      props.onChangeBuildingHeightScale(1.0);
    }
  };

  const tabMeta: Record<MapSettingsTabId, { label: string; icon: typeof Layers }> = useMemo(
    () => ({
      biomes: {
        label: isEn ? 'Map Biomes' : isVi ? 'Sinh cảnh' : 'Биомы карты',
        icon: Sparkles,
      },
      zones: {
        label: isEn ? 'Zones & Districts' : isVi ? 'Vùng & Quận' : 'Зоны и районы',
        icon: Layers,
      },
      camera: {
        label: isEn ? '3D & Camera' : isVi ? '3D & Camera' : 'Графика и 3D',
        icon: Monitor,
      },
      system: {
        label: isEn ? 'Markup & System' : isVi ? 'Lộ trình & Hệ thống' : 'Разметка и система',
        icon: Volume2,
      },
    }),
    [isEn, isVi],
  );

  const rowCls =
    'group relative flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3.5 bg-[#101520] hover:bg-[#151D2D] border border-slate-800/90 hover:border-sky-500/50 transition-colors';

  const segBtnCls = (active: boolean) =>
    `h-8 px-3 text-xs font-semibold tracking-wide transition-colors cursor-pointer border ${
      active
        ? 'bg-sky-500 text-[#070B12] border-sky-400 font-bold'
        : 'bg-[#0B0F18] text-slate-300 border-slate-800 hover:text-white hover:border-slate-600'
    }`;

  const inspect = (title: string, description: string, impact: MapInspectorInfo['impact'], techTag: string) => () => {
    setInspector({ title, description, impact, techTag });
  };

  const activeBiomeCount = Object.values(props.biomes).filter(Boolean).length;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#090C12] text-slate-100 flex flex-col select-none"
      role="dialog"
      aria-modal="true"
      aria-label="PlayStation AAA Map Settings"
    >
      {/* TOP CONSOLE HEADER */}
      <header className="shrink-0 bg-[#0D111A] border-b border-slate-800">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-8 pt-4 pb-2 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-8 h-8 bg-sky-500 text-[#070B12] flex items-center justify-center shrink-0">
              <SlidersHorizontal className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="text-sm sm:text-base font-bold uppercase tracking-[0.14em] text-white truncate">
                  {isEn ? 'Map & Biomes Settings' : isVi ? 'Cài đặt bản đồ & Sinh cảnh' : 'Настройки карты и биомов'}
                </h1>
                <span className="hidden sm:inline-block text-[10px] font-mono uppercase tracking-widest px-1.5 py-0.5 bg-slate-800 text-sky-300 border border-slate-700">
                  Дананг · 198 Lê Ấm
                </span>
              </div>
              <p className="text-[11px] text-slate-400 truncate">
                {isEn
                  ? 'Vector Schema · Textured Street Biomes · District Color Zones · Three.js 3D Overlay'
                  : 'Векторная схема · Текстурные биомы улицы · Цветовые зоны районов · Three.js 3D'}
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
            <span>{isEn ? 'Back to Map' : 'На карту'}</span>
            <X className="w-4 h-4 text-slate-400" />
          </button>
        </div>

        {/* L1 / Tabs / R1 */}
        <div className="max-w-[1440px] mx-auto px-4 sm:px-8 flex items-center gap-2 overflow-x-auto">
          <button
            type="button"
            onClick={() =>
              setActiveTab(TAB_ORDER[(TAB_ORDER.indexOf(activeTab) - 1 + TAB_ORDER.length) % TAB_ORDER.length])
            }
            className="hidden md:inline-flex items-center justify-center h-7 px-2 mb-1 bg-[#141A27] hover:bg-slate-800 border border-slate-700 text-[10px] font-mono font-bold text-sky-400 cursor-pointer shrink-0"
          >
            L1 / Q
          </button>

          <nav className="flex items-stretch gap-1 flex-1 min-w-max" aria-label="Map settings sections">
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
            onClick={() => setActiveTab(TAB_ORDER[(TAB_ORDER.indexOf(activeTab) + 1) % TAB_ORDER.length])}
            className="hidden md:inline-flex items-center justify-center h-7 px-2 mb-1 bg-[#141A27] hover:bg-slate-800 border border-slate-700 text-[10px] font-mono font-bold text-sky-400 cursor-pointer shrink-0"
          >
            E / R1
          </button>
        </div>
      </header>

      {/* BODY */}
      <div className="flex-1 min-h-0 overflow-hidden">
        <div className="max-w-[1440px] mx-auto h-full px-4 sm:px-8 py-5 flex gap-6">
          {/* LEFT SETTINGS COLUMN */}
          <section className="flex-1 min-w-0 overflow-y-auto pr-1 space-y-6 pb-8">
            {/* ==================== TAB 1: MAP BIOMES ==================== */}
            {activeTab === 'biomes' && (
              <>
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-[11px] font-bold uppercase tracking-[0.16em] text-sky-400">
                      {isEn ? 'Street-Matched Surface Biomes (Live Test)' : 'Биомы поверхностей карты (текстуры из 3D-улицы)'}
                    </h2>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          props.onSetBiomes({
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
                          })
                        }
                        className="h-7 px-3 bg-sky-500 hover:bg-sky-400 text-[#070B12] text-[11px] font-bold uppercase tracking-wider cursor-pointer"
                      >
                        {isEn ? 'Enable All 12 GTA Biomes' : 'Включить все 12 биомов GTA'}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          props.onSetBiomes({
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
                          })
                        }
                        className="h-7 px-3 bg-[#151C2B] hover:bg-slate-800 border border-slate-700 text-slate-300 text-[11px] font-semibold uppercase tracking-wider cursor-pointer"
                      >
                        {isEn ? 'Pure Schema' : 'Чистая схема'}
                      </button>
                    </div>
                  </div>

                  {/* EXTRA 4 GTA BIOMES QUICK ROWS (Secondary Roads, Mountains, Street Lighting & Signs, City POIs) */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2 pt-1">
                    {(
                      [
                        {
                          key: 'secondaryRoads',
                          swatch: '#6A717B',
                          titleRu: 'Второстепенные дороги и проезды',
                          titleEn: 'Secondary Roads & Walkways',
                          descRu: 'Жилые переулки и пешеходные дорожки без пустых белых зон',
                          descEn: 'Residential streets, lanes & stone walkways without blanks',
                        },
                        {
                          key: 'mountainsTerrain',
                          swatch: '#6B7268',
                          titleRu: 'Горы и рельеф (Sơn Trà / Мраморные)',
                          titleEn: 'Mountains & Relief Ridges',
                          descRu: 'Скальные хребты, изогипсы и вершины 696 м в стиле GTA VI',
                          descEn: 'Granite ridges, elevation contours & peak markers',
                        },
                        {
                          key: 'streetPropsLighting',
                          swatch: '#FBBF24',
                          titleRu: 'Освещение, фонари и дорожные знаки',
                          titleEn: 'Street Lighting & Road Signs',
                          descRu: 'Ореолы фонарей на проспектах/мостах и щиты трасс QL1A/QL14B',
                          descEn: 'Golden streetlamp halos & highway route shields',
                        },
                        {
                          key: 'cityPoiBiomes',
                          swatch: '#EC4899',
                          titleRu: 'Городские объекты (Больницы, Кафе, Магазины)',
                          titleEn: 'City POIs (Hospitals, Markets, Cafes, Port)',
                          descRu: 'GTA-значки и зоны больниц, супермаркетов, ресторанов, кафе и порта',
                          descEn: 'GTA-style blips for hospitals, supermarkets, shops, cafes & port',
                        },
                      ] as const
                    ).map((item) => {
                      const on = props.biomes[item.key];
                      return (
                        <div key={item.key} className={rowCls}>
                          <div className="flex items-center gap-3 min-w-0">
                            <span
                              className="w-8 h-8 shrink-0 border border-slate-600"
                              style={{ background: item.swatch }}
                            />
                            <div className="min-w-0">
                              <div className="text-xs font-semibold text-white truncate">
                                {isEn ? item.titleEn : item.titleRu}
                              </div>
                              <div className="text-[11px] text-slate-400 truncate">
                                {isEn ? item.descEn : item.descRu}
                              </div>
                            </div>
                          </div>
                          <div className="flex gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => props.onChangeBiomes({ [item.key]: !on })}
                              className={segBtnCls(on)}
                            >
                              {on ? (isEn ? 'ON' : 'ВКЛ') : isEn ? 'OFF' : 'ВЫКЛ'}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* 1. ROAD BIOME (Asphalt texture + sidewalks + yellow dashed centerline!) */}
                  <div
                    className={rowCls}
                    onMouseEnter={inspect(
                      isEn ? 'Road Biome — Street Asphalt Texture' : 'Биом дорог — текстура асфальта улицы',
                      isEn
                        ? 'Transforms every vector road corridor on the map into the real weathered asphalt texture, tiled sidewalk curbs, and yellow dashed centerline from our 3D Street (Đường Lê Ấm).'
                        : 'Превращает все очерченные дороги на карте в настоящий зернистый асфальт из 3D-улицы (Đường Lê Ấm) с бетонными тротуарными бордюрами и жёлтой пунктирной разметкой.',
                      'medium',
                      'line-pattern: biome-road-asphalt',
                    )}
                  >
                    <span className="absolute left-0 top-0 bottom-0 w-0.5 bg-transparent group-hover:bg-sky-400" />
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className="w-9 h-9 shrink-0 border border-slate-600 flex items-center justify-center"
                        style={{
                          background: 'linear-gradient(180deg, #9CA3AF 0%, #9CA3AF 18%, #4F5359 18%, #4F5359 82%, #9CA3AF 82%, #9CA3AF 100%)',
                        }}
                      >
                        <span className="w-5 h-0.5 bg-[#E4BD48]" />
                      </span>
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-white">
                          {isEn ? 'Roads Biome (Street Asphalt + Markings)' : 'Биом дорог (Асфальт улицы + разметка)'}
                        </div>
                        <div className="text-xs text-slate-400">
                          {isEn
                            ? 'Textured asphalt, concrete sidewalk curbs & yellow centerline'
                            : 'Зернистый асфальт, бордюры тротуаров и жёлтый пунктир как на улице'}
                        </div>
                      </div>
                    </div>
                    <div className="flex gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => props.onChangeBiomes({ roadsAsphalt: false })}
                        className={segBtnCls(!props.biomes.roadsAsphalt)}
                      >
                        {isEn ? 'Schema' : 'Схема'}
                      </button>
                      <button
                        type="button"
                        onClick={() => props.onChangeBiomes({ roadsAsphalt: true })}
                        className={segBtnCls(props.biomes.roadsAsphalt)}
                      >
                        {isEn ? 'Asphalt Biome' : 'Асфальт 3D'}
                      </button>
                    </div>
                  </div>

                  {/* 2. BLOCKS & SIDEWALKS BIOME */}
                  <div
                    className={rowCls}
                    onMouseEnter={inspect(
                      isEn ? 'Blocks & Sidewalk Paving Biome' : 'Биом кварталов — тротуарная плитка',
                      isEn
                        ? 'Overlays seamless Da Nang square concrete paving tiles onto residential and commercial city blocks.'
                        : 'Покрывает жилые и городские кварталы бесшовной текстурой тротуарной плитки Дананга из 3D-сцены.',
                      'low',
                      'fill-pattern: biome-sidewalk-tile',
                    )}
                  >
                    <span className="absolute left-0 top-0 bottom-0 w-0.5 bg-transparent group-hover:bg-sky-400" />
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-9 h-9 shrink-0 border border-slate-600 bg-[#A2A8B0] grid grid-cols-2 gap-px p-px">
                        <span className="bg-[#B3B9C0]" />
                        <span className="bg-[#9BA2AA]" />
                        <span className="bg-[#9EA5AD]" />
                        <span className="bg-[#B5BBC2]" />
                      </span>
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-white">
                          {isEn ? 'Urban Blocks Biome (Concrete Paving)' : 'Биом кварталов (Тротуарная плитка)'}
                        </div>
                        <div className="text-xs text-slate-400">
                          {isEn ? 'Textured concrete ground slabs inside blocks' : 'Текстура плитки и бетонных площадок внутри кварталов'}
                        </div>
                      </div>
                    </div>
                    <div className="flex gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => props.onChangeBiomes({ blocksSidewalk: false })}
                        className={segBtnCls(!props.biomes.blocksSidewalk)}
                      >
                        {isEn ? 'Schema' : 'Схема'}
                      </button>
                      <button
                        type="button"
                        onClick={() => props.onChangeBiomes({ blocksSidewalk: true })}
                        className={segBtnCls(props.biomes.blocksSidewalk)}
                      >
                        {isEn ? 'Paving' : 'Плитка'}
                      </button>
                    </div>
                  </div>

                  {/* 2b. CONCRETE & AIRPORT RUNWAYS BIOME */}
                  <div
                    className={rowCls}
                    onMouseEnter={inspect(
                      isEn ? 'Concrete & Airport Runways Biome (DAD)' : 'Биом бетона и ВПП Аэропорта Дананг (DAD)',
                      isEn
                        ? 'Renders cast concrete slabs with expansion joints across industrial/commercial areas and detailed Da Nang International Airport runways 35R/17L & 35L/17R with threshold keys, yellow taxiways, and terminal apron.'
                        : 'Покрывает бетонными плитами со швами промзоны, площадки и детально отрисовывает Международный аэропорт Дананга (DAD): две бетонные ВПП 35R/17L и 35L/17R с «клавишами» порогов, осевой, жёлтыми рулёжками и перроном T1/T2.',
                      'low',
                      'fill-pattern: biome-concrete-slab + DAD RWY',
                    )}
                  >
                    <span className="absolute left-0 top-0 bottom-0 w-0.5 bg-transparent group-hover:bg-sky-400" />
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-9 h-9 shrink-0 border border-slate-500 bg-[#9EA4AC] flex flex-col items-center justify-center gap-0.5">
                        <span className="w-6 h-0.5 bg-white" />
                        <span className="w-4 h-0.5 bg-[#FACC15]" />
                      </span>
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-white">
                          {isEn ? 'Concrete & Da Nang Airport (DAD) Biome' : 'Биом бетона (Аэропорт DAD + промзоны)'}
                        </div>
                        <div className="text-xs text-slate-400">
                          {isEn ? 'Concrete slabs, 35R/17L & 35L/17R runways, taxiways & apron' : 'Бетонные ВПП 35R/17L и 35L/17R с разметкой, перрон и бетонные площадки'}
                        </div>
                      </div>
                    </div>
                    <div className="flex gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => props.onChangeBiomes({ concreteIndustrial: false })}
                        className={segBtnCls(!props.biomes.concreteIndustrial)}
                      >
                        {isEn ? 'Off' : 'Схема'}
                      </button>
                      <button
                        type="button"
                        onClick={() => props.onChangeBiomes({ concreteIndustrial: true })}
                        className={segBtnCls(props.biomes.concreteIndustrial)}
                      >
                        {isEn ? 'Concrete + DAD' : 'Бетон + ВПП'}
                      </button>
                    </div>
                  </div>

                  {/* 3. PARKS & TROPICAL GREENERY BIOME */}
                  <div
                    className={rowCls}
                    onMouseEnter={inspect(
                      isEn ? 'Parks & Lawn Biome' : 'Биом парков и газонов',
                      isEn
                        ? 'Applies textured mowed tropical grass grain across city parks and green squares.'
                        : 'Добавляет фактуру тропического газона на городские парки и скверы.',
                      'low',
                      'fill-pattern: biome-grass-park',
                    )}
                  >
                    <span className="absolute left-0 top-0 bottom-0 w-0.5 bg-transparent group-hover:bg-sky-400" />
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-9 h-9 shrink-0 border border-emerald-700 bg-[#5D8C57]" />
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-white">
                          {isEn ? 'Parks & Grass Biome' : 'Биом парков (Газон)'}
                        </div>
                        <div className="text-xs text-slate-400">
                          {isEn ? 'Textured tropical park lawn' : 'Текстура тропического газона парков'}
                        </div>
                      </div>
                    </div>
                    <div className="flex gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => props.onChangeBiomes({ parksGrass: false })}
                        className={segBtnCls(!props.biomes.parksGrass)}
                      >
                        {isEn ? 'Schema' : 'Схема'}
                      </button>
                      <button
                        type="button"
                        onClick={() => props.onChangeBiomes({ parksGrass: true })}
                        className={segBtnCls(props.biomes.parksGrass)}
                      >
                        {isEn ? 'Grass Biome' : 'Парки'}
                      </button>
                    </div>
                  </div>

                  {/* 3b. TROPICAL FOREST CANOPY BIOME */}
                  <div
                    className={rowCls}
                    onMouseEnter={inspect(
                      isEn ? 'Tropical Forest Canopy Biome' : 'Биом леса (Джунгли Sơn Trà)',
                      isEn
                        ? 'Layered sunlit tropical forest tree crowns with drop shadows across Sơn Trà peninsula and surrounding hills.'
                        : 'Многослойные объёмные кроны тропического леса с тенями на полуострове Sơn Trà, горах и лесопарках.',
                      'low',
                      'fill-pattern: biome-forest-canopy',
                    )}
                  >
                    <span className="absolute left-0 top-0 bottom-0 w-0.5 bg-transparent group-hover:bg-sky-400" />
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-9 h-9 shrink-0 border border-emerald-900 bg-[#2D5236]" />
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-white">
                          {isEn ? 'Forest Biome (Tropical Canopy)' : 'Биом леса (Тропические кроны)'}
                        </div>
                        <div className="text-xs text-slate-400">
                          {isEn ? 'Dense rainforest canopy on Sơn Trà & mountain ridges' : 'Плотные джунгли полуострова Sơn Trà и лесных массивов'}
                        </div>
                      </div>
                    </div>
                    <div className="flex gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => props.onChangeBiomes({ forestCanopy: false })}
                        className={segBtnCls(!props.biomes.forestCanopy)}
                      >
                        {isEn ? 'Schema' : 'Схема'}
                      </button>
                      <button
                        type="button"
                        onClick={() => props.onChangeBiomes({ forestCanopy: true })}
                        className={segBtnCls(props.biomes.forestCanopy)}
                      >
                        {isEn ? 'Forest' : 'Лес'}
                      </button>
                    </div>
                  </div>

                  {/* 4. BEACH SAND BIOME */}
                  <div
                    className={rowCls}
                    onMouseEnter={inspect(
                      isEn ? 'Coastal Beach Sand Biome' : 'Биом песка (Пляжи Mỹ Khê & Non Nước)',
                      isEn
                        ? 'Sunlit golden quartz beach sand with wind ripples along Mỹ Khê, Phạm Văn Đồng, Bắc Mỹ An, Non Nước, Bãi Bụt, and Nguyễn Tất Thành coastline.'
                        : 'Золотистый кварцевый песок с рябью ветра вдоль береговой линии Дананга: пляжи Mỹ Khê, Phạm Văn Đồng, Non Nước, бухта Bãi Bụt и залив Nguyễn Tất Thành.',
                      'low',
                      'fill-pattern: biome-sand-beach',
                    )}
                  >
                    <span className="absolute left-0 top-0 bottom-0 w-0.5 bg-transparent group-hover:bg-sky-400" />
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-9 h-9 shrink-0 border border-amber-500/70 bg-[#E6D2A6]" />
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-white">
                          {isEn ? 'Sand Biome (Da Nang Beaches)' : 'Биом песка (Пляжная линия)'}
                        </div>
                        <div className="text-xs text-slate-400">
                          {isEn ? 'Golden coastal sand on Mỹ Khê, Non Nước & Sơn Trà coves' : 'Пляжи Mỹ Khê, Phạm Văn Đồng, Non Nước и бухты Sơn Trà'}
                        </div>
                      </div>
                    </div>
                    <div className="flex gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => props.onChangeBiomes({ sandBeach: false })}
                        className={segBtnCls(!props.biomes.sandBeach)}
                      >
                        {isEn ? 'Schema' : 'Схема'}
                      </button>
                      <button
                        type="button"
                        onClick={() => props.onChangeBiomes({ sandBeach: true })}
                        className={segBtnCls(props.biomes.sandBeach)}
                      >
                        {isEn ? 'Beach Sand' : 'Песок'}
                      </button>
                    </div>
                  </div>

                  {/* 5. WATER & 3 KM EAST SEA BIOME */}
                  <div
                    className={rowCls}
                    onMouseEnter={inspect(
                      isEn ? 'Water & 3 km East Sea Biome' : 'Биом воды (Река Хан и 3 км моря Biển Đông)',
                      isEn
                        ? 'Renders rippled river water across Hàn & Cẩm Lệ rivers plus the open 3 km East Sea marine zone with shallow turquoise surf, wave breakers, and bathymetry contours.'
                        : 'Процедурная рябь рек Hàn и Cẩm Lệ плюс открытая 3-километровая морская акватория по правой стороне Дананга: бирюзовое мелководье, полосы прибоя и глубины Biển Đông.',
                      'low',
                      'fill-pattern: biome-water-river + 3km East Sea',
                    )}
                  >
                    <span className="absolute left-0 top-0 bottom-0 w-0.5 bg-transparent group-hover:bg-sky-400" />
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-9 h-9 shrink-0 border border-sky-700 bg-[#3B78A8]" />
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-white">
                          {isEn ? 'Water Biome (Rivers & 3 km East Sea)' : 'Биом воды (Реки и 3 км моря)'}
                        </div>
                        <div className="text-xs text-slate-400">
                          {isEn ? 'Han River ripples, turquoise surf & 3 km coastal shelf' : 'Река Хан, прибой, мелководье и 3 км Восточного моря'}
                        </div>
                      </div>
                    </div>
                    <div className="flex gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => props.onChangeBiomes({ waterRiver: false })}
                        className={segBtnCls(!props.biomes.waterRiver)}
                      >
                        {isEn ? 'Schema' : 'Схема'}
                      </button>
                      <button
                        type="button"
                        onClick={() => props.onChangeBiomes({ waterRiver: true })}
                        className={segBtnCls(props.biomes.waterRiver)}
                      >
                        {isEn ? 'Water + Sea' : 'Вода + Море'}
                      </button>
                    </div>
                  </div>

                  {/* 5. BUILDINGS & ROOFS BIOME */}
                  <div
                    className={rowCls}
                    onMouseEnter={inspect(
                      isEn ? 'Buildings & Rooftops Biome' : 'Биом зданий и крыш',
                      isEn
                        ? 'Colors 3D architectural building volumes with warm Vietnamese plaster/terracotta tones and corrugated rooftop textures.'
                        : 'Переводит 2D-контуры и 3D-объёмы зданий в тёплую вьетнамскую палитру фасадов и текстуру крыш.',
                      'medium',
                      'fill-pattern + 3D Extrusion',
                    )}
                  >
                    <span className="absolute left-0 top-0 bottom-0 w-0.5 bg-transparent group-hover:bg-sky-400" />
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-9 h-9 shrink-0 border border-amber-700/70 bg-[#C9B9A6]" />
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-white">
                          {isEn ? 'Buildings Biome (Roofs & Warm Facades)' : 'Биом зданий (Крыши и фасады)'}
                        </div>
                        <div className="text-xs text-slate-400">
                          {isEn ? 'Architectural roof grain & warm 3D building shading' : 'Текстура крыш и тёплый объём 3D-домов'}
                        </div>
                      </div>
                    </div>
                    <div className="flex gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => props.onChangeBiomes({ buildingsMaterial: false })}
                        className={segBtnCls(!props.biomes.buildingsMaterial)}
                      >
                        {isEn ? 'Clay Schema' : 'Схема'}
                      </button>
                      <button
                        type="button"
                        onClick={() => props.onChangeBiomes({ buildingsMaterial: true })}
                        className={segBtnCls(props.biomes.buildingsMaterial)}
                      >
                        {isEn ? 'Buildings Biome' : 'Крыши 3D'}
                      </button>
                    </div>
                  </div>
                </div>
              </>
            )}

            {/* ==================== TAB 2: ZONES & DISTRICTS ==================== */}
            {activeTab === 'zones' && (
              <>
                <div className="space-y-2">
                  <h2 className="text-[11px] font-bold uppercase tracking-[0.16em] text-sky-400">
                    {isEn ? 'District Coloring & Highlighting' : 'Закрашивание зон районов и контуры'}
                  </h2>

                  {/* District Color Fills */}
                  <div
                    className={rowCls}
                    onMouseEnter={inspect(
                      isEn ? 'District Color Zone Fills' : 'Цветная заливка зон районов',
                      isEn
                        ? 'Displays each Da Nang district in its distinct zone color while highlighting the selected district in crisp accent dark tone without hiding neighbors.'
                        : 'Закрашивает каждый район Дананга его фирменным цветом, а выбранный район выделяет акцентным тёмным цветом без поломки остальных районов.',
                      'low',
                      'all-districts-fill',
                    )}
                  >
                    <span className="absolute left-0 top-0 bottom-0 w-0.5 bg-transparent group-hover:bg-sky-400" />
                    <div>
                      <div className="text-sm font-semibold text-white">
                        {isEn ? 'Color-Coded District Zones' : 'Закрашивание зон районов'}
                      </div>
                      <div className="text-xs text-slate-400">
                        {isEn ? 'All districts tinted + selected district in dark accent' : 'Цветная заливка всех районов + тёмный акцент выбранного'}
                      </div>
                    </div>
                    <div className="flex gap-1">
                      <button
                        type="button"
                        onClick={() => props.onChangeShowDistrictZones(true)}
                        className={segBtnCls(props.showDistrictZones)}
                      >
                        {isEn ? 'On' : 'Вкл'}
                      </button>
                      <button
                        type="button"
                        onClick={() => props.onChangeShowDistrictZones(false)}
                        className={segBtnCls(!props.showDistrictZones)}
                      >
                        {isEn ? 'Off' : 'Выкл'}
                      </button>
                    </div>
                  </div>

                  {/* Zone Opacity Slider */}
                  <div
                    className={rowCls}
                    onMouseEnter={inspect(
                      isEn ? 'District Zone Fill Density' : 'Плотность окраски зон районов',
                      isEn
                        ? 'Controls translucency of district zone fills so roads, blocks, and buildings remain crisp underneath.'
                        : 'Регулирует насыщенность заливки районов, чтобы под ней чётко читались дороги, дома и кварталы.',
                      'low',
                      'fill-opacity',
                    )}
                  >
                    <span className="absolute left-0 top-0 bottom-0 w-0.5 bg-transparent group-hover:bg-sky-400" />
                    <div>
                      <div className="text-sm font-semibold text-white">
                        {isEn ? 'Zone Fill Density' : 'Плотность заливки зон'}
                      </div>
                      <div className="text-xs text-slate-400">10% — 60%</div>
                    </div>
                    <div className="flex items-center gap-3 w-full sm:w-64">
                      <input
                        type="range"
                        min={10}
                        max={60}
                        step={2}
                        value={Math.round(props.zoneOpacity * 100)}
                        onChange={(e) => props.onChangeZoneOpacity(Number(e.target.value) / 100)}
                        className="flex-1 accent-sky-400 cursor-pointer"
                      />
                      <span className="w-12 text-right font-mono text-xs font-bold text-sky-300 tabular-nums">
                        {Math.round(props.zoneOpacity * 100)}%
                      </span>
                    </div>
                  </div>

                  {/* District Borders */}
                  <div className={rowCls}>
                    <div>
                      <div className="text-sm font-semibold text-white">
                        {isEn ? 'District Borders & Labels' : 'Границы и подписи районов'}
                      </div>
                      <div className="text-xs text-slate-400">
                        {isEn ? 'Official OSM district boundary contours' : 'Официальные контуры границ районов OSM'}
                      </div>
                    </div>
                    <div className="flex gap-1">
                      <button
                        type="button"
                        onClick={() => props.onChangeShowDistrictBoundaries(true)}
                        className={segBtnCls(props.showDistrictBoundaries)}
                      >
                        {isEn ? 'On' : 'Вкл'}
                      </button>
                      <button
                        type="button"
                        onClick={() => props.onChangeShowDistrictBoundaries(false)}
                        className={segBtnCls(!props.showDistrictBoundaries)}
                      >
                        {isEn ? 'Off' : 'Выкл'}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Geometric Map Zones */}
                <div className="space-y-2">
                  <h2 className="text-[11px] font-bold uppercase tracking-[0.16em] text-sky-400">
                    {isEn ? 'Geometric Map Layers (Houses / Roads / Blocks)' : 'Геометрические слои карты'}
                  </h2>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {[
                      {
                        label: isEn ? 'Buildings Zone (Coords & 3D)' : 'Зона домов (координаты и 3D)',
                        active: props.showBuildingsZone,
                        toggle: () => props.onChangeShowBuildingsZone(!props.showBuildingsZone),
                      },
                      {
                        label: isEn ? 'Roads Zone (Vector / Asphalt)' : 'Зона дорог (вектор / асфальт)',
                        active: props.showRoadsZone,
                        toggle: () => props.onChangeShowRoadsZone(!props.showRoadsZone),
                      },
                      {
                        label: isEn ? 'Blocks & Parks Zone' : 'Зона кварталов и парков',
                        active: props.showBlocksZone,
                        toggle: () => props.onChangeShowBlocksZone(!props.showBlocksZone),
                      },
                      {
                        label: isEn ? 'Vector Street Names' : 'Подписи улиц',
                        active: props.showLabels,
                        toggle: () => props.onChangeShowLabels(!props.showLabels),
                      },
                    ].map((item) => (
                      <button
                        key={item.label}
                        type="button"
                        onClick={item.toggle}
                        className={`flex items-center justify-between px-4 py-3 border text-left cursor-pointer transition-colors ${
                          item.active
                            ? 'bg-[#121A2A] border-sky-500/45 text-white'
                            : 'bg-[#0C1018] border-slate-800/80 text-slate-500 hover:text-slate-300'
                        }`}
                      >
                        <span className="text-sm font-semibold">{item.label}</span>
                        <span
                          className={`text-[11px] font-mono font-bold uppercase px-2 py-0.5 ${
                            item.active ? 'bg-sky-500 text-[#070B12]' : 'bg-slate-800 text-slate-400'
                          }`}
                        >
                          {item.active ? (isEn ? 'ON' : 'ВКЛ') : isEn ? 'OFF' : 'ВЫКЛ'}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Quick District Focus + Search Radius */}
                <div className="space-y-2">
                  <h2 className="text-[11px] font-bold uppercase tracking-[0.16em] text-sky-400">
                    {isEn ? 'Active District & Distance Radius' : 'Выбор района и радиус поиска'}
                  </h2>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {DANANG_DISTRICTS.filter((d) => d.id !== 'all-10km').map((dist) => {
                      const active = props.activeDistrictId === dist.id;
                      return (
                        <button
                          key={dist.id}
                          type="button"
                          onClick={() => props.onSelectDistrict(dist)}
                          className={`px-3 py-2.5 border text-left text-xs font-semibold flex items-center gap-2 cursor-pointer transition-colors ${
                            active
                              ? 'bg-[#152236] border-sky-400 text-white'
                              : 'bg-[#101520] border-slate-800 text-slate-300 hover:border-slate-600'
                          }`}
                        >
                          <span className="w-2.5 h-2.5 shrink-0" style={{ backgroundColor: dist.accentHex }} />
                          <span className="truncate">
                            {dist.id === 'all-danang'
                              ? isEn ? 'All districts' : isVi ? 'Tất cả' : 'Все районы'
                              : dist.id === 'hoa-xuan'
                                ? 'Hòa Xuân (178)'
                                : dist.name[lang].split(' (')[0]}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  <div className={rowCls}>
                    <div>
                      <div className="text-sm font-semibold text-white">
                        {isEn ? 'Search Radius Around 198 Lê Ấm' : 'Радиус поиска от 198 Lê Ấm'}
                      </div>
                      <div className="text-xs text-slate-400">
                        {isEn ? 'Optional distance ring overlay' : 'Опциональное кольцо удалённости'}
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      <button
                        type="button"
                        onClick={() => props.onChangeShowSearchRadius(false)}
                        className={segBtnCls(!props.showSearchRadius)}
                      >
                        {isEn ? 'Off' : 'Выкл'}
                      </button>
                      {RADIUS_OPTIONS.map((r) => (
                        <button
                          key={r}
                          type="button"
                          onClick={() => props.onSelectNearMeRadius(r)}
                          className={segBtnCls(props.showSearchRadius && props.nearMeRadius === r)}
                        >
                          {r / 1000} {isEn ? 'km' : 'км'}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </>
            )}

            {/* ==================== TAB 3: CAMERA & 3D ==================== */}
            {activeTab === 'camera' && (
              <div className="space-y-2">
                <h2 className="text-[11px] font-bold uppercase tracking-[0.16em] text-sky-400">
                  {isEn ? '3D Extrusion, Tilt & Graphics' : '3D-проекция, объёмы и качество'}
                </h2>

                <div className={rowCls}>
                  <div>
                    <div className="text-sm font-semibold text-white">
                      {isEn ? 'Map Perspective' : 'Режим проекции карты'}
                    </div>
                    <div className="text-xs text-slate-400">
                      {isEn ? '3D tilted architectural volumes or strict 2D top-down plan' : '3D-объёмы зданий с наклоном или плоский 2D-план сверху'}
                    </div>
                  </div>
                  <div className="flex gap-1">
                    <button
                      type="button"
                      onClick={() => props.onChangeIs3D(true)}
                      className={segBtnCls(props.is3D)}
                    >
                      3D
                    </button>
                    <button
                      type="button"
                      onClick={() => props.onChangeIs3D(false)}
                      className={segBtnCls(!props.is3D)}
                    >
                      2D
                    </button>
                  </div>
                </div>

                <div
                  className={rowCls}
                  onMouseEnter={inspect(
                    isEn ? '3D Building Height Multiplier' : 'Масштаб высоты 3D-домов',
                    isEn
                      ? 'Adjusts vertical scale of extruded OSM buildings on the map from compact low-rise (0.5×) to bold architectural relief (2.0×).'
                      : 'Изменяет высоту 3D-выдавливания зданий на карте от компактной (0.5×) до выраженного архитектурного объёма (2.0×).',
                    'low',
                    'fill-extrusion-height',
                  )}
                >
                  <span className="absolute left-0 top-0 bottom-0 w-0.5 bg-transparent group-hover:bg-sky-400" />
                  <div>
                    <div className="text-sm font-semibold text-white">
                      {isEn ? '3D Buildings Height Scale' : 'Масштаб высоты 3D-зданий'}
                    </div>
                    <div className="text-xs text-slate-400">0.5× — 2.0×</div>
                  </div>
                  <div className="flex items-center gap-3 w-full sm:w-64">
                    <input
                      type="range"
                      min={0.5}
                      max={2.0}
                      step={0.05}
                      value={props.buildingHeightScale}
                      onChange={(e) => props.onChangeBuildingHeightScale(Number(e.target.value))}
                      className="flex-1 accent-sky-400 cursor-pointer"
                    />
                    <span className="w-12 text-right font-mono text-xs font-bold text-sky-300 tabular-nums">
                      {props.buildingHeightScale.toFixed(2)}×
                    </span>
                  </div>
                </div>

                {props.onOpenGraphics && (
                  <div className={rowCls}>
                    <div>
                      <div className="text-sm font-semibold text-white">
                        {isEn ? 'Global WebGL Graphics Preset' : 'Глобальный пресет графики'}
                      </div>
                      <div className="text-xs text-slate-400">
                        {isEn ? 'Current preset: ' : 'Текущий пресет: '}
                        <span className="font-mono uppercase text-sky-300">{props.graphicsPreset}</span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        props.onClose();
                        props.onOpenGraphics?.();
                      }}
                      className={segBtnCls(false)}
                    >
                      {isEn ? 'Configure Preset' : 'Настроить пресет'}
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* ==================== TAB 4: MARKUP & SYSTEM ==================== */}
            {activeTab === 'system' && (
              <>
                <div className="space-y-2">
                  <h2 className="text-[11px] font-bold uppercase tracking-[0.16em] text-sky-400">
                    {isEn ? 'Coordinate Markup Grid & User Zones' : 'Сетка разметки и пользовательские зоны'}
                  </h2>

                  <div className={rowCls}>
                    <div>
                      <div className="text-sm font-semibold text-white">
                        {isEn ? 'Coordinate Markup Grid (ON/OFF)' : 'Координатная сетка «Разметка»'}
                      </div>
                      <div className="text-xs text-slate-400">
                        {isEn
                          ? 'Toggles coordinate grid showing mapped houses, roads, runways & beaches (no drawing)'
                          : 'Просто включает/выключает сетку координат и подсветку размечённых объектов без рисования'}
                      </div>
                    </div>
                    <div className="flex gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          if (!props.showAlignmentGrid) props.onToggleAlignmentGrid();
                        }}
                        className={segBtnCls(props.showAlignmentGrid)}
                      >
                        {isEn ? 'On' : 'Вкл'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (props.showAlignmentGrid) props.onToggleAlignmentGrid();
                        }}
                        className={segBtnCls(!props.showAlignmentGrid)}
                      >
                        {isEn ? 'Off' : 'Выкл'}
                      </button>
                    </div>
                  </div>

                  <div className={rowCls}>
                    <div>
                      <div className="text-sm font-semibold text-white">
                        {isEn ? 'Custom Drawn Zones & Passages' : 'Пользовательские зоны и проезды'}
                      </div>
                      <div className="text-xs text-slate-400">
                        {props.markupPointCount} {isEn ? 'points placed' : 'точек на карте'}
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => props.onChangeShowMarkupLayer(!props.showMarkupLayer)}
                        className={segBtnCls(props.showMarkupLayer)}
                      >
                        {props.showMarkupLayer ? (isEn ? 'Shown' : 'Показана') : isEn ? 'Hidden' : 'Скрыта'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          props.onToggleDrawingMarkup();
                          props.onClose();
                        }}
                        className="h-8 px-3 bg-sky-500 hover:bg-sky-400 text-[#070B12] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        <span>{props.isDrawingMarkup ? (isEn ? 'Stop' : 'Стоп') : isEn ? 'Draw Route' : 'Рисовать'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={props.onUndoMarkupPoint}
                        disabled={props.markupPointCount === 0}
                        className="h-8 w-8 bg-[#151C2B] hover:bg-slate-800 disabled:opacity-40 border border-slate-700 inline-flex items-center justify-center cursor-pointer"
                        title="Undo"
                      >
                        <Undo2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={props.onClearMarkup}
                        disabled={props.markupPointCount === 0}
                        className="h-8 w-8 bg-[#151C2B] hover:bg-slate-800 disabled:opacity-40 border border-slate-700 inline-flex items-center justify-center cursor-pointer"
                        title="Clear"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Quick Navigation */}
                <div className="space-y-2">
                  <h2 className="text-[11px] font-bold uppercase tracking-[0.16em] text-sky-400">
                    {isEn ? 'Quick Navigation' : 'Быстрые переходы'}
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        props.onReturnToAnchor();
                        props.onClose();
                      }}
                      className="h-11 px-3 bg-sky-500 hover:bg-sky-400 text-[#070B12] text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Compass className="w-4 h-4" />
                      <span>198 Lê Ấm</span>
                    </button>
                    {props.onOpenStreetTour && (
                      <button
                        type="button"
                        onClick={() => {
                          props.onClose();
                          props.onOpenStreetTour?.();
                        }}
                        className="h-11 px-3 bg-[#121928] hover:bg-[#192338] border border-slate-700 text-xs font-bold uppercase tracking-wider text-white inline-flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <Footprints className="w-4 h-4 text-sky-400" />
                        <span>{isEn ? 'Street 3D' : 'Улица 3D'}</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        props.onClose();
                        props.onEnterBuilding3D();
                      }}
                      className="h-11 px-3 bg-[#121928] hover:bg-[#192338] border border-slate-700 text-xs font-bold uppercase tracking-wider text-white inline-flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Box className="w-4 h-4 text-amber-400" />
                      <span>{isEn ? '3D Building' : 'Здание 3D'}</span>
                    </button>
                    {props.onBackHome && (
                      <button
                        type="button"
                        onClick={() => {
                          props.onClose();
                          props.onBackHome?.();
                        }}
                        className="h-11 px-3 bg-[#121928] hover:bg-[#192338] border border-slate-700 text-xs font-bold uppercase tracking-wider text-slate-200 inline-flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <Globe className="w-4 h-4 text-slate-400" />
                        <span>{isEn ? 'Home' : 'Главная'}</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Audio, Theme & Language */}
                <div className="space-y-3">
                  <h2 className="text-[11px] font-bold uppercase tracking-[0.16em] text-sky-400">
                    {isEn ? 'Audio, Theme & Language' : 'Звук, тема и язык'}
                  </h2>
                  <div className="p-4 bg-[#101520] border border-slate-800 space-y-4">
                    <MusicSettingsSection theme="dark" />
                    <div className="pt-3 border-t border-slate-800 space-y-3">
                      <ThemeSwitcher variant="grid" />
                      <LanguageSwitcher variant="grid" />
                    </div>
                  </div>
                </div>
              </>
            )}
          </section>

          {/* RIGHT INSPECTOR & LIVE MAP TELEMETRY */}
          <aside className="hidden lg:flex flex-col gap-4 w-[350px] xl:w-[390px] shrink-0 overflow-y-auto pb-8">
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
            </div>

            {/* Active Map Biomes & Vector Telemetry */}
            <div className="p-5 bg-[#101520] border border-slate-800 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-mono uppercase tracking-[0.16em] text-sky-400 inline-flex items-center gap-1.5">
                  <MapIcon className="w-3.5 h-3.5" />
                  {isEn ? 'Map Biomes Status' : 'Статус биомов карты'}
                </span>
                <span className="text-xs font-mono font-bold text-emerald-400">{activeBiomeCount}/8</span>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="p-2.5 bg-[#0A0E16] border border-slate-800">
                  <div className="text-[10px] uppercase text-slate-500">{isEn ? 'Road Surface' : 'Покрытие дорог'}</div>
                  <div className="font-mono font-bold text-white mt-0.5">
                    {props.biomes.roadsAsphalt ? (isEn ? 'Asphalt 3D' : 'Асфальт 3D') : isEn ? 'Vector Schema' : 'Схема'}
                  </div>
                </div>
                <div className="p-2.5 bg-[#0A0E16] border border-slate-800">
                  <div className="text-[10px] uppercase text-slate-500">{isEn ? 'District Zones' : 'Зоны районов'}</div>
                  <div className="font-mono font-bold text-sky-300 mt-0.5">
                    {props.showDistrictZones ? `${Math.round(props.zoneOpacity * 100)}%` : 'OFF'}
                  </div>
                </div>
                <div className="p-2.5 bg-[#0A0E16] border border-slate-800">
                  <div className="text-[10px] uppercase text-slate-500">{isEn ? 'Buildings (900m)' : 'Дома (900м)'}</div>
                  <div className="font-mono font-bold text-white mt-0.5">{props.buildingsCount}</div>
                </div>
                <div className="p-2.5 bg-[#0A0E16] border border-slate-800">
                  <div className="text-[10px] uppercase text-slate-500">GeoJSON</div>
                  <div className="font-mono font-bold text-slate-300 mt-0.5 truncate">{props.geoSourceLabel}</div>
                </div>
              </div>

              <div className="text-[11px] font-mono text-slate-400 truncate pt-1 border-t border-slate-800/80 inline-flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                <span className="truncate">{props.buildingsSourceLabel}</span>
              </div>
            </div>

            {/* Engine Note */}
            <div className="p-5 bg-[#101520] border border-slate-800 space-y-2">
              <div className="text-[10px] font-mono uppercase tracking-[0.16em] text-sky-400 inline-flex items-center gap-1.5">
                <Cpu className="w-3.5 h-3.5" />
                MapLibre WebGL2 + Three.js
              </div>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                {isEn
                  ? 'Procedural Canvas textures are synthesized once at 2× pixelRatio and tiled natively on GPU over real OpenFreeMap vector road corridors, blocks, and parks.'
                  : 'Процедурные текстуры генерируются один раз в 2× разрешении и накладываются на GPU поверх реальных векторных дорог, кварталов и парков без потери FPS.'}
              </p>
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
              <RotateCcw className="w-3.5 h-3.5 text-amber-300" />
              <span>{isEn ? 'Reset Tab' : 'Сбросить раздел'}</span>
            </button>
          </div>

          <button
            type="button"
            onClick={props.onClose}
            className="h-9 px-5 bg-sky-500 hover:bg-sky-400 text-[#070B12] text-xs font-bold uppercase tracking-[0.12em] inline-flex items-center gap-2 cursor-pointer transition-colors"
          >
            <span>{isEn ? 'Apply & Return to Map' : 'Применить и вернуться на карту'}</span>
            <kbd className="px-1.5 py-0.5 bg-[#070B12]/20 font-mono text-[10px] font-bold">ESC</kbd>
          </button>
        </div>
      </footer>
    </div>
  );
}
