import { useMemo } from 'react';
import { useTheme } from '@/src/app/providers/ThemeProvider';

interface FlakeSpec {
  left: number;
  size: number;
  duration: number;
  delay: number;
  opacity: number;
  drift: number;
}

/**
 * Lightweight GPU-only CSS falling snowflakes rendered exclusively when the New Year theme is active.
 * Zero pointer interception and zero backdrop-filter so WebGL canvases remain razor fast.
 */
export function SnowOverlay() {
  const { theme, effects } = useTheme();

  const flakes = useMemo<FlakeSpec[]>(() => {
    const list: FlakeSpec[] = [];
    for (let i = 0; i < 36; i++) {
      const seed = (i * 9301 + 49297) % 233280;
      const r = seed / 233280;
      const r2 = ((i * 4231 + 17291) % 1000) / 1000;
      const r3 = ((i * 7919 + 31337) % 1000) / 1000;
      list.push({
        left: r * 100,
        size: 3 + r2 * 4.5,
        duration: 7.5 + r3 * 8.5,
        delay: -(r2 * 14),
        opacity: 0.38 + r3 * 0.45,
        drift: (r - 0.5) * 60,
      });
    }
    return list;
  }, []);

  if (theme !== 'newyear' || !effects.snow) return null;

  return (
    <div
      className="pointer-events-none fixed inset-0 z-[70] overflow-hidden"
      aria-hidden="true"
    >
      {flakes.map((f, idx) => (
        <span
          key={idx}
          className="snow-flake"
          style={{
            left: `${f.left.toFixed(2)}%`,
            width: `${f.size.toFixed(1)}px`,
            height: `${f.size.toFixed(1)}px`,
            opacity: f.opacity,
            animationDuration: `${f.duration.toFixed(2)}s`,
            animationDelay: `${f.delay.toFixed(2)}s`,
            ['--snow-drift' as string]: `${f.drift.toFixed(0)}px`,
          }}
        />
      ))}
    </div>
  );
}
