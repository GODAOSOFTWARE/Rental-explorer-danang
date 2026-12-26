<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue';
import {
  Briefcase,
  Gamepad2,
  Globe,
  Map as MapIcon,
  Monitor,
  Palette,
  RotateCcw,
  Settings,
  ShieldCheck,
  Sliders,
  Volume2,
} from 'lucide-vue-next';
import {
  GRAPHICS_PRESETS,
  GRAPHICS_PRESET_ORDER,
  type GraphicsPresetId,
  type MapBiomesState,
} from '@engine/index';
import { LANGUAGE_SHORT, useAppI18n, type AppLanguage } from '@frontend/i18n';
import { useThemeStore, type AppThemeId } from '@frontend/base/themeStore';
import { useCurrencyStore, type CurrencyCode } from '@frontend/stores/useCurrencyStore';
import { useMusicStore } from '@frontend/stores/useMusicStore';
import { useGameSettingsStore } from '@frontend/stores/useGameSettingsStore';
import { settingsClasses } from '@frontend/modules/settings/settingsClasses';

type SettingsTabId = 'graphics' | 'interface' | 'audio' | 'controls' | 'map';

const props = withDefaults(
  defineProps<{
    returnLabel?: string;
  }>(),
  {
    returnLabel: 'На главную',
  },
);

const emit = defineEmits<{
  (e: 'back'): void;
  (e: 'openResidentCabinet'): void;
  (e: 'openCrm'): void;
}>();

const { lang, setLanguage } = useAppI18n();
const { theme, themes, effects, setTheme, setEffect, resetEffects } = useThemeStore();
const { currency, setCurrency } = useCurrencyStore();
const { playing, volume, toggleMusic, setVolume } = useMusicStore();
const {
  settings,
  mapBiomes,
  deviceProfile,
  setGraphicsPreset,
  updateSetting,
  toggleBiome,
  setAllBiomes,
  resetAllSettings,
} = useGameSettingsStore();

const TAB_ORDER: SettingsTabId[] = ['graphics', 'interface', 'audio', 'controls', 'map'];
const activeTab = ref<SettingsTabId>('graphics');
const activeFieldKey = ref<string>('graphicsPreset');
const resetNotice = ref(false);

const langOptions: AppLanguage[] = ['ru', 'en', 'vi'];
const currencyOptions: CurrencyCode[] = ['USD', 'VND', 'RUB', 'EUR'];
const presetLabels: Record<GraphicsPresetId, string> = {
  low: 'Низкий',
  medium: 'Средний',
  high: 'Высокий',
  ultra: 'Ультра',
};
const shadowOptions: Array<{ id: 'off' | '1024' | '2048' | '4096'; label: string }> = [
  { id: 'off', label: 'Выкл' },
  { id: '1024', label: '1024px' },
  { id: '2048', label: '2048px' },
  { id: '4096', label: '4096px' },
];

const BIOME_LABELS: Array<{ key: keyof MapBiomesState; title: string; swatch: string }> = [
  { key: 'roadsAsphalt', title: 'Главные магистрали (Асфальт)', swatch: '#334155' },
  { key: 'secondaryRoads', title: 'Второстепенные улицы и дворы', swatch: '#64748B' },
  { key: 'blocksSidewalk', title: 'Кварталы и плитка тротуаров', swatch: '#D6D3C4' },
  { key: 'concreteIndustrial', title: 'Аэропорт DAD (ВПП) и бетон', swatch: '#94A3B8' },
  { key: 'parksGrass', title: 'Парки и тропические газоны', swatch: '#22C55E' },
  { key: 'forestCanopy', title: 'Джунгли полуострова Sơn Trà', swatch: '#15803D' },
  { key: 'mountainsTerrain', title: 'Горы и изогипсы Дананга', swatch: '#A8A29E' },
  { key: 'sandBeach', title: 'Пляжи Mỹ Khê и Non Nước', swatch: '#FCD34D' },
  { key: 'waterRiver', title: 'Река Хан и 3 км моря', swatch: '#0284C7' },
  { key: 'buildingsMaterial', title: '3D-здания и кровли Vice City', swatch: '#D4A985' },
  { key: 'streetPropsLighting', title: 'Фонари и дорожные щиты', swatch: '#FACC15' },
  { key: 'cityPoiBiomes', title: 'Городские POI и значки', swatch: '#F43F5E' },
];

const INSPECTOR_MAP: Record<string, { tag: string; title: string; desc: string }> = {
  graphicsPreset: {
    tag: 'RENDERER',
    title: 'Пресет 3D-графики',
    desc: 'Управляет разрешением DPR, качеством теней, PBR-отражениями стекла и плавностью в 3D-доме и 3D FPS Tour.',
  },
  shadowQuality: {
    tag: 'SHADOWS',
    title: 'Карты теней (Shadow Map)',
    desc: 'Разрешение динамических солнечных теней от фасадов, балконов и интерьера. Отключение ускоряет слабые GPU.',
  },
  renderScale: {
    tag: 'PIXEL RATIO',
    title: 'Масштаб рендера (DPR)',
    desc: 'Множитель чёткости 3D-холста. 1.0× даёт максимум FPS, 2.0× — кристальную Retina-чёткость.',
  },
  fov: {
    tag: 'CAMERA FOV',
    title: 'Поле зрения (FOV)',
    desc: 'Угол обзора камеры в 3D-прогулке от первого лица (FPS Tour) и осмотре улицы.',
  },
  antialiasing: {
    tag: 'MSAA',
    title: 'Сглаживание граней',
    desc: 'Убирает лесенки на рёбрах зданий, оконных рамах и 3D-мебели.',
  },
  effects: {
    tag: 'ATMOSPHERE',
    title: 'Погодные и световые эффекты',
    desc: 'Включает атмосферный туман, зимний снег и звёздный небесный купол в 3D-сцене и на карте.',
  },
  theme: {
    tag: 'THEME',
    title: 'Тема оформления',
    desc: 'Мгновенно меняет цветовую схему интерфейса, фасад первого экрана, туман карты и 3D-небо.',
  },
  language: {
    tag: 'LOCALE',
    title: 'Язык и локализация',
    desc: 'Переводит интерфейс, подписи районов Дананга, пляжей и 12 биомов на русский, английский или вьетнамский.',
  },
  currency: {
    tag: 'CURRENCY',
    title: 'Валюта расчётов',
    desc: 'Автоматически пересчитывает аренду, депозиты и тарифы квартир в USD, VND, RUB или EUR.',
  },
  music: {
    tag: 'AUDIO',
    title: 'Фоновая вьетнамская музыка',
    desc: 'Процедурный WebAudio-синтезатор традиционной пентатоники Дананга. Регулируется без перезагрузки.',
  },
  sfx: {
    tag: 'HUD SFX',
    title: 'Звуки интерфейса и окружения',
    desc: 'Управляет громкостью откликов меню, уведомлений чата и фонового шума прибоя в 3D.',
  },
  controls: {
    tag: 'INPUT',
    title: 'Управление камерой и WASD',
    desc: 'Тонкая настройка чувствительности обзора мышью, скорости полёта по карте и плавной инерции камеры.',
  },
  map: {
    tag: '3D MAP',
    title: 'Слои карты и 12 GTA-биомов',
    desc: 'Управляет дефолтным 3D-режимом зданий, бесконечной метрической сеткой и активными биомами Дананга.',
  },
};

const currentPresetMeta = computed(() => GRAPHICS_PRESETS[settings.value.graphicsPreset]);
const activeBiomesCount = computed(
  () => Object.values(mapBiomes.value).filter(Boolean).length,
);

const inspectorInfo = computed(() => {
  return INSPECTOR_MAP[activeFieldKey.value] ?? INSPECTOR_MAP.graphicsPreset;
});

function handleResetAll(): void {
  resetAllSettings();
  resetEffects();
  resetNotice.value = true;
  setTimeout(() => {
    resetNotice.value = false;
  }, 2200);
}

function stepTab(delta: -1 | 1): void {
  const idx = TAB_ORDER.indexOf(activeTab.value);
  activeTab.value = TAB_ORDER[(idx + delta + TAB_ORDER.length) % TAB_ORDER.length];
}

function onConsoleKeyDown(e: KeyboardEvent): void {
  const target = e.target as HTMLElement | null;
  const isTyping =
    target &&
    (target.tagName === 'INPUT' ||
      target.tagName === 'TEXTAREA' ||
      target.tagName === 'SELECT' ||
      target.isContentEditable);

  if (e.key === 'Escape') {
    e.preventDefault();
    emit('back');
    return;
  }
  if (isTyping) return;
  if (e.key === 'q' || e.key === 'Q' || e.key === 'й' || e.key === 'Й') {
    e.preventDefault();
    stepTab(-1);
  } else if (e.key === 'e' || e.key === 'E' || e.key === 'у' || e.key === 'У') {
    e.preventDefault();
    stepTab(1);
  }
}

onMounted(() => {
  window.addEventListener('keydown', onConsoleKeyDown);
});

onUnmounted(() => {
  window.removeEventListener('keydown', onConsoleKeyDown);
});
</script>

<template>
  <section :class="settingsClasses.shell">
    <!-- Top Game Console Header -->
    <header :class="settingsClasses.topBar">
      <div class="flex items-center gap-3.5">
        <div :class="settingsClasses.iconBadge">
          <Settings class="size-5" />
        </div>
        <div>
          <div class="flex flex-wrap items-center gap-2">
            <h1 :class="settingsClasses.title">Настройки игры и портала</h1>
            <span :class="settingsClasses.tagBadge">GAME OPTIONS · ESC</span>
          </div>
          <p :class="settingsClasses.sub">
            Графика 3D · Тема и язык · Звук · Управление WASD · 12 GTA-биомов карты Дананга
          </p>
        </div>
      </div>

      <div :class="settingsClasses.topActions">
        <button type="button" :class="settingsClasses.btnDark" @click="emit('openResidentCabinet')">
          <ShieldCheck class="size-3.5 text-sky-400" />
          <span>Кабинет жильца</span>
        </button>
        <button type="button" :class="settingsClasses.btnDark" @click="emit('openCrm')">
          <Briefcase class="size-3.5 text-emerald-400" />
          <span>Кабинет CRM</span>
        </button>
        <button type="button" :class="settingsClasses.btnDark" @click="handleResetAll">
          <RotateCcw class="size-3.5 text-amber-400" />
          <span>{{ resetNotice ? 'Сброшено ✓' : 'Сброс' }}</span>
        </button>
        <button type="button" :class="settingsClasses.btnCyan" @click="emit('back')">
          <span :class="settingsClasses.keycap" class="!border-[#04101B]/30 !bg-[#04101B]/20 !text-[#04101B]">ESC</span>
          <span>{{ props.returnLabel }}</span>
        </button>
      </div>
    </header>

    <!-- Live Hardware & Preset Telemetry Bar -->
    <div :class="settingsClasses.telemetryBar">
      <div class="flex flex-wrap items-center gap-3">
        <span>Пресет: <strong class="font-mono text-[#38BDF8] uppercase">{{ settings.graphicsPreset }}</strong></span>
        <span>·</span>
        <span>Устройство: <strong class="text-white">{{ deviceProfile.label }}</strong></span>
        <span>·</span>
        <span>Цель: <strong class="font-mono text-emerald-400">{{ currentPresetMeta.targetFpsLabel }}</strong></span>
        <span>·</span>
        <span>Биомы карты: <strong class="font-mono text-white">{{ activeBiomesCount }} / 12</strong></span>
      </div>
      <span class="font-mono text-[11px] text-sky-300/90">
        {{ LANGUAGE_SHORT[lang] }} · {{ currency }} · FOV {{ settings.fov }}°
      </span>
    </div>

    <!-- Console Shoulder Tabs (L1 / Q ... E / R1) -->
    <nav :class="settingsClasses.tabsBar" aria-label="Категории настроек">
      <button type="button" :class="settingsClasses.shoulderBtn" @click="stepTab(-1)">L1 / Q</button>

      <div :class="settingsClasses.tabsTrack">
        <button
          type="button"
          :class="activeTab === 'graphics' ? settingsClasses.tabBtnActive : settingsClasses.tabBtnIdle"
          @click="activeTab = 'graphics'; activeFieldKey = 'graphicsPreset'"
        >
          <Monitor class="size-3.5" />
          <span>Графика и 3D</span>
        </button>
        <button
          type="button"
          :class="activeTab === 'interface' ? settingsClasses.tabBtnActive : settingsClasses.tabBtnIdle"
          @click="activeTab = 'interface'; activeFieldKey = 'theme'"
        >
          <Palette class="size-3.5" />
          <span>Интерфейс и тема</span>
        </button>
        <button
          type="button"
          :class="activeTab === 'audio' ? settingsClasses.tabBtnActive : settingsClasses.tabBtnIdle"
          @click="activeTab = 'audio'; activeFieldKey = 'music'"
        >
          <Volume2 class="size-3.5" />
          <span>Звук и атмосфера</span>
        </button>
        <button
          type="button"
          :class="activeTab === 'controls' ? settingsClasses.tabBtnActive : settingsClasses.tabBtnIdle"
          @click="activeTab = 'controls'; activeFieldKey = 'controls'"
        >
          <Gamepad2 class="size-3.5" />
          <span>Управление</span>
        </button>
        <button
          type="button"
          :class="activeTab === 'map' ? settingsClasses.tabBtnActive : settingsClasses.tabBtnIdle"
          @click="activeTab = 'map'; activeFieldKey = 'map'"
        >
          <MapIcon class="size-3.5" />
          <span>Карта и биомы</span>
          <span class="font-mono opacity-75">{{ activeBiomesCount }}/12</span>
        </button>
      </div>

      <button type="button" :class="settingsClasses.shoulderBtn" @click="stepTab(1)">E / R1</button>
    </nav>

    <!-- Main 2-Column Console Split -->
    <div :class="settingsClasses.bodySplit">
      <!-- LEFT SETTINGS LIST -->
      <div :class="settingsClasses.leftPane">
        <!-- TAB 1: GRAPHICS & 3D -->
        <template v-if="activeTab === 'graphics'">
          <div :class="settingsClasses.sectionHeader">КАЧЕСТВО 3D-РЕНДЕРА И ОСВЕЩЕНИЯ</div>

          <div
            :class="activeFieldKey === 'graphicsPreset' ? settingsClasses.consoleRowActive : settingsClasses.consoleRow"
            @mouseenter="activeFieldKey = 'graphicsPreset'"
          >
            <div>
              <div :class="settingsClasses.rowLabel">Пресет качества 3D</div>
              <div :class="settingsClasses.rowSub">Баланс чёткости, теней и FPS для 3D-дома и FPS-тура</div>
            </div>
            <div :class="settingsClasses.segWrap">
              <button
                v-for="id in GRAPHICS_PRESET_ORDER"
                :key="id"
                type="button"
                :class="settings.graphicsPreset === id ? settingsClasses.segActive : settingsClasses.segIdle"
                @click="setGraphicsPreset(id)"
              >
                {{ presetLabels[id] }}
              </button>
            </div>
          </div>

          <div
            :class="activeFieldKey === 'shadowQuality' ? settingsClasses.consoleRowActive : settingsClasses.consoleRow"
            @mouseenter="activeFieldKey = 'shadowQuality'"
          >
            <div>
              <div :class="settingsClasses.rowLabel">Динамические тени (Shadow Maps)</div>
              <div :class="settingsClasses.rowSub">Детализация солнечных теней в 3D-сцене</div>
            </div>
            <div :class="settingsClasses.segWrap">
              <button
                v-for="opt in shadowOptions"
                :key="opt.id"
                type="button"
                :class="settings.shadowQuality === opt.id ? settingsClasses.segActive : settingsClasses.segIdle"
                @click="updateSetting('shadowQuality', opt.id)"
              >
                {{ opt.label }}
              </button>
            </div>
          </div>

          <div
            :class="activeFieldKey === 'renderScale' ? settingsClasses.consoleRowActive : settingsClasses.consoleRow"
            @mouseenter="activeFieldKey = 'renderScale'"
          >
            <div>
              <div :class="settingsClasses.rowLabel">Масштаб разрешения (DPR)</div>
              <div :class="settingsClasses.rowSub">Чёткость WebGL-рендера на Retina и 4K-экранах</div>
            </div>
            <div :class="settingsClasses.sliderWrap">
              <input
                type="range"
                min="0.75"
                max="2.5"
                step="0.25"
                :value="settings.renderScale"
                :class="settingsClasses.slider"
                @input="updateSetting('renderScale', Number(($event.target as HTMLInputElement).value))"
              />
              <span :class="settingsClasses.sliderVal">{{ settings.renderScale.toFixed(2) }}×</span>
            </div>
          </div>

          <div
            :class="activeFieldKey === 'fov' ? settingsClasses.consoleRowActive : settingsClasses.consoleRow"
            @mouseenter="activeFieldKey = 'fov'"
          >
            <div>
              <div :class="settingsClasses.rowLabel">Угол обзора камеры (FOV)</div>
              <div :class="settingsClasses.rowSub">Поле зрения в режиме прогулки от 1-го лица</div>
            </div>
            <div :class="settingsClasses.sliderWrap">
              <input
                type="range"
                min="55"
                max="100"
                step="1"
                :value="settings.fov"
                :class="settingsClasses.slider"
                @input="updateSetting('fov', Number(($event.target as HTMLInputElement).value))"
              />
              <span :class="settingsClasses.sliderVal">{{ settings.fov }}°</span>
            </div>
          </div>

          <div
            :class="activeFieldKey === 'antialiasing' ? settingsClasses.consoleRowActive : settingsClasses.consoleRow"
            @mouseenter="activeFieldKey = 'antialiasing'"
          >
            <div>
              <div :class="settingsClasses.rowLabel">Сглаживание граней (MSAA)</div>
              <div :class="settingsClasses.rowSub">Убирает ступеньки на контурах архитектуры</div>
            </div>
            <button
              type="button"
              :class="settings.antialiasing ? settingsClasses.toggleTrackOn : settingsClasses.toggleTrackOff"
              @click="updateSetting('antialiasing', !settings.antialiasing)"
            >
              <span :class="settings.antialiasing ? settingsClasses.toggleThumbOn : settingsClasses.toggleThumbOff" />
            </button>
          </div>

          <div :class="settingsClasses.sectionHeader" class="pt-2">ПОГОДА И АТМОСФЕРНЫЕ ЭФФЕКТЫ</div>

          <div
            :class="activeFieldKey === 'effects' ? settingsClasses.consoleRowActive : settingsClasses.consoleRow"
            @mouseenter="activeFieldKey = 'effects'"
          >
            <div>
              <div :class="settingsClasses.rowLabel">Объёмный туман и дымка горизонта</div>
              <div :class="settingsClasses.rowSub">Мягкая глубина вокруг Дананга на 3D-карте и в 3D-сцене</div>
            </div>
            <button
              type="button"
              :class="effects.fog ? settingsClasses.toggleTrackOn : settingsClasses.toggleTrackOff"
              @click="setEffect('fog', !effects.fog)"
            >
              <span :class="effects.fog ? settingsClasses.toggleThumbOn : settingsClasses.toggleThumbOff" />
            </button>
          </div>

          <div
            :class="activeFieldKey === 'effects' ? settingsClasses.consoleRowActive : settingsClasses.consoleRow"
            @mouseenter="activeFieldKey = 'effects'"
          >
            <div>
              <div :class="settingsClasses.rowLabel">Зимний снег и частицы (Новогодняя тема)</div>
              <div :class="settingsClasses.rowSub">Праздничный снегопад в 3D-режиме и на фасаде</div>
            </div>
            <button
              type="button"
              :class="effects.snow ? settingsClasses.toggleTrackOn : settingsClasses.toggleTrackOff"
              @click="setEffect('snow', !effects.snow)"
            >
              <span :class="effects.snow ? settingsClasses.toggleThumbOn : settingsClasses.toggleThumbOff" />
            </button>
          </div>

          <div
            :class="activeFieldKey === 'effects' ? settingsClasses.consoleRowActive : settingsClasses.consoleRow"
            @mouseenter="activeFieldKey = 'effects'"
          >
            <div>
              <div :class="settingsClasses.rowLabel">Динамический небесный купол и звёзды</div>
              <div :class="settingsClasses.rowSub">Градиент неба и звёзды в зависимости от выбранной темы</div>
            </div>
            <button
              type="button"
              :class="effects.sky ? settingsClasses.toggleTrackOn : settingsClasses.toggleTrackOff"
              @click="setEffect('sky', !effects.sky)"
            >
              <span :class="effects.sky ? settingsClasses.toggleThumbOn : settingsClasses.toggleThumbOff" />
            </button>
          </div>
        </template>

        <!-- TAB 2: INTERFACE, THEME, LANGUAGE, CURRENCY -->
        <template v-else-if="activeTab === 'interface'">
          <div :class="settingsClasses.sectionHeader">ОФОРМЛЕНИЕ, ЯЗЫК И ВАЛЮТА</div>

          <div
            :class="activeFieldKey === 'theme' ? settingsClasses.consoleRowActive : settingsClasses.consoleRow"
            @mouseenter="activeFieldKey = 'theme'"
          >
            <div>
              <div :class="settingsClasses.rowLabel">Тема оформления портала</div>
              <div :class="settingsClasses.rowSub">Меняет палитру, фасад первого экрана, небо и туман</div>
            </div>
            <div :class="settingsClasses.segWrap">
              <button
                v-for="item in themes"
                :key="item.id"
                type="button"
                class="inline-flex items-center gap-1.5"
                :class="theme === item.id ? settingsClasses.segActive : settingsClasses.segIdle"
                @click="setTheme(item.id as AppThemeId)"
              >
                <span
                  class="size-2 rounded-full border border-white/30"
                  :style="{ backgroundColor: item.swatch[1] }"
                />
                <span>{{ item.label[lang] }}</span>
              </button>
            </div>
          </div>

          <div
            :class="activeFieldKey === 'language' ? settingsClasses.consoleRowActive : settingsClasses.consoleRow"
            @mouseenter="activeFieldKey = 'language'"
          >
            <div>
              <div :class="settingsClasses.rowLabel">Язык интерфейса и карты</div>
              <div :class="settingsClasses.rowSub">Полная локализация меню, карточек и названий районов</div>
            </div>
            <div :class="settingsClasses.segWrap">
              <button
                v-for="code in langOptions"
                :key="code"
                type="button"
                :class="lang === code ? settingsClasses.segActive : settingsClasses.segIdle"
                @click="setLanguage(code)"
              >
                {{ LANGUAGE_SHORT[code] }}
              </button>
            </div>
          </div>

          <div
            :class="activeFieldKey === 'currency' ? settingsClasses.consoleRowActive : settingsClasses.consoleRow"
            @mouseenter="activeFieldKey = 'currency'"
          >
            <div>
              <div :class="settingsClasses.rowLabel">Валюта отображения цен</div>
              <div :class="settingsClasses.rowSub">Конвертация аренды и депозитов в реальном времени</div>
            </div>
            <div :class="settingsClasses.segWrap">
              <button
                v-for="code in currencyOptions"
                :key="code"
                type="button"
                :class="currency === code ? settingsClasses.segActive : settingsClasses.segIdle"
                @click="setCurrency(code)"
              >
                {{ code }}
              </button>
            </div>
          </div>

          <div :class="settingsClasses.sectionHeader" class="pt-2">ПАРАМЕТРЫ HUD</div>

          <div
            :class="settingsClasses.consoleRow"
            @mouseenter="activeFieldKey = 'theme'"
          >
            <div>
              <div :class="settingsClasses.rowLabel">Показывать счётчик FPS и телеметрию</div>
              <div :class="settingsClasses.rowSub">Отображать частоту кадров в 3D-режиме</div>
            </div>
            <button
              type="button"
              :class="settings.showFpsHud ? settingsClasses.toggleTrackOn : settingsClasses.toggleTrackOff"
              @click="updateSetting('showFpsHud', !settings.showFpsHud)"
            >
              <span :class="settings.showFpsHud ? settingsClasses.toggleThumbOn : settingsClasses.toggleThumbOff" />
            </button>
          </div>

          <div
            :class="settingsClasses.consoleRow"
            @mouseenter="activeFieldKey = 'theme'"
          >
            <div>
              <div :class="settingsClasses.rowLabel">Уменьшить анимации интерфейса</div>
              <div :class="settingsClasses.rowSub">Отключает плавные переходы для максимальной отзывчивости</div>
            </div>
            <button
              type="button"
              :class="settings.reducedMotion ? settingsClasses.toggleTrackOn : settingsClasses.toggleTrackOff"
              @click="updateSetting('reducedMotion', !settings.reducedMotion)"
            >
              <span :class="settings.reducedMotion ? settingsClasses.toggleThumbOn : settingsClasses.toggleThumbOff" />
            </button>
          </div>
        </template>

        <!-- TAB 3: AUDIO & ATMOSPHERE -->
        <template v-else-if="activeTab === 'audio'">
          <div :class="settingsClasses.sectionHeader">ЗВУКОВОЙ ДВИЖОК И МУЗЫКА</div>

          <div
            :class="activeFieldKey === 'music' ? settingsClasses.consoleRowActive : settingsClasses.consoleRow"
            @mouseenter="activeFieldKey = 'music'"
          >
            <div>
              <div :class="settingsClasses.rowLabel">Фоновая вьетнамская музыка</div>
              <div :class="settingsClasses.rowSub">Традиционная мелодия Дананга (WebAudio Engine)</div>
            </div>
            <button
              type="button"
              :class="playing ? settingsClasses.toggleTrackOn : settingsClasses.toggleTrackOff"
              @click="toggleMusic"
            >
              <span :class="playing ? settingsClasses.toggleThumbOn : settingsClasses.toggleThumbOff" />
            </button>
          </div>

          <div
            :class="activeFieldKey === 'music' ? settingsClasses.consoleRowActive : settingsClasses.consoleRow"
            @mouseenter="activeFieldKey = 'music'"
          >
            <div>
              <div :class="settingsClasses.rowLabel">Громкость музыки</div>
              <div :class="settingsClasses.rowSub">Уровень громкости фонового саундтрека</div>
            </div>
            <div :class="settingsClasses.sliderWrap">
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                :value="volume"
                :class="settingsClasses.slider"
                @input="setVolume(Number(($event.target as HTMLInputElement).value))"
              />
              <span :class="settingsClasses.sliderVal">{{ Math.round(volume * 100) }}%</span>
            </div>
          </div>

          <div
            :class="activeFieldKey === 'sfx' ? settingsClasses.consoleRowActive : settingsClasses.consoleRow"
            @mouseenter="activeFieldKey = 'sfx'"
          >
            <div>
              <div :class="settingsClasses.rowLabel">Громкость звуков интерфейса (HUD SFX)</div>
              <div :class="settingsClasses.rowSub">Клики вкладок, фильтров и переключения камер</div>
            </div>
            <div :class="settingsClasses.sliderWrap">
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                :value="settings.sfxVolume"
                :class="settingsClasses.slider"
                @input="updateSetting('sfxVolume', Number(($event.target as HTMLInputElement).value))"
              />
              <span :class="settingsClasses.sliderVal">{{ Math.round(settings.sfxVolume * 100) }}%</span>
            </div>
          </div>

          <div
            :class="activeFieldKey === 'sfx' ? settingsClasses.consoleRowActive : settingsClasses.consoleRow"
            @mouseenter="activeFieldKey = 'sfx'"
          >
            <div>
              <div :class="settingsClasses.rowLabel">Атмосфера города и океана</div>
              <div :class="settingsClasses.rowSub">Фоновый шум прибоя Mỹ Khê и улицы в 3D-туре</div>
            </div>
            <div :class="settingsClasses.sliderWrap">
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                :value="settings.ambientVolume"
                :class="settingsClasses.slider"
                @input="updateSetting('ambientVolume', Number(($event.target as HTMLInputElement).value))"
              />
              <span :class="settingsClasses.sliderVal">{{ Math.round(settings.ambientVolume * 100) }}%</span>
            </div>
          </div>

          <div
            :class="activeFieldKey === 'sfx' ? settingsClasses.consoleRowActive : settingsClasses.consoleRow"
            @mouseenter="activeFieldKey = 'sfx'"
          >
            <div>
              <div :class="settingsClasses.rowLabel">Звук уведомлений чата и CRM</div>
              <div :class="settingsClasses.rowSub">Короткий сигнал при новом ответе от собственника</div>
            </div>
            <button
              type="button"
              :class="settings.chatNotificationsSound ? settingsClasses.toggleTrackOn : settingsClasses.toggleTrackOff"
              @click="updateSetting('chatNotificationsSound', !settings.chatNotificationsSound)"
            >
              <span :class="settings.chatNotificationsSound ? settingsClasses.toggleThumbOn : settingsClasses.toggleThumbOff" />
            </button>
          </div>
        </template>

        <!-- TAB 4: CONTROLS & KEYBINDINGS -->
        <template v-else-if="activeTab === 'controls'">
          <div :class="settingsClasses.sectionHeader">УПРАВЛЕНИЕ КАМЕРОЙ И ПРОГУЛКОЙ</div>

          <div
            :class="activeFieldKey === 'controls' ? settingsClasses.consoleRowActive : settingsClasses.consoleRow"
            @mouseenter="activeFieldKey = 'controls'"
          >
            <div>
              <div :class="settingsClasses.rowLabel">Чувствительность мыши / обзора</div>
              <div :class="settingsClasses.rowSub">Скорость поворота камеры в 3D-туре и вокруг здания</div>
            </div>
            <div :class="settingsClasses.sliderWrap">
              <input
                type="range"
                min="0.2"
                max="2.5"
                step="0.1"
                :value="settings.mouseSensitivity"
                :class="settingsClasses.slider"
                @input="updateSetting('mouseSensitivity', Number(($event.target as HTMLInputElement).value))"
              />
              <span :class="settingsClasses.sliderVal">{{ settings.mouseSensitivity.toFixed(1) }}×</span>
            </div>
          </div>

          <div
            :class="settingsClasses.consoleRow"
            @mouseenter="activeFieldKey = 'controls'"
          >
            <div>
              <div :class="settingsClasses.rowLabel">Скорость движения (WASD)</div>
              <div :class="settingsClasses.rowSub">Множитель скорости ходьбы в 3D и полёта над картой</div>
            </div>
            <div :class="settingsClasses.sliderWrap">
              <input
                type="range"
                min="0.5"
                max="2.5"
                step="0.1"
                :value="settings.moveSpeed"
                :class="settingsClasses.slider"
                @input="updateSetting('moveSpeed', Number(($event.target as HTMLInputElement).value))"
              />
              <span :class="settingsClasses.sliderVal">{{ settings.moveSpeed.toFixed(1) }}×</span>
            </div>
          </div>

          <div
            :class="settingsClasses.consoleRow"
            @mouseenter="activeFieldKey = 'controls'"
          >
            <div>
              <div :class="settingsClasses.rowLabel">Инверсия оси Y (вертикальный обзор)</div>
              <div :class="settingsClasses.rowSub">Инвертирует наклон камеры вверх/вниз в FPS-режиме</div>
            </div>
            <button
              type="button"
              :class="settings.invertY ? settingsClasses.toggleTrackOn : settingsClasses.toggleTrackOff"
              @click="updateSetting('invertY', !settings.invertY)"
            >
              <span :class="settings.invertY ? settingsClasses.toggleThumbOn : settingsClasses.toggleThumbOff" />
            </button>
          </div>

          <div
            :class="settingsClasses.consoleRow"
            @mouseenter="activeFieldKey = 'controls'"
          >
            <div>
              <div :class="settingsClasses.rowLabel">Плавная инерция камеры (Damping)</div>
              <div :class="settingsClasses.rowSub">Кинематографическое замедление при вращении 3D-дома</div>
            </div>
            <button
              type="button"
              :class="settings.cameraDamping ? settingsClasses.toggleTrackOn : settingsClasses.toggleTrackOff"
              @click="updateSetting('cameraDamping', !settings.cameraDamping)"
            >
              <span :class="settings.cameraDamping ? settingsClasses.toggleThumbOn : settingsClasses.toggleThumbOff" />
            </button>
          </div>

          <div :class="settingsClasses.sectionHeader" class="pt-2">ГОРЯЧИЕ КЛАВИШИ</div>
          <div class="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <div :class="settingsClasses.consoleRow" class="!py-2.5">
              <span class="text-xs text-slate-300">Движение / полёт по карте</span>
              <span :class="settingsClasses.keycap">W A S D</span>
            </div>
            <div :class="settingsClasses.consoleRow" class="!py-2.5">
              <span class="text-xs text-slate-300">Ускорение камеры</span>
              <span :class="settingsClasses.keycap">SHIFT</span>
            </div>
            <div :class="settingsClasses.consoleRow" class="!py-2.5">
              <span class="text-xs text-slate-300">Поворот карты / Вкладки HUD</span>
              <span :class="settingsClasses.keycap">Q / E</span>
            </div>
            <div :class="settingsClasses.consoleRow" class="!py-2.5">
              <span class="text-xs text-slate-300">Наклон 3D-карты (Pitch)</span>
              <span :class="settingsClasses.keycap">R / F</span>
            </div>
            <div :class="settingsClasses.consoleRow" class="!py-2.5">
              <span class="text-xs text-slate-300">Быстрый поиск по порталу</span>
              <span :class="settingsClasses.keycap">CTRL + K</span>
            </div>
            <div :class="settingsClasses.consoleRow" class="!py-2.5">
              <span class="text-xs text-slate-300">Пауза / Настройки / Выход</span>
              <span :class="settingsClasses.keycap">ESC</span>
            </div>
          </div>
        </template>

        <!-- TAB 5: MAP & 12 BIOMES -->
        <template v-else>
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div :class="settingsClasses.sectionHeader">НАСТРОЙКИ 3D-КАРТЫ И 12 БИОМОВ</div>
            <div class="flex items-center gap-1.5">
              <button type="button" :class="settingsClasses.btnDark" class="!h-8" @click="setAllBiomes(true)">
                Включить все
              </button>
              <button type="button" :class="settingsClasses.btnDark" class="!h-8" @click="setAllBiomes(false)">
                Скрыть все
              </button>
            </div>
          </div>

          <div :class="settingsClasses.consoleRow" @mouseenter="activeFieldKey = 'map'">
            <div>
              <div :class="settingsClasses.rowLabel">3D-экструзия зданий по умолчанию</div>
              <div :class="settingsClasses.rowSub">Объёмная застройка Дананга сразу при открытии карты</div>
            </div>
            <button
              type="button"
              :class="settings.mapDefault3D ? settingsClasses.toggleTrackOn : settingsClasses.toggleTrackOff"
              @click="updateSetting('mapDefault3D', !settings.mapDefault3D)"
            >
              <span :class="settings.mapDefault3D ? settingsClasses.toggleThumbOn : settingsClasses.toggleThumbOff" />
            </button>
          </div>

          <div :class="settingsClasses.consoleRow" @mouseenter="activeFieldKey = 'map'">
            <div>
              <div :class="settingsClasses.rowLabel">Бесконечная метрическая сетка</div>
              <div :class="settingsClasses.rowSub">Тактическая шкала расстояний (10 км → 5 м) поверх карты</div>
            </div>
            <button
              type="button"
              :class="settings.mapDefaultGrid ? settingsClasses.toggleTrackOn : settingsClasses.toggleTrackOff"
              @click="updateSetting('mapDefaultGrid', !settings.mapDefaultGrid)"
            >
              <span :class="settings.mapDefaultGrid ? settingsClasses.toggleThumbOn : settingsClasses.toggleThumbOff" />
            </button>
          </div>

          <div :class="settingsClasses.sectionHeader" class="pt-2">12 GTA-БИОМОВ КАРТЫ ДАНАНГА</div>
          <div :class="settingsClasses.biomeGrid">
            <button
              v-for="b in BIOME_LABELS"
              :key="b.key"
              type="button"
              :class="mapBiomes[b.key] ? settingsClasses.biomeCardOn : settingsClasses.biomeCardOff"
              @click="toggleBiome(b.key)"
              @mouseenter="activeFieldKey = 'map'"
            >
              <span class="inline-flex items-center gap-2 truncate">
                <span class="size-2.5 shrink-0 rounded-[2px] border border-white/30" :style="{ backgroundColor: b.swatch }" />
                <span class="truncate">{{ b.title }}</span>
              </span>
              <span class="font-mono text-[10px] font-bold">
                {{ mapBiomes[b.key] ? 'ON' : 'OFF' }}
              </span>
            </button>
          </div>
        </template>
      </div>

      <!-- RIGHT LIVE INSPECTOR COLUMN -->
      <aside :class="settingsClasses.rightPane">
        <div :class="settingsClasses.inspectorCard">
          <div class="flex items-center justify-between gap-2">
            <span class="text-[11px] font-bold tracking-wider text-[#00A8E8] uppercase">Инспектор</span>
            <span :class="settingsClasses.inspectorTag">{{ inspectorInfo.tag }}</span>
          </div>
          <h2 class="mt-2 font-serif text-base font-bold text-white">{{ inspectorInfo.title }}</h2>
          <div class="text-[11px] font-medium text-slate-400">Game Settings Console</div>
          <p class="mt-2.5 text-xs leading-relaxed text-slate-300">
            {{ inspectorInfo.desc }}
          </p>
        </div>

        <!-- Hardware & Graphics Preset Profile Card -->
        <div :class="settingsClasses.inspectorCard">
          <div class="flex items-center justify-between">
            <span class="text-xs font-bold text-[#00A8E8]">Профиль графики</span>
            <span class="font-mono text-[11px] font-bold text-emerald-400">{{ currentPresetMeta.targetFpsLabel }}</span>
          </div>
          <p class="mt-2 text-xs leading-relaxed text-slate-300">
            {{ currentPresetMeta.requirements[lang].summary }}
          </p>
          <div class="mt-3 space-y-1.5 border-t border-[#16273B] pt-2.5 text-xs">
            <div class="flex justify-between gap-2">
              <span class="text-slate-400">GPU / ОЗУ</span>
              <span class="truncate text-right font-mono text-[11px] text-white">
                {{ currentPresetMeta.requirements[lang].ram }}
              </span>
            </div>
            <div class="flex justify-between gap-2">
              <span class="text-slate-400">Shadow Map</span>
              <span class="font-mono text-sky-300">{{ settings.shadowQuality === 'off' ? 'OFF' : settings.shadowQuality + 'px' }}</span>
            </div>
            <div class="flex justify-between gap-2">
              <span class="text-slate-400">Анизотропия</span>
              <span class="font-mono text-white">{{ currentPresetMeta.anisotropyCap }}×</span>
            </div>
            <div class="flex justify-between gap-2">
              <span class="text-slate-400">Ядер CPU</span>
              <span class="font-mono text-white">{{ deviceProfile.cores }}</span>
            </div>
          </div>
        </div>

        <!-- Quick Active Summary -->
        <div :class="settingsClasses.inspectorCard">
          <div class="flex items-center gap-2 text-xs font-bold text-[#00A8E8]">
            <Sliders class="size-3.5" />
            <span>Активные параметры</span>
          </div>
          <div class="mt-2.5 space-y-1.5 text-xs text-slate-300">
            <div class="flex justify-between">
              <span class="text-slate-400">Тема</span>
              <span class="font-semibold text-white">{{ theme }}</span>
            </div>
            <div class="flex justify-between">
              <span class="text-slate-400">Язык / Валюта</span>
              <span class="font-mono text-white">{{ LANGUAGE_SHORT[lang] }} / {{ currency }}</span>
            </div>
            <div class="flex justify-between">
              <span class="text-slate-400">Музыка</span>
              <span class="font-mono" :class="playing ? 'text-emerald-400' : 'text-slate-500'">
                {{ playing ? `${Math.round(volume * 100)}%` : 'OFF' }}
              </span>
            </div>
            <div class="flex justify-between">
              <span class="text-slate-400">Биомы карты</span>
              <span class="font-mono text-sky-300">{{ activeBiomesCount }} / 12</span>
            </div>
          </div>
        </div>
      </aside>
    </div>

    <!-- Bottom Console Keybindings Bar -->
    <footer :class="settingsClasses.footerBar">
      <div class="flex flex-wrap items-center gap-4">
        <span class="inline-flex items-center gap-1.5">
          <span :class="settingsClasses.keycap">Q / E</span>
          <span>Разделы</span>
        </span>
        <span class="inline-flex items-center gap-1.5">
          <span :class="settingsClasses.keycap">ESC</span>
          <span>{{ props.returnLabel }}</span>
        </span>
      </div>
      <span class="inline-flex items-center gap-1.5 font-semibold text-sky-300">
        <Globe class="size-3.5" />
        <span>Все изменения сохраняются автоматически</span>
      </span>
    </footer>
  </section>
</template>
