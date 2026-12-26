<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue';
import {
  Briefcase,
  Building2,
  ChevronDown,
  Cpu,
  Eye,
  KeyRound,
  LogIn,
  LogOut,
  Map as MapIcon,
  Menu,
  MessageSquare,
  Search,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  User,
} from 'lucide-vue-next';
import { useAppI18n } from '@frontend/i18n';
import { useAccountStore } from '@frontend/stores/useAccountStore';
import { topBarClasses } from '@frontend/modules/layout/topBarClasses';
import OmniSearchPanel from '@frontend/modules/search/OmniSearchPanel.vue';
import type { OmniSearchItem } from '@frontend/modules/search/omniSearchIndex';

export type AppRouteId = 'home' | 'map' | 'building' | 'account' | 'crm' | 'admin' | 'settings';

export type AvgCheckTier = 'any' | 'budget' | 'mid' | 'premium';

export interface CatalogFilterPayload {
  rooms: number;
  guests: number;
  checkIn: string;
  checkOut: string;
  district?: string;
  maxSeaKm?: number | null;
  maxAtmMeters?: number | null;
  maxShopMeters?: number | null;
  avgCheckTier?: AvgCheckTier;
  infraTags?: string[];
}

const props = withDefaults(
  defineProps<{
    activeRoute: AppRouteId;
    searchQuery?: string;
    /** `false` — зона фильтра внизу первого экрана; `true` — прилипшая к верху шапка. */
    docked?: boolean;
    /** `true` — монтируется поверх нижней части фонового фото первого блока главной страницы. */
    overHero?: boolean;
  }>(),
  {
    searchQuery: '',
    docked: true,
    overHero: false,
  },
);

const emit = defineEmits<{
  (e: 'navigate', route: AppRouteId): void;
  (e: 'openCheckIn'): void;
  (e: 'openFpsTour'): void;
  (e: 'openSupportChat'): void;
  (e: 'update:searchQuery', value: string): void;
  (e: 'search', payload: CatalogFilterPayload): void;
  (e: 'selectResult', item: OmniSearchItem): void;
}>();

const { t, lang } = useAppI18n();
const { user, openAuthModal, logout } = useAccountStore();

const headerEl = ref<HTMLElement | null>(null);
const openMenu = ref<'guests' | 'filters' | 'menu' | 'account' | null>(null);
const omniOpen = ref(false);
const rooms = ref(1);
const guests = ref(1);
const checkIn = ref(new Date(Date.now() + 86_400_000 * 3).toISOString().slice(0, 10));
const checkOut = ref(new Date(Date.now() + 86_400_000 * 4).toISOString().slice(0, 10));

// Infrastructure & location filters inside the HAVILAND search capsule
const district = ref<string>('all');
const maxSeaKm = ref<number | null>(null);
const maxAtmMeters = ref<number | null>(null);
const maxShopMeters = ref<number | null>(null);
const avgCheckTier = ref<AvgCheckTier>('any');
const infraTags = ref<string[]>([]);

const DISTRICT_OPTIONS = [
  { id: 'all', label: 'Все районы Дананга' },
  { id: 'hoa-xuan', label: 'Hòa Xuân (178/198 Lê Ấm)' },
  { id: 'ngu-hanh-son', label: 'Mỹ An · Ngũ Hành Sơn' },
  { id: 'son-tra', label: 'Sơn Trà · Пляж Mỹ Khê' },
  { id: 'hai-chau', label: 'Hải Châu (Центр)' },
  { id: 'thanh-khe', label: 'Thanh Khê (Залив)' },
  { id: 'cam-le', label: 'Cẩm Lệ' },
];

const SEA_DISTANCE_OPTIONS: Array<{ val: number | null; label: string }> = [
  { val: null, label: 'Любое' },
  { val: 0.5, label: '≤ 500 м' },
  { val: 1.5, label: '≤ 1.5 км' },
  { val: 3, label: '≤ 3 км' },
  { val: 5, label: '≤ 5 км' },
];

const ATM_DISTANCE_OPTIONS: Array<{ val: number | null; label: string }> = [
  { val: null, label: 'Любое' },
  { val: 300, label: '≤ 300 м' },
  { val: 700, label: '≤ 700 м' },
  { val: 1500, label: '≤ 1.5 км' },
];

const SHOP_DISTANCE_OPTIONS: Array<{ val: number | null; label: string }> = [
  { val: null, label: 'Любое' },
  { val: 500, label: '≤ 500 м' },
  { val: 1500, label: '≤ 1.5 км' },
  { val: 3000, label: '≤ 3 км' },
];

const CHECK_TIER_OPTIONS: Array<{ id: AvgCheckTier; label: string }> = [
  { id: 'any', label: 'Любой' },
  { id: 'budget', label: 'Эконом ($2–5)' },
  { id: 'mid', label: 'Средний ($5–12)' },
  { id: 'premium', label: 'Премиум ($12+)' },
];

const INFRA_TAG_OPTIONS = [
  { id: 'beach', label: 'Пляж / море' },
  { id: 'atm', label: 'Банкоматы 24/7' },
  { id: 'supermarket', label: 'Супермаркет' },
  { id: 'cafe', label: 'Кофейни и еда' },
  { id: 'pharmacy', label: 'Аптека / клиника' },
  { id: 'gym', label: 'Спортзал' },
  { id: 'airport', label: 'До DAD ≤ 15 мин' },
];

const localQuery = computed({
  get: () => props.searchQuery,
  set: (val: string) => emit('update:searchQuery', val),
});

const guestsLabelFull = computed(() => `${rooms.value} Room, ${guests.value} Guests`);
const guestsLabelCompact = computed(() => `${rooms.value}R · ${guests.value}G`);

const activeInfraFilterCount = computed(() => {
  let count = 0;
  if (district.value !== 'all') count += 1;
  if (maxSeaKm.value !== null) count += 1;
  if (maxAtmMeters.value !== null) count += 1;
  if (maxShopMeters.value !== null) count += 1;
  if (avgCheckTier.value !== 'any') count += 1;
  count += infraTags.value.length;
  return count;
});

const menuLabel = computed(() => {
  if (lang.value === 'en') return 'Features';
  if (lang.value === 'vi') return 'Tính năng';
  return 'Возможности';
});

const settingsBtnLabel = computed(() => {
  if (lang.value === 'en') return 'Settings';
  if (lang.value === 'vi') return 'Cài đặt';
  return 'Настройки';
});

const filtersBtnLabel = computed(() => {
  if (lang.value === 'en') return 'Filters';
  if (lang.value === 'vi') return 'Bộ lọc';
  return 'Фильтры';
});

const searchBtnLabel = computed(() => {
  if (lang.value === 'vi') return 'Tìm';
  return 'Search';
});

const headerClasses = computed(() => [
  props.activeRoute === 'map' ? 'flex' : 'hidden md:flex',
  topBarClasses.headerBase,
  props.docked ? topBarClasses.headerDocked : topBarClasses.headerFloating,
  props.overHero ? topBarClasses.overHeroOffset : '',
]);

const dropdownMenuClass = computed(() =>
  !props.docked && props.overHero ? topBarClasses.dropdownMenuUp : topBarClasses.dropdownMenu,
);

const filterPopoverClass = computed(() =>
  !props.docked && props.overHero ? topBarClasses.filterPopoverUp : topBarClasses.filterPopover,
);

function toggleMenu(id: 'guests' | 'filters' | 'menu' | 'account'): void {
  openMenu.value = openMenu.value === id ? null : id;
}

function closeMenus(): void {
  openMenu.value = null;
}

function toggleInfraTag(id: string): void {
  if (infraTags.value.includes(id)) {
    infraTags.value = infraTags.value.filter((tId) => tId !== id);
  } else {
    infraTags.value = [...infraTags.value, id];
  }
}

function resetInfraFilters(): void {
  district.value = 'all';
  maxSeaKm.value = null;
  maxAtmMeters.value = null;
  maxShopMeters.value = null;
  avgCheckTier.value = 'any';
  infraTags.value = [];
}

function handleOmniSelect(item: OmniSearchItem): void {
  omniOpen.value = false;
  emit('selectResult', item);
}

function submitFilter(): void {
  closeMenus();
  omniOpen.value = false;
  emit('search', {
    rooms: rooms.value,
    guests: guests.value,
    checkIn: checkIn.value,
    checkOut: checkOut.value,
    district: district.value,
    maxSeaKm: maxSeaKm.value,
    maxAtmMeters: maxAtmMeters.value,
    maxShopMeters: maxShopMeters.value,
    avgCheckTier: avgCheckTier.value,
    infraTags: [...infraTags.value],
  });
}

function navigateTo(next: AppRouteId): void {
  closeMenus();
  omniOpen.value = false;
  emit('navigate', next);
}

function openCatalogAndClose(): void {
  closeMenus();
  omniOpen.value = false;
  if (props.activeRoute !== 'home') {
    emit('navigate', 'home');
  } else {
    submitFilter();
  }
}

function openAuthFromMenu(): void {
  closeMenus();
  openAuthModal();
}

async function handleLogout(): Promise<void> {
  closeMenus();
  await logout();
  emit('navigate', 'home');
}

function onDocPointerDown(e: MouseEvent): void {
  if (!openMenu.value) return;
  if (headerEl.value && !headerEl.value.contains(e.target as Node)) {
    closeMenus();
  }
}

function onKeyDown(e: KeyboardEvent): void {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault();
    omniOpen.value = !omniOpen.value;
    if (omniOpen.value) closeMenus();
    return;
  }
  if (e.key === 'Escape') {
    closeMenus();
    omniOpen.value = false;
  }
}

onMounted(() => {
  document.addEventListener('pointerdown', onDocPointerDown);
  document.addEventListener('keydown', onKeyDown);
});

onUnmounted(() => {
  document.removeEventListener('pointerdown', onDocPointerDown);
  document.removeEventListener('keydown', onKeyDown);
});
</script>

<template>
  <header ref="headerEl" :class="headerClasses">
    <!-- Compact Map-Mode HUD Capsule: HAVILAND logo + icon-only Settings inside one unified mobile-style plaque -->
    <div v-if="activeRoute === 'map'" class="pointer-events-none mx-auto flex w-full max-w-[1440px] items-center justify-start px-3 sm:px-5">
      <div class="pointer-events-auto inline-flex h-[48px] items-center gap-1.5 rounded-full border border-[var(--t-accent)]/60 bg-[var(--t-surface)]/95 p-1.5 shadow-[0_12px_32px_rgba(0,0,0,0.34)] backdrop-blur-xl">
        <button
          type="button"
          class="inline-flex h-9 items-center gap-2 rounded-full pl-0.5 pr-2.5 text-left text-[var(--t-ink)] transition hover:bg-white/[0.06]"
          @click="navigateTo('home')"
        >
          <span :class="topBarClasses.brandMark">
            <Building2 class="size-4" />
          </span>
          <div>
            <div :class="topBarClasses.brandTitle">HAVILAND</div>
            <div :class="topBarClasses.brandSub">RENTAL EXPLORER</div>
          </div>
        </button>

        <span class="h-6 w-px shrink-0 bg-[var(--t-border)]" />

        <button
          type="button"
          :title="settingsBtnLabel"
          :aria-label="settingsBtnLabel"
          class="inline-flex size-9 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-[var(--t-accent)] transition hover:border-[var(--t-accent)]/70 hover:bg-[var(--t-accent)]/15 hover:text-white"
          @click="navigateTo('settings')"
        >
          <Settings class="size-4" />
        </button>
      </div>
    </div>

    <div v-else :class="topBarClasses.inner">
      <!-- Spacious HAVILAND Filter Capsule (Check-in, Check-out, Rooms & Guests, Infrastructure Filters, Search) -->
      <div :class="topBarClasses.searchShell">
        <button type="button" :class="topBarClasses.brandBtn" @click="navigateTo('home')">
          <span :class="topBarClasses.brandMark">
            <Building2 class="size-4" />
          </span>
          <div class="hidden sm:block">
            <div :class="topBarClasses.brandTitle">HAVILAND</div>
            <div :class="topBarClasses.brandSub">RENTAL EXPLORER</div>
          </div>
        </button>

        <span :class="topBarClasses.divider" />

        <div :class="topBarClasses.filterGroup">
          <label :class="topBarClasses.dateField">
            <span :class="topBarClasses.dateLabel">Check-in</span>
            <input v-model="checkIn" type="date" :class="topBarClasses.dateInput" />
          </label>

          <span :class="topBarClasses.divider" />

          <label :class="topBarClasses.dateField">
            <span :class="topBarClasses.dateLabel">Check-out</span>
            <input v-model="checkOut" type="date" :class="topBarClasses.dateInput" />
          </label>

          <span :class="topBarClasses.dividerSm" />

          <!-- Rooms & Guests Stepper -->
          <div :class="topBarClasses.guestsWrap">
            <button type="button" :class="topBarClasses.guestsBtn" @click="toggleMenu('guests')">
              <User class="size-4 text-[var(--t-muted)]" />
              <span class="hidden whitespace-nowrap xl:inline">{{ guestsLabelFull }}</span>
              <span class="whitespace-nowrap xl:hidden">{{ guestsLabelCompact }}</span>
            </button>

            <div v-if="openMenu === 'guests'" :class="dropdownMenuClass">
              <div :class="topBarClasses.counterRow">
                <span>Rooms</span>
                <div :class="topBarClasses.counterControls">
                  <button
                    type="button"
                    :class="topBarClasses.counterBtn"
                    :disabled="rooms <= 1"
                    @click="rooms = Math.max(1, rooms - 1)"
                  >
                    −
                  </button>
                  <span class="w-4 text-center font-mono font-bold">{{ rooms }}</span>
                  <button
                    type="button"
                    :class="topBarClasses.counterBtn"
                    :disabled="rooms >= 4"
                    @click="rooms = Math.min(4, rooms + 1)"
                  >
                    +
                  </button>
                </div>
              </div>
              <div :class="topBarClasses.counterRow">
                <span>Guests</span>
                <div :class="topBarClasses.counterControls">
                  <button
                    type="button"
                    :class="topBarClasses.counterBtn"
                    :disabled="guests <= 1"
                    @click="guests = Math.max(1, guests - 1)"
                  >
                    −
                  </button>
                  <span class="w-4 text-center font-mono font-bold">{{ guests }}</span>
                  <button
                    type="button"
                    :class="topBarClasses.counterBtn"
                    :disabled="guests >= 8"
                    @click="guests = Math.min(8, guests + 1)"
                  >
                    +
                  </button>
                </div>
              </div>
            </div>
          </div>

          <span :class="topBarClasses.dividerSm" />

          <!-- Infrastructure & Location Filters Button (styled like Rooms & Guests) -->
          <div :class="topBarClasses.filterWrap">
            <button
              type="button"
              :class="
                openMenu === 'filters' || activeInfraFilterCount > 0
                  ? topBarClasses.filterBtnActive
                  : topBarClasses.filterBtn
              "
              @click="toggleMenu('filters')"
            >
              <SlidersHorizontal class="size-4 text-[var(--t-accent)]" />
              <span>{{ filtersBtnLabel }}</span>
              <span v-if="activeInfraFilterCount > 0" :class="topBarClasses.filterBadge">
                {{ activeInfraFilterCount }}
              </span>
            </button>

            <div v-if="openMenu === 'filters'" :class="filterPopoverClass">
              <div class="mb-2.5 flex items-center justify-between gap-2">
                <span class="text-xs font-bold text-[var(--t-ink)]">Инфраструктура и локация Дананга</span>
                <button
                  v-if="activeInfraFilterCount > 0"
                  type="button"
                  class="text-[11px] font-semibold text-[var(--t-accent)] hover:underline"
                  @click="resetInfraFilters"
                >
                  Сбросить
                </button>
              </div>

              <!-- District Select -->
              <div class="mb-3">
                <div class="mb-1 text-[10px] font-bold uppercase tracking-wider text-[var(--t-muted)]">
                  Район Дананга
                </div>
                <select
                  v-model="district"
                  class="h-9 w-full rounded-xl border border-[var(--t-border)] bg-[var(--t-elevated)] px-2.5 text-xs font-medium text-[var(--t-ink)] focus:border-[var(--t-accent)] focus:outline-none"
                >
                  <option v-for="d in DISTRICT_OPTIONS" :key="d.id" :value="d.id">
                    {{ d.label }}
                  </option>
                </select>
              </div>

              <!-- Distance to Sea -->
              <div class="mb-3">
                <div class="mb-1 text-[10px] font-bold uppercase tracking-wider text-[var(--t-muted)]">
                  Расстояние до моря и пляжа
                </div>
                <div class="flex flex-wrap gap-1">
                  <button
                    v-for="opt in SEA_DISTANCE_OPTIONS"
                    :key="String(opt.val)"
                    type="button"
                    class="rounded-lg border px-2 py-1 text-[11px] font-semibold transition"
                    :class="
                      maxSeaKm === opt.val
                        ? 'border-[var(--t-accent)] bg-[var(--t-accent)] text-[#0B0D12]'
                        : 'border-[var(--t-border)] bg-[var(--t-elevated)] text-[var(--t-muted)] hover:text-[var(--t-ink)]'
                    "
                    @click="maxSeaKm = opt.val"
                  >
                    {{ opt.label }}
                  </button>
                </div>
              </div>

              <!-- ATM & Shops Distance -->
              <div class="mb-3 grid grid-cols-2 gap-2">
                <div>
                  <div class="mb-1 text-[10px] font-bold uppercase tracking-wider text-[var(--t-muted)]">
                    Банкоматы (ATM)
                  </div>
                  <select
                    v-model="maxAtmMeters"
                    class="h-8 w-full rounded-lg border border-[var(--t-border)] bg-[var(--t-elevated)] px-2 text-[11px] font-medium text-[var(--t-ink)] focus:border-[var(--t-accent)] focus:outline-none"
                  >
                    <option v-for="opt in ATM_DISTANCE_OPTIONS" :key="String(opt.val)" :value="opt.val">
                      {{ opt.label }}
                    </option>
                  </select>
                </div>
                <div>
                  <div class="mb-1 text-[10px] font-bold uppercase tracking-wider text-[var(--t-muted)]">
                    Магазины / аптеки
                  </div>
                  <select
                    v-model="maxShopMeters"
                    class="h-8 w-full rounded-lg border border-[var(--t-border)] bg-[var(--t-elevated)] px-2 text-[11px] font-medium text-[var(--t-ink)] focus:border-[var(--t-accent)] focus:outline-none"
                  >
                    <option v-for="opt in SHOP_DISTANCE_OPTIONS" :key="String(opt.val)" :value="opt.val">
                      {{ opt.label }}
                    </option>
                  </select>
                </div>
              </div>

              <!-- Average Shop / Cafe Check -->
              <div class="mb-3">
                <div class="mb-1 text-[10px] font-bold uppercase tracking-wider text-[var(--t-muted)]">
                  Средний чек в магазинах и кафе рядом
                </div>
                <div class="grid grid-cols-2 gap-1">
                  <button
                    v-for="tier in CHECK_TIER_OPTIONS"
                    :key="tier.id"
                    type="button"
                    class="rounded-lg border px-2 py-1 text-left text-[11px] font-semibold transition"
                    :class="
                      avgCheckTier === tier.id
                        ? 'border-[var(--t-accent)] bg-[var(--t-accent)]/15 text-[var(--t-accent)]'
                        : 'border-[var(--t-border)] bg-[var(--t-elevated)] text-[var(--t-muted)] hover:text-[var(--t-ink)]'
                    "
                    @click="avgCheckTier = tier.id"
                  >
                    {{ tier.label }}
                  </button>
                </div>
              </div>

              <!-- Basic Infrastructure Tags -->
              <div class="mb-3">
                <div class="mb-1 text-[10px] font-bold uppercase tracking-wider text-[var(--t-muted)]">
                  Инфраструктура в пешей доступности
                </div>
                <div class="flex flex-wrap gap-1">
                  <button
                    v-for="tag in INFRA_TAG_OPTIONS"
                    :key="tag.id"
                    type="button"
                    class="rounded-lg border px-2 py-1 text-[11px] font-medium transition"
                    :class="
                      infraTags.includes(tag.id)
                        ? 'border-[var(--t-accent)] bg-[var(--t-accent)]/15 font-semibold text-[var(--t-accent)]'
                        : 'border-[var(--t-border)] bg-[var(--t-elevated)] text-[var(--t-muted)] hover:text-[var(--t-ink)]'
                    "
                    @click="toggleInfraTag(tag.id)"
                  >
                    {{ tag.label }}
                  </button>
                </div>
              </div>

              <button
                type="button"
                class="flex h-9 w-full items-center justify-center gap-2 rounded-xl bg-[image:var(--t-btn-bg)] bg-[color:var(--t-btn-bg)] text-xs font-bold text-[var(--t-btn-ink)] transition hover:brightness-110"
                @click="submitFilter"
              >
                <Search class="size-3.5" />
                <span>Применить фильтры</span>
              </button>
            </div>
          </div>
        </div>

        <button
          type="button"
          :class="topBarClasses.searchCta"
          title="Поиск по квартирам, карте, кафе, больницам и районам (Ctrl+K)"
          @click="closeMenus(); omniOpen = true"
        >
          <Search class="size-3.5" />
          <span>{{ localQuery.trim() ? localQuery.trim() : searchBtnLabel }}</span>
        </button>
      </div>

      <!-- Right Floating Capsules matching HAVILAND style: Меню + Настройки (игровой экран) + Войти -->
      <div :class="topBarClasses.actionsRow">
        <!-- Clean Меню Dropdown (ALL portal navigation & features — zero tabs!) -->
        <div :class="topBarClasses.pillWrap">
          <button
            type="button"
            :class="
              openMenu === 'menu' || activeRoute === 'map' || activeRoute === 'building' || activeRoute === 'crm' || activeRoute === 'admin'
                ? topBarClasses.pillBtnActive
                : topBarClasses.pillBtn
            "
            @click="toggleMenu('menu')"
          >
            <Menu class="size-3.5 text-[var(--t-accent)]" />
            <span>{{ menuLabel }}</span>
            <ChevronDown class="size-3.5 opacity-70" />
          </button>

          <div
            v-if="openMenu === 'menu'"
            :class="dropdownMenuClass"
            class="!w-[min(92vw,580px)] !p-4"
          >
            <!-- Top Ecosystem Banner -->
            <div class="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--t-border)] bg-[var(--t-elevated)]/90 p-4">
              <div class="max-w-[300px]">
                <div class="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-[var(--t-accent)]">
                  <Sparkles class="size-3.5" />
                  <span>ВОЗМОЖНОСТИ</span>
                </div>
                <div class="mt-1 text-sm font-bold leading-snug text-[var(--t-ink)]">
                  Экосистема прямой аренды без посредников
                </div>
                <div class="mt-1 text-[11px] leading-relaxed text-[var(--t-muted)]">
                  3D-карта Дананга, личные кабинеты и полная автоматизация аренды.
                </div>
              </div>
              <button
                type="button"
                class="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-[image:var(--t-btn-bg)] bg-[color:var(--t-btn-bg)] px-4 text-xs font-bold text-[var(--t-btn-ink)] shadow-md transition hover:brightness-110"
                @click="openCatalogAndClose"
              >
                <span>Все возможности платформы</span>
                <span aria-hidden="true">→</span>
              </button>
            </div>

            <!-- Two-Column Mega-Menu Content -->
            <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <!-- Left Column: Tenants & Business -->
              <div class="flex flex-col gap-3">
                <div>
                  <div class="mb-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-[var(--t-muted)]">
                    ДЛЯ ТЕХ, КТО ИЩЕТ ЖИЛЬЁ
                  </div>
                  <button
                    type="button"
                    class="flex w-full items-start gap-2.5 rounded-xl border border-[var(--t-border)] bg-[var(--t-elevated)]/70 p-3 text-left transition hover:border-[var(--t-accent)]/70 hover:bg-[var(--t-elevated)]"
                    @click="navigateTo('account')"
                  >
                    <KeyRound class="mt-0.5 size-4 shrink-0 text-[var(--t-accent)]" />
                    <div class="min-w-0">
                      <div class="text-xs font-bold text-[var(--t-ink)]">
                        Прямая аренда без комиссий и риэлторов
                      </div>
                      <div class="mt-0.5 text-[11px] leading-snug text-[var(--t-muted)]">
                        3D-осмотр до оплаты, Check-in Online и синий кабинет жильца
                      </div>
                    </div>
                  </button>
                </div>

                <div>
                  <div class="mb-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-[var(--t-muted)]">
                    ДЛЯ АРЕНДОДАТЕЛЕЙ И БИЗНЕСА
                  </div>
                  <button
                    type="button"
                    class="flex w-full items-start gap-2.5 rounded-xl border border-[var(--t-border)] bg-[var(--t-elevated)]/70 p-3 text-left transition hover:border-[var(--t-accent)]/70 hover:bg-[var(--t-elevated)]"
                    @click="navigateTo('crm')"
                  >
                    <Briefcase class="mt-0.5 size-4 shrink-0 text-emerald-400" />
                    <div class="min-w-0">
                      <div class="text-xs font-bold text-[var(--t-ink)]">
                        Автоматизация бизнеса, CRM и права доступа
                      </div>
                      <div class="mt-0.5 text-[11px] leading-snug text-[var(--t-muted)]">
                        Кабинет CRM организации, расчёты, роли и Админ-консоль
                      </div>
                    </div>
                  </button>
                </div>

                <!-- Short-term / Long-term pills -->
                <div class="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    class="rounded-lg border border-[var(--t-border)] bg-[var(--t-elevated)]/50 px-2.5 py-1.5 text-[11px] font-semibold text-[var(--t-ink)] transition hover:border-[var(--t-accent)]"
                    @click="openCatalogAndClose"
                  >
                    Посуточно
                  </button>
                  <button
                    type="button"
                    class="rounded-lg border border-[var(--t-border)] bg-[var(--t-elevated)]/50 px-2.5 py-1.5 text-[11px] font-semibold text-[var(--t-ink)] transition hover:border-[var(--t-accent)]"
                    @click="openCatalogAndClose"
                  >
                    Долгосрочно
                  </button>
                </div>
              </div>

              <!-- Right Column: 3D Digital Twin + Quick Utilities -->
              <div class="flex flex-col justify-between gap-3">
                <div>
                  <div class="mb-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-[var(--t-muted)]">
                    3D-КАРТА И ЦИФРОВОЙ ДВОЙНИК
                  </div>
                  <div class="flex flex-col gap-1">
                    <button
                      type="button"
                      class="flex w-full items-start gap-2.5 rounded-xl px-2.5 py-2 text-left transition hover:bg-[var(--t-elevated)]"
                      :class="activeRoute === 'map' ? 'bg-[var(--t-accent)]/12' : ''"
                      @click="navigateTo('map')"
                    >
                      <MapIcon class="mt-0.5 size-4 shrink-0 text-[var(--t-accent)]" />
                      <div>
                        <div class="text-xs font-bold text-[var(--t-ink)]">3D Карта Дананга</div>
                        <div class="text-[11px] text-[var(--t-muted)]">Зоны районов, туман войны, биомы дорог и дома</div>
                      </div>
                    </button>

                    <button
                      type="button"
                      class="flex w-full items-start gap-2.5 rounded-xl px-2.5 py-2 text-left transition hover:bg-[var(--t-elevated)]"
                      @click="closeMenus(); emit('openFpsTour')"
                    >
                      <Eye class="mt-0.5 size-4 shrink-0 text-emerald-400" />
                      <div>
                        <div class="text-xs font-bold text-[var(--t-ink)]">Улица 3D & FPS Tour (198 Lê Ấm)</div>
                        <div class="text-[11px] text-[var(--t-muted)]">Прогулка от 1-го лица и полёт по интерьерам</div>
                      </div>
                    </button>

                    <button
                      type="button"
                      class="flex w-full items-start gap-2.5 rounded-xl px-2.5 py-2 text-left transition hover:bg-[var(--t-elevated)]"
                      :class="activeRoute === 'building' ? 'bg-[var(--t-accent)]/12' : ''"
                      @click="navigateTo('building')"
                    >
                      <Building2 class="mt-0.5 size-4 shrink-0 text-sky-400" />
                      <div>
                        <div class="text-xs font-bold text-[var(--t-ink)]">Здание и квартиры 3D</div>
                        <div class="text-[11px] text-[var(--t-muted)]">Этажи, планировки и живые интерьеры</div>
                      </div>
                    </button>
                  </div>
                </div>

                <!-- Quick Access Footer Grid -->
                <div class="grid grid-cols-3 gap-1.5 border-t border-[var(--t-border)] pt-2.5">
                  <button
                    type="button"
                    class="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-[11px] font-semibold text-[var(--t-muted)] transition hover:bg-[var(--t-elevated)] hover:text-[var(--t-ink)]"
                    @click="navigateTo('account')"
                  >
                    <ShieldCheck class="size-3.5 shrink-0 text-sky-400" />
                    <span class="truncate">Кабинет</span>
                  </button>
                  <button
                    type="button"
                    class="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-[11px] font-semibold text-[var(--t-muted)] transition hover:bg-[var(--t-elevated)] hover:text-[var(--t-ink)]"
                    @click="navigateTo('crm')"
                  >
                    <Briefcase class="size-3.5 shrink-0 text-emerald-400" />
                    <span class="truncate">CRM</span>
                  </button>
                  <button
                    type="button"
                    class="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-[11px] font-semibold text-[var(--t-muted)] transition hover:bg-[var(--t-elevated)] hover:text-[var(--t-ink)]"
                    @click="navigateTo('admin')"
                  >
                    <Cpu class="size-3.5 shrink-0 text-amber-400" />
                    <span class="truncate">Админка</span>
                  </button>
                  <button
                    type="button"
                    class="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-[11px] font-semibold text-[var(--t-muted)] transition hover:bg-[var(--t-elevated)] hover:text-[var(--t-ink)]"
                    @click="closeMenus(); emit('openSupportChat')"
                  >
                    <MessageSquare class="size-3.5 shrink-0 text-sky-400" />
                    <span class="truncate">Чат</span>
                  </button>
                  <button
                    type="button"
                    class="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-[11px] font-semibold text-[var(--t-muted)] transition hover:bg-[var(--t-elevated)] hover:text-[var(--t-ink)]"
                    @click="closeMenus(); emit('openCheckIn')"
                  >
                    <KeyRound class="size-3.5 shrink-0 text-[var(--t-accent)]" />
                    <span class="truncate">Check-in</span>
                  </button>
                  <button
                    type="button"
                    class="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-[11px] font-semibold text-[var(--t-muted)] transition hover:bg-[var(--t-elevated)] hover:text-[var(--t-ink)]"
                    @click="navigateTo('settings')"
                  >
                    <Settings class="size-3.5 shrink-0 text-sky-300" />
                    <span class="truncate">Настройки</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Direct Fullscreen Game Settings Button (opens Blue Console SettingsPage) -->
        <button
          type="button"
          title="Настройки игры и портала"
          aria-label="Настройки игры и портала"
          :class="activeRoute === 'settings' ? topBarClasses.iconPillBtnActive : topBarClasses.iconPillBtn"
          @click="navigateTo('settings')"
        >
          <Settings class="size-4" />
        </button>

        <!-- Войти / Кабинеты Dropdown -->
        <div :class="topBarClasses.pillWrap">
          <button
            type="button"
            :class="
              openMenu === 'account' || activeRoute === 'account' || activeRoute === 'crm'
                ? topBarClasses.pillBtnActive
                : topBarClasses.pillBtn
            "
            @click="toggleMenu('account')"
          >
            <User class="size-3.5 text-[var(--t-muted)]" />
            <span class="max-w-[92px] truncate">{{ user ? user.displayName : t('nav.signIn') }}</span>
            <ChevronDown class="size-3.5 opacity-70" />
          </button>

          <div v-if="openMenu === 'account'" :class="dropdownMenuClass">
            <div :class="topBarClasses.dropdownSectionTitle">Игровые кабинеты</div>
            <button
              type="button"
              :class="activeRoute === 'account' ? topBarClasses.dropdownItemActive : topBarClasses.dropdownItem"
              @click="navigateTo('account')"
            >
              <span class="inline-flex items-center gap-2">
                <ShieldCheck class="size-3.5 text-sky-400" />
                <span>Синий кабинет жильца</span>
              </span>
            </button>
            <button
              type="button"
              :class="activeRoute === 'crm' ? topBarClasses.dropdownItemActive : topBarClasses.dropdownItem"
              @click="navigateTo('crm')"
            >
              <span class="inline-flex items-center gap-2">
                <Briefcase class="size-3.5 text-emerald-400" />
                <span>Кабинет компании (CRM)</span>
              </span>
            </button>
            <button
              type="button"
              :class="activeRoute === 'admin' ? topBarClasses.dropdownItemActive : topBarClasses.dropdownItem"
              @click="navigateTo('admin')"
            >
              <span class="inline-flex items-center gap-2">
                <Cpu class="size-3.5 text-amber-400" />
                <span>Админ-консоль (3D/API)</span>
              </span>
            </button>
            <button
              type="button"
              :class="activeRoute === 'settings' ? topBarClasses.dropdownItemActive : topBarClasses.dropdownItem"
              @click="navigateTo('settings')"
            >
              <span class="inline-flex items-center gap-2">
                <Settings class="size-3.5 text-sky-300" />
                <span>Настройки игры (HUD)</span>
              </span>
            </button>

            <div :class="topBarClasses.dropdownDivider" />

            <button
              v-if="!user"
              type="button"
              :class="topBarClasses.dropdownItem"
              @click="openAuthFromMenu"
            >
              <span class="inline-flex items-center gap-2 text-[var(--t-accent)]">
                <LogIn class="size-3.5" />
                <span>{{ t('nav.signIn') }} / Регистрация</span>
              </span>
            </button>
            <button
              v-else
              type="button"
              :class="topBarClasses.dropdownItem"
              @click="handleLogout"
            >
              <span class="inline-flex items-center gap-2 text-rose-300">
                <LogOut class="size-3.5" />
                <span>{{ t('account.logout') }}</span>
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>

    <OmniSearchPanel
      :open="omniOpen"
      :query="localQuery"
      @close="omniOpen = false"
      @update:query="(val) => (localQuery = val)"
      @select="handleOmniSelect"
      @submit-search="submitFilter"
    />
  </header>
</template>
