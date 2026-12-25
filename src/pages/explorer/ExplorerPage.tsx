import { useEffect, useMemo, useRef, useState } from 'react';
import type { ApartmentRecord, ApartmentStatus } from '@/src/entities/apartment/model/types';
import { LE_AM_178_BUILDING } from '@/src/entities/building/model/leAm178';
import { useResidenceStore } from '@/src/app/providers/ResidenceStore';
import { getPriceBounds } from '@/src/features/filter-apartments/model';
import { SceneViewport, type SceneViewportHandle } from '@/src/widgets/scene-viewport/ui/SceneViewport';
import type { LightingMood } from '@/src/widgets/scene-viewport/lib/DaNangSceneEngine';
import { SatelliteDistrictMap } from '@/src/widgets/satellite-map/SatelliteDistrictMap';
import { BottomDock, type ExplorerMapView } from '@/src/widgets/bottom-dock/BottomDock';
import { ResidenceHoverCard } from '@/src/widgets/residence-hover-card/ResidenceHoverCard';
import { formatArea } from '@/src/shared/lib/format';
import type { GraphicsPresetId } from '@/src/shared/lib/graphics/presets';
import { useI18n } from '@/src/shared/lib/i18n';
import { useCurrency } from '@/src/shared/lib/currency';

interface ExplorerPageProps {
  mapView: ExplorerMapView;
  onChangeMapView: (view: ExplorerMapView) => void;
  graphicsPreset: GraphicsPresetId;
  selectedApartmentId: string | null;
  onSelectApartment: (apartmentId: string) => void;
  onOpenBuildingTour: () => void;
  onOpenChat: (apartmentCode?: string) => void;
  onOpenFpsTour: () => void;
  onOpenCharacter: () => void;
  onOpenGraphics: () => void;
  onOpenCurrency: () => void;
  onOpenDistrictTour?: () => void;
  onBackHome?: () => void;
}

export function ExplorerPage({
  mapView,
  onChangeMapView,
  graphicsPreset,
  selectedApartmentId,
  onSelectApartment,
  onOpenBuildingTour,
  onOpenChat,
  onOpenFpsTour,
  onOpenCharacter,
  onOpenGraphics,
  onOpenCurrency,
  onOpenDistrictTour,
  onBackHome,
}: ExplorerPageProps) {
  const { t, lang } = useI18n();
  const { formatByLanguage, formatUsdSeed, usdToVnd } = useCurrency();
  const { apartments } = useResidenceStore();
  const sceneRef = useRef<SceneViewportHandle | null>(null);

  const [activeFloor, setActiveFloor] = useState<number | 'all'>('all');
  const [filterStatus, setFilterStatus] = useState<ApartmentStatus | 'all'>('all');
  const [roofForcedOpen, setRoofForcedOpen] = useState(false);
  const [lightingMood, setLightingMood] = useState<LightingMood>('day');
  const [dockCollapsed, setDockCollapsed] = useState(false);

  const [buildingHovered, setBuildingHovered] = useState(false);
  const [cardDismissed, setCardDismissed] = useState(false);
  const [hoveredAptId, setHoveredAptId] = useState<string | null>(null);

  // Keyboard shortcut H to collapse/expand bottom dock
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLSelectElement) {
        return;
      }
      if (e.key === 'h' || e.key === 'H' || e.key === 'р' || e.key === 'Р') {
        setDockCollapsed((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const availableUnits = useMemo(
    () => apartments.filter((a) => a.status === 'available').length,
    [apartments],
  );
  const { minUsd, maxUsd } = useMemo(() => getPriceBounds(apartments), [apartments]);
  const minPriceBundle = useMemo(() => {
    const cheapest = apartments.reduce<ApartmentRecord | null>(
      (best, cur) => (!best || cur.priceMonthlyUsd < best.priceMonthlyUsd ? cur : best),
      null,
    );
    const vnd = cheapest?.priceMonthlyVnd ?? usdToVnd(minUsd);
    return formatByLanguage(vnd, lang);
  }, [apartments, formatByLanguage, lang, minUsd, usdToVnd]);

  const hoveredApt: ApartmentRecord | null = useMemo(
    () => (hoveredAptId ? apartments.find((a) => a.id === hoveredAptId) ?? null : null),
    [apartments, hoveredAptId],
  );

  // Show building summary card on hover or manual roof open in both Satellite & Diorama views
  const showBuildingCard =
    (mapView === 'satellite' || mapView === 'diorama') &&
    !cardDismissed &&
    (buildingHovered || roofForcedOpen);

  const handleBuildingHover = (hovered: boolean) => {
    setBuildingHovered(hovered);
    if (hovered) setCardDismissed(false);
  };

  const handleEnterBuilding = () => {
    setActiveFloor('all');
    onChangeMapView('building');
  };

  const hintText =
    mapView === 'satellite'
      ? lang === 'ru'
        ? 'Реальный спутник · наведите на 178 Lê Am или нажмите'
        : lang === 'vi'
          ? 'Bản đồ vệ tinh thực · di chuột hoặc nhấn 178 Lê Am'
          : 'Live satellite · hover or click 178 Lê Am'
      : mapView === 'diorama'
        ? t('explorer.hintCity')
        : t('explorer.hintBuilding');

  const addressCard = (
    <div className="pointer-events-auto bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 shadow-sm">
      <h1 className="text-sm font-bold text-slate-900 leading-tight truncate">
        {t('explorer.address')}
      </h1>
      <p className="text-xs text-slate-600 mt-0.5 leading-snug">{hintText}</p>
      <div className="text-[11px] text-slate-500 mt-1 font-mono tabular-nums">
        {LE_AM_178_BUILDING.floorsCount} {t('explorer.floors')} · {availableUnits} {t('explorer.freeOf')} {apartments.length} · {t('explorer.from')} {minPriceBundle.primary}
      </div>
    </div>
  );

  return (
    <main className="relative flex-1 min-h-0 w-full overflow-hidden bg-[var(--t-canvas)]">
      {/* Real Satellite + 3D OSM Buildings Map OR Photorealistic Three.js Facade/Cutaway */}
      {mapView === 'satellite' ? (
        <SatelliteDistrictMap
          availableUnits={availableUnits}
          totalUnits={apartments.length}
          minPriceUsd={minUsd}
          graphicsPreset={graphicsPreset}
          mapView={mapView}
          onChangeMapView={(next) => {
            onChangeMapView(next);
            if (next !== 'building') setActiveFloor('all');
          }}
          onOpenGraphics={onOpenGraphics}
          onOpenCurrency={onOpenCurrency}
          onOpenFpsTour={onOpenFpsTour}
          onOpenCharacter={onOpenCharacter}
          onBuildingHoverChange={handleBuildingHover}
          onEnterBuilding3D={handleEnterBuilding}
          onOpenStreetTour={onOpenDistrictTour}
          onBackHome={onBackHome}
        />
      ) : (
        <SceneViewport
          ref={sceneRef}
          apartments={apartments}
          mode={mapView === 'building' ? 'building' : 'city'}
          activeFloor={activeFloor}
          selectedApartmentId={selectedApartmentId}
          roofForcedOpen={roofForcedOpen}
          lightingMood={lightingMood}
          filterStatus={filterStatus}
          graphicsPreset={graphicsPreset}
          onBuildingHoverChange={handleBuildingHover}
          onBuildingClick={handleEnterBuilding}
          onApartmentHover={setHoveredAptId}
          onApartmentSelect={onSelectApartment}
        />
      )}

      {/* Standalone top-left address card for non-satellite views */}
      {mapView !== 'satellite' && (
        <div className="pointer-events-none absolute top-4 left-4 sm:left-6 z-20 w-[280px] max-w-[calc(100%-32px)]">
          {addressCard}
        </div>
      )}

      {/* Hover / Active Residence Summary Card (bottom-right, zero collision with left panel or dock) */}
      <ResidenceHoverCard
        visible={showBuildingCard}
        totalUnits={apartments.length}
        availableUnits={availableUnits}
        minPriceUsd={minUsd}
        maxPriceUsd={maxUsd}
        onDismiss={() => setCardDismissed(true)}
        onSelectBuilding={handleEnterBuilding}
        onOpenMediaTour={onOpenBuildingTour}
        onOpenChat={() => onOpenChat()}
      />

      {/* Compact Apartment Hover Readout (Building Cutaway View) */}
      {mapView === 'building' && hoveredApt && (
        <div className="pointer-events-none absolute right-4 bottom-24 sm:right-6 z-20 bg-white border border-slate-200 rounded-xl px-4 py-3 shadow-md max-w-[290px]">
          <div className="text-xs text-slate-500">
            {t('dock.floor')} {hoveredApt.floor} · {t(`apt.status.${hoveredApt.status}`)}
          </div>
          <div className="text-sm font-bold text-slate-900 mt-0.5">
            {t('tour.unitLabel')} {hoveredApt.code} — {hoveredApt.title}
          </div>
          <div className="flex items-center justify-between gap-4 mt-2 pt-2 border-t border-slate-100 text-xs font-mono tabular-nums">
            <span className="text-slate-600">{formatArea(hoveredApt.areaSqm)}</span>
            <span className="font-semibold text-[#0F52BA]">
              {(hoveredApt.priceMonthlyVnd
                ? formatByLanguage(hoveredApt.priceMonthlyVnd, lang)
                : formatUsdSeed(hoveredApt.priceMonthlyUsd, lang)
              ).primary}
            </span>
          </div>
        </div>
      )}

      {/* Unified Collapsible Bottom Control Dock (non-satellite views only; satellite uses top bar) */}
      {mapView !== 'satellite' && (
        <BottomDock
          collapsed={dockCollapsed}
          onToggleCollapsed={() => setDockCollapsed((c) => !c)}
          mapView={mapView}
          onChangeMapView={(next) => {
            onChangeMapView(next);
            if (next !== 'building') setActiveFloor('all');
          }}
          activeFloor={activeFloor}
          onChangeFloor={setActiveFloor}
          filterStatus={filterStatus}
          onChangeFilterStatus={setFilterStatus}
          roofForcedOpen={roofForcedOpen}
          onToggleRoof={() => {
            setRoofForcedOpen((prev) => !prev);
            setCardDismissed(false);
          }}
          lightingMood={lightingMood}
          onToggleLighting={() => setLightingMood((m) => (m === 'day' ? 'golden' : 'day'))}
          onResetCamera={() => sceneRef.current?.resetCamera()}
          onFocusStreetView={(preset) => sceneRef.current?.focusStreetView(preset)}
          onOpenTour={onOpenFpsTour}
          onOpenCharacter={onOpenCharacter}
          onOpenGraphics={onOpenGraphics}
          onOpenCurrency={onOpenCurrency}
        />
      )}
    </main>
  );
}
