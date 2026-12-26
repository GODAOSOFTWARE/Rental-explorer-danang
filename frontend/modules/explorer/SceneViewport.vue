<script setup lang="ts">
import { onMounted, onUnmounted, ref, watch } from 'vue';
import {
  DaNangSceneEngine,
  type GraphicsPresetId,
  type LightingMood,
  type SceneViewMode,
  type StreetCameraPreset,
} from '@engine/index';
import type { ApartmentRecord, ApartmentStatus } from '@frontend/entities/apartment';

const props = defineProps<{
  apartments: ApartmentRecord[];
  mode: SceneViewMode;
  activeFloor: number | 'all';
  selectedApartmentId: string | null;
  roofForcedOpen: boolean;
  lightingMood: LightingMood;
  filterStatus: ApartmentStatus | 'all';
  graphicsPreset: GraphicsPresetId;
}>();

const emit = defineEmits<{
  (e: 'selectApartment', id: string): void;
  (e: 'buildingClick'): void;
}>();

const containerRef = ref<HTMLDivElement | null>(null);
let engine: DaNangSceneEngine | null = null;

function pushState(): void {
  engine?.updateState({
    mode: props.mode,
    activeFloor: props.activeFloor,
    selectedApartmentId: props.selectedApartmentId,
    roofForcedOpen: props.roofForcedOpen,
    lightingMood: props.lightingMood,
    filterStatus: props.filterStatus,
  });
}

defineExpose({
  resetCamera: () => engine?.resetCamera(),
  focusStreetView: (preset: StreetCameraPreset) => engine?.focusStreetView(preset),
});

onMounted(() => {
  if (!containerRef.value) return;
  engine = new DaNangSceneEngine(containerRef.value, props.apartments, {
    onApartmentSelect: (id) => emit('selectApartment', id),
    onBuildingClick: () => emit('buildingClick'),
  });
  engine.applyGraphicsPreset(props.graphicsPreset);
  pushState();
});

watch(
  () => [
    props.mode,
    props.activeFloor,
    props.selectedApartmentId,
    props.roofForcedOpen,
    props.lightingMood,
    props.filterStatus,
  ],
  () => pushState(),
);

watch(
  () => props.apartments,
  (list) => engine?.updateApartments(list),
  { deep: true },
);

watch(
  () => props.graphicsPreset,
  (preset) => engine?.applyGraphicsPreset(preset),
);

onUnmounted(() => {
  engine?.dispose();
  engine = null;
});
</script>

<template>
  <div ref="containerRef" class="h-full w-full" />
</template>
