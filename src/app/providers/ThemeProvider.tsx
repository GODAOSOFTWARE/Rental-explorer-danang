import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

export type AppThemeId = 'day' | 'night' | 'premium' | 'newyear';

export interface ThemeFogPalette {
  fogDeep: string;
  fogMid: string;
  fogMist: string;
  fogRidge: string;
  outlineColor: string;
  labelColor: string;
  labelHalo: string;
  mapBg: string;
}

export interface ThemeSkyPalette {
  zenith: string;
  horizon: string;
  fog: string;
  cloud: string;
  sunColor: string;
  sunIntensity: number;
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
  rimColor: string;
  rimIntensity: number;
  starOpacity: number;
  nightFactor: number;
  exposure: number;
  signGlow: number;
  signTint: string;
}

export interface AppThemeMeta {
  id: AppThemeId;
  isDark: boolean;
  label: { ru: string; en: string; vi: string };
  description: { ru: string; en: string; vi: string };
  swatch: [string, string, string];
  fog: ThemeFogPalette;
  sky: ThemeSkyPalette;
}

export const APP_THEMES: AppThemeMeta[] = [
  {
    id: 'day',
    isDark: false,
    label: { ru: 'Дневная', en: 'Day', vi: 'Ban ngày' },
    description: { ru: 'Светлая, ясное небо', en: 'Bright coastal daylight', vi: 'Ánh sáng ban ngày' },
    swatch: ['#F4F7FA', '#0E6F3F', '#6EA8E5'],
    fog: {
      fogDeep: '#5C6E82',
      fogMid: '#76889C',
      fogMist: '#93A4B6',
      fogRidge: '#B2C1D0',
      outlineColor: '#13202C',
      labelColor: '#FFFFFF',
      labelHalo: '#13202C',
      mapBg: '#6B7D90',
    },
    sky: {
      zenith: '#2E78CC',
      horizon: '#CFE6FA',
      fog: '#D6E7F5',
      cloud: '#FFFFFF',
      sunColor: '#FFF7E6',
      sunIntensity: 2.3,
      hemiSky: '#E6F2FF',
      hemiGround: '#8B95A1',
      hemiIntensity: 1.15,
      rimColor: '#BFD6EC',
      rimIntensity: 0.65,
      starOpacity: 0.0,
      nightFactor: 0.0,
      exposure: 1.06,
      signGlow: 0.22,
      signTint: '#FFFFFF',
    },
  },
  {
    id: 'night',
    isDark: true,
    label: { ru: 'Ночная', en: 'Night', vi: 'Ban đêm' },
    description: { ru: 'Неон GTA VI, звёздное небо', en: 'Neon Vice night & stars', vi: 'Đêm neon & sao' },
    swatch: ['#090C18', '#FF2D95', '#7B2CBF'],
    fog: {
      fogDeep: '#070A17',
      fogMid: '#121536',
      fogMist: '#23184A',
      fogRidge: '#3C216B',
      outlineColor: '#FF2D95',
      labelColor: '#EEF2FF',
      labelHalo: '#070A17',
      mapBg: '#070A17',
    },
    sky: {
      zenith: '#050819',
      horizon: '#2A1454',
      fog: '#171236',
      cloud: '#56307D',
      sunColor: '#B8CCFF',
      sunIntensity: 0.58,
      hemiSky: '#2E3B7D',
      hemiGround: '#18142C',
      hemiIntensity: 0.68,
      rimColor: '#FF4AA0',
      rimIntensity: 0.72,
      starOpacity: 0.96,
      nightFactor: 1.0,
      exposure: 1.12,
      signGlow: 2.35,
      signTint: '#FF9CD0',
    },
  },
  {
    id: 'premium',
    isDark: true,
    label: { ru: 'Премиальная', en: 'Premium', vi: 'Cao cấp' },
    description: { ru: 'Обсидиан и золото', en: 'Obsidian & champagne gold', vi: 'Đen huyền & vàng' },
    swatch: ['#0B0D12', '#E2C98A', '#C9A961'],
    fog: {
      fogDeep: '#090A0E',
      fogMid: '#15161D',
      fogMist: '#242126',
      fogRidge: '#3A3229',
      outlineColor: '#E2C98A',
      labelColor: '#F5F0E1',
      labelHalo: '#090A0E',
      mapBg: '#090A0E',
    },
    sky: {
      zenith: '#0D1020',
      horizon: '#3B2F2E',
      fog: '#211D24',
      cloud: '#6E5A4F',
      sunColor: '#FFE0AE',
      sunIntensity: 0.95,
      hemiSky: '#4B4558',
      hemiGround: '#24201E',
      hemiIntensity: 0.74,
      rimColor: '#E2C98A',
      rimIntensity: 0.68,
      starOpacity: 0.62,
      nightFactor: 0.78,
      exposure: 1.08,
      signGlow: 1.85,
      signTint: '#FFE5A8',
    },
  },
  {
    id: 'newyear',
    isDark: true,
    label: { ru: 'Новогодняя', en: 'New Year', vi: 'Năm mới' },
    description: { ru: 'Снег, ёлки и гирлянды', en: 'Snow, pine trees & lights', vi: 'Tuyết, cây thông & đèn' },
    swatch: ['#061815', '#D62839', '#F0DAA0'],
    fog: {
      fogDeep: '#07181B',
      fogMid: '#102C31',
      fogMist: '#1D464C',
      fogRidge: '#3D6E76',
      outlineColor: '#F0DAA0',
      labelColor: '#F8F5EC',
      labelHalo: '#061815',
      mapBg: '#07181B',
    },
    sky: {
      zenith: '#0A1E36',
      horizon: '#3A6178',
      fog: '#264457',
      cloud: '#9CC0D4',
      sunColor: '#DCEEFF',
      sunIntensity: 0.92,
      hemiSky: '#6C92B2',
      hemiGround: '#3E525E',
      hemiIntensity: 0.92,
      rimColor: '#FFE2AE',
      rimIntensity: 0.62,
      starOpacity: 0.88,
      nightFactor: 0.88,
      exposure: 1.1,
      signGlow: 2.15,
      signTint: '#FFEAC0',
    },
  },
];

export const THEME_MAP: Record<AppThemeId, AppThemeMeta> = {
  day: APP_THEMES[0],
  night: APP_THEMES[1],
  premium: APP_THEMES[2],
  newyear: APP_THEMES[3],
};

export interface ThemeEffectsState {
  snow: boolean;
  fog: boolean;
  glow: boolean;
  sky: boolean;
}

export const DEFAULT_THEME_EFFECTS: ThemeEffectsState = {
  snow: true,
  fog: true,
  glow: false,
  sky: true,
};

const STORAGE_KEY = 'leam_app_theme_v1';
const EFFECTS_STORAGE_KEY = 'leam_theme_effects_v1';

interface ThemeContextValue {
  theme: AppThemeId;
  meta: AppThemeMeta;
  effects: ThemeEffectsState;
  setTheme: (next: AppThemeId) => void;
  setEffect: (key: keyof ThemeEffectsState, enabled: boolean) => void;
  resetEffects: () => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

function loadInitialTheme(): AppThemeId {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === 'day' || saved === 'night' || saved === 'premium' || saved === 'newyear') {
      return saved;
    }
  } catch {
    // ignore storage errors
  }
  return 'premium';
}

function loadInitialEffects(): ThemeEffectsState {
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

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<AppThemeId>(() => loadInitialTheme());
  const [effects, setEffectsState] = useState<ThemeEffectsState>(() => loadInitialEffects());

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      window.localStorage.setItem(STORAGE_KEY, theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  useEffect(() => {
    try {
      window.localStorage.setItem(EFFECTS_STORAGE_KEY, JSON.stringify(effects));
    } catch {
      // ignore storage errors
    }
  }, [effects]);

  const setTheme = (next: AppThemeId) => {
    setThemeState(next);
  };

  const setEffect = (key: keyof ThemeEffectsState, enabled: boolean) => {
    setEffectsState((prev) => ({ ...prev, [key]: enabled }));
  };

  const resetEffects = () => {
    setEffectsState({ ...DEFAULT_THEME_EFFECTS });
  };

  const value = useMemo<ThemeContextValue>(
    () => ({
      theme,
      meta: THEME_MAP[theme],
      effects,
      setTheme,
      setEffect,
      resetEffects,
    }),
    [theme, effects],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used inside ThemeProvider');
  }
  return ctx;
}
