import { useEffect, useRef, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import { CartoonParallaxEngine } from './CartoonParallaxEngine';

interface InteractiveCartoonSceneProps {
  frames: string[];
  alt: string;
  caption: string;
  stepLabel: string;
  subtitle?: string;
}

export function InteractiveCartoonScene({
  frames,
  alt,
  caption,
  stepLabel,
  subtitle,
}: InteractiveCartoonSceneProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<CartoonParallaxEngine | null>(null);
  const [ready, setReady] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [activeFrame, setActiveFrame] = useState(0);
  const [hovered, setHovered] = useState(false);

  useEffect(() => {
    const el = mountRef.current;
    if (!el || frames.length === 0) return;

    const engine = new CartoonParallaxEngine(el, {
      frames,
      aspect: 16 / 9,
      frameDurationSec: 1.05,
      onReady: () => setReady(true),
      onFrameChange: (idx) => setActiveFrame(idx),
    });
    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, [frames]);

  const handleMouseEnter = () => {
    setHovered(true);
    engineRef.current?.setHovered(true);
  };

  const handleMouseLeave = () => {
    setHovered(false);
    engineRef.current?.setHovered(false);
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
    engineRef.current?.setPointer(nx, ny);
  };

  const togglePlay = () => {
    const next = !playing;
    setPlaying(next);
    engineRef.current?.setPlaying(next);
  };

  return (
    <div
      className="group relative rounded-2xl overflow-hidden bg-[#131920] border border-slate-200/80 shadow-sm flex flex-col"
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onMouseMove={handleMouseMove}
    >
      <div className="relative aspect-[16/9] w-full overflow-hidden bg-[#131920]">
        {/* Static fallback visible immediately while WebGL mounts */}
        <img
          src={frames[0]}
          alt={alt}
          referrerPolicy="no-referrer"
          className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-300 ${
            ready ? 'opacity-0 pointer-events-none' : 'opacity-100'
          }`}
        />

        {/* Isolated Three.js mount container */}
        <div ref={mountRef} className="absolute inset-0 w-full h-full" />

        {/* Subtle bottom scrim for caption readability (no backdrop-blur over WebGL) */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/82 via-black/38 to-transparent" />

        <div className="absolute bottom-3 inset-x-4 flex items-end justify-between gap-3">
          <div className="min-w-0">
            <div className="text-[11px] font-medium text-white/75 tracking-wide">
              {stepLabel}
              {frames.length > 1 ? ` · ${activeFrame + 1}/${frames.length}` : ''}
            </div>
            <div className="text-sm sm:text-[15px] font-bold text-white leading-snug">
              {caption}
            </div>
          </div>

          {frames.length > 1 && (
            <button
              type="button"
              onClick={togglePlay}
              aria-label={playing ? 'Pause scene' : 'Play scene'}
              className="shrink-0 h-8 px-2.5 rounded-lg bg-[#1A2024]/92 border border-white/20 text-white text-[11px] font-semibold inline-flex items-center gap-1.5 hover:bg-white hover:text-[#1A2024] transition-colors cursor-pointer"
            >
              {playing || hovered ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
              <span>{playing ? 'Стоп' : 'Кадры'}</span>
            </button>
          )}
        </div>
      </div>

      {subtitle && (
        <div className="px-4 py-3 bg-white text-xs text-slate-600 leading-relaxed border-t border-slate-100">
          {subtitle}
        </div>
      )}
    </div>
  );
}
