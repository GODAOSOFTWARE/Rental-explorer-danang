/**
 * Единые токены поверхностей, границ, текста и вкладок (Tailwind CSS v4) + реактивный Theme Store на Vue 3.
 * Паттерн Lego-классов в TypeScript: все компоненты импортируют базовые токены отсюда и собирают свои `*Classes.ts`.
 */
import { computed, ref } from 'vue';
import {
  APP_THEMES,
  DEFAULT_THEME_EFFECTS,
  THEME_MAP,
  type AppThemeId,
  type AppThemeMeta,
  type ThemeEffectsState,
  type ThemeFogPalette,
  type ThemeSkyPalette,
} from '@engine/types/theme';

export {
  APP_THEMES,
  DEFAULT_THEME_EFFECTS,
  THEME_MAP,
  type AppThemeId,
  type AppThemeMeta,
  type ThemeEffectsState,
  type ThemeFogPalette,
  type ThemeSkyPalette,
};

// ---------------------------------------------------------------------------
// Базовые Lego-токены поверхностей (аналог LaravelVueSPA themeStore.ts)
// ---------------------------------------------------------------------------
export const CABINET_CANVAS_BG_CLASS = 'bg-[var(--t-canvas)]';
export const CABINET_SURFACE_BG_CLASS = 'bg-[var(--t-surface)]';
export const CABINET_ELEVATED_BG_CLASS = 'bg-[var(--t-elevated)]';
export const CABINET_SURFACE_BORDER_CLASS = 'border-[var(--t-border)]';
export const CABINET_TEXT_PRIMARY_CLASS = 'text-[var(--t-ink)]';
export const CABINET_TEXT_MUTED_CLASS = 'text-[var(--t-muted)]';
export const CABINET_ACCENT_TEXT_CLASS = 'text-[var(--t-accent)]';

export const CABINET_FIELD_SURFACE_CLASS =
  'border border-[var(--t-border)] bg-[var(--t-elevated)] text-[var(--t-ink)] placeholder:text-[var(--t-muted)] focus:border-[var(--t-accent)] focus:outline-none focus:ring-2 focus:ring-[var(--t-accent)]/25';

export const CABINET_CARD_CLASS =
  `rounded-2xl border shadow-sm transition-colors ${CABINET_SURFACE_BORDER_CLASS} ${CABINET_SURFACE_BG_CLASS}`;

export const CABINET_GLASS_HUD_CLASS =
  'rounded-xl border border-white/15 bg-[#0B0F1A]/85 text-slate-100 shadow-2xl backdrop-blur-xl';

export const PAGE_TAB_TRACK_WRAP =
  `inline-flex items-center gap-1 rounded-xl border p-1 ${CABINET_SURFACE_BORDER_CLASS} ${CABINET_ELEVATED_BG_CLASS}`;

export const PAGE_TAB_PILL_IDLE =
  `inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition hover:bg-black/5 dark:hover:bg-white/10 ${CABINET_TEXT_MUTED_CLASS}`;

export const PAGE_TAB_PILL_ACTIVE =
  'inline-flex items-center gap-1.5 rounded-lg bg-[var(--t-accent)] px-3 py-1.5 text-xs font-semibold text-[#0B0D12] shadow-sm transition';

export const ACCENT_CTA_BTN_CLASS =
  'inline-flex items-center justify-center gap-2 rounded-xl bg-[image:var(--t-btn-bg)] bg-[color:var(--t-btn-bg)] px-4 py-2 text-xs font-semibold text-[var(--t-btn-ink)] shadow-sm transition hover:brightness-110 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-45';

export const SECONDARY_OUTLINE_BTN_CLASS =
  `inline-flex items-center justify-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-medium transition hover:border-[var(--t-accent)]/60 hover:bg-[var(--t-elevated)] disabled:pointer-events-none disabled:opacity-45 ${CABINET_SURFACE_BORDER_CLASS} ${CABINET_SURFACE_BG_CLASS} ${CABINET_TEXT_PRIMARY_CLASS}`;

// ---------------------------------------------------------------------------
// Реактивный Vue 3 Theme Store (Singleton)
// ---------------------------------------------------------------------------
const THEME_STORAGE_KEY = 'leam_app_theme_v1';
const EFFECTS_STORAGE_KEY = 'leam_theme_effects_v1';

function loadInitialTheme(): AppThemeId {
  if (typeof window === 'undefined') return 'premium';
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'day' || saved === 'night' || saved === 'premium' || saved === 'newyear') {
      return saved;
    }
  } catch {
    // ignore storage errors
  }
  return 'premium';
}

function loadInitialEffects(): ThemeEffectsState {
  if (typeof window === 'undefined') return { ...DEFAULT_THEME_EFFECTS };
  try {
    const raw = window.localStorage.getItem(EFFECTS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<ThemeEffectsState>;
      return {
        snow: typeof parsed.snow === 'boolean' ? parsed.snow : DEFAULT_THEME_EFFECTS.snow,
        fog: typeof parsed.fog === 'boolean' ? parsed.fog : DEFAULT_THEME_EFFECTS.fog,
        glow: false,
        sky: typeof parsed.sky === 'boolean' ? parsed.sky : DEFAULT_THEME_EFFECTS.sky,
      };
    }
  } catch {
    // ignore storage errors
  }
  return { ...DEFAULT_THEME_EFFECTS };
}

const activeTheme = ref<AppThemeId>(loadInitialTheme());
const themeEffects = ref<ThemeEffectsState>(loadInitialEffects());

function applyThemeToDom(next: AppThemeId): void {
  if (typeof document === 'undefined') return;
  document.documentElement.dataset.theme = next;
  const isDark = THEME_MAP[next].isDark;
  document.documentElement.classList.toggle('dark', isDark);
}

applyThemeToDom(activeTheme.value);

export function useThemeStore() {
  const meta = computed<AppThemeMeta>(() => THEME_MAP[activeTheme.value]);
  const isDark = computed<boolean>(() => meta.value.isDark);

  function setTheme(next: AppThemeId): void {
    activeTheme.value = next;
    applyThemeToDom(next);
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // ignore storage errors
    }
  }

  function setEffect(key: keyof ThemeEffectsState, enabled: boolean): void {
    themeEffects.value = { ...themeEffects.value, [key]: enabled };
    try {
      window.localStorage.setItem(EFFECTS_STORAGE_KEY, JSON.stringify(themeEffects.value));
    } catch {
      // ignore storage errors
    }
  }

  function resetEffects(): void {
    themeEffects.value = { ...DEFAULT_THEME_EFFECTS };
  }

  return {
    theme: activeTheme,
    meta,
    isDark,
    effects: themeEffects,
    themes: APP_THEMES,
    setTheme,
    setEffect,
    resetEffects,
  };
}
