<script setup lang="ts">
import { computed, onMounted, onUnmounted, reactive, ref, watch } from 'vue';
import {
  Briefcase,
  Calendar,
  Heart,
  LogOut,
  MapPin,
  Phone,
  Send,
  ShieldCheck,
  Smartphone,
  Sparkles,
  User,
  Wrench,
} from 'lucide-vue-next';
import { useAppI18n } from '@frontend/i18n';
import { useAccountStore } from '@frontend/stores/useAccountStore';
import { useResidenceStore } from '@frontend/stores/useResidenceStore';
import { useCurrencyStore } from '@frontend/stores/useCurrencyStore';
import { getGenderAvatarImage } from '@frontend/lib/media';
import {
  HAIR_COLORS,
  OUTFIT_COLORS,
  SKIN_TONES,
  type AccessoryId,
  type HairStyleId,
} from '@frontend/entities/character';
import type { TicketKind } from '@frontend/entities/operations';
import { accountClasses } from '@frontend/modules/account/accountClasses';

export type ResidentCabinetTab = 'profile' | 'bookings' | 'favorites' | 'tickets' | 'avatar';

const props = withDefaults(
  defineProps<{
    initialTab?: ResidentCabinetTab;
  }>(),
  {
    initialTab: 'profile',
  },
);

const emit = defineEmits<{
  (e: 'selectApartment', id: string): void;
  (e: 'openCheckIn'): void;
  (e: 'openFpsTour', id?: string): void;
  (e: 'openCrm'): void;
  (e: 'backHome'): void;
}>();

const { t } = useAppI18n();
const { user, favoriteIds, logout, openAuthModal, providerStatus } = useAccountStore();
const {
  building,
  apartments,
  bookings,
  checkIns,
  tenants,
  tickets,
  chatMessages,
  createTicket,
  sendChatMessage,
} = useResidenceStore();
const { formatUsd } = useCurrencyStore();

const TAB_ORDER: ResidentCabinetTab[] = ['profile', 'bookings', 'favorites', 'tickets', 'avatar'];
const activeTab = ref<ResidentCabinetTab>(props.initialTab);
watch(
  () => props.initialTab,
  (next) => {
    if (next) activeTab.value = next;
  },
);

const PROFILE_STORAGE_KEY = 'leam_resident_profile_v2';

interface ResidentProfileForm {
  displayName: string;
  gender: 'male' | 'female';
  city: string;
  phone: string;
  visaType: string;
  birthDate: string;
  telegram: string;
  skinTone: string;
  hairColor: string;
  outfitColor: string;
  hairStyle: HairStyleId;
  accessory: AccessoryId;
}

function loadSavedProfile(): ResidentProfileForm {
  const fallback: ResidentProfileForm = {
    displayName: user.value?.displayName || 'Konstantin Medvedev',
    gender: 'male',
    city: 'Дананг',
    phone: '',
    visaType: 'E-Visa 90 дней',
    birthDate: '',
    telegram: '',
    skinTone: SKIN_TONES[1],
    hairColor: HAIR_COLORS[0],
    outfitColor: OUTFIT_COLORS[0],
    hairStyle: 'short',
    accessory: 'none',
  };
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(PROFILE_STORAGE_KEY);
    if (!raw) return fallback;
    return { ...fallback, ...(JSON.parse(raw) as Partial<ResidentProfileForm>) };
  } catch {
    return fallback;
  }
}

const profile = reactive<ResidentProfileForm>(loadSavedProfile());

watch(
  () => user.value?.displayName,
  (name) => {
    if (name && (!profile.displayName || profile.displayName === 'Konstantin Medvedev')) {
      profile.displayName = name;
    }
  },
);

watch(
  profile,
  (val) => {
    try {
      window.localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(val));
    } catch {
      // ignore storage quota
    }
  },
  { deep: true },
);

const activeFieldKey = ref<string>('displayName');

const INSPECTOR_MAP: Record<string, { title: string; tag: string; desc: string }> = {
  displayName: {
    title: 'Имя и фамилия',
    tag: 'PROFILE',
    desc: 'Имя, отображаемое в договоре, заявках на ремонт и в 3D-чате жильцов.',
  },
  gender: {
    title: 'Пол и портрет',
    tag: 'AVATAR',
    desc: 'Автоматически обновляет портрет-аватар справа и базовый силуэт 3D-персонажа.',
  },
  city: {
    title: 'Город проживания',
    tag: 'LOCATION',
    desc: 'Используется для подбора районов Дананга, маршрутов до аэропорта и локальных уведомлений.',
  },
  phone: {
    title: 'Телефон / Zalo / WhatsApp',
    tag: 'CONTACT',
    desc: 'Контакт для быстрого Online Check-in, выдачи PIN-кода смарт-замка и связи с мастером.',
  },
  visaType: {
    title: 'Тип визы (Tạm trú)',
    tag: 'VISA',
    desc: 'Данные автоматически подставляются в анкету регистрации иностранца по месту жительства во Вьетнаме.',
  },
  birthDate: {
    title: 'День рождения',
    tag: 'CHECK-IN',
    desc: 'Дата рождения для паспортной анкеты заселения и продления договора.',
  },
  telegram: {
    title: 'Telegram уведомления',
    tag: 'BOT SYNC',
    desc: 'Мгновенные оповещения о статусе бронирований, платежей и ответов поддержки.',
  },
};

const inspectorInfo = computed(() => {
  if (activeTab.value === 'bookings') {
    return {
      title: 'Бронирования и Check-in',
      tag: 'BOOKINGS',
      desc: 'Все активные брони, цифровые PIN-коды от смарт-замка и история заселений по дому Lê Am 178.',
    };
  }
  if (activeTab.value === 'favorites') {
    return {
      title: 'Избранные апартаменты',
      tag: 'WISHLIST',
      desc: 'Быстрое сравнение сохранённых юнитов, переход в 3D-осмотр этажа и расчёт аренды.',
    };
  }
  if (activeTab.value === 'tickets') {
    return {
      title: 'Обращения в CRM',
      tag: 'SERVICE',
      desc: 'Заявки на ремонт, обслуживание и предложения напрямую уходят в Кабинет компании (CRM).',
    };
  }
  if (activeTab.value === 'avatar') {
    return {
      title: '3D-аватар и чат жильцов',
      tag: '3D WORLD',
      desc: 'Настройка внешности персонажа для 3D-прогулки по Данангу и прямой чат с собственником.',
    };
  }
  return INSPECTOR_MAP[activeFieldKey.value] ?? INSPECTOR_MAP.displayName;
});

const portraitImage = computed(() => getGenderAvatarImage(profile.gender));
const activeTenant = computed(() => tenants.value[0]);

const favoriteApartments = computed(() =>
  apartments.value.filter((a) => favoriteIds.value.includes(a.id)),
);

const connectedSocialCount = computed(() => {
  let count = 0;
  if (user.value?.authProvider && user.value.authProvider !== 'email') count += 1;
  if (profile.telegram.trim()) count += 1;
  return Math.min(4, count);
});

const avatarConfigured = computed(() => Boolean(profile.outfitColor && profile.hairStyle));

// Tickets & Chat forms
const ticketKind = ref<TicketKind>('maintenance');
const ticketTitle = ref('');
const ticketMessage = ref('');
const ticketSubmitted = ref(false);
const chatInput = ref('');

function submitTicket(): void {
  if (!ticketTitle.value.trim() || !ticketMessage.value.trim()) return;
  createTicket({
    kind: ticketKind.value,
    title: ticketTitle.value,
    message: ticketMessage.value,
    authorName: profile.displayName || 'Жилец',
    apartmentCode: activeTenant.value?.apartmentCode || '201',
    priority: ticketKind.value === 'maintenance' ? 'high' : 'medium',
  });
  ticketTitle.value = '';
  ticketMessage.value = '';
  ticketSubmitted.value = true;
  setTimeout(() => {
    ticketSubmitted.value = false;
  }, 2400);
}

function submitChat(): void {
  if (!chatInput.value.trim()) return;
  sendChatMessage({
    sender: 'guest',
    authorName: profile.displayName || 'Жилец',
    apartmentCode: activeTenant.value?.apartmentCode || '201',
    text: chatInput.value,
  });
  chatInput.value = '';
}

function stepTab(delta: -1 | 1): void {
  const idx = TAB_ORDER.indexOf(activeTab.value);
  const next = (idx + delta + TAB_ORDER.length) % TAB_ORDER.length;
  activeTab.value = TAB_ORDER[next];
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
    emit('backHome');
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

async function handleLogout(): Promise<void> {
  await logout();
  emit('backHome');
}
</script>

<template>
  <section :class="accountClasses.shell">
    <!-- Top Console Header -->
    <header :class="accountClasses.topBar">
      <div class="flex items-center gap-3.5">
        <div :class="accountClasses.avatarIcon">
          <User class="size-5" />
        </div>
        <div>
          <div class="flex flex-wrap items-center gap-2">
            <h1 :class="accountClasses.userName">
              {{ profile.displayName || user?.displayName || 'Konstantin Medvedev' }}
            </h1>
            <span :class="accountClasses.verifiedBadge">Подтверждён</span>
          </div>
          <p :class="accountClasses.userSub">
            {{ user?.email || 'medvedev.vue@gmail.com' }} · {{ user?.authProvider ? user.authProvider.toUpperCase() + ' ID' : 'Google ID' }} · Собственник / Жилец
          </p>
        </div>
      </div>

      <div :class="accountClasses.topActions">
        <button type="button" :class="accountClasses.btnDark" @click="emit('openCrm')">
          <Briefcase class="size-3.5 text-sky-400" />
          <span>Кабинет CRM</span>
        </button>
        <button type="button" :class="accountClasses.btnCyan" @click="emit('openCheckIn')">
          <Smartphone class="size-3.5" />
          <span>Check-in Online</span>
        </button>
        <button v-if="user" type="button" :class="accountClasses.btnDark" @click="handleLogout">
          <LogOut class="size-3.5" />
          <span>{{ t('account.logout') }}</span>
        </button>
        <button v-else type="button" :class="accountClasses.btnDark" @click="openAuthModal">
          <span>{{ t('nav.signIn') }}</span>
        </button>
        <button type="button" :class="accountClasses.btnDark" @click="emit('backHome')">
          <span :class="accountClasses.keycap">ESC</span>
          <span>На главную</span>
        </button>
      </div>
    </header>

    <!-- Telemetry Strip -->
    <div :class="accountClasses.telemetryBar">
      <span>Бронирования: <strong class="font-mono text-white">{{ bookings.length }}</strong></span>
      <span>·</span>
      <span>Избранное: <strong class="font-mono text-white">{{ favoriteApartments.length }}</strong></span>
      <span>·</span>
      <span>Обращения: <strong class="font-mono text-white">{{ tickets.length }}</strong></span>
      <span>·</span>
      <span>
        3D Avatar:
        <strong class="font-semibold text-[#00A8E8]">{{ avatarConfigured ? 'Настроен' : 'Не задан' }}</strong>
      </span>
    </div>

    <!-- Console Tab Navigation (L1 / Q ... E / R1) -->
    <nav :class="accountClasses.tabsBar" aria-label="Разделы кабинета жильца">
      <button type="button" :class="accountClasses.shoulderBtn" @click="stepTab(-1)">L1 / Q</button>

      <div :class="accountClasses.tabsTrack">
        <button
          type="button"
          :class="activeTab === 'profile' ? accountClasses.tabBtnActive : accountClasses.tabBtnIdle"
          @click="activeTab = 'profile'"
        >
          <User class="size-3.5" />
          <span>Профиль и вход</span>
        </button>
        <button
          type="button"
          :class="activeTab === 'bookings' ? accountClasses.tabBtnActive : accountClasses.tabBtnIdle"
          @click="activeTab = 'bookings'"
        >
          <Calendar class="size-3.5" />
          <span>Бронирования</span>
          <span class="font-mono opacity-75">{{ bookings.length }}</span>
        </button>
        <button
          type="button"
          :class="activeTab === 'favorites' ? accountClasses.tabBtnActive : accountClasses.tabBtnIdle"
          @click="activeTab = 'favorites'"
        >
          <Heart class="size-3.5" />
          <span>Избранное</span>
          <span class="font-mono opacity-75">{{ favoriteApartments.length }}</span>
        </button>
        <button
          type="button"
          :class="activeTab === 'tickets' ? accountClasses.tabBtnActive : accountClasses.tabBtnIdle"
          @click="activeTab = 'tickets'"
        >
          <Wrench class="size-3.5" />
          <span>Обращения</span>
          <span class="font-mono opacity-75">{{ tickets.length }}</span>
        </button>
        <button
          type="button"
          :class="activeTab === 'avatar' ? accountClasses.tabBtnActive : accountClasses.tabBtnIdle"
          @click="activeTab = 'avatar'"
        >
          <Sparkles class="size-3.5" />
          <span>3D-аватар и чат</span>
        </button>
      </div>

      <button type="button" :class="accountClasses.shoulderBtn" @click="stepTab(1)">E / R1</button>
    </nav>

    <!-- Main 2-Column Console Split -->
    <div :class="accountClasses.bodySplit">
      <!-- LEFT PANE -->
      <div :class="accountClasses.leftPane">
        <!-- TAB 1: PROFILE & LOGIN -->
        <template v-if="activeTab === 'profile'">
          <!-- Mobile Portrait & Quick Status Card (visible < lg where right inspector column collapses) -->
          <div class="overflow-hidden rounded-[4px] border border-[#16273B] bg-[#0A111C] lg:hidden">
            <div class="flex items-center gap-3.5 p-3.5">
              <div class="relative size-16 shrink-0 overflow-hidden rounded-[4px] border border-[#1E334D]">
                <img :src="portraitImage" :alt="profile.displayName" class="h-full w-full object-cover object-top" />
              </div>
              <div class="min-w-0 flex-1">
                <div class="flex items-center gap-2">
                  <span class="truncate font-serif text-base font-bold text-white">{{ profile.displayName }}</span>
                  <span class="rounded-[2px] bg-[#00A8E8]/20 px-1.5 py-0.5 text-[9px] font-bold text-sky-300 uppercase">
                    {{ profile.gender === 'male' ? 'М' : 'Ж' }}
                  </span>
                </div>
                <div class="mt-0.5 truncate text-xs text-slate-400">
                  {{ profile.city || 'Дананг' }} · {{ profile.visaType }}
                </div>
                <div class="mt-1 flex items-center gap-3 text-[11px] text-sky-300">
                  <span>Unit {{ activeTenant?.apartmentCode || '201' }}</span>
                  <span>·</span>
                  <span>Соцсети: {{ connectedSocialCount }}/4</span>
                </div>
              </div>
            </div>
          </div>

          <div :class="accountClasses.sectionHeader">ЛИЧНЫЕ ДАННЫЕ ЖИЛЬЦА</div>

          <div
            :class="activeFieldKey === 'displayName' ? accountClasses.consoleRowActive : accountClasses.consoleRow"
            @mouseenter="activeFieldKey = 'displayName'"
            @focusin="activeFieldKey = 'displayName'"
          >
            <div>
              <div :class="accountClasses.rowLabel">Имя и фамилия</div>
              <div :class="accountClasses.rowSub">Отображается в бронях, договоре и обращениях</div>
            </div>
            <input v-model="profile.displayName" type="text" :class="accountClasses.consoleInput" />
          </div>

          <div
            :class="activeFieldKey === 'gender' ? accountClasses.consoleRowActive : accountClasses.consoleRow"
            @mouseenter="activeFieldKey = 'gender'"
            @focusin="activeFieldKey = 'gender'"
          >
            <div>
              <div :class="accountClasses.rowLabel">Пол</div>
              <div :class="accountClasses.rowSub">Автоматически обновляет портрет-аватар справа</div>
            </div>
            <div :class="accountClasses.genderWrap">
              <button
                type="button"
                :class="profile.gender === 'male' ? accountClasses.genderActive : accountClasses.genderIdle"
                @click="profile.gender = 'male'"
              >
                Мужской
              </button>
              <button
                type="button"
                :class="profile.gender === 'female' ? accountClasses.genderActive : accountClasses.genderIdle"
                @click="profile.gender = 'female'"
              >
                Женский
              </button>
            </div>
          </div>

          <div
            :class="activeFieldKey === 'city' ? accountClasses.consoleRowActive : accountClasses.consoleRow"
            @mouseenter="activeFieldKey = 'city'"
            @focusin="activeFieldKey = 'city'"
          >
            <div>
              <div :class="accountClasses.rowLabel">Город</div>
              <div :class="accountClasses.rowSub">Город проживания / релокации</div>
            </div>
            <div class="flex w-full items-center gap-2 sm:w-auto">
              <MapPin class="size-4 shrink-0 text-slate-400" />
              <input v-model="profile.city" type="text" :class="accountClasses.consoleInput" />
            </div>
          </div>

          <div
            :class="activeFieldKey === 'phone' ? accountClasses.consoleRowActive : accountClasses.consoleRow"
            @mouseenter="activeFieldKey = 'phone'"
            @focusin="activeFieldKey = 'phone'"
          >
            <div>
              <div :class="accountClasses.rowLabel">Телефон / Zalo / WhatsApp</div>
              <div :class="accountClasses.rowSub">Для быстрого Check-in и мастера</div>
            </div>
            <div class="flex w-full items-center gap-2 sm:w-auto">
              <Phone class="size-4 shrink-0 text-slate-400" />
              <input v-model="profile.phone" type="tel" placeholder="+84 ..." :class="accountClasses.consoleInput" />
            </div>
          </div>

          <div
            :class="activeFieldKey === 'visaType' ? accountClasses.consoleRowActive : accountClasses.consoleRow"
            @mouseenter="activeFieldKey = 'visaType'"
            @focusin="activeFieldKey = 'visaType'"
          >
            <div>
              <div :class="accountClasses.rowLabel">Тип визы</div>
              <div :class="accountClasses.rowSub">Для регистрации проживания (Tạm trú)</div>
            </div>
            <select v-model="profile.visaType" :class="accountClasses.consoleInput">
              <option value="E-Visa 90 дней">E-Visa 90 дней</option>
              <option value="Безвиз 45 дней">Безвиз 45 дней</option>
              <option value="TRC / ВНЖ">TRC / ВНЖ</option>
              <option value="Рабочая виза DN/LD">Рабочая виза DN/LD</option>
            </select>
          </div>

          <div
            :class="activeFieldKey === 'birthDate' ? accountClasses.consoleRowActive : accountClasses.consoleRow"
            @mouseenter="activeFieldKey = 'birthDate'"
            @focusin="activeFieldKey = 'birthDate'"
          >
            <div>
              <div :class="accountClasses.rowLabel">День рождения</div>
              <div :class="accountClasses.rowSub">Дата рождения для анкеты Check-in</div>
            </div>
            <input v-model="profile.birthDate" type="date" :class="accountClasses.consoleInput" />
          </div>

          <div
            :class="activeFieldKey === 'telegram' ? accountClasses.consoleRowActive : accountClasses.consoleRow"
            @mouseenter="activeFieldKey = 'telegram'"
            @focusin="activeFieldKey = 'telegram'"
          >
            <div>
              <div :class="accountClasses.rowLabel">Telegram</div>
              <div :class="accountClasses.rowSub">Уведомления по брони и заявкам</div>
            </div>
            <input v-model="profile.telegram" type="text" placeholder="@username" :class="accountClasses.consoleInput" />
          </div>

          <div :class="accountClasses.sectionHeader" class="pt-3">СПОСОБЫ ВХОДА (GOOGLE · ЯНДЕКС · TELEGRAM · FACEBOOK)</div>
          <div :class="accountClasses.consoleRow">
            <div>
              <div :class="accountClasses.rowLabel">Привязанные провайдеры входа</div>
              <div :class="accountClasses.rowSub">
                Доступно провайдеров: Google, Яндекс ({{ providerStatus.yandex ? 'активен' : 'настройка' }}), Telegram ({{ providerStatus.telegram ? 'активен' : 'настройка' }}), Facebook ({{ providerStatus.facebook ? 'активен' : 'настройка' }})
              </div>
            </div>
            <button type="button" :class="accountClasses.btnDark" @click="openAuthModal">
              <span>Настроить вход</span>
            </button>
          </div>
        </template>

        <!-- TAB 2: BOOKINGS & CHECK-INS -->
        <template v-else-if="activeTab === 'bookings'">
          <div :class="accountClasses.sectionHeader">АКТИВНЫЕ БРОНИРОВАНИЯ И CHECK-IN PIN</div>

          <div v-if="bookings.length === 0" :class="accountClasses.consoleRow">
            <div>
              <div :class="accountClasses.rowLabel">Активный договор: Unit {{ activeTenant?.apartmentCode || '201' }}</div>
              <div :class="accountClasses.rowSub">
                {{ building.name }} · {{ building.address }} · до {{ activeTenant?.leaseEnd || '2027-04-01' }}
              </div>
            </div>
            <span :class="accountClasses.paidBadge">{{ formatUsd(activeTenant?.monthlyRentUsd || 620) }} / мес</span>
          </div>

          <div v-for="bk in bookings" :key="bk.id" :class="accountClasses.consoleRow">
            <div>
              <div :class="accountClasses.rowLabel">Unit {{ bk.apartmentCode }} · {{ bk.guestName }}</div>
              <div :class="accountClasses.rowSub">{{ bk.checkIn }} → {{ bk.checkOut }} · {{ bk.guests }} гост.</div>
            </div>
            <span :class="accountClasses.paidBadge">{{ formatUsd(bk.totalUsd) }}</span>
          </div>

          <div :class="accountClasses.sectionHeader" class="pt-3">ЦИФРОВЫЕ PIN-КОДЫ ONLINE CHECK-IN</div>
          <div v-if="checkIns.length === 0" :class="accountClasses.consoleRow">
            <div>
              <div :class="accountClasses.rowLabel">PIN-код ещё не выпущен</div>
              <div :class="accountClasses.rowSub">Пройдите Online Check-in для мгновенного заселения по смарт-замку</div>
            </div>
            <button type="button" :class="accountClasses.btnCyan" @click="emit('openCheckIn')">
              <span>Оформить Check-in</span>
            </button>
          </div>
          <div v-for="ci in checkIns" :key="ci.id" :class="accountClasses.consoleRow">
            <div>
              <div :class="accountClasses.rowLabel">Unit {{ ci.apartmentCode }} · {{ ci.fullName }}</div>
              <div :class="accountClasses.rowSub">{{ ci.arrivalDate }} · Паспорт {{ ci.passportNumber }}</div>
            </div>
            <span :class="accountClasses.blueBadge">PIN {{ ci.pinCode }}</span>
          </div>
        </template>

        <!-- TAB 3: FAVORITES -->
        <template v-else-if="activeTab === 'favorites'">
          <div :class="accountClasses.sectionHeader">СОХРАНЁННЫЕ КВАРТИРЫ ({{ favoriteApartments.length }})</div>
          <div v-if="favoriteApartments.length === 0" :class="accountClasses.consoleRow">
            <div>
              <div :class="accountClasses.rowLabel">Список избранного пуст</div>
              <div :class="accountClasses.rowSub">Отметьте понравившиеся квартиры сердечком на главной странице</div>
            </div>
            <button type="button" :class="accountClasses.btnDark" @click="emit('backHome')">
              <span>В каталог</span>
            </button>
          </div>
          <button
            v-for="apt in favoriteApartments"
            :key="apt.id"
            type="button"
            :class="accountClasses.consoleRow"
            class="w-full text-left"
            @click="emit('selectApartment', apt.id)"
          >
            <div>
              <div :class="accountClasses.rowLabel">Unit {{ apt.code }} · {{ apt.title }}</div>
              <div :class="accountClasses.rowSub">{{ apt.areaSqm }} m² · {{ apt.bedrooms }} BR · {{ apt.viewLabel }}</div>
            </div>
            <span :class="accountClasses.blueBadge">{{ formatUsd(apt.priceMonthlyUsd) }} / мес</span>
          </button>
        </template>

        <!-- TAB 4: TICKETS -->
        <template v-else-if="activeTab === 'tickets'">
          <div :class="accountClasses.sectionHeader">НОВОЕ ОБРАЩЕНИЕ В CRM КОМПАНИИ</div>
          <form :class="accountClasses.consoleRow" class="flex-col items-stretch gap-3" @submit.prevent="submitTicket">
            <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <select v-model="ticketKind" :class="accountClasses.consoleInput" class="!w-full">
                <option value="maintenance">Техническая заявка / ремонт</option>
                <option value="complaint">Жалоба</option>
                <option value="suggestion">Предложение по дому</option>
              </select>
              <input
                v-model="ticketTitle"
                type="text"
                required
                placeholder="Тема обращения..."
                :class="accountClasses.consoleInput"
                class="!w-full"
              />
            </div>
            <textarea
              v-model="ticketMessage"
              rows="3"
              required
              placeholder="Опишите проблему или пожелание..."
              :class="accountClasses.consoleTextarea"
            />
            <div class="flex items-center justify-between gap-2">
              <span v-if="ticketSubmitted" class="text-xs font-semibold text-emerald-400">
                ✓ Отправлено в Кабинет CRM!
              </span>
              <span v-else class="text-xs text-slate-400">Синхронизация с CRM в реальном времени</span>
              <button type="submit" :class="accountClasses.btnCyan">
                <Wrench class="size-3.5" />
                <span>Создать заявку</span>
              </button>
            </div>
          </form>

          <div :class="accountClasses.sectionHeader" class="pt-3">МОИ ОБРАЩЕНИЯ ({{ tickets.length }})</div>
          <div v-for="tkt in tickets" :key="tkt.id" :class="accountClasses.consoleRow">
            <div class="max-w-xl">
              <div :class="accountClasses.rowLabel">Кв. {{ tkt.apartmentCode }} · {{ tkt.title }}</div>
              <div :class="accountClasses.rowSub">{{ tkt.message }}</div>
              <div class="mt-1 text-[11px] text-sky-400">{{ tkt.authorName }} · {{ tkt.createdAt }}</div>
            </div>
            <span
              :class="
                tkt.status === 'resolved'
                  ? accountClasses.paidBadge
                  : tkt.status === 'in_progress'
                    ? accountClasses.blueBadge
                    : accountClasses.pendingBadge
              "
            >
              {{ tkt.status === 'resolved' ? 'Решено' : tkt.status === 'in_progress' ? 'В работе' : 'Новое' }}
            </span>
          </div>
        </template>

        <!-- TAB 5: 3D AVATAR & LIVE CHAT -->
        <template v-else>
          <div :class="accountClasses.sectionHeader">НАСТРОЙКА 3D-АВАТАРА ДЛЯ ПРОГУЛКИ ПО ДАНАНГУ</div>
          <div :class="accountClasses.consoleRow">
            <div>
              <div :class="accountClasses.rowLabel">Оттенок кожи</div>
              <div :class="accountClasses.rowSub">Отображается в 3D-прогулке</div>
            </div>
            <div class="flex items-center gap-2">
              <button
                v-for="hex in SKIN_TONES"
                :key="hex"
                type="button"
                class="size-7 rounded-[3px] border-2 transition"
                :class="profile.skinTone === hex ? 'border-[#00A8E8] scale-110' : 'border-white/20'"
                :style="{ backgroundColor: hex }"
                @click="profile.skinTone = hex"
              />
            </div>
          </div>

          <div :class="accountClasses.consoleRow">
            <div>
              <div :class="accountClasses.rowLabel">Цвет одежды</div>
              <div :class="accountClasses.rowSub">Куртка / рубашка 3D-персонажа</div>
            </div>
            <div class="flex items-center gap-2">
              <button
                v-for="hex in OUTFIT_COLORS"
                :key="hex"
                type="button"
                class="size-7 rounded-[3px] border-2 transition"
                :class="profile.outfitColor === hex ? 'border-[#00A8E8] scale-110' : 'border-white/20'"
                :style="{ backgroundColor: hex }"
                @click="profile.outfitColor = hex"
              />
            </div>
          </div>

          <div :class="accountClasses.consoleRow">
            <div>
              <div :class="accountClasses.rowLabel">Причёска и аксессуары</div>
              <div :class="accountClasses.rowSub">Запустите 3D FPS Tour, чтобы увидеть персонажа</div>
            </div>
            <div class="flex flex-wrap items-center gap-2">
              <select v-model="profile.hairStyle" :class="accountClasses.consoleInput" class="!w-32">
                <option value="short">Короткая</option>
                <option value="long">Длинная</option>
                <option value="bob">Каре</option>
                <option value="cap">Кепка</option>
              </select>
              <select v-model="profile.accessory" :class="accountClasses.consoleInput" class="!w-32">
                <option value="none">Без аксесс.</option>
                <option value="glasses">Очки</option>
                <option value="tote">Сумка</option>
              </select>
              <button type="button" :class="accountClasses.btnCyan" @click="emit('openFpsTour')">
                <span>В 3D-тур</span>
              </button>
            </div>
          </div>

          <div :class="accountClasses.sectionHeader" class="pt-3">ПРЯМОЙ ЧАТ С СОБСТВЕННИКОМ И ПОДДЕРЖКОЙ</div>
          <div :class="accountClasses.consoleRow" class="flex-col items-stretch gap-3">
            <div class="flex max-h-60 flex-col gap-2 overflow-y-auto pr-1">
              <div
                v-for="msg in chatMessages"
                :key="msg.id"
                class="max-w-[85%] rounded-[4px] border px-3.5 py-2.5 text-xs"
                :class="
                  msg.sender === 'guest'
                    ? 'self-end border-[#00A8E8]/50 bg-[#00A8E8]/18 text-white'
                    : 'self-start border-[#1E334D] bg-[#070D16] text-slate-200'
                "
              >
                <div class="mb-0.5 text-[10px] font-bold text-sky-300">{{ msg.authorName }} · {{ msg.timestamp }}</div>
                <p>{{ msg.text }}</p>
              </div>
            </div>
            <form class="flex items-center gap-2" @submit.prevent="submitChat">
              <input
                v-model="chatInput"
                type="text"
                placeholder="Написать собственнику..."
                :class="accountClasses.consoleInput"
                class="!w-full flex-1"
              />
              <button type="submit" :class="accountClasses.btnCyan" :disabled="!chatInput.trim()">
                <Send class="size-3.5" />
                <span>Отправить</span>
              </button>
            </form>
          </div>
        </template>
      </div>

      <!-- RIGHT INSPECTOR & PORTRAIT COLUMN -->
      <aside :class="accountClasses.rightPane">
        <div :class="accountClasses.inspectorCard">
          <div :class="accountClasses.inspectorHead">
            <span :class="accountClasses.inspectorEyebrow">Инспектор</span>
            <span :class="accountClasses.inspectorTag">{{ inspectorInfo.tag }}</span>
          </div>
          <h2 class="mt-2 font-serif text-base font-bold text-white">{{ inspectorInfo.title }}</h2>
          <div class="text-[11px] font-medium text-slate-400">Resident Console</div>
          <p class="mt-2.5 text-xs leading-relaxed text-slate-300">
            {{ inspectorInfo.desc }}
          </p>
        </div>

        <div :class="accountClasses.portraitCard">
          <div :class="accountClasses.portraitMedia">
            <img :src="portraitImage" :alt="profile.displayName" :class="accountClasses.portraitImg" />
            <span :class="accountClasses.portraitBadge">
              {{ profile.gender === 'male' ? 'МУЖСКОЙ' : 'ЖЕНСКИЙ' }}
            </span>
            <div :class="accountClasses.portraitOverlay">
              <div class="font-serif text-base font-bold text-white">
                {{ profile.displayName || 'Konstantin Medvedev' }}
              </div>
              <div class="mt-0.5 flex items-center gap-1.5 text-[11px] text-slate-300">
                <MapPin class="size-3 text-[#00A8E8]" />
                <span>{{ profile.city || 'Дананг' }} · {{ profile.visaType }}</span>
              </div>
            </div>
          </div>

          <div :class="accountClasses.kvList">
            <div :class="accountClasses.kvRow">
              <span class="text-slate-400">Телефон</span>
              <span class="font-medium text-slate-100">{{ profile.phone || 'Не указан' }}</span>
            </div>
            <div :class="accountClasses.kvRow">
              <span class="text-slate-400">День рождения</span>
              <span class="font-medium text-slate-100">{{ profile.birthDate || 'Не указана' }}</span>
            </div>
            <div :class="accountClasses.kvRow">
              <span class="text-slate-400">Подключено соцсетей</span>
              <span class="font-mono font-bold text-[#00A8E8]">{{ connectedSocialCount }} / 4</span>
            </div>
          </div>
        </div>

        <div :class="accountClasses.inspectorCard">
          <div class="text-xs font-bold text-[#00A8E8]">Статус проживания</div>
          <div class="mt-2 space-y-1.5 text-xs text-slate-300">
            <div class="flex justify-between">
              <span class="text-slate-400">Объект</span>
              <span class="font-semibold text-white">{{ building.name }}</span>
            </div>
            <div class="flex justify-between">
              <span class="text-slate-400">Юнит</span>
              <span class="font-mono font-bold text-sky-300">Unit {{ activeTenant?.apartmentCode || '201' }}</span>
            </div>
            <div class="flex justify-between">
              <span class="text-slate-400">Договор до</span>
              <span class="font-mono text-white">{{ activeTenant?.leaseEnd || '2027-04-01' }}</span>
            </div>
          </div>
        </div>
      </aside>
    </div>

    <!-- Bottom Console Keybindings Bar -->
    <footer :class="accountClasses.footerBar">
      <div class="flex flex-wrap items-center gap-4">
        <span class="inline-flex items-center gap-1.5">
          <span :class="accountClasses.keycap">Q / E</span>
          <span>Разделы</span>
        </span>
        <span class="inline-flex items-center gap-1.5">
          <span :class="accountClasses.keycap">ESC</span>
          <span>На главную</span>
        </span>
      </div>
      <span class="inline-flex items-center gap-1.5 font-semibold text-emerald-400">
        <ShieldCheck class="size-3.5" />
        <span>Подтверждён</span>
      </span>
    </footer>
  </section>
</template>
