import { useEffect, useImperativeHandle, useRef, useState, forwardRef } from 'react';
import type { ApartmentRecord, ApartmentStatus } from '@/src/entities/apartment/model/types';
import {
  DaNangSceneEngine,
  type LightingMood,
  type SceneViewMode,
  type StreetCameraPreset,
} from '../lib/DaNangSceneEngine';
import { SafeImage } from '@/src/shared/ui/SafeImage';
import { MEDIA_ASSETS } from '@/src/shared/config/media';
import type { GraphicsPresetId } from '@/src/shared/lib/graphics/presets';

export interface SceneViewportHandle {
  resetCamera: () => void;
  focusStreetView: (preset: StreetCameraPreset) => void;
}

interface SceneViewportProps {
  apartments: ApartmentRecord[];
  mode: SceneViewMode;
  activeFloor: number | 'all';
  selectedApartmentId: string | null;
  roofForcedOpen: boolean;
  lightingMood: LightingMood;
  filterStatus: ApartmentStatus | 'all';
  graphicsPreset: GraphicsPresetId;
  onBuildingHoverChange: (hovered: boolean) => void;
  onBuildingClick: () => void;
  onApartmentHover: (apartmentId: string | null) => void;
  onApartmentSelect: (apartmentId: string) => void;
}

export const SceneViewport = forwardRef<SceneViewportHandle, SceneViewportProps>(function SceneViewport(
  {
    apartments,
    mode,
    activeFloor,
    selectedApartmentId,
    roofForcedOpen,
    lightingMood,
    filterStatus,
    graphicsPreset,
    onBuildingHoverChange,
    onBuildingClick,
    onApartmentHover,
    onApartmentSelect,
  },
  ref,
) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<DaNangSceneEngine | null>(null);
  const [webglError, setWebglError] = useState(false);

  const callbacksRef = useRef({
    onBuildingHoverChange,
    onBuildingClick,
    onApartmentHover,
    onApartmentSelect,
  });
  callbacksRef.current = {
    onBuildingHoverChange,
    onBuildingClick,
    onApartmentHover,
    onApartmentSelect,
  };

  useImperativeHandle(ref, () => ({
    resetCamera: () => engineRef.current?.resetCamera(),
    focusStreetView: (preset: StreetCameraPreset) => engineRef.current?.focusStreetView(preset),
  }));

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;
    let engine: DaNangSceneEngine | null = null;
    try {
      engine = new DaNangSceneEngine(el, apartments, {
        onBuildingHoverChange: (h) => callbacksRef.current.onBuildingHoverChange(h),
        onBuildingClick: () => callbacksRef.current.onBuildingClick(),
        onApartmentHover: (id) => callbacksRef.current.onApartmentHover(id),
        onApartmentSelect: (id) => callbacksRef.current.onApartmentSelect(id),
        onContextLost: (lost) => setWebglError(lost),
      });
      engine.applyGraphicsPreset(graphicsPreset);
      engineRef.current = engine;
    } catch {
      setWebglError(true);
    }

    return () => {
      engine?.dispose();
      engineRef.current = null;
    };
    // Mount WebGL canvas once so UI state updates never tear down renderer
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    engineRef.current?.updateState({
      mode,
      activeFloor,
      selectedApartmentId,
      roofForcedOpen,
      lightingMood,
      filterStatus,
    });
  }, [mode, activeFloor, selectedApartmentId, roofForcedOpen, lightingMood, filterStatus]);

  useEffect(() => {
    engineRef.current?.updateApartments(apartments);
  }, [apartments]);

  useEffect(() => {
    engineRef.current?.applyGraphicsPreset(graphicsPreset);
  }, [graphicsPreset]);

  if (webglError) {
    return (
      <div className="relative w-full h-full flex items-center justify-center bg-slate-100">
        <SafeImage
          src={MEDIA_ASSETS.exterior}
          alt="Lê Am 178, Дананг"
          className="absolute inset-0 w-full h-full object-cover opacity-35"
        />
        <div className="relative z-10 max-w-md bg-white/95 border border-slate-200 rounded-xl p-6 text-center shadow-lg">
          <h2 className="text-lg font-semibold text-slate-900 mb-2">3D-сцена временно недоступна</h2>
          <p className="text-sm text-slate-600 mb-4">
            Контекст WebGL был остановлен. Вы можете выбрать любую квартиру в списке ниже или перейти в кабинет собственника.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="px-4 py-2 text-sm font-medium bg-[#0F52BA] text-white rounded-lg hover:bg-[#0B3E8C] transition-colors"
          >
            Перезагрузить сцену
          </button>
        </div>
      </div>
    );
  }

  return <div ref={mountRef} className="w-full h-full outline-none touch-none" aria-label="Интерактивная 3D-карта Дананга и дома Lê Am 178" />;
});
