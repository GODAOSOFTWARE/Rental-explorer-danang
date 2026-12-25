import { useEffect, useRef, useState } from 'react';
import { ChevronDown, Check } from 'lucide-react';
import { useI18n } from '@/src/shared/lib/i18n';
import type { AppLanguage } from '@/src/shared/lib/i18n/translations';

interface LanguageOption {
  code: AppLanguage;
  shortLabel: string;
  nativeName: string;
  subtitle: { ru: string; en: string; vi: string };
}

const LANGUAGE_OPTIONS: LanguageOption[] = [
  {
    code: 'ru',
    shortLabel: 'RU',
    nativeName: 'Русский',
    subtitle: { ru: 'Язык интерфейса', en: 'Russian', vi: 'Tiếng Nga' },
  },
  {
    code: 'vi',
    shortLabel: 'VI',
    nativeName: 'Tiếng Việt',
    subtitle: { ru: 'Вьетнамский', en: 'Vietnamese', vi: 'Ngôn ngữ giao diện' },
  },
  {
    code: 'en',
    shortLabel: 'EN',
    nativeName: 'English',
    subtitle: { ru: 'Английский', en: 'Interface language', vi: 'Tiếng Anh' },
  },
];

export function LanguageFlag({ lang }: { lang: AppLanguage }) {
  if (lang === 'vi') {
    return (
      <span className="inline-flex w-5 h-3.5 rounded-[2px] overflow-hidden border border-black/20 bg-[#DA251D] items-center justify-center shrink-0">
        <span className="text-[8px] leading-none text-[#FFCD00]">★</span>
      </span>
    );
  }
  if (lang === 'ru') {
    return (
      <span className="inline-flex flex-col w-5 h-3.5 rounded-[2px] overflow-hidden border border-black/20 shrink-0">
        <span className="h-1/3 bg-white" />
        <span className="h-1/3 bg-[#0039A6]" />
        <span className="h-1/3 bg-[#D52B1E]" />
      </span>
    );
  }
  return (
    <span className="inline-flex w-5 h-3.5 rounded-[2px] overflow-hidden border border-black/20 bg-[#012169] items-center justify-center relative shrink-0">
      <span className="absolute inset-x-0 h-[3px] bg-white" />
      <span className="absolute inset-y-0 w-[3px] bg-white" />
      <span className="absolute inset-x-0 h-[1.5px] bg-[#C8102E]" />
      <span className="absolute inset-y-0 w-[1.5px] bg-[#C8102E]" />
    </span>
  );
}

interface LanguageSwitcherProps {
  /** 'dropdown' for headers, 'grid' for inside menus/settings popovers */
  variant?: 'dropdown' | 'grid';
  /** Hide text label on small viewports */
  compact?: boolean;
  /** Optional callback after selecting a language */
  onSelect?: () => void;
}

export function LanguageSwitcher({
  variant = 'dropdown',
  compact = false,
  onSelect,
}: LanguageSwitcherProps) {
  const { lang, setLang } = useI18n();
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement | null>(null);

  const activeOption = LANGUAGE_OPTIONS.find((item) => item.code === lang) ?? LANGUAGE_OPTIONS[0];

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
          {lang === 'vi' ? 'Ngôn ngữ' : lang === 'en' ? 'Language' : 'Язык'}
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          {LANGUAGE_OPTIONS.map((item) => {
            const active = item.code === lang;
            return (
              <button
                key={item.code}
                type="button"
                onClick={() => {
                  setLang(item.code);
                  onSelect?.();
                }}
                className="h-8 px-2 rounded-lg text-[11px] font-semibold inline-flex items-center justify-center gap-1.5 border transition-all cursor-pointer"
                style={{
                  background: active ? 'var(--t-btn-bg)' : 'var(--t-elevated)',
                  color: active ? 'var(--t-btn-ink)' : 'var(--t-ink)',
                  borderColor: active ? 'var(--t-accent)' : 'var(--t-border)',
                }}
              >
                <LanguageFlag lang={item.code} />
                <span>{item.shortLabel}</span>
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
        aria-label={lang === 'vi' ? 'Chọn ngôn ngữ' : lang === 'en' ? 'Select language' : 'Выбрать язык'}
        className="h-8 px-2 sm:px-2.5 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap"
        style={{
          background: 'var(--t-elevated)',
          borderColor: open ? 'var(--t-accent)' : 'var(--t-border)',
          color: 'var(--t-ink)',
        }}
      >
        <LanguageFlag lang={activeOption.code} />
        <span className={compact ? 'hidden md:inline' : 'hidden sm:inline'}>
          {activeOption.shortLabel}
        </span>
        <ChevronDown className="w-3 h-3 opacity-70 shrink-0" />
      </button>

      {open && (
        <div
          className="absolute right-0 top-full mt-2 z-[60] w-52 rounded-xl border p-1.5 space-y-1"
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
            {lang === 'vi' ? 'Chọn ngôn ngữ' : lang === 'en' ? 'Select language' : 'Выбор языка'}
          </div>
          {LANGUAGE_OPTIONS.map((item) => {
            const active = item.code === lang;
            return (
              <button
                key={item.code}
                type="button"
                onClick={() => {
                  setLang(item.code);
                  setOpen(false);
                  onSelect?.();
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
                    background: active ? 'rgba(255,255,255,0.14)' : 'var(--t-elevated)',
                    borderColor: active ? 'transparent' : 'var(--t-border)',
                  }}
                >
                  <LanguageFlag lang={item.code} />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-bold leading-tight truncate">{item.nativeName}</div>
                  <div
                    className="text-[10px] leading-tight truncate mt-0.5"
                    style={{ opacity: active ? 0.85 : 0.65 }}
                  >
                    {item.subtitle[lang]}
                  </div>
                </div>
                {active ? (
                  <Check className="w-3.5 h-3.5 shrink-0" />
                ) : (
                  <span className="text-[10px] font-mono uppercase opacity-60 shrink-0">
                    {item.shortLabel}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
