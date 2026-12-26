import { ref, watch } from 'vue';
import {
  DEFAULT_MAP_BIOMES,
  detectDeviceProfile,
  loadSavedGraphicsPreset,
  saveGraphicsPreset,
  type GraphicsPresetId,
  type MapBiomesState,
} from '@engine/index';

export interface GameSettingsState {
  graphicsPreset: GraphicsPresetId;
  fov: number;
  renderScale: number;
  antialiasing: boolean;
  shadowQuality: 'off' | '1024' | '2048' | '4096';
  mouseSensitivity: number;
  moveSpeed: number;
  invertY: boolean;
  cameraDamping: boolean;
  sfxVolume: number;
  ambientVolume: number;
  chatNotificationsSound: boolean;
  showFpsHud: boolean;
  reducedMotion: boolean;
  mapDefault3D: boolean;
  mapDefaultGrid: boolean;
  autoOsmHydration: boolean;
}

const SETTINGS_STORAGE_KEY = 'leam_game_settings_v1';
const BIOMES_STORAGE_KEY = 'leam_map_biomes_v3';

const deviceProfile = detectDeviceProfile();

function createDefaultSettings(): GameSettingsState {
  const preset = loadSavedGraphicsPreset(deviceProfile.recommendedPreset);
  return {
    graphicsPreset: preset,
    fov: 72,
    renderScale: preset === 'ultra' ? 2.0 : preset === 'high' ? 1.5 : 1.0,
    antialiasing: preset !== 'low',
    shadowQuality: preset === 'ultra' ? '4096' : preset === 'high' ? '2048' : preset === 'medium' ? '1024' : 'off',
    mouseSensitivity: 1.0,
    moveSpeed: 1.0,
    invertY: false,
    cameraDamping: true,
    sfxVolume: 0.55,
    ambientVolume: 0.4,
    chatNotificationsSound: true,
    showFpsHud: false,
    reducedMotion: false,
    mapDefault3D: true,
    mapDefaultGrid: true,
    autoOsmHydration: true,
  };
}

function loadSettings(): GameSettingsState {
  const defaults = createDefaultSettings();
  if (typeof window === 'undefined') return defaults;
  try {
    const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return defaults;
    return { ...defaults, ...(JSON.parse(raw) as Partial<GameSettingsState>) };
  } catch {
    return defaults;
  }
}

function loadBiomes(): MapBiomesState {
  const base: MapBiomesState = { ...DEFAULT_MAP_BIOMES };
  if (typeof window === 'undefined') return base;
  try {
    const raw = window.localStorage.getItem(BIOMES_STORAGE_KEY);
    if (!raw) return base;
    return { ...base, ...(JSON.parse(raw) as Partial<MapBiomesState>) };
  } catch {
    return base;
  }
}

const settings = ref<GameSettingsState>(loadSettings());
const mapBiomes = ref<MapBiomesState>(loadBiomes());

watch(
  settings,
  (val) => {
    saveGraphicsPreset(val.graphicsPreset);
    try {
      window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(val));
    } catch {
      // ignore storage quota
    }
  },
  { deep: true },
);

watch(
  mapBiomes,
  (val) => {
    try {
      window.localStorage.setItem(BIOMES_STORAGE_KEY, JSON.stringify(val));
    } catch {
      // ignore storage quota
    }
  },
  { deep: true },
);

export function useGameSettingsStore() {
  function setGraphicsPreset(preset: GraphicsPresetId): void {
    const shadowMap: Record<GraphicsPresetId, GameSettingsState['shadowQuality']> = {
      low: 'off',
      medium: '1024',
      high: '2048',
      ultra: '4096',
    };
    const scaleMap: Record<GraphicsPresetId, number> = {
      low: 1.0,
      medium: 1.25,
      high: 1.75,
      ultra: 2.0,
    };
    settings.value = {
      ...settings.value,
      graphicsPreset: preset,
      shadowQuality: shadowMap[preset],
      renderScale: scaleMap[preset],
      antialiasing: preset !== 'low',
    };
  }

  function updateSetting<K extends keyof GameSettingsState>(key: K, value: GameSettingsState[K]): void {
    settings.value = { ...settings.value, [key]: value };
  }

  function toggleBiome(key: keyof MapBiomesState): void {
    mapBiomes.value = { ...mapBiomes.value, [key]: !mapBiomes.value[key] };
  }

  function setAllBiomes(enabled: boolean): void {
    const next = { ...mapBiomes.value };
    (Object.keys(next) as Array<keyof MapBiomesState>).forEach((k) => {
      next[k] = enabled;
    });
    mapBiomes.value = next;
  }

  function resetAllSettings(): void {
    settings.value = createDefaultSettings();
    mapBiomes.value = { ...DEFAULT_MAP_BIOMES };
    try {
      window.localStorage.removeItem(SETTINGS_STORAGE_KEY);
    } catch {
      // ignore
    }
  }

  return {
    settings,
    mapBiomes,
    deviceProfile,
    setGraphicsPreset,
    updateSetting,
    toggleBiome,
    setAllBiomes,
    resetAllSettings,
  };
}
