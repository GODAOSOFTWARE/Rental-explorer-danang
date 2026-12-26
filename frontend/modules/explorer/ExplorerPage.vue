<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue';
import {
  Building2,
  Eye,
  Home,
  RotateCcw,
  Settings,
  Sun,
  Sunset,
} from 'lucide-vue-next';
import type { GraphicsPresetId, LightingMood, SceneViewMode } from '@engine/index';
import type { ApartmentStatus } from '@frontend/entities/apartment';
import { useAppI18n } from '@frontend/i18n';
import { useResidenceStore } from '@frontend/stores/useResidenceStore';
import SceneViewport from '@frontend/modules/explorer/SceneViewport.vue';
import { explorerClasses } from '@frontend/modules/explorer/explorerClasses';

defineProps<{
  selectedApartmentId: string | null;
  graphicsPreset: GraphicsPresetId;
}>();

const emit = defineEmits<{
  (e: 'selectApartment', id: string): void;
  (e: 'openFpsTour'): void;
  (e: 'openSettings'): void;
}>();

const { t } = useAppI18n();
const { apartments } = useResidenceStore();

const viewportRef = ref<InstanceType<typeof SceneViewport> | null>(null);
const sceneMode = ref<SceneViewMode>('building');
const activeFloor = ref<number | 'all'>('all');
const roofOpen = ref(true);
const lighting = ref<LightingMood>('day');
const filterStatus = ref<ApartmentStatus | 'all'>('all');

const floors: Array<number | 'all'> = ['all', 1, 2, 3, 4, 5];

function onExplorerKeyDown(e: KeyboardEvent): void {
  const target = e.target as HTMLElement | null;
  if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) {
    return;
  }
  if (e.key === 'Escape') {
    emit('openSettings');
  }
}

onMounted(() => {
  window.addEventListener('keydown', onExplorerKeyDown);
});

onUnmounted(() => {
  window.removeEventListener('keydown', onExplorerKeyDown);
});
</script>

<template>
  <div :class="explorerClasses.shell">
    <SceneViewport
      ref="viewportRef"
      :apartments="apartments"
      :mode="sceneMode"
      :active-floor="activeFloor"
      :selected-apartment-id="selectedApartmentId"
      :roof-forced-open="roofOpen"
      :lighting-mood="lighting"
      :filter-status="filterStatus"
      :graphics-preset="graphicsPreset"
      @select-apartment="(id) => emit('selectApartment', id)"
      @building-click="sceneMode = 'building'"
    />

    <!-- Top Info Pill -->
    <div :class="explorerClasses.topBar">
      <div :class="explorerClasses.hudPill">
        <Building2 class="size-4 text-amber-300" />
        <span class="font-semibold">198 Lê Ấm · 3D Three.js</span>
        <span class="text-slate-400">· {{ t('explorer.hintBuilding') }}</span>
      </div>

      <div :class="explorerClasses.hudPill">
        <button
          type="button"
          :class="sceneMode === 'city' ? explorerClasses.dockBtnActive : explorerClasses.dockBtnIdle"
          @click="sceneMode = 'city'"
        >
          <Home class="size-3.5" />
          <span>Улица 3D</span>
        </button>
        <button
          type="button"
          :class="sceneMode === 'building' ? explorerClasses.dockBtnActive : explorerClasses.dockBtnIdle"
          @click="sceneMode = 'building'"
        >
          <Building2 class="size-3.5" />
          <span>{{ t('dock.building') }}</span>
        </button>
        <button
          type="button"
          :class="explorerClasses.dockBtnIdle"
          title="Игровые настройки (ESC)"
          @click="emit('openSettings')"
        >
          <Settings class="size-3.5 text-sky-300" />
          <span>Настройки (ESC)</span>
        </button>
      </div>
    </div>

    <!-- Bottom 3D Dock -->
    <div :class="explorerClasses.bottomDock">
      <div :class="explorerClasses.dockGroup">
        <span class="px-1.5 text-[11px] font-semibold text-slate-400">{{ t('dock.floor') }}:</span>
        <button
          v-for="fl in floors"
          :key="String(fl)"
          type="button"
          :class="activeFloor === fl ? explorerClasses.dockBtnActive : explorerClasses.dockBtnIdle"
          @click="activeFloor = fl"
        >
          {{ fl === 'all' ? t('dock.all') : fl }}
        </button>
      </div>

      <div :class="explorerClasses.dockGroup">
        <button
          type="button"
          :class="roofOpen ? explorerClasses.dockBtnActive : explorerClasses.dockBtnIdle"
          @click="roofOpen = !roofOpen"
        >
          {{ roofOpen ? t('dock.closeRoof') : t('dock.openRoof') }}
        </button>

        <button
          type="button"
          :class="explorerClasses.dockBtnIdle"
          @click="lighting = lighting === 'day' ? 'golden' : 'day'"
        >
          <Sun v-if="lighting === 'day'" class="size-3.5 text-amber-300" />
          <Sunset v-else class="size-3.5 text-orange-400" />
          <span>{{ lighting === 'day' ? t('dock.day') : t('dock.sunset') }}</span>
        </button>

        <button
          type="button"
          :class="explorerClasses.dockBtnIdle"
          @click="emit('openFpsTour')"
        >
          <Eye class="size-3.5 text-sky-300" />
          <span>{{ t('dock.tour') }}</span>
        </button>

        <button
          type="button"
          :class="explorerClasses.dockBtnIdle"
          @click="viewportRef?.resetCamera()"
        >
          <RotateCcw class="size-3.5" />
        </button>
      </div>
    </div>
  </div>
</template>
