import { useEffect, useRef, useState } from 'react';
import { ChevronDown, Crown, Moon, Snowflake, Sun } from 'lucide-react';
import { APP_THEMES, useTheme, type AppThemeId } from '@/src/app/providers/ThemeProvider';
import { useI18n } from '@/src/shared/lib/i18n';

interface ThemeSwitcherProps {
  /** 'dropdown' for compact headers, 'grid' for inside menus/settings popovers */
  variant?: 'dropdown' | 'grid';
  /** Compact icon+swatch button label hidden on smaller widths */
  compact?: boolean;
}

function ThemeIcon({ id, className = 'w-3.5 h-3.5' }: { id: AppThemeId; className?: string }) {
  if (id === 'day') return <Sun className={className} />;
  if (id === 'night') return <Moon className={className} />;
  if (id === 'premium') return <Crown className={className} />;
  return <Snowflake className={className} />;
}

export function ThemeSwitcher({ variant = 'dropdown', compact = false }: ThemeSwitcherProps) {
  const { theme, meta, setTheme } = useTheme();
  const { lang } = useI18n();
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (variant !== 'dropdown' || !open) return;
    const onDocClick = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, [variant, open]);

  if (variant === 'grid') {
    return (
      <div className="space-y-1.5">
        <div
          className="text-[10px] font-semibold uppercase tracking-wider"
          style={{ color: 'var(--t-muted)' }}
        >
          {lang === 'ru' ? 'Тема оформления' : lang === 'vi' ? 'Giao diện' : 'Theme'}
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {APP_THEMES.map((item) => {
            const active = item.id === theme;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTheme(item.id)}
                className="h-9 px-2 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1.5 border transition-all cursor-pointer text-left"
                style={{
                  background: active ? 'var(--t-btn-bg)' : 'var(--t-elevated)',
                  color: active ? 'var(--t-btn-ink)' : 'var(--t-ink)',
                  borderColor: active ? 'var(--t-accent)' : 'var(--t-border)',
                }}
              >
                <ThemeIcon id={item.id} className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate flex-1">{item.label[lang]}</span>
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0 border border-black/15"
                  style={{
                    background: `linear-gradient(135deg, ${item.swatch[1]} 50%, ${item.swatch[2]} 50%)`,
                  }}
                />
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div ref={wrapRef} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label={lang === 'ru' ? 'Выбрать тему' : lang === 'vi' ? 'Chọn giao diện' : 'Select theme'}
        className="h-8 px-2 sm:px-2.5 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap"
        style={{
          background: 'var(--t-elevated)',
          borderColor: open ? 'var(--t-accent)' : 'var(--t-border)',
          color: 'var(--t-ink)',
        }}
      >
        <ThemeIcon id={theme} className="w-3.5 h-3.5 shrink-0" />
        <span
          className="w-2 h-2 rounded-full shrink-0"
          style={{ background: meta.swatch[1] }}
        />
        <span className={compact ? 'hidden md:inline' : 'hidden sm:inline'}>
          {meta.label[lang]}
        </span>
        <ChevronDown className="w-3 h-3 opacity-70 shrink-0" />
      </button>

      {open && (
        <div
          className="absolute right-0 top-full mt-2 z-[60] w-56 rounded-xl border p-1.5 space-y-1"
          style={{
            background: 'var(--t-surface)',
            borderColor: 'var(--t-border)',
            boxShadow: 'var(--t-dropdown-shadow)',
          }}
        >
          <div
            className="px-2.5 pt-1 pb-0.5 text-[10px] font-semibold uppercase tracking-wider"
            style={{ color: 'var(--t-muted)' }}
          >
            {lang === 'ru' ? 'Выбор темы' : lang === 'vi' ? 'Chọn giao diện' : 'Theme'}
          </div>
          {APP_THEMES.map((item) => {
            const active = item.id === theme;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setTheme(item.id);
                  setOpen(false);
                }}
                className="w-full px-2.5 py-2 rounded-lg flex items-center gap-2.5 text-left transition-colors cursor-pointer border"
                style={{
                  background: active ? 'var(--t-btn-bg)' : 'transparent',
                  color: active ? 'var(--t-btn-ink)' : 'var(--t-ink)',
                  borderColor: active ? 'var(--t-accent)' : 'transparent',
                }}
              >
                <span
                  className="w-7 h-7 rounded-lg inline-flex items-center justify-center shrink-0 border"
                  style={{
                    background: item.swatch[0],
                    borderColor: item.swatch[1],
                    color: item.swatch[1],
                  }}
                >
                  <ThemeIcon id={item.id} className="w-3.5 h-3.5" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-bold leading-tight truncate">{item.label[lang]}</div>
                  <div
                    className="text-[10px] leading-tight truncate mt-0.5"
                    style={{ opacity: active ? 0.85 : 0.65 }}
                  >
                    {item.description[lang]}
                  </div>
                </div>
                <div className="flex -space-x-1 shrink-0">
                  {item.swatch.map((col) => (
                    <span
                      key={col}
                      className="w-2.5 h-2.5 rounded-full border border-black/20"
                      style={{ backgroundColor: col }}
                    />
                  ))}
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
