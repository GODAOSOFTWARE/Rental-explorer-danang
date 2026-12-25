import { ArrowLeftRight, ChevronDown, ChevronUp, Compass, Globe, RotateCcw, Sliders, Sun, Sunset, User } from 'lucide-react';
import type { ApartmentStatus } from '@/src/entities/apartment/model/types';
import type { LightingMood, StreetCameraPreset } from '@/src/widgets/scene-viewport/lib/DaNangSceneEngine';
import { useI18n } from '@/src/shared/lib/i18n';
import { LANGUAGE_SHORT, type AppLanguage } from '@/src/shared/lib/i18n/translations';

export type ExplorerMapView = 'satellite' | 'diorama' | 'building';

interface BottomDockProps {
  collapsed: boolean;
  onToggleCollapsed: () => void;
  mapView: ExplorerMapView;
  onChangeMapView: (view: ExplorerMapView) => void;
  activeFloor: number | 'all';
  onChangeFloor: (floor: number | 'all') => void;
  filterStatus: ApartmentStatus | 'all';
  onChangeFilterStatus: (status: ApartmentStatus | 'all') => void;
  roofForcedOpen: boolean;
  onToggleRoof: () => void;
  lightingMood: LightingMood;
  onToggleLighting: () => void;
  onResetCamera: () => void;
  onFocusStreetView?: (preset: StreetCameraPreset) => void;
  onOpenTour: () => void;
  onOpenCharacter: () => void;
  onOpenGraphics: () => void;
  onOpenCurrency: () => void;
}

const LANG_ORDER: AppLanguage[] = ['ru', 'vi', 'en'];

export function BottomDock({
  collapsed,
  onToggleCollapsed,
  mapView,
  onChangeMapView,
  activeFloor,
  onChangeFloor,
  filterStatus,
  onChangeFilterStatus,
  roofForcedOpen,
  onToggleRoof,
  lightingMood,
  onToggleLighting,
  onResetCamera,
  onFocusStreetView,
  onOpenTour,
  onOpenCharacter,
  onOpenGraphics,
  onOpenCurrency,
}: BottomDockProps) {
  const { lang, setLang, t } = useI18n();

  const cycleLanguage = () => {
    const idx = LANG_ORDER.indexOf(lang);
    setLang(LANG_ORDER[(idx + 1) % LANG_ORDER.length]);
  };

  return (
    <div
      className="absolute bottom-3 left-1/2 z-30 flex flex-col items-center max-w-[calc(100%-24px)] transition-transform duration-200"
      style={{
        transform: collapsed ? 'translate(-50%, calc(100% - 34px))' : 'translate(-50%, 0)',
      }}
    >
      {/* Collapse / Expand tab */}
      <button
        type="button"
        onClick={onToggleCollapsed}
        className="flex items-center gap-1.5 px-3.5 py-1 text-xs font-medium text-slate-700 bg-white border border-b-0 border-slate-200 rounded-t-lg shadow-sm hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F52BA]"
        aria-expanded={!collapsed}
      >
        {collapsed ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        <span>{collapsed ? t('dock.show') : t('dock.hide')}</span>
      </button>

      {/* Main horizontal dock (solid white, zero backdrop-filter over WebGL) */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-[0_10px_30px_rgba(15,23,42,0.12)] px-2.5 py-2 flex items-center gap-2 overflow-x-auto max-w-full">
        {/* Mode segmented toggle: Satellite 3D | 3D Facade Diorama | Floors */}
        <div className="flex items-center gap-0.5 p-0.5 bg-slate-100 rounded-lg shrink-0">
          <button
            type="button"
            onClick={() => onChangeMapView('satellite')}
            className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              mapView === 'satellite' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {lang === 'ru' ? 'Спутник 3D' : lang === 'vi' ? 'Vệ tinh 3D' : 'Satellite 3D'}
          </button>
          <button
            type="button"
            onClick={() => onChangeMapView('diorama')}
            className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              mapView === 'diorama' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {lang === 'ru' ? 'Фасад 3D' : lang === 'vi' ? 'Mặt tiền 3D' : 'Facade 3D'}
          </button>
          <button
            type="button"
            onClick={() => onChangeMapView('building')}
            className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              mapView === 'building' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {t('dock.building')}
          </button>
        </div>

        <div className="w-px h-6 bg-slate-200 shrink-0" aria-hidden="true" />

        {/* Floor selector (building mode) or Roof toggle (diorama mode) */}
        {mapView === 'building' ? (
          <div className="flex items-center gap-1 shrink-0">
            <span className="text-xs text-slate-500 mr-0.5 whitespace-nowrap">{t('dock.floor')}</span>
            {(['all', 1, 2, 3, 4, 5] as const).map((fl) => (
              <button
                key={String(fl)}
                type="button"
                onClick={() => onChangeFloor(fl)}
                className={`min-w-[28px] h-8 px-2 text-xs font-medium rounded-md transition-colors tabular-nums cursor-pointer whitespace-nowrap shrink-0 ${
                  activeFloor === fl
                    ? 'bg-[#0F52BA] text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {fl === 'all' ? t('dock.all') : fl}
              </button>
            ))}
          </div>
        ) : mapView === 'diorama' ? (
          <div className="flex items-center gap-1 shrink-0">
            {onFocusStreetView && (
              <>
                <button
                  type="button"
                  onClick={() => onFocusStreetView('front')}
                  className="px-2.5 py-1.5 text-xs font-medium rounded-lg border bg-white border-slate-200 text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {lang === 'ru' ? 'Дом 198' : lang === 'vi' ? 'Nhà 198' : 'House 198'}
                </button>
                <button
                  type="button"
                  onClick={() => onFocusStreetView('along')}
                  className="px-2.5 py-1.5 text-xs font-medium rounded-lg border bg-white border-slate-200 text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {lang === 'ru' ? 'Улица Lê Ấm' : lang === 'vi' ? 'Phố Lê Ấm' : 'Street view'}
                </button>
                <button
                  type="button"
                  onClick={() => onFocusStreetView('overview')}
                  className="px-2.5 py-1.5 text-xs font-medium rounded-lg border bg-white border-slate-200 text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {lang === 'ru' ? 'Обзор' : lang === 'vi' ? 'Toàn cảnh' : 'Overview'}
                </button>
              </>
            )}
            <button
              type="button"
              onClick={onToggleRoof}
              className={`px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                roofForcedOpen
                  ? 'bg-[#9A6B3F]/10 border-[#9A6B3F]/40 text-[#7A512B]'
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              {roofForcedOpen ? t('dock.closeRoof') : t('dock.openRoof')}
            </button>
          </div>
        ) : null}

        {mapView !== 'satellite' && (
          <>
            <button
              type="button"
              onClick={() => onChangeFilterStatus(filterStatus === 'available' ? 'all' : 'available')}
              className={`px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                filterStatus === 'available'
                  ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              {filterStatus === 'available' ? t('dock.freeOnly') : t('dock.allUnits')}
            </button>

            <button
              type="button"
              onClick={onToggleLighting}
              className="h-8 px-2 flex items-center gap-1 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              title={t('dock.day')}
            >
              {lightingMood === 'day' ? <Sun className="w-3.5 h-3.5 text-amber-500" /> : <Sunset className="w-3.5 h-3.5 text-orange-500" />}
              <span className="hidden sm:inline">{lightingMood === 'day' ? t('dock.day') : t('dock.sunset')}</span>
            </button>

            <button
              type="button"
              onClick={onResetCamera}
              className="h-8 w-8 flex items-center justify-center text-slate-600 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 hover:text-slate-900 transition-colors shrink-0 cursor-pointer"
              title={t('dock.resetCam')}
              aria-label={t('dock.resetCam')}
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </>
        )}

        <div className="w-px h-6 bg-slate-200 shrink-0" aria-hidden="true" />

        {/* Interactive tools: FPS 3D Tour, Character Creator, Graphics Settings, Language */}
        <button
          type="button"
          onClick={onOpenTour}
          className="h-8 px-2.5 flex items-center gap-1.5 text-xs font-medium text-[#0F52BA] bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Compass className="w-3.5 h-3.5" />
          <span>{t('dock.tour')}</span>
        </button>

        <button
          type="button"
          onClick={onOpenCharacter}
          className="h-8 px-2.5 flex items-center gap-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <User className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">{t('dock.character')}</span>
        </button>

        <button
          type="button"
          onClick={onOpenGraphics}
          className="h-8 px-2.5 flex items-center gap-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Sliders className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">{t('dock.graphics')}</span>
        </button>

        <button
          type="button"
          onClick={onOpenCurrency}
          className="h-8 px-2.5 flex items-center gap-1 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer font-mono"
          title={lang === 'ru' ? 'Конвертер валют (курс ЦБ РФ)' : lang === 'vi' ? 'Chuyển đổi tiền tệ' : 'Currency converter'}
        >
          <ArrowLeftRight className="w-3.5 h-3.5 text-[#0F52BA]" />
          <span>{lang === 'ru' ? '₽/₫/$' : lang === 'vi' ? '₫/$/₽' : '$/₫/₽'}</span>
        </button>

        <button
          type="button"
          onClick={cycleLanguage}
          className="h-8 px-2 flex items-center gap-1 text-xs font-semibold text-slate-700 bg-slate-100 border border-slate-200 rounded-lg hover:bg-slate-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer font-mono"
          title="Switch language (RU / VI / EN)"
        >
          <Globe className="w-3.5 h-3.5 text-slate-500" />
          <span>{LANGUAGE_SHORT[lang]}</span>
        </button>
      </div>
    </div>
  );
}
