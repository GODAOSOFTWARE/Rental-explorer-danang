import { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Compass, X } from 'lucide-react';
import type { ApartmentRecord } from '@/src/entities/apartment/model/types';
import type { AvatarAppearance } from '@/src/shared/lib/three/buildAvatar3D';
import type { GraphicsPresetId } from '@/src/shared/lib/graphics/presets';
import { useI18n } from '@/src/shared/lib/i18n';
import { FirstPersonTourEngine, type TourViewpointId } from '../lib/FirstPersonTourEngine';

interface FirstPersonTourModalProps {
  open: boolean;
  apartments: ApartmentRecord[];
  activeApartmentId: string;
  graphicsPreset: GraphicsPresetId;
  avatarAppearance?: AvatarAppearance;
  onChangeApartment: (id: string) => void;
  onClose: () => void;
}

const VIEWPOINT_KEYS: Array<{ id: TourViewpointId; labelKey: 'tour.entrance' | 'tour.kitchen' | 'tour.living' | 'tour.bedroom' | 'tour.balcony' }> = [
  { id: 'entrance', labelKey: 'tour.entrance' },
  { id: 'kitchen', labelKey: 'tour.kitchen' },
  { id: 'living', labelKey: 'tour.living' },
  { id: 'bedroom', labelKey: 'tour.bedroom' },
  { id: 'balcony', labelKey: 'tour.balcony' },
];

export function FirstPersonTourModal({
  open,
  apartments,
  activeApartmentId,
  graphicsPreset,
  avatarAppearance,
  onChangeApartment,
  onClose,
}: FirstPersonTourModalProps) {
  const { t } = useI18n();
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<FirstPersonTourEngine | null>(null);
  const [activeView, setActiveView] = useState<TourViewpointId>('entrance');

  const activeApt = apartments.find((a) => a.id === activeApartmentId) ?? apartments[0];

  useEffect(() => {
    if (!open || !mountRef.current || !activeApt) return;
    const engine = new FirstPersonTourEngine(mountRef.current, activeApt, graphicsPreset, avatarAppearance);
    engineRef.current = engine;
    setActiveView('entrance');

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, [open, activeApt, graphicsPreset, avatarAppearance]);

  if (!open || !activeApt) return null;

  const teleport = (vp: TourViewpointId) => {
    setActiveView(vp);
    engineRef.current?.teleportTo(vp);
  };

  const startMove = (forward: number, right: number) => engineRef.current?.setVirtualMove(forward, right);
  const stopMove = () => engineRef.current?.setVirtualMove(0, 0);

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-slate-950"
      role="dialog"
      aria-modal="true"
      aria-labelledby="fps-tour-title"
    >
      {/* Top solid bar (no backdrop-filter over WebGL) */}
      <div className="h-14 px-4 sm:px-6 bg-white border-b border-slate-200 flex items-center justify-between gap-4 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <Compass className="w-5 h-5 text-[#0F52BA] shrink-0" />
          <div className="min-w-0">
            <h2 id="fps-tour-title" className="text-sm sm:text-base font-bold text-slate-900 truncate">
              {t('tour.title')} · {t('tour.unitLabel')} {activeApt.code}
            </h2>
            <p className="text-[11px] text-slate-500 truncate hidden sm:block">{t('tour.controlsHint')}</p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <select
            value={activeApt.id}
            onChange={(e) => onChangeApartment(e.target.value)}
            className="h-9 px-2.5 text-xs font-medium text-slate-800 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F52BA]"
            aria-label={t('tour.unitLabel')}
          >
            {apartments.map((apt) => (
              <option key={apt.id} value={apt.id}>
                {apt.code} · {apt.areaSqm} m²
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={onClose}
            className="h-9 px-3 flex items-center gap-1.5 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{t('tour.exit')}</span>
          </button>
        </div>
      </div>

      {/* 3D First-Person Viewport */}
      <div className="relative flex-1 w-full overflow-hidden">
        <div ref={mountRef} className="w-full h-full touch-none outline-none" />

        {/* Subtle center crosshair */}
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <div className="w-1.5 h-1.5 rounded-full bg-white/70 ring-1 ring-slate-900/30" />
        </div>

        {/* Teleport room switcher bar */}
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1.5 bg-white/95 border border-slate-200 rounded-xl p-1.5 shadow-lg max-w-[94vw] overflow-x-auto">
          {VIEWPOINT_KEYS.map(({ id, labelKey }) => (
            <button
              key={id}
              type="button"
              onClick={() => teleport(id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                activeView === id
                  ? 'bg-[#0F52BA] text-white'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              {t(labelKey)}
            </button>
          ))}
        </div>

        {/* Mobile / Touch D-Pad (bottom-right) */}
        <div className="fixed bottom-20 right-4 sm:bottom-6 sm:right-6 z-20 grid grid-cols-3 gap-1 select-none">
          <div />
          <button
            type="button"
            onPointerDown={() => startMove(1, 0)}
            onPointerUp={stopMove}
            onPointerLeave={stopMove}
            onPointerCancel={stopMove}
            className="w-10 h-10 flex items-center justify-center bg-white/90 border border-slate-200 rounded-lg shadow text-slate-800 active:bg-[#0F52BA] active:text-white cursor-pointer"
            aria-label="Forward"
          >
            <ArrowUp className="w-4 h-4" />
          </button>
          <div />
          <button
            type="button"
            onPointerDown={() => startMove(0, -1)}
            onPointerUp={stopMove}
            onPointerLeave={stopMove}
            onPointerCancel={stopMove}
            className="w-10 h-10 flex items-center justify-center bg-white/90 border border-slate-200 rounded-lg shadow text-slate-800 active:bg-[#0F52BA] active:text-white cursor-pointer"
            aria-label="Left"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onPointerDown={() => startMove(-1, 0)}
            onPointerUp={stopMove}
            onPointerLeave={stopMove}
            onPointerCancel={stopMove}
            className="w-10 h-10 flex items-center justify-center bg-white/90 border border-slate-200 rounded-lg shadow text-slate-800 active:bg-[#0F52BA] active:text-white cursor-pointer"
            aria-label="Back"
          >
            <ArrowDown className="w-4 h-4" />
          </button>
          <button
            type="button"
            onPointerDown={() => startMove(0, 1)}
            onPointerUp={stopMove}
            onPointerLeave={stopMove}
            onPointerCancel={stopMove}
            className="w-10 h-10 flex items-center justify-center bg-white/90 border border-slate-200 rounded-lg shadow text-slate-800 active:bg-[#0F52BA] active:text-white cursor-pointer"
            aria-label="Right"
          >
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
