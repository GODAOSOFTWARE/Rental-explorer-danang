<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue';
import {
  Building2,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Compass,
  Droplets,
  Eye,
  Heart,
  Home,
  KeyRound,
  LayoutGrid,
  MapPin,
  Maximize2,
  Ruler,
  ShieldCheck,
  Sparkles,
  Wifi,
  X,
  Zap,
} from 'lucide-vue-next';
import { useAppI18n } from '@frontend/i18n';
import { useThemeStore } from '@frontend/base/themeStore';
import { getThemeExteriorImage } from '@frontend/lib/media';
import { useResidenceStore } from '@frontend/stores/useResidenceStore';
import { useCurrencyStore, type CurrencyCode } from '@frontend/stores/useCurrencyStore';
import { useAccountStore } from '@frontend/stores/useAccountStore';
import TopBar, { type AppRouteId, type CatalogFilterPayload } from '@frontend/modules/layout/TopBar.vue';
import HomeTrustShowcase from '@frontend/modules/home/HomeTrustShowcase.vue';
import HomeLandingSections from '@frontend/modules/home/HomeLandingSections.vue';
import { homePortalClasses } from '@frontend/modules/home/homePortalClasses';
import type { ApartmentRecord, RoomCategory } from '@frontend/entities/apartment';
import type { OmniSearchItem } from '@frontend/modules/search/omniSearchIndex';

type CatalogCategoryTabId = 'all' | RoomCategory;

const props = withDefaults(
  defineProps<{
    searchQuery?: string;
    catalogFilter?: CatalogFilterPayload | null;
  }>(),
  {
    searchQuery: '',
    catalogFilter: null,
  },
);

const emit = defineEmits<{
  (e: 'navigate', route: AppRouteId): void;
  (e: 'openMap'): void;
  (e: 'openBuilding'): void;
  (e: 'openCheckIn'): void;
  (e: 'openSupportChat'): void;
  (e: 'selectApartment', id: string): void;
  (e: 'openFpsTour', id?: string): void;
  (e: 'update:searchQuery', value: string): void;
  (e: 'applyFilter', payload: CatalogFilterPayload | null): void;
  (e: 'selectSearchResult', item: OmniSearchItem): void;
}>();

const { t, lang } = useAppI18n();
const { theme } = useThemeStore();
const { building, apartments, availableCount } = useResidenceStore();
const { currency, rates, setCurrency, formatUsd } = useCurrencyStore();
const { isFavorite, toggleFavorite } = useAccountStore();

const pageEl = ref<HTMLElement | null>(null);
const heroEl = ref<HTMLElement | null>(null);
const stickySentinelEl = ref<HTMLElement | null>(null);
const catalogEl = ref<HTMLElement | null>(null);
const isDocked = ref(false);
const currencies: CurrencyCode[] = ['RUB', 'VND', 'USD', 'EUR'];

// Modern category tabs, available-only toggle & area gradation (от ___ до ___ кв.м)
const activeCategory = ref<CatalogCategoryTabId>('all');
const onlyAvailable = ref(false);
const minAreaSqm = ref<string>('');
const maxAreaSqm = ref<string>('');
const expandedTotalAptId = ref<string | null>(null);

const heroBgImage = computed(() => getThemeExteriorImage(theme.value));

const walk3dLabel = computed(() => {
  if (lang.value === 'en') return '3D District Tour';
  if (lang.value === 'vi') return 'Tour khu phố 3D';
  return 'Тур по району 3D';
});

const categoryTabs = computed<Array<{ id: CatalogCategoryTabId; label: string; count: number }>>(() => {
  const list = apartments.value;
  const labels =
    lang.value === 'en'
      ? {
          all: 'All',
          studio: 'Studio',
          '1br': '1 BR · Loft',
          '2br': '2 BR',
          penthouse: 'Villa / Penthouse',
        }
      : lang.value === 'vi'
        ? {
            all: 'Tất cả',
            studio: 'Studio',
            '1br': '1 PN',
            '2br': '2 PN',
            penthouse: 'Villa / Penthouse',
          }
        : {
            all: 'Все',
            studio: 'Студии',
            '1br': '1 BR · Лофт',
            '2br': '2 BR',
            penthouse: 'Вилла / Пентхаус',
          };

  return [
    { id: 'all', label: labels.all, count: list.length },
    { id: 'studio', label: labels.studio, count: list.filter((a) => a.category === 'studio').length },
    { id: '1br', label: labels['1br'], count: list.filter((a) => a.category === '1br').length },
    { id: '2br', label: labels['2br'], count: list.filter((a) => a.category === '2br').length },
    { id: 'penthouse', label: labels.penthouse, count: list.filter((a) => a.category === 'penthouse').length },
  ];
});

const hasAreaRange = computed(() => minAreaSqm.value.trim() !== '' || maxAreaSqm.value.trim() !== '');

function clearAreaRange(): void {
  minAreaSqm.value = '';
  maxAreaSqm.value = '';
}

function resetAllCatalogFilters(): void {
  activeCategory.value = 'all';
  onlyAvailable.value = false;
  minAreaSqm.value = '';
  maxAreaSqm.value = '';
  emit('update:searchQuery', '');
  emit('applyFilter', null);
}

function scrollToCatalog(): void {
  catalogEl.value?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function handleFilterAvailableOnly(): void {
  onlyAvailable.value = true;
  scrollToCatalog();
}

function categoryRuLabel(cat: RoomCategory): string {
  if (cat === 'studio') return 'Студия';
  if (cat === '1br') return '1 спальня';
  if (cat === '2br') return '2 спальни';
  return 'Пентхаус';
}

function formatFullVnd(usd: number): string {
  const vnd = Math.round((usd * rates.VND) / 10_000) * 10_000;
  return `${vnd.toLocaleString('de-DE')} ₫`;
}

// Lê Am Residence (178/198 Lê Ấm, Hòa Xuân) baseline infrastructure telemetry for real filter matching
const RESIDENCE_INFRA = {
  districtId: 'hoa-xuan',
  seaKm: 2.8,
  atmMeters: 350,
  shopMeters: 420,
  avgCheckTier: 'mid' as const,
  availableTags: ['beach', 'atm', 'supermarket', 'cafe', 'pharmacy', 'gym', 'airport'],
};

let stickyObserver: IntersectionObserver | null = null;

function syncDockedFallback(): void {
  const scrollTop = pageEl.value?.scrollTop ?? 0;
  const heroHeight = heroEl.value?.offsetHeight ?? 620;
  isDocked.value = scrollTop >= Math.max(0, heroHeight - 72);
}

onMounted(() => {
  if (typeof IntersectionObserver !== 'undefined' && pageEl.value && stickySentinelEl.value) {
    stickyObserver = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        const rootTop = entry.rootBounds?.top ?? 0;
        isDocked.value = !entry.isIntersecting && entry.boundingClientRect.top <= rootTop + 2;
      },
      {
        root: pageEl.value,
        threshold: 0,
      },
    );
    stickyObserver.observe(stickySentinelEl.value);
  }
});

onUnmounted(() => {
  stickyObserver?.disconnect();
  stickyObserver = null;
});

const filteredApartments = computed(() => {
  let list = apartments.value;

  if (onlyAvailable.value) {
    list = list.filter((a) => a.status === 'available');
  }

  if (activeCategory.value !== 'all') {
    list = list.filter((a) => a.category === activeCategory.value);
  }

  const parsedMin = Number(minAreaSqm.value);
  const parsedMax = Number(maxAreaSqm.value);
  if (minAreaSqm.value.trim() !== '' && Number.isFinite(parsedMin) && parsedMin > 0) {
    list = list.filter((a) => a.areaSqm >= parsedMin);
  }
  if (maxAreaSqm.value.trim() !== '' && Number.isFinite(parsedMax) && parsedMax > 0) {
    list = list.filter((a) => a.areaSqm <= parsedMax);
  }

  const filter = props.catalogFilter;
  if (filter) {
    list = list.filter((a) => a.rooms >= filter.rooms && a.maxGuests >= filter.guests);

    if (filter.district && filter.district !== 'all' && filter.district !== RESIDENCE_INFRA.districtId && filter.district !== 'cam-le') {
      list = [];
    }
    if (filter.maxSeaKm !== null && filter.maxSeaKm !== undefined && RESIDENCE_INFRA.seaKm > filter.maxSeaKm) {
      list = [];
    }
    if (filter.maxAtmMeters !== null && filter.maxAtmMeters !== undefined && RESIDENCE_INFRA.atmMeters > filter.maxAtmMeters) {
      list = [];
    }
    if (filter.maxShopMeters !== null && filter.maxShopMeters !== undefined && RESIDENCE_INFRA.shopMeters > filter.maxShopMeters) {
      list = [];
    }
    if (filter.avgCheckTier && filter.avgCheckTier !== 'any') {
      if (filter.avgCheckTier === 'budget') {
        list = list.filter((a) => a.priceMonthlyUsd <= 650);
      } else if (filter.avgCheckTier === 'premium') {
        list = list.filter((a) => a.priceMonthlyUsd >= 900);
      }
    }
    if (filter.infraTags && filter.infraTags.length > 0) {
      const supported = filter.infraTags.every((tag) => RESIDENCE_INFRA.availableTags.includes(tag));
      if (!supported) list = [];
    }
  }

  const q = props.searchQuery.trim().toLowerCase();
  if (!q) return list;
  return list.filter(
    (a) =>
      a.title.toLowerCase().includes(q) ||
      a.code.toLowerCase().includes(q) ||
      a.category.toLowerCase().includes(q) ||
      a.viewLabel.toLowerCase().includes(q) ||
      building.name.toLowerCase().includes(q) ||
      building.district.toLowerCase().includes(q),
  );
});

const filterNights = computed(() => {
  const filter = props.catalogFilter;
  if (!filter?.checkIn || !filter?.checkOut) return 0;
  const diff = Math.round(
    (new Date(filter.checkOut).getTime() - new Date(filter.checkIn).getTime()) / 86_400_000,
  );
  return Math.max(1, Number.isFinite(diff) ? diff : 1);
});

const activeInfraBadges = computed(() => {
  const badges: string[] = [];
  const f = props.catalogFilter;
  if (f) {
    if (f.district && f.district !== 'all') badges.push(`Район: ${f.district}`);
    if (f.maxSeaKm !== null && f.maxSeaKm !== undefined) badges.push(`До моря ≤ ${f.maxSeaKm} км`);
    if (f.maxAtmMeters !== null && f.maxAtmMeters !== undefined) badges.push(`ATM ≤ ${f.maxAtmMeters} м`);
    if (f.maxShopMeters !== null && f.maxShopMeters !== undefined) badges.push(`Магазины ≤ ${f.maxShopMeters} м`);
    if (f.avgCheckTier && f.avgCheckTier !== 'any') badges.push(`Чек: ${f.avgCheckTier}`);
    if (f.infraTags && f.infraTags.length > 0) badges.push(`Инфраструктура: ${f.infraTags.length}`);
  }
  if (onlyAvailable.value) badges.push('Только свободные');
  if (activeCategory.value !== 'all') {
    const tab = categoryTabs.value.find((x) => x.id === activeCategory.value);
    if (tab) badges.push(tab.label);
  }
  if (hasAreaRange.value) {
    badges.push(`Площадь: ${minAreaSqm.value || '0'}–${maxAreaSqm.value || '∞'} м²`);
  }
  if (props.searchQuery.trim()) {
    badges.push(`Поиск: «${props.searchQuery.trim()}»`);
  }
  return badges;
});

function statusClass(apt: ApartmentRecord): string {
  if (apt.status === 'available') return homePortalClasses.statusAvail;
  if (apt.status === 'reserved') return homePortalClasses.statusReserved;
  return homePortalClasses.statusOccupied;
}

function handleSearchSubmit(payload: CatalogFilterPayload): void {
  emit('applyFilter', payload);
  scrollToCatalog();
}
</script>

<template>
  <main ref="pageEl" :class="homePortalClasses.page" @scroll.passive="syncDockedFallback">
    <!-- First Screen (Full-Bleed Architectural Hero anchored close to the floating bottom HAVILAND bar) -->
    <section ref="heroEl" :class="homePortalClasses.heroViewport">
      <img :src="heroBgImage" :alt="building.name" :class="homePortalClasses.heroBgImg" />
      <div :class="homePortalClasses.heroScrim" aria-hidden="true" />

      <div :class="homePortalClasses.heroGrid">
        <div :class="homePortalClasses.heroCopyCol">
          <div :class="homePortalClasses.heroEyebrow">
            {{ t('home.badge') }}
          </div>
          <h1 :class="homePortalClasses.heroTitle">
            {{ t('home.heroTitle') }}
          </h1>
          <p :class="homePortalClasses.heroDesc">
            {{ t('home.heroDesc') }}
          </p>

          <div :class="homePortalClasses.heroActions">
            <button type="button" :class="homePortalClasses.heroActionDarkBtn" @click="emit('openMap')">
              <MapPin class="size-4 text-emerald-400" />
              <span>{{ t('home.ctaMap') }}</span>
            </button>
            <button type="button" :class="homePortalClasses.heroActionDarkBtn" @click="emit('openFpsTour')">
              <Compass class="size-4 text-emerald-400" />
              <span>{{ walk3dLabel }}</span>
            </button>
            <button type="button" :class="homePortalClasses.heroActionDarkBtn" @click="emit('openBuilding')">
              <Building2 class="size-4 text-sky-300" />
              <span>{{ t('home.ctaBuilding') }}</span>
            </button>
            <button type="button" :class="homePortalClasses.heroActionAccentBtn" @click="emit('openCheckIn')">
              <KeyRound class="size-4" />
              <span>{{ t('home.ctaCheckIn') }}</span>
            </button>
          </div>
        </div>
      </div>
    </section>

    <!-- Exact 1px sentinel aligned with TopBar's top edge (-72px) for jitter-free sticky detection -->
    <div
      ref="stickySentinelEl"
      class="pointer-events-none relative -top-[72px] -mb-px h-px w-full"
      aria-hidden="true"
    />

    <!-- Wide Search Zone floating over bottom of the 1st screen -> natively sticks to top:0 with zero layout shift -->
    <TopBar
      active-route="home"
      :docked="isDocked"
      :over-hero="true"
      :search-query="searchQuery"
      @update:search-query="(val) => emit('update:searchQuery', val)"
      @search="handleSearchSubmit"
      @navigate="(next) => emit('navigate', next)"
      @open-check-in="emit('openCheckIn')"
      @open-fps-tour="emit('openFpsTour')"
      @open-support-chat="emit('openSupportChat')"
      @select-result="(item) => emit('selectSearchResult', item)"
    />

    <!-- Full Restored Editorial Home Content -->
    <div :class="homePortalClasses.container">
      <!-- 1. Direct Rental Formats + KPI Stats + 4 Interactive Scenes + 6 Trust Pillars + Comparison -->
      <HomeTrustShowcase
        :total-units="apartments.length"
        :available-units="availableCount"
        @scroll-to-catalog="scrollToCatalog"
        @open-check-in="emit('openCheckIn')"
        @open-support-chat="emit('openSupportChat')"
      />

      <!-- 2. Apartments Catalog (Бронирование / Đặt phòng) -->
      <section ref="catalogEl" class="flex flex-col gap-5 scroll-mt-24">
        <div :class="homePortalClasses.sectionHeader">
          <div :class="homePortalClasses.sectionTitleRow">
            <div>
              <div class="text-[11px] font-bold uppercase tracking-[0.18em] text-[var(--t-accent)]">
                Бронирование (Đặt phòng)
              </div>
              <h2 :class="homePortalClasses.sectionTitle" class="mt-1 font-serif sm:text-3xl">
                {{ t('home.availableTitle') }}
              </h2>
              <p :class="homePortalClasses.sectionSub">{{ t('home.availableSubtitle') }}</p>
            </div>

            <span class="rounded-xl border border-[var(--t-border)] bg-[var(--t-elevated)] px-3 py-1.5 font-mono text-[11px] font-semibold text-[var(--t-muted)]">
              1$ = {{ rates.RUB }}₽ / {{ rates.VND.toLocaleString('en-US') }}₫
            </span>
          </div>

          <!-- Unified Single-Row Modern Tabs (Categories + Только свободные + Area от ___ до ___ м² + Currency) -->
          <div :class="homePortalClasses.catalogToolbar">
            <div :class="homePortalClasses.categoryTabsRow" role="tablist" aria-label="Категории жилья">
              <button
                v-for="tab in categoryTabs"
                :key="tab.id"
                type="button"
                role="tab"
                :aria-selected="activeCategory === tab.id"
                :class="activeCategory === tab.id ? homePortalClasses.categoryTabActive : homePortalClasses.categoryTabIdle"
                @click="activeCategory = tab.id"
              >
                <LayoutGrid v-if="tab.id === 'all'" class="size-3.5" />
                <Sparkles v-else-if="tab.id === 'penthouse'" class="size-3.5" />
                <Home v-else class="size-3.5" />
                <span>{{ tab.label }}</span>
                <span :class="activeCategory === tab.id ? homePortalClasses.categoryCountActive : homePortalClasses.categoryCountIdle">
                  {{ tab.count }}
                </span>
              </button>

              <button
                type="button"
                class="inline-flex h-9 items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition"
                :class="
                  onlyAvailable
                    ? 'border-emerald-400 bg-emerald-500/15 text-emerald-400'
                    : 'border-[var(--t-border)] bg-[var(--t-elevated)]/60 text-[var(--t-muted)] hover:text-[var(--t-ink)]'
                "
                @click="onlyAvailable = !onlyAvailable"
              >
                <CheckCircle2 class="size-3.5" />
                <span>Только свободные</span>
              </button>
            </div>

            <div :class="homePortalClasses.toolbarRightGroup">
              <!-- Area Gradation: от ___ до ___ м² -->
              <div :class="homePortalClasses.areaRangeWrap">
                <Ruler class="size-3.5 text-[var(--t-accent)]" />
                <span :class="homePortalClasses.areaRangeLabel">от</span>
                <input
                  v-model="minAreaSqm"
                  type="number"
                  min="15"
                  max="300"
                  placeholder="35"
                  aria-label="Минимальная площадь, м²"
                  :class="homePortalClasses.areaRangeInput"
                />
                <span :class="homePortalClasses.areaRangeLabel">до</span>
                <input
                  v-model="maxAreaSqm"
                  type="number"
                  min="15"
                  max="300"
                  placeholder="145"
                  aria-label="Максимальная площадь, м²"
                  :class="homePortalClasses.areaRangeInput"
                />
                <span :class="homePortalClasses.areaRangeLabel">м²</span>
                <button
                  v-if="hasAreaRange"
                  type="button"
                  title="Сбросить площадь"
                  :class="homePortalClasses.areaRangeClear"
                  @click="clearAreaRange"
                >
                  <X class="size-3.5" />
                </button>
              </div>

              <!-- Currency Switcher on the same row -->
              <div :class="homePortalClasses.currencyRow">
                <button
                  v-for="code in currencies"
                  :key="code"
                  type="button"
                  :class="currency === code ? homePortalClasses.currencyActive : homePortalClasses.currencyIdle"
                  @click="setCurrency(code)"
                >
                  {{ code }}
                </button>
              </div>
            </div>
          </div>
        </div>

        <div
          v-if="catalogFilter || activeInfraBadges.length > 0"
          class="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--t-accent)]/35 bg-[var(--t-surface)] px-4 py-3 text-xs"
        >
          <div class="flex flex-wrap items-center gap-2 text-[var(--t-ink)]">
            <span class="font-bold text-[var(--t-accent)]">Фильтр активен:</span>
            <template v-if="catalogFilter">
              <span>{{ catalogFilter.checkIn }} → {{ catalogFilter.checkOut }} ({{ filterNights }} ноч.)</span>
              <span>·</span>
              <span>от {{ catalogFilter.rooms }} комн., до {{ catalogFilter.guests }} гост.</span>
            </template>
            <span
              v-for="badge in activeInfraBadges"
              :key="badge"
              class="rounded-lg border border-[var(--t-border)] bg-[var(--t-elevated)] px-2 py-0.5 text-[11px] font-medium"
            >
              {{ badge }}
            </span>
            <span>·</span>
            <span class="font-semibold">найдено: {{ filteredApartments.length }}</span>
          </div>
          <button
            type="button"
            class="rounded-lg border border-[var(--t-border)] px-3 py-1 font-semibold text-[var(--t-muted)] transition hover:border-[var(--t-accent)] hover:text-[var(--t-ink)]"
            @click="resetAllCatalogFilters"
          >
            Сбросить все
          </button>
        </div>

        <div
          v-if="filteredApartments.length === 0"
          class="rounded-2xl border border-dashed border-[var(--t-border)] p-8 text-center text-sm text-[var(--t-muted)]"
        >
          По выбранным параметрам нет подходящих апартаментов. Попробуйте расширить площадь, категорию или параметры инфраструктуры.
        </div>

        <div v-else :class="homePortalClasses.aptGrid">
          <article v-for="apt in filteredApartments" :key="apt.id" :class="homePortalClasses.aptCard">
            <div :class="homePortalClasses.aptMediaWrap">
              <img :src="apt.photos[0]" :alt="apt.title" :class="homePortalClasses.aptImg" />
              <div :class="homePortalClasses.aptBadgeRow">
                <div class="flex items-center gap-1.5">
                  <span class="rounded-lg bg-black/70 px-2.5 py-1 font-mono text-[11px] font-bold text-white backdrop-blur">
                    Кв. {{ apt.code }}
                  </span>
                  <span :class="statusClass(apt)">
                    {{ t(`apt.status.${apt.status}`) }}
                  </span>
                </div>
                <button
                  type="button"
                  :class="homePortalClasses.favBtn"
                  @click.stop="toggleFavorite(apt.id)"
                >
                  <Heart
                    class="size-4"
                    :class="isFavorite(apt.id) ? 'fill-rose-500 text-rose-500' : 'text-white'"
                  />
                </button>
              </div>
            </div>

            <div :class="homePortalClasses.aptBody">
              <div :class="homePortalClasses.aptTop">
                <div>
                  <div :class="homePortalClasses.aptCode">
                    Кв. {{ apt.code }} · {{ apt.floor }} эт. · {{ apt.areaSqm }} м² · {{ categoryRuLabel(apt.category) }}
                  </div>
                  <h3 :class="homePortalClasses.aptTitle" class="mt-0.5">{{ apt.title }}</h3>
                  <div class="mt-0.5 text-xs text-[var(--t-muted)]">{{ apt.viewLabel }}</div>
                </div>
              </div>

              <!-- Transparent Utilities & Verification Strip -->
              <div class="flex flex-wrap gap-1.5 text-[10.5px] font-medium text-[var(--t-muted)]">
                <span class="inline-flex items-center gap-1 rounded-md border border-[var(--t-border)] bg-[var(--t-elevated)] px-2 py-0.5">
                  <Zap class="size-3 text-amber-400" />
                  3 800₫ / кВт·ч
                </span>
                <span class="inline-flex items-center gap-1 rounded-md border border-[var(--t-border)] bg-[var(--t-elevated)] px-2 py-0.5">
                  <Droplets class="size-3 text-sky-400" />
                  Вода 100k₫
                </span>
                <span class="inline-flex items-center gap-1 rounded-md border border-[var(--t-border)] bg-[var(--t-elevated)] px-2 py-0.5">
                  <Wifi class="size-3 text-emerald-400" />
                  Wi-Fi 250 Mbps
                </span>
                <span class="inline-flex items-center gap-1 rounded-md border border-[var(--t-border)] bg-[var(--t-elevated)] px-2 py-0.5">
                  <ShieldCheck class="size-3 text-[var(--t-accent)]" />
                  Тихий квартал · 2026
                </span>
                <span class="inline-flex items-center rounded-md border border-[var(--t-border)] bg-[var(--t-elevated)] px-2 py-0.5">
                  Депозит 1 мес.
                </span>
              </div>

              <!-- Transparent Move-in Breakdown Accordion -->
              <div class="rounded-xl border border-[var(--t-border)] bg-[var(--t-elevated)]/60 px-3 py-2">
                <button
                  type="button"
                  class="flex w-full items-center justify-between gap-2 text-[11px] font-semibold text-[var(--t-accent)]"
                  @click="expandedTotalAptId = expandedTotalAptId === apt.id ? null : apt.id"
                >
                  <span>Итого при заезде (без сюрпризов)</span>
                  <ChevronUp v-if="expandedTotalAptId === apt.id" class="size-3.5" />
                  <ChevronDown v-else class="size-3.5" />
                </button>
                <div v-if="expandedTotalAptId === apt.id" class="mt-2 space-y-1 border-t border-[var(--t-border)] pt-2 text-[11px] text-[var(--t-muted)]">
                  <div class="flex justify-between">
                    <span>1-й месяц аренды</span>
                    <span class="font-mono font-semibold text-[var(--t-ink)]">{{ formatUsd(apt.priceMonthlyUsd) }}</span>
                  </div>
                  <div class="flex justify-between">
                    <span>Возвратный депозит (1 мес.)</span>
                    <span class="font-mono font-semibold text-[var(--t-ink)]">{{ formatUsd(apt.depositUsd) }}</span>
                  </div>
                  <div class="flex justify-between">
                    <span>Комиссия агентства</span>
                    <span class="font-mono font-bold text-emerald-400">0%</span>
                  </div>
                  <div class="flex justify-between border-t border-[var(--t-border)] pt-1 font-bold text-[var(--t-ink)]">
                    <span>Итого к оплате</span>
                    <span class="font-mono text-[var(--t-accent)]">{{ formatUsd(apt.priceMonthlyUsd + apt.depositUsd) }}</span>
                  </div>
                </div>
              </div>

              <div :class="homePortalClasses.aptPriceRow">
                <div>
                  <div>
                    <span :class="homePortalClasses.aptPrice">{{ formatUsd(apt.priceMonthlyUsd) }}</span>
                    <span :class="homePortalClasses.aptPriceUnit"> / мес</span>
                  </div>
                  <div class="font-mono text-[10.5px] text-[var(--t-muted)]">
                    {{ formatFullVnd(apt.priceMonthlyUsd) }} · ${{ apt.priceMonthlyUsd.toLocaleString('en-US') }}
                  </div>
                </div>
                <div :class="homePortalClasses.aptBtns">
                  <button
                    type="button"
                    :class="homePortalClasses.miniActionBtn"
                    @click="emit('openFpsTour', apt.id)"
                  >
                    <Eye class="size-3.5" />
                    <span>3D-тур</span>
                  </button>
                  <button
                    type="button"
                    :class="homePortalClasses.miniPrimaryBtn"
                    @click="emit('selectApartment', apt.id)"
                  >
                    <Maximize2 class="size-3.5" />
                    <span>Подробнее</span>
                  </button>
                </div>
              </div>
            </div>
          </article>
        </div>
      </section>

      <!-- 3. Districts Map Grid + Long-Term Tariffs + Tech Showcase + Amenities + Blog + Footer -->
      <HomeLandingSections
        @open-map="emit('openMap')"
        @open-building="emit('openBuilding')"
        @open-check-in="emit('openCheckIn')"
        @open-support-chat="emit('openSupportChat')"
        @navigate="(next) => emit('navigate', next)"
        @scroll-to-catalog="scrollToCatalog"
        @filter-available-only="handleFilterAvailableOnly"
      />
    </div>
  </main>
</template>
