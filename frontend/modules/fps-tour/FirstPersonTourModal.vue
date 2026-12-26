<script setup lang="ts">
import { computed, defineAsyncComponent, nextTick, onMounted, onUnmounted, ref, watch } from 'vue';
import { Settings, X } from 'lucide-vue-next';
import {
  FirstPersonTourEngine,
  type GraphicsPresetId,
  type TourViewpointId,
} from '@engine/index';
import type { ApartmentRecord } from '@frontend/entities/apartment';
import { useAppI18n } from '@frontend/i18n';
import { fpsTourClasses } from '@frontend/modules/fps-tour/fpsTourClasses';

const SettingsPage = defineAsyncComponent(
  () => import('@frontend/modules/settings/SettingsPage.vue'),
);

const props = defineProps<{
  open: boolean;
  apartments: ApartmentRecord[];
  activeApartmentId: string;
  graphicsPreset: GraphicsPresetId;
}>();

const emit = defineEmits<{
  (e: 'close'): void;
  (e: 'changeApartment', id: string): void;
}>();

const { t } = useAppI18n();
const stageRef = ref<HTMLDivElement | null>(null);
const settingsOpen = ref(false);
let engine: FirstPersonTourEngine | null = null;

const activeApt = computed(
  () => props.apartments.find((a) => a.id === props.activeApartmentId) || props.apartments[0],
);

const viewpoints: Array<{ id: TourViewpointId; label: string }> = [
  { id: 'entry', label: 'Вход' },
  { id: 'living', label: 'Гостиная' },
  { id: 'kitchen', label: 'Кухня' },
  { id: 'bedroom', label: 'Спальня' },
  { id: 'balcony', label: 'Балкон' },
];

function teardown(): void {
  engine?.dispose();
  engine = null;
}

async function mountTour(): Promise<void> {
  teardown();
  if (!props.open || !activeApt.value) return;
  await nextTick();
  if (!stageRef.value) return;
  engine = new FirstPersonTourEngine(stageRef.value, activeApt.value, props.graphicsPreset);
}

function onTourKeyDown(e: KeyboardEvent): void {
  if (!props.open) return;
  if (e.key === 'Escape') {
    e.preventDefault();
    e.stopImmediatePropagation();
    settingsOpen.value = !settingsOpen.value;
  }
}

watch(() => [props.open, props.activeApartmentId, props.graphicsPreset], () => {
  void mountTour();
});

onMounted(() => {
  window.addEventListener('keydown', onTourKeyDown, true);
  if (props.open) {
    void mountTour();
  }
});

onUnmounted(() => {
  window.removeEventListener('keydown', onTourKeyDown, true);
  teardown();
});
</script>

<template>
  <Teleport to="body">
    <div v-if="open && activeApt" :class="fpsTourClasses.backdrop">
      <div :class="fpsTourClasses.topBar">
        <div>
          <div :class="fpsTourClasses.title">
            {{ t('tour.title') }} · Unit {{ activeApt.code }} ({{ activeApt.areaSqm }} m²)
          </div>
          <div :class="fpsTourClasses.sub">{{ t('tour.controlsHint') }} · ESC — игровые настройки</div>
        </div>

        <div class="flex items-center gap-2">
          <select
            :value="activeApt.id"
            class="h-8 rounded-lg border border-white/15 bg-white/10 px-2.5 text-xs text-white outline-none"
            @change="emit('changeApartment', ($event.target as HTMLSelectElement).value)"
          >
            <option v-for="a in apartments" :key="a.id" :value="a.id" class="bg-slate-900 text-white">
              Unit {{ a.code }} — {{ a.title }}
            </option>
          </select>

          <button
            type="button"
            class="inline-flex h-8 items-center gap-1.5 rounded-lg border border-sky-400/40 bg-sky-500/15 px-2.5 text-xs font-semibold text-sky-200 transition hover:bg-sky-500/25"
            @click="settingsOpen = true"
          >
            <Settings class="size-3.5" />
            <span>Настройки (ESC)</span>
          </button>

          <button type="button" :class="fpsTourClasses.exitBtn" @click="emit('close')">
            <X class="size-3.5" />
            <span>{{ t('tour.exit') }}</span>
          </button>
        </div>
      </div>

      <div :class="fpsTourClasses.stage">
        <div ref="stageRef" class="h-full w-full" />

        <div :class="fpsTourClasses.bottomBar">
          <div :class="fpsTourClasses.pillGroup">
            <button
              v-for="vp in viewpoints"
              :key="vp.id"
              type="button"
              :class="fpsTourClasses.tpBtn"
              @click="engine?.teleportTo(vp.id)"
            >
              {{ vp.label }}
            </button>
          </div>
        </div>
      </div>

      <!-- In-Game ESC Pause & Settings Console Overlay -->
      <div v-if="settingsOpen" class="fixed inset-0 z-[310]">
        <SettingsPage
          :is-overlay="true"
          return-label="Вернуться в 3D-тур"
          @back="settingsOpen = false"
          @open-resident-cabinet="settingsOpen = false; emit('close')"
          @open-crm="settingsOpen = false; emit('close')"
          @open-admin="settingsOpen = false; emit('close')"
        />
      </div>
    </div>
  </Teleport>
</template>
