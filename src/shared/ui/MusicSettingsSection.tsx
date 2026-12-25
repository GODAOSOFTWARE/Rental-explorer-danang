import { Music, Pause, Play, Volume2, VolumeX } from 'lucide-react';
import { MUSIC_STYLES } from '@/src/shared/lib/audio/vietnameseMusicEngine';
import { useMusic } from '@/src/app/providers/MusicProvider';
import { useI18n } from '@/src/shared/lib/i18n';

interface MusicSettingsSectionProps {
  theme?: 'dark' | 'light';
}

/**
 * Compact Vietnamese Spa & Chill music control block (4 procedural styles + volume).
 * Works cleanly inside both dark 3D Tour settings and light Map Hub panels.
 */
export function MusicSettingsSection({ theme = 'dark' }: MusicSettingsSectionProps) {
  const { playing, style, volume, togglePlay, setStyle, setVolume } = useMusic();
  const { lang } = useI18n();
  const isDark = theme === 'dark';

  const heading =
    lang === 'en' ? 'Vietnamese Spa Audio' : lang === 'vi' ? 'Nhạc Spa Việt Nam' : 'Музыка (вьетнамский спа)';

  return (
    <div className={`space-y-2 pt-2 border-t ${isDark ? 'border-slate-800' : 'border-slate-100'}`}>
      <div className="flex items-center justify-between gap-2">
        <span
          className={`text-[11px] font-semibold inline-flex items-center gap-1.5 ${
            isDark ? 'text-slate-300' : 'text-slate-700'
          }`}
        >
          <Music className={`w-3.5 h-3.5 ${playing ? 'text-emerald-500' : isDark ? 'text-slate-400' : 'text-slate-500'}`} />
          <span>{heading}</span>
        </span>
        <button
          type="button"
          onClick={togglePlay}
          className={`h-6 px-2 rounded-md text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer transition-colors ${
            playing
              ? 'bg-emerald-600 text-white'
              : isDark
                ? 'bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700'
                : 'bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200'
          }`}
        >
          {playing ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
          <span>
            {playing
              ? lang === 'en' ? 'On' : lang === 'vi' ? 'Bật' : 'Вкл'
              : lang === 'en' ? 'Play' : lang === 'vi' ? 'Nghe' : 'Включить'}
          </span>
        </button>
      </div>

      {/* 4 Vietnamese chill/spa music styles */}
      <div className="grid grid-cols-2 gap-1">
        {MUSIC_STYLES.map((item) => {
          const active = style === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setStyle(item.id)}
              className={`px-2 py-1.5 rounded-lg text-left border transition-colors cursor-pointer ${
                active
                  ? isDark
                    ? 'bg-emerald-600/20 border-emerald-500/70 text-emerald-200'
                    : 'bg-[#0E6F3F]/10 border-[#0E6F3F] text-[#0E6F3F]'
                  : isDark
                    ? 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700'
                    : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
              }`}
            >
              <div className="text-[11px] font-semibold leading-tight truncate">
                {item.label[lang]}
              </div>
              <div className={`text-[9.5px] leading-tight truncate mt-0.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                {item.subtitle[lang]}
              </div>
            </button>
          );
        })}
      </div>

      {/* Volume slider */}
      <div className="flex items-center gap-2 pt-0.5">
        {volume <= 0.01 ? (
          <VolumeX className={`w-3.5 h-3.5 shrink-0 ${isDark ? 'text-slate-500' : 'text-slate-400'}`} />
        ) : (
          <Volume2 className={`w-3.5 h-3.5 shrink-0 ${isDark ? 'text-slate-400' : 'text-slate-500'}`} />
        )}
        <input
          type="range"
          min={0}
          max={100}
          step={1}
          value={Math.round(volume * 100)}
          onChange={(e) => setVolume(Number(e.target.value) / 100)}
          className="flex-1 accent-emerald-600 h-1.5 cursor-pointer"
          aria-label="Music volume"
        />
        <span className={`text-[10px] font-mono tabular-nums w-7 text-right ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
          {Math.round(volume * 100)}%
        </span>
      </div>
    </div>
  );
}
