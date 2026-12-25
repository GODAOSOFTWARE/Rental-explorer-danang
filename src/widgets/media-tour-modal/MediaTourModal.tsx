import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Pause, Play, X } from 'lucide-react';
import { SafeImage } from '@/src/shared/ui/SafeImage';

interface MediaTourModalProps {
  open: boolean;
  title: string;
  subtitle: string;
  photos: string[];
  onClose: () => void;
}

export function MediaTourModal({ open, title, subtitle, photos, onClose }: MediaTourModalProps) {
  const [idx, setIdx] = useState(0);
  const [playing, setPlaying] = useState(true);

  useEffect(() => {
    if (!open || !playing || photos.length <= 1) return;
    const timer = window.setInterval(() => {
      setIdx((i) => (i + 1) % photos.length);
    }, 3600);
    return () => window.clearInterval(timer);
  }, [open, playing, photos.length]);

  useEffect(() => {
    if (open) setIdx(0);
  }, [open, title]);

  if (!open) return null;

  const safeIdx = idx % Math.max(photos.length, 1);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4" onClick={onClose}>
      <div
        className="w-full max-w-4xl bg-white rounded-2xl overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h3 className="text-base font-semibold text-slate-900">{title}</h3>
            <p className="text-xs text-slate-500">{subtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
            aria-label="Закрыть обзор"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="relative h-[380px] sm:h-[460px] bg-slate-900 overflow-hidden">
          <SafeImage
            src={photos[safeIdx]}
            alt={title}
            className={`w-full h-full object-cover transition-transform duration-[3200ms] ease-out ${
              playing ? 'scale-105' : 'scale-100'
            }`}
          />
          <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/70 to-transparent" />

          <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPlaying((p) => !p)}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-white/90 text-slate-900 rounded-lg hover:bg-white cursor-pointer"
              >
                {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                <span>{playing ? 'Пауза тура' : 'Продолжить тур'}</span>
              </button>
              <span className="text-xs font-mono text-white/90 tabular-nums">
                Кадр {safeIdx + 1} из {photos.length}
              </span>
            </div>

            {photos.length > 1 && (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setIdx((i) => (i - 1 + photos.length) % photos.length)}
                  className="w-8 h-8 flex items-center justify-center rounded-lg bg-white/90 text-slate-900 hover:bg-white cursor-pointer"
                  aria-label="Предыдущий кадр"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setIdx((i) => (i + 1) % photos.length)}
                  className="w-8 h-8 flex items-center justify-center rounded-lg bg-white/90 text-slate-900 hover:bg-white cursor-pointer"
                  aria-label="Следующий кадр"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
