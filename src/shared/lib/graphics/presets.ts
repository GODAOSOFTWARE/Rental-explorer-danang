import { detectSoftwareWebGL } from '@/src/shared/lib/three/softwareGl';

export type GraphicsPresetId = 'low' | 'medium' | 'high' | 'ultra';

export interface GraphicsPresetConfig {
  id: GraphicsPresetId;
  pixelRatioCap: number;
  shadows: boolean;
  shadowMapSize: 512 | 1024 | 2048 | 4096;
  softboxes: boolean;
  anisotropyCap: number;
  envMapIntensityScale: number;
  fogEnabled: boolean;
  waterNormalScale: number;
  exposureOffset: number;
  targetFpsLabel: string;
  requirements: {
    ru: {
      device: string;
      ram: string;
      gpu: string;
      cpu: string;
      summary: string;
    };
    en: {
      device: string;
      ram: string;
      gpu: string;
      cpu: string;
      summary: string;
    };
    vi: {
      device: string;
      ram: string;
      gpu: string;
      cpu: string;
      summary: string;
    };
  };
}

export const GRAPHICS_PRESETS: Record<GraphicsPresetId, GraphicsPresetConfig> = {
  low: {
    id: 'low',
    pixelRatioCap: 1.0,
    shadows: false,
    shadowMapSize: 512,
    softboxes: false,
    anisotropyCap: 1,
    envMapIntensityScale: 0.65,
    fogEnabled: false,
    waterNormalScale: 0.14,
    exposureOffset: 0.02,
    targetFpsLabel: '30–60 FPS',
    requirements: {
      ru: {
        device: 'Бюджетный Android / iPhone SE / старый ноутбук',
        ram: '2–3 ГБ ОЗУ',
        gpu: 'Adreno 5xx / Mali-G52 / Intel HD / SwiftShader',
        cpu: '2–4 ядра',
        summary: 'Отключены динамические тени и софтбоксы, разрешение 1× DPR — плавная работа даже на слабых смартфонах.',
      },
      en: {
        device: 'Budget Android / iPhone SE / older laptop',
        ram: '2–3 GB RAM',
        gpu: 'Adreno 5xx / Mali-G52 / Intel HD / SwiftShader',
        cpu: '2–4 cores',
        summary: 'Dynamic shadows and softboxes disabled, 1× DPR scale for smooth frame rates on entry-level phones.',
      },
      vi: {
        device: 'Android phổ thông / iPhone SE / laptop cũ',
        ram: '2–3 GB RAM',
        gpu: 'Adreno 5xx / Mali-G52 / Intel HD / SwiftShader',
        cpu: '2–4 nhân',
        summary: 'Tắt bóng động và softbox, tỷ lệ 1× DPR giúp chạy mượt trên điện thoại cấu hình thấp.',
      },
    },
  },
  medium: {
    id: 'medium',
    pixelRatioCap: 1.5,
    shadows: true,
    shadowMapSize: 1024,
    softboxes: false,
    anisotropyCap: 4,
    envMapIntensityScale: 0.9,
    fogEnabled: true,
    waterNormalScale: 0.28,
    exposureOffset: 0,
    targetFpsLabel: '45–60 FPS',
    requirements: {
      ru: {
        device: 'Современный Android / iPhone 11–13 / планшет',
        ram: '4 ГБ ОЗУ',
        gpu: 'Adreno 6xx / Mali-G76 / Apple A13+ / Intel Iris',
        cpu: '4–6 ядер',
        summary: 'Оптимальный баланс для мобильных: мягкие тени 1024px, туман и нормали воды без перегрева батареи.',
      },
      en: {
        device: 'Modern Android / iPhone 11–13 / tablet',
        ram: '4 GB RAM',
        gpu: 'Adreno 6xx / Mali-G76 / Apple A13+ / Intel Iris',
        cpu: '4–6 cores',
        summary: 'Balanced mobile preset: 1024px soft shadows, atmospheric fog, and water normals with low thermal load.',
      },
      vi: {
        device: 'Android tầm trung / iPhone 11–13 / máy tính bảng',
        ram: '4 GB RAM',
        gpu: 'Adreno 6xx / Mali-G76 / Apple A13+ / Intel Iris',
        cpu: '4–6 nhân',
        summary: 'Cân bằng tối ưu cho di động: bóng mềm 1024px, sương mù và gợn sóng nhẹ, ít nóng máy.',
      },
    },
  },
  high: {
    id: 'high',
    pixelRatioCap: 2.0,
    shadows: true,
    shadowMapSize: 2048,
    softboxes: true,
    anisotropyCap: 8,
    envMapIntensityScale: 1.15,
    fogEnabled: true,
    waterNormalScale: 0.45,
    exposureOffset: 0,
    targetFpsLabel: '60 FPS',
    requirements: {
      ru: {
        device: 'iPhone 14–16 Pro / флагманский Android / ПК',
        ram: '6–8 ГБ ОЗУ',
        gpu: 'Apple A16+ / Snapdragon 8 Gen 2+ / M1+ / GTX 1060',
        cpu: '6–8 ядер',
        summary: 'Полный набор PBR-карт, тени 2048px, студийный RectAreaLight-софтбокс и чёткий Retina-рендеринг.',
      },
      en: {
        device: 'iPhone 14–16 Pro / flagship Android / desktop',
        ram: '6–8 GB RAM',
        gpu: 'Apple A16+ / Snapdragon 8 Gen 2+ / M1+ / GTX 1060',
        cpu: '6–8 cores',
        summary: 'Full multi-channel PBR maps, 2048px shadows, RectAreaLight softbox, and crisp Retina resolution.',
      },
      vi: {
        device: 'iPhone 14–16 Pro / flagship Android / máy tính',
        ram: '6–8 GB RAM',
        gpu: 'Apple A16+ / Snapdragon 8 Gen 2+ / M1+ / GTX 1060',
        cpu: '6–8 nhân',
        summary: 'Đầy đủ PBR đa kênh, bóng 2048px, softbox RectAreaLight và độ nét Retina.',
      },
    },
  },
  ultra: {
    id: 'ultra',
    pixelRatioCap: 2.5,
    shadows: true,
    shadowMapSize: 4096,
    softboxes: true,
    anisotropyCap: 16,
    envMapIntensityScale: 1.38,
    fogEnabled: true,
    waterNormalScale: 0.62,
    exposureOffset: 0.04,
    targetFpsLabel: '60 FPS (ПК)',
    requirements: {
      ru: {
        device: 'Игровой ПК / MacBook Pro M2–M4',
        ram: '16 ГБ ОЗУ',
        gpu: 'RTX 2060+ / RX 6600+ / Apple M2 Pro+',
        cpu: '8+ ядер',
        summary: 'Максимальная чёткость: тени 4096px, 16× анизотропия, усиленные IBL-отражения в стекле и воде.',
      },
      en: {
        device: 'Gaming PC / MacBook Pro M2–M4',
        ram: '16 GB RAM',
        gpu: 'RTX 2060+ / RX 6600+ / Apple M2 Pro+',
        cpu: '8+ cores',
        summary: 'Cinema-grade clarity: 4096px shadow maps, 16× anisotropy, and amplified IBL reflections.',
      },
      vi: {
        device: 'PC đồ họa / MacBook Pro M2–M4',
        ram: '16 GB RAM',
        gpu: 'RTX 2060+ / RX 6600+ / Apple M2 Pro+',
        cpu: '8+ nhân',
        summary: 'Chất lượng tối đa: bóng 4096px, lọc bất đẳng hướng 16× và phản xạ IBL sắc nét.',
      },
    },
  },
};

export const GRAPHICS_PRESET_ORDER: GraphicsPresetId[] = ['low', 'medium', 'high', 'ultra'];

export interface DeviceProfile {
  platform: 'ios' | 'android' | 'desktop';
  isMobile: boolean;
  isSoftwareGl: boolean;
  deviceMemoryGb: number | null;
  cores: number;
  label: string;
  recommendedPreset: GraphicsPresetId;
}

export function detectDeviceProfile(): DeviceProfile {
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
  const isIOS = /iPad|iPhone|iPod/i.test(ua) || (typeof navigator !== 'undefined' && navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isAndroid = /Android/i.test(ua);
  const isMobile = isIOS || isAndroid || (typeof window !== 'undefined' && window.innerWidth < 768);
  const isSoftwareGl = detectSoftwareWebGL();
  const navWithMem = navigator as Navigator & { deviceMemory?: number };
  const deviceMemoryGb = typeof navWithMem.deviceMemory === 'number' ? navWithMem.deviceMemory : null;
  const cores = typeof navigator !== 'undefined' && navigator.hardwareConcurrency ? navigator.hardwareConcurrency : 4;

  let recommendedPreset: GraphicsPresetId = 'ultra';
  if (isSoftwareGl) {
    recommendedPreset = 'ultra';
  } else if (isAndroid || isIOS) {
    if ((deviceMemoryGb !== null && deviceMemoryGb <= 3) || cores <= 4) {
      recommendedPreset = 'medium';
    } else {
      recommendedPreset = 'high';
    }
  }

  const platform: DeviceProfile['platform'] = isIOS ? 'ios' : isAndroid ? 'android' : 'desktop';
  const label = isSoftwareGl
    ? 'Software WebGL'
    : isIOS
      ? 'iOS (Safari / WebKit)'
      : isAndroid
        ? 'Android (Mobile GPU)'
        : 'Desktop WebGL';

  return {
    platform,
    isMobile,
    isSoftwareGl,
    deviceMemoryGb,
    cores,
    label,
    recommendedPreset,
  };
}

const PRESET_STORAGE_KEY = 'le_am_178_gfx_preset';

export function loadSavedGraphicsPreset(recommended: GraphicsPresetId): GraphicsPresetId {
  try {
    const saved = window.localStorage.getItem(PRESET_STORAGE_KEY);
    if (saved === 'low' || saved === 'medium' || saved === 'high' || saved === 'ultra') {
      return saved;
    }
  } catch {
    // ignore storage errors
  }
  return recommended;
}

export function saveGraphicsPreset(preset: GraphicsPresetId): void {
  try {
    window.localStorage.setItem(PRESET_STORAGE_KEY, preset);
  } catch {
    // ignore storage errors
  }
}
