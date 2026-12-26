<script setup lang="ts">
import { computed, ref } from 'vue';
import {
  AlertTriangle,
  Box,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CloudUpload,
  Copy,
  Download,
  Eraser,
  Grid2X2,
  Layers,
  Radar,
  ShieldCheck,
  SquareDashedMousePointer,
  Upload,
  X,
} from 'lucide-vue-next';
import type {
  GridCellSizeMeters,
  GridSectorCell,
  SectorOverrideAction,
  SectorOverrideRecord,
} from '@engine/world/GridScannerEngine';

const props = defineProps<{
  enabled: boolean;
  cellSizeM: GridCellSizeMeters;
  dadWaterProtection: boolean;
  dioramaExtrusion: boolean;
  cells: GridSectorCell[];
  selectedSector: GridSectorCell | null;
  hoveredSector: GridSectorCell | null;
  selectedOverride?: SectorOverrideRecord;
  maskDrawMode: boolean;
  maskDraftCount: number;
  cloudSyncLabel?: string;
}>();

const emit = defineEmits<{
  (e: 'toggleEnabled'): void;
  (e: 'setCellSize', size: GridCellSizeMeters): void;
  (e: 'toggleDadProtection'): void;
  (e: 'toggleDioramaExtrusion'): void;
  (e: 'stepSector', delta: -1 | 1): void;
  (e: 'jumpNextConflict'): void;
  (e: 'applyAction', action: SectorOverrideAction): void;
  (e: 'markOk'): void;
  (e: 'clearOverride'): void;
  (e: 'toggleMaskDraw'): void;
  (e: 'clearSectorMasks'): void;
  (e: 'copyGeoJson'): void;
  (e: 'exportJson'): void;
  (e: 'importJson', raw: string): void;
  (e: 'syncCloud'): void;
  (e: 'close'): void;
}>();

const fileInputRef = ref<HTMLInputElement | null>(null);
const copiedToast = ref(false);

const activeCell = computed<GridSectorCell | null>(
  () => props.hoveredSector ?? props.selectedSector,
);

const stats = computed(() => {
  let ok = 0;
  let overridden = 0;
  let conflicts = 0;
  for (const c of props.cells) {
    if (c.status === 'ok') ok += 1;
    if (c.status === 'override') overridden += 1;
    if (c.hasConflict) conflicts += 1;
  }
  return { total: props.cells.length, ok, overridden, conflicts };
});

const cellSizes: GridCellSizeMeters[] = [250, 500, 1000];

const quickActions: Array<{ action: SectorOverrideAction; label: string }> = [
  { action: 'hide_water', label: 'Скрыть воду' },
  { action: 'force_biome:airport', label: 'Биом: DAD' },
  { action: 'force_biome:urban', label: 'Биом: Город' },
  { action: 'force_biome:park', label: 'Биом: Парк' },
  { action: 'roads_only', label: 'Только дороги' },
];

function handleCopyClick(): void {
  emit('copyGeoJson');
  copiedToast.value = true;
  window.setTimeout(() => {
    copiedToast.value = false;
  }, 1600);
}

function triggerImport(): void {
  fileInputRef.value?.click();
}

function onFileChange(e: Event): void {
  const input = e.target as HTMLInputElement;
  const file = input.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    if (typeof reader.result === 'string') {
      emit('importJson', reader.result);
    }
    input.value = '';
  };
  reader.readAsText(file);
}
</script>

<template>
  <section
    class="pointer-events-auto absolute bottom-36 left-3 z-30 flex max-h-[66vh] w-[356px] max-w-[92vw] flex-col overflow-hidden rounded-2xl border border-sky-400/35 bg-[#090E1A]/94 text-slate-100 shadow-[0_24px_64px_rgba(0,0,0,0.62)] backdrop-blur-xl md:bottom-16 md:left-3"
  >
    <!-- Header -->
    <header class="flex items-center justify-between gap-2 border-b border-white/10 px-3.5 py-2.5">
      <div class="flex items-center gap-2">
        <span class="inline-flex size-7 items-center justify-center rounded-lg bg-sky-500/20 text-sky-300">
          <Radar class="size-4" />
        </span>
        <div>
          <div class="text-[11px] font-bold uppercase tracking-wider text-white">
            Grid Scanner &amp; Geo Override
          </div>
          <div class="text-[10px] text-slate-400">
            {{ stats.total }} секторов · {{ stats.conflicts }} конфл. · {{ stats.overridden }} правок
          </div>
        </div>
      </div>

      <div class="flex items-center gap-1.5">
        <button
          type="button"
          class="rounded-full border px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider transition"
          :class="
            enabled
              ? 'border-sky-400 bg-sky-400/20 text-sky-200'
              : 'border-white/15 bg-white/[0.04] text-slate-400 hover:text-white'
          "
          @click="emit('toggleEnabled')"
        >
          {{ enabled ? 'ON' : 'OFF' }}
        </button>
        <button
          type="button"
          class="inline-flex size-7 items-center justify-center rounded-lg border border-white/10 text-slate-400 transition hover:bg-white/10 hover:text-white"
          aria-label="Закрыть сканер"
          @click="emit('close')"
        >
          <X class="size-3.5" />
        </button>
      </div>
    </header>

    <div class="min-h-0 flex-1 space-y-3 overflow-y-auto p-3 text-xs">
      <!-- Cell Size + 2.5D Packaging + DAD Auto-Protection -->
      <div class="space-y-2 rounded-xl border border-white/10 bg-white/[0.03] p-2.5">
        <div class="flex items-center justify-between gap-2">
          <span class="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            <Grid2X2 class="size-3 text-sky-300" />
            Ячейка сетки
          </span>
          <div class="flex items-center gap-1">
            <button
              v-for="sz in cellSizes"
              :key="sz"
              type="button"
              class="rounded-lg border px-2 py-0.5 font-mono text-[10px] font-semibold transition"
              :class="
                cellSizeM === sz
                  ? 'border-sky-400 bg-sky-400/25 text-sky-100'
                  : 'border-white/10 bg-white/[0.04] text-slate-400 hover:text-white'
              "
              @click="emit('setCellSize', sz)"
            >
              {{ sz === 1000 ? '1km' : `${sz}m` }}
            </button>
          </div>
        </div>

        <div class="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            class="flex items-center justify-center gap-1.5 rounded-lg border px-2 py-1.5 text-[10px] font-semibold transition"
            :class="
              dadWaterProtection
                ? 'border-emerald-400/60 bg-emerald-500/15 text-emerald-200'
                : 'border-white/10 bg-white/[0.03] text-slate-400 hover:text-white'
            "
            @click="emit('toggleDadProtection')"
          >
            <ShieldCheck class="size-3.5 shrink-0" />
            <span class="truncate">Авто-защита ВПП</span>
          </button>

          <button
            type="button"
            class="flex items-center justify-center gap-1.5 rounded-lg border px-2 py-1.5 text-[10px] font-semibold transition"
            :class="
              dioramaExtrusion
                ? 'border-amber-300/60 bg-amber-400/15 text-amber-100'
                : 'border-white/10 bg-white/[0.03] text-slate-400 hover:text-white'
            "
            @click="emit('toggleDioramaExtrusion')"
          >
            <Box class="size-3.5 shrink-0" />
            <span class="truncate">2.5D Плита</span>
          </button>
        </div>
      </div>

      <!-- Sector Step-Through Navigation -->
      <div class="flex items-center gap-1.5">
        <button
          type="button"
          class="inline-flex flex-1 items-center justify-center gap-1 rounded-xl border border-white/12 bg-white/[0.05] px-2.5 py-1.5 text-[11px] font-semibold text-slate-200 transition hover:border-sky-400/60 hover:bg-sky-500/15"
          @click="emit('stepSector', -1)"
        >
          <ChevronLeft class="size-3.5" />
          <span>Пред.</span>
        </button>
        <button
          type="button"
          class="inline-flex flex-1 items-center justify-center gap-1 rounded-xl border border-white/12 bg-white/[0.05] px-2.5 py-1.5 text-[11px] font-semibold text-slate-200 transition hover:border-sky-400/60 hover:bg-sky-500/15"
          @click="emit('stepSector', 1)"
        >
          <span>След.</span>
          <ChevronRight class="size-3.5" />
        </button>
        <button
          type="button"
          class="inline-flex items-center justify-center gap-1 rounded-xl border border-rose-400/45 bg-rose-500/15 px-2.5 py-1.5 text-[11px] font-semibold text-rose-200 transition hover:bg-rose-500/25"
          @click="emit('jumpNextConflict')"
        >
          <AlertTriangle class="size-3.5" />
          <span>{{ stats.conflicts }}</span>
        </button>
      </div>

      <!-- Live Coordinate & Layer Inspector -->
      <div class="space-y-2 rounded-xl border border-white/10 bg-[#0D1424]/90 p-2.5">
        <div class="flex items-center justify-between gap-2">
          <div class="min-w-0">
            <div class="flex items-center gap-1.5">
              <span class="truncate font-mono text-[11px] font-bold text-sky-200">
                {{ activeCell ? activeCell.id : 'Кликните по квадрату на карте' }}
              </span>
              <span
                v-if="activeCell"
                class="rounded px-1.5 py-0.5 text-[9px] font-bold uppercase"
                :class="
                  activeCell.status === 'ok'
                    ? 'bg-emerald-500/20 text-emerald-300'
                    : activeCell.status === 'override'
                      ? 'bg-amber-400/20 text-amber-200'
                      : 'bg-slate-700/70 text-slate-300'
                "
              >
                {{ activeCell.status }}
              </span>
            </div>
            <div v-if="activeCell" class="truncate text-[10px] text-slate-400">
              {{ activeCell.districtName }} · {{ activeCell.defaultBiome }}
            </div>
          </div>

          <button
            v-if="selectedSector"
            type="button"
            class="inline-flex shrink-0 items-center gap-1 rounded-lg border border-sky-400/35 bg-sky-500/15 px-2 py-1 text-[10px] font-semibold text-sky-200 transition hover:bg-sky-500/25"
            @click="handleCopyClick"
          >
            <Check v-if="copiedToast" class="size-3 text-emerald-300" />
            <Copy v-else class="size-3" />
            <span>{{ copiedToast ? 'Скопировано' : 'GeoJSON' }}</span>
          </button>
        </div>

        <div v-if="activeCell" class="grid grid-cols-2 gap-1.5 font-mono text-[10px]">
          <div class="rounded-lg border border-white/8 bg-white/[0.03] px-2 py-1">
            <div class="text-[9px] text-slate-500">WGS84 LAT / LNG</div>
            <div class="text-slate-200">
              {{ activeCell.center[1].toFixed(5) }}, {{ activeCell.center[0].toFixed(5) }}
            </div>
          </div>
          <div class="rounded-lg border border-white/8 bg-white/[0.03] px-2 py-1">
            <div class="text-[9px] text-slate-500">SCENE (X, Z) · SRC</div>
            <div class="text-slate-200">
              {{ activeCell.localMeters.x }}m, {{ activeCell.localMeters.z }}m ·
              <span class="text-amber-300">{{ activeCell.layerSource }}</span>
            </div>
          </div>
        </div>

        <div v-if="activeCell && activeCell.conflicts.length > 0" class="space-y-1">
          <div
            v-for="(conflict, idx) in activeCell.conflicts"
            :key="idx"
            class="flex items-start gap-1.5 rounded-lg border border-rose-400/30 bg-rose-500/10 px-2 py-1 text-[10px] text-rose-200"
          >
            <AlertTriangle class="mt-0.5 size-3 shrink-0 text-rose-300" />
            <span>{{ conflict }}</span>
          </div>
        </div>
      </div>

      <!-- Manual Sector Overrides + Custom Exclusion Mask -->
      <div
        v-if="selectedSector"
        class="space-y-2 rounded-xl border border-amber-300/25 bg-amber-400/[0.04] p-2.5"
      >
        <div class="flex items-center justify-between">
          <span class="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-amber-200">
            <Layers class="size-3" />
            Патч сектора {{ selectedSector.id.replace(/^DN-\d+-/, '') }}
          </span>
          <span class="font-mono text-[10px] text-slate-400">
            {{ selectedSector.overrideAction }}
          </span>
        </div>

        <div class="grid grid-cols-2 gap-1.5">
          <button
            v-for="item in quickActions"
            :key="item.action"
            type="button"
            class="rounded-lg border px-2 py-1.5 text-left text-[10px] font-semibold transition"
            :class="
              selectedSector.overrideAction === item.action
                ? 'border-amber-300 bg-amber-400/25 text-amber-100'
                : 'border-white/10 bg-white/[0.04] text-slate-200 hover:border-amber-300/50 hover:text-white'
            "
            @click="emit('applyAction', item.action)"
          >
            {{ item.label }}
          </button>

          <button
            type="button"
            class="inline-flex items-center justify-center gap-1 rounded-lg border border-emerald-400/45 bg-emerald-500/15 px-2 py-1.5 text-[10px] font-semibold text-emerald-200 transition hover:bg-emerald-500/25"
            @click="emit('markOk')"
          >
            <CheckCircle2 class="size-3" />
            <span>Пометить OK</span>
          </button>
        </div>

        <!-- Custom Exclusion Mask Drawing -->
        <div class="flex items-center gap-1.5 pt-0.5">
          <button
            type="button"
            class="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border px-2 py-1.5 text-[10px] font-semibold transition"
            :class="
              maskDrawMode
                ? 'border-sky-300 bg-sky-400/25 text-sky-100'
                : 'border-white/12 bg-white/[0.05] text-slate-200 hover:border-sky-400/50'
            "
            @click="emit('toggleMaskDraw')"
          >
            <SquareDashedMousePointer class="size-3.5" />
            <span>
              {{
                maskDrawMode
                  ? maskDraftCount === 0
                    ? 'Клик 1: угол маски'
                    : 'Клик 2: завершить'
                  : 'Маска исключения (2 клика)'
              }}
            </span>
          </button>

          <button
            v-if="(selectedOverride?.customMasks.length ?? 0) > 0"
            type="button"
            class="inline-flex items-center gap-1 rounded-lg border border-rose-400/40 bg-rose-500/15 px-2 py-1.5 text-[10px] font-semibold text-rose-200 hover:bg-rose-500/25"
            title="Удалить маски сектора"
            @click="emit('clearSectorMasks')"
          >
            <Eraser class="size-3" />
            <span>{{ selectedOverride?.customMasks.length }}</span>
          </button>

          <button
            type="button"
            class="rounded-lg border border-white/12 bg-white/[0.04] px-2 py-1.5 text-[10px] font-semibold text-slate-300 hover:border-rose-400/50 hover:text-rose-200"
            @click="emit('clearOverride')"
          >
            Сброс
          </button>
        </div>
      </div>

      <!-- Persistence Footer: Export / Import / Cloud Sync -->
      <div class="flex items-center gap-1.5 border-t border-white/10 pt-2">
        <button
          type="button"
          class="inline-flex flex-1 items-center justify-center gap-1 rounded-lg border border-white/12 bg-white/[0.04] px-2 py-1.5 text-[10px] font-semibold text-slate-200 transition hover:border-white/30"
          @click="emit('exportJson')"
        >
          <Download class="size-3" />
          <span>Экспорт JSON</span>
        </button>

        <button
          type="button"
          class="inline-flex flex-1 items-center justify-center gap-1 rounded-lg border border-white/12 bg-white/[0.04] px-2 py-1.5 text-[10px] font-semibold text-slate-200 transition hover:border-white/30"
          @click="triggerImport"
        >
          <Upload class="size-3" />
          <span>Импорт</span>
        </button>

        <button
          type="button"
          class="inline-flex items-center justify-center gap-1 rounded-lg border border-sky-400/35 bg-sky-500/12 px-2.5 py-1.5 text-[10px] font-semibold text-sky-200 transition hover:bg-sky-500/25"
          title="Сохранить калибровку в Firestore"
          @click="emit('syncCloud')"
        >
          <CloudUpload class="size-3" />
          <span>{{ cloudSyncLabel || 'Cloud' }}</span>
        </button>

        <input
          ref="fileInputRef"
          type="file"
          accept="application/json,.json"
          class="hidden"
          @change="onFileChange"
        />
      </div>
    </div>
  </section>
</template>
