<script setup lang="ts">
import { ref } from 'vue';
import {
  Briefcase,
  Building2,
  CalendarSearch,
  Coins,
  Cpu,
  Eye,
  Globe,
  Home,
  KeyRound,
  LogIn,
  LogOut,
  Map as MapIcon,
  Menu,
  MessageSquare,
  Palette,
  Search,
  Settings,
  ShieldCheck,
  User,
  Volume2,
  VolumeX,
  X,
} from 'lucide-vue-next';
import { LANGUAGE_SHORT, useAppI18n, type AppLanguage } from '@frontend/i18n';
import { useThemeStore } from '@frontend/base/themeStore';
import { useCurrencyStore, type CurrencyCode } from '@frontend/stores/useCurrencyStore';
import { useAccountStore } from '@frontend/stores/useAccountStore';
import { useMusicStore } from '@frontend/stores/useMusicStore';
import type { AppRouteId, CatalogFilterPayload } from '@frontend/modules/layout/TopBar.vue';
import { mobileDockClasses } from '@frontend/modules/layout/mobileDockClasses';

defineProps<{
  activeRoute: AppRouteId;
}>();

const emit = defineEmits<{
  (e: 'navigate', route: AppRouteId): void;
  (e: 'search', payload: CatalogFilterPayload): void;
  (e: 'openCheckIn'): void;
  (e: 'openFpsTour'): void;
  (e: 'openSupportChat'): void;
}>();

const { lang, setLanguage } = useAppI18n();
const { theme, themes, setTheme } = useThemeStore();
const { currency, setCurrency } = useCurrencyStore();
const { user, openAuthModal, logout } = useAccountStore();
const { playing, toggleMusic } = useMusicStore();

const activeSheet = ref<'book' | 'menu' | null>(null);
const checkIn = ref(new Date(Date.now() + 86_400_000 * 3).toISOString().slice(0, 10));
const checkOut = ref(new Date(Date.now() + 86_400_000 * 4).toISOString().slice(0, 10));
const rooms = ref(1);
const guests = ref(1);

const langOptions: AppLanguage[] = ['ru', 'en', 'vi'];
const currencyOptions: CurrencyCode[] = ['USD', 'VND', 'RUB', 'EUR'];

function go(next: AppRouteId): void {
  activeSheet.value = null;
  emit('navigate', next);
}

function applyMobileBookingFilter(): void {
  activeSheet.value = null;
  emit('search', {
    rooms: rooms.value,
    guests: guests.value,
    checkIn: checkIn.value,
    checkOut: checkOut.value,
  });
}

function triggerCheckIn(): void {
  activeSheet.value = null;
  emit('openCheckIn');
}

function triggerFpsTour(): void {
  activeSheet.value = null;
  emit('openFpsTour');
}

function triggerChat(): void {
  activeSheet.value = null;
  emit('openSupportChat');
}

async function handleAuthAction(): Promise<void> {
  activeSheet.value = null;
  if (user.value) {
    await logout();
    emit('navigate', 'home');
  } else {
    openAuthModal();
  }
}
</script>

<template>
  <!-- Fixed Mobile App Bottom Navigation Bar (< md) -->
  <nav :class="mobileDockClasses.dock" aria-label="Мобильная навигация">
    <button
      type="button"
      :class="activeRoute === 'home' && !activeSheet ? mobileDockClasses.tabActive : mobileDockClasses.tabIdle"
      @click="go('home')"
    >
      <Home class="size-5" />
      <span>Главная</span>
    </button>

    <button
      type="button"
      :class="activeRoute === 'map' && !activeSheet ? mobileDockClasses.tabActive : mobileDockClasses.tabIdle"
      @click="go('map')"
    >
      <MapIcon class="size-5" />
      <span>3D Карта</span>
    </button>

    <button
      type="button"
      :class="mobileDockClasses.centerBookBtn"
      @click="activeSheet = activeSheet === 'book' ? null : 'book'"
    >
      <CalendarSearch class="size-5" />
      <span>Бронь</span>
    </button>

    <button
      type="button"
      :class="activeRoute === 'account' && !activeSheet ? mobileDockClasses.tabActive : mobileDockClasses.tabIdle"
      @click="go('account')"
    >
      <User class="size-5" />
      <span>Кабинет</span>
    </button>

    <button
      type="button"
      :class="activeSheet === 'menu' ? mobileDockClasses.tabActive : mobileDockClasses.tabIdle"
      @click="activeSheet = activeSheet === 'menu' ? null : 'menu'"
    >
      <Menu class="size-5" />
      <span>Меню</span>
    </button>
  </nav>

  <!-- Slide-Up Booking & Filter Sheet -->
  <div
    v-if="activeSheet === 'book'"
    :class="mobileDockClasses.sheetBackdrop"
    @click.self="activeSheet = null"
  >
    <div :class="mobileDockClasses.sheetPanel">
      <div :class="mobileDockClasses.sheetHandle" />
      <div :class="mobileDockClasses.sheetHeader">
        <div>
          <h2 :class="mobileDockClasses.sheetTitle">Бронирование и фильтр</h2>
          <p class="text-xs text-[var(--t-muted)]">HAVILAND · Lê Am Residence, Дананг</p>
        </div>
        <button type="button" :class="mobileDockClasses.sheetClose" @click="activeSheet = null">
          <X class="size-4" />
        </button>
      </div>

      <div :class="mobileDockClasses.sheetBody">
        <div class="grid grid-cols-2 gap-3">
          <label :class="mobileDockClasses.fieldCard">
            <span :class="mobileDockClasses.fieldLabel">Check-in</span>
            <input v-model="checkIn" type="date" :class="mobileDockClasses.dateInput" />
          </label>
          <label :class="mobileDockClasses.fieldCard">
            <span :class="mobileDockClasses.fieldLabel">Check-out</span>
            <input v-model="checkOut" type="date" :class="mobileDockClasses.dateInput" />
          </label>
        </div>

        <div :class="mobileDockClasses.counterRow">
          <span>Комнаты</span>
          <div class="flex items-center gap-3">
            <button
              type="button"
              :class="mobileDockClasses.counterBtn"
              :disabled="rooms <= 1"
              @click="rooms = Math.max(1, rooms - 1)"
            >
              −
            </button>
            <span class="w-5 text-center font-mono font-bold">{{ rooms }}</span>
            <button
              type="button"
              :class="mobileDockClasses.counterBtn"
              :disabled="rooms >= 4"
              @click="rooms = Math.min(4, rooms + 1)"
            >
              +
            </button>
          </div>
        </div>

        <div :class="mobileDockClasses.counterRow">
          <span>Гости</span>
          <div class="flex items-center gap-3">
            <button
              type="button"
              :class="mobileDockClasses.counterBtn"
              :disabled="guests <= 1"
              @click="guests = Math.max(1, guests - 1)"
            >
              −
            </button>
            <span class="w-5 text-center font-mono font-bold">{{ guests }}</span>
            <button
              type="button"
              :class="mobileDockClasses.counterBtn"
              :disabled="guests >= 8"
              @click="guests = Math.min(8, guests + 1)"
            >
              +
            </button>
          </div>
        </div>

        <div class="flex flex-col gap-2.5 pt-1">
          <button type="button" :class="mobileDockClasses.outlineBtn" @click="applyMobileBookingFilter">
            <Search class="size-4" />
            <span>Подобрать квартиры</span>
          </button>
          <button type="button" :class="mobileDockClasses.primaryBtn" @click="triggerCheckIn">
            <KeyRound class="size-4" />
            <span>Online Check-in (PIN замка)</span>
          </button>
        </div>
      </div>
    </div>
  </div>

  <!-- Slide-Up Full App Menu & Settings Sheet -->
  <div
    v-if="activeSheet === 'menu'"
    :class="mobileDockClasses.sheetBackdrop"
    @click.self="activeSheet = null"
  >
    <div :class="mobileDockClasses.sheetPanel">
      <div :class="mobileDockClasses.sheetHandle" />
      <div :class="mobileDockClasses.sheetHeader">
        <div>
          <h2 :class="mobileDockClasses.sheetTitle">Меню и настройки</h2>
          <p class="text-xs text-[var(--t-muted)]">
            {{ user ? user.displayName : 'Гостевой режим · HAVILAND' }}
          </p>
        </div>
        <button type="button" :class="mobileDockClasses.sheetClose" @click="activeSheet = null">
          <X class="size-4" />
        </button>
      </div>

      <div :class="mobileDockClasses.sheetBody">
        <div :class="mobileDockClasses.sectionTitle">3D и Кабинеты</div>
        <div :class="mobileDockClasses.menuGrid">
          <button type="button" :class="mobileDockClasses.menuTile" @click="go('building')">
            <Building2 class="size-5 text-[var(--t-accent)]" />
            <span>3D-здание и этажи</span>
          </button>
          <button type="button" :class="mobileDockClasses.menuTile" @click="triggerFpsTour">
            <Eye class="size-5 text-emerald-400" />
            <span>3D Прогулка (FPS)</span>
          </button>
          <button type="button" :class="mobileDockClasses.menuTile" @click="go('account')">
            <ShieldCheck class="size-5 text-sky-400" />
            <span>Синий кабинет жильца</span>
          </button>
          <button type="button" :class="mobileDockClasses.menuTile" @click="go('crm')">
            <Briefcase class="size-5 text-emerald-400" />
            <span>Кабинет компании CRM</span>
          </button>
          <button type="button" :class="mobileDockClasses.menuTile" @click="triggerChat">
            <MessageSquare class="size-5 text-sky-400" />
            <span>Чат поддержки</span>
          </button>
          <button type="button" :class="mobileDockClasses.menuTile" @click="go('admin')">
            <Cpu class="size-5 text-amber-400" />
            <span>Админ & 3D API</span>
          </button>
          <button type="button" :class="mobileDockClasses.menuTile" @click="go('settings')">
            <Settings class="size-5 text-sky-300" />
            <span>Настройки игры (HUD)</span>
          </button>
        </div>

        <div :class="mobileDockClasses.sectionTitle">Настройки приложения</div>

        <!-- Language -->
        <div class="flex items-center justify-between rounded-2xl border border-[var(--t-border)] bg-[var(--t-elevated)] px-3.5 py-2.5">
          <span class="inline-flex items-center gap-2 text-xs font-semibold">
            <Globe class="size-4 text-[var(--t-accent)]" />
            <span>Язык</span>
          </span>
          <div class="inline-flex gap-1">
            <button
              v-for="code in langOptions"
              :key="code"
              type="button"
              class="rounded-lg px-2.5 py-1 text-xs font-bold"
              :class="lang === code ? 'bg-[var(--t-accent)] text-[#0B0D12]' : 'text-[var(--t-muted)]'"
              @click="setLanguage(code)"
            >
              {{ LANGUAGE_SHORT[code] }}
            </button>
          </div>
        </div>

        <!-- Theme -->
        <div class="rounded-2xl border border-[var(--t-border)] bg-[var(--t-elevated)] p-3">
          <div class="mb-2 flex items-center gap-2 text-xs font-semibold">
            <Palette class="size-4 text-[var(--t-accent)]" />
            <span>Тема оформления</span>
          </div>
          <div class="grid grid-cols-2 gap-1.5">
            <button
              v-for="item in themes"
              :key="item.id"
              type="button"
              class="flex items-center justify-between rounded-xl border px-3 py-2 text-xs font-semibold transition"
              :class="
                theme === item.id
                  ? 'border-[var(--t-accent)] bg-[var(--t-accent)]/15 text-[var(--t-accent)]'
                  : 'border-[var(--t-border)] bg-[var(--t-surface)] text-[var(--t-ink)]'
              "
              @click="setTheme(item.id)"
            >
              <span>{{ item.label[lang] }}</span>
              <span class="size-2.5 rounded-full" :style="{ backgroundColor: item.swatch[1] }" />
            </button>
          </div>
        </div>

        <!-- Currency & Music -->
        <div class="flex items-center justify-between rounded-2xl border border-[var(--t-border)] bg-[var(--t-elevated)] px-3.5 py-2.5">
          <span class="inline-flex items-center gap-2 text-xs font-semibold">
            <Coins class="size-4 text-[var(--t-accent)]" />
            <span>Валюта</span>
          </span>
          <div class="inline-flex gap-1">
            <button
              v-for="code in currencyOptions"
              :key="code"
              type="button"
              class="rounded-lg px-2 py-1 text-[11px] font-bold"
              :class="currency === code ? 'bg-[var(--t-accent)] text-[#0B0D12]' : 'text-[var(--t-muted)]'"
              @click="setCurrency(code)"
            >
              {{ code }}
            </button>
          </div>
        </div>

        <button
          type="button"
          class="flex items-center justify-between rounded-2xl border border-[var(--t-border)] bg-[var(--t-elevated)] px-3.5 py-3 text-xs font-semibold"
          @click="toggleMusic"
        >
          <span class="inline-flex items-center gap-2">
            <Volume2 v-if="playing" class="size-4 text-emerald-400" />
            <VolumeX v-else class="size-4 text-[var(--t-muted)]" />
            <span>Фоновая музыка</span>
          </span>
          <span class="text-xs font-bold" :class="playing ? 'text-emerald-400' : 'text-[var(--t-muted)]'">
            {{ playing ? 'ВКЛ' : 'ВЫКЛ' }}
          </span>
        </button>

        <button type="button" :class="mobileDockClasses.primaryBtn" @click="handleAuthAction">
          <LogOut v-if="user" class="size-4" />
          <LogIn v-else class="size-4" />
          <span>{{ user ? 'Выйти из аккаунта' : 'Войти / Регистрация' }}</span>
        </button>
      </div>
    </div>
  </div>
</template>
