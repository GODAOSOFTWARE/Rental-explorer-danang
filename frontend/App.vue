<script setup lang="ts">
import { computed, defineAsyncComponent, onMounted, onUnmounted, ref } from 'vue';
import { initAccountStore } from '@frontend/stores/useAccountStore';
import { useResidenceStore } from '@frontend/stores/useResidenceStore';
import { useGameSettingsStore } from '@frontend/stores/useGameSettingsStore';
import TopBar, { type AppRouteId, type CatalogFilterPayload } from '@frontend/modules/layout/TopBar.vue';
import MobileBottomDock from '@frontend/modules/layout/MobileBottomDock.vue';
import HomePortalPage from '@frontend/modules/home/HomePortalPage.vue';
import ApartmentSheet from '@frontend/modules/explorer/ApartmentSheet.vue';
import AuthModal from '@frontend/modules/auth/AuthModal.vue';
import OnlineCheckInModal from '@frontend/modules/checkin/OnlineCheckInModal.vue';
import type { ResidentCabinetTab } from '@frontend/modules/account/AccountPage.vue';
import type { MapFocusTarget, OmniSearchItem } from '@frontend/modules/search/omniSearchIndex';

// Code-splitting тяжёлых модулей (MapLibre GL, Three.js 3D и консольных экранов)
const SatelliteDistrictMap = defineAsyncComponent(
  () => import('@frontend/modules/map/SatelliteDistrictMap.vue'),
);
const ExplorerPage = defineAsyncComponent(
  () => import('@frontend/modules/explorer/ExplorerPage.vue'),
);
const FirstPersonTourModal = defineAsyncComponent(
  () => import('@frontend/modules/fps-tour/FirstPersonTourModal.vue'),
);
const AccountPage = defineAsyncComponent(
  () => import('@frontend/modules/account/AccountPage.vue'),
);
const CompanyCrmPage = defineAsyncComponent(
  () => import('@frontend/modules/crm/CompanyCrmPage.vue'),
);
const AdminConsolePage = defineAsyncComponent(
  () => import('@frontend/modules/admin/AdminConsolePage.vue'),
);
const SettingsPage = defineAsyncComponent(
  () => import('@frontend/modules/settings/SettingsPage.vue'),
);

const { apartments } = useResidenceStore();
const { settings } = useGameSettingsStore();

const graphicsPreset = computed(() => settings.value.graphicsPreset);

const route = ref<AppRouteId>('home');
const previousRoute = ref<AppRouteId>('home');
const residentTab = ref<ResidentCabinetTab>('profile');
const searchQuery = ref('');
const catalogFilter = ref<CatalogFilterPayload | null>(null);
const selectedApartmentId = ref<string | null>(null);
const mapFocusTarget = ref<MapFocusTarget | null>(null);
const checkInOpen = ref(false);
const fpsTourOpen = ref(false);
const fpsTourAptId = ref<string>(apartments.value[0]?.id || 'apt-101');

const selectedApartment = computed(
  () => apartments.value.find((a) => a.id === selectedApartmentId.value) || null,
);

const settingsReturnLabel = computed(() => {
  if (previousRoute.value === 'map') return 'Вернуться на 3D-карту';
  if (previousRoute.value === 'building') return 'Вернуться в 3D-дом';
  return 'На главную';
});

let unsubAuth: (() => void) | null = null;

onMounted(() => {
  unsubAuth = initAccountStore();
});

onUnmounted(() => {
  unsubAuth?.();
});

function navigateTo(next: AppRouteId): void {
  if (next === 'settings' && route.value !== 'settings') {
    previousRoute.value = route.value;
  }
  if (next === 'account') {
    residentTab.value = 'profile';
  }
  route.value = next;
}

function exitSettings(): void {
  route.value = previousRoute.value === 'settings' ? 'home' : previousRoute.value;
}

function openSupportChat(): void {
  residentTab.value = 'avatar';
  route.value = 'account';
}

function openFpsTour(aptId?: string): void {
  const target = aptId || selectedApartmentId.value || apartments.value[0]?.id;
  if (target) fpsTourAptId.value = target;
  fpsTourOpen.value = true;
}

function handleInnerSearch(payload: CatalogFilterPayload): void {
  catalogFilter.value = payload;
  route.value = 'home';
}

function handleOmniSelect(item: OmniSearchItem): void {
  switch (item.action.type) {
    case 'apartment':
      selectedApartmentId.value = item.action.apartmentId;
      break;
    case 'map-focus':
      mapFocusTarget.value = item.action.target;
      route.value = 'map';
      break;
    case 'navigate':
      if (item.action.route !== 'map') {
        mapFocusTarget.value = null;
      }
      navigateTo(item.action.route);
      break;
    case 'open-checkin':
      checkInOpen.value = true;
      break;
    case 'open-fps-tour':
      openFpsTour(item.action.apartmentId);
      break;
  }
}
</script>

<template>
  <div class="theme-shell flex h-screen w-screen flex-col overflow-hidden bg-[var(--t-canvas)] text-[var(--t-ink)] transition-colors duration-200">
    <!-- На карте и 3D-доме плавающие плашки TopBar парят поверх 100% экрана; на Главной — по низу 1-го экрана; в игровых консолях (account, crm, admin, settings) — собственный HUD -->
    <div
      v-if="route === 'map' || route === 'building'"
      class="pointer-events-none fixed inset-x-0 top-0 z-50"
    >
      <TopBar
        :active-route="route"
        :search-query="searchQuery"
        @update:search-query="(val) => (searchQuery = val)"
        @search="handleInnerSearch"
        @navigate="navigateTo"
        @open-check-in="checkInOpen = true"
        @open-fps-tour="openFpsTour()"
        @open-support-chat="openSupportChat"
        @select-result="handleOmniSelect"
      />
    </div>

    <HomePortalPage
      v-if="route === 'home'"
      :search-query="searchQuery"
      :catalog-filter="catalogFilter"
      @update:search-query="(val) => (searchQuery = val)"
      @apply-filter="(payload) => (catalogFilter = payload)"
      @navigate="navigateTo"
      @open-map="route = 'map'"
      @open-building="route = 'building'"
      @open-check-in="checkInOpen = true"
      @open-support-chat="openSupportChat"
      @select-apartment="(id) => (selectedApartmentId = id)"
      @open-fps-tour="openFpsTour"
      @select-search-result="handleOmniSelect"
    />

    <SatelliteDistrictMap
      v-else-if="route === 'map'"
      :focus-target="mapFocusTarget"
      @open-building3-d="route = 'building'"
      @open-settings="navigateTo('settings')"
      @clear-focus="mapFocusTarget = null"
    />

    <ExplorerPage
      v-else-if="route === 'building'"
      :selected-apartment-id="selectedApartmentId"
      :graphics-preset="graphicsPreset"
      @select-apartment="(id) => (selectedApartmentId = id)"
      @open-fps-tour="openFpsTour()"
      @open-settings="navigateTo('settings')"
    />

    <AccountPage
      v-else-if="route === 'account'"
      :initial-tab="residentTab"
      @select-apartment="(id) => (selectedApartmentId = id)"
      @open-check-in="checkInOpen = true"
      @open-fps-tour="openFpsTour"
      @open-crm="route = 'crm'"
      @back-home="route = 'home'"
    />

    <CompanyCrmPage
      v-else-if="route === 'crm'"
      @open-resident-cabinet="navigateTo('account')"
      @open-fps-tour="openFpsTour"
      @open-admin="route = 'admin'"
      @back-home="route = 'home'"
    />

    <SettingsPage
      v-else-if="route === 'settings'"
      :return-label="settingsReturnLabel"
      @open-resident-cabinet="navigateTo('account')"
      @open-crm="route = 'crm'"
      @open-admin="route = 'admin'"
      @back="exitSettings"
    />

    <AdminConsolePage
      v-else
      @open-resident-cabinet="navigateTo('account')"
      @open-crm="route = 'crm'"
      @back-home="route = 'home'"
    />

    <ApartmentSheet
      :apartment="selectedApartment"
      @close="selectedApartmentId = null"
      @open-fps-tour="openFpsTour"
    />

    <FirstPersonTourModal
      v-if="fpsTourOpen"
      :open="fpsTourOpen"
      :apartments="apartments"
      :active-apartment-id="fpsTourAptId"
      :graphics-preset="graphicsPreset"
      @change-apartment="(id) => (fpsTourAptId = id)"
      @close="fpsTourOpen = false"
    />

    <OnlineCheckInModal :open="checkInOpen" @close="checkInOpen = false" />

    <AuthModal @success="navigateTo('account')" />

    <MobileBottomDock
      v-if="route !== 'map' && route !== 'account' && route !== 'crm' && route !== 'admin' && route !== 'settings'"
      :active-route="route"
      @navigate="navigateTo"
      @search="handleInnerSearch"
      @open-check-in="checkInOpen = true"
      @open-fps-tour="openFpsTour()"
      @open-support-chat="openSupportChat"
    />
  </div>
</template>
