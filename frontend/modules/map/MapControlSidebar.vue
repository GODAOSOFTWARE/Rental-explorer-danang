<script setup lang="ts">
import { computed } from 'vue';
import {
  Building2,
  Grid3X3,
  Layers,
  Plane,
  SlidersHorizontal,
  Trash2,
  X,
} from 'lucide-vue-next';
import type { AltitudeTelemetry, MapBiomesState, MapDrawTool } from '@engine/types/world';
import { DANANG_DISTRICTS, type DistrictDefinition } from '@engine/world/danangDistricts';
import { useAppI18n } from '@frontend/i18n';
import { mapClasses } from '@frontend/modules/map/mapClasses';

const props = defineProps<{
  biomes: MapBiomesState;
  telemetry: AltitudeTelemetry;
  activeDistrictId: DistrictDefinition['id'];
  drawTool: MapDrawTool;
  drawnCount: number;
  showGrid: boolean;
}>();

const emit = defineEmits<{
  (e: 'toggleBiome', key: keyof MapBiomesState): void;
  (e: 'setAllBiomes', enabled: boolean): void;
  (e: 'selectDistrict', id: DistrictDefinition['id']): void;
  (e: 'flyAirport'): void;
  (e: 'openBuilding3D'): void;
  (e: 'setDrawTool', tool: MapDrawTool): void;
  (e: 'clearDrawn'): void;
  (e: 'toggleGrid'): void;
  (e: 'close'): void;
}>();

const { t, lang } = useAppI18n();

const biomeItems: Array<{ key: keyof MapBiomesState; swatch: string; label: { ru: string; en: string; vi: string } }> = [
  { key: 'roadsAsphalt', swatch: '#50545A', label: { ru: 'Асфальт 3D', en: 'Asphalt 3D', vi: 'Đường nhựa 3D' } },
  { key: 'secondaryRoads', swatch: '#676E77', label: { ru: 'Улицы / проезды', en: 'Streets & Lanes', vi: 'Đường nhánh' } },
  { key: 'blocksSidewalk', swatch: '#B9B5AC', label: { ru: 'Кварталы: плитка', en: 'Blocks & Tiles', vi: 'Vỉa hè lát gạch' } },
  { key: 'concreteIndustrial', swatch: '#9EA3AA', label: { ru: 'Бетон + ВПП DAD', en: 'Concrete + DAD', vi: 'Bê tông + DAD' } },
  { key: 'parksGrass', swatch: '#4F7A4A', label: { ru: 'Парки и газон', en: 'Parks & Grass', vi: 'Công viên' } },
  { key: 'forestCanopy', swatch: '#2D5236', label: { ru: 'Лес и пальмы', en: 'Forest & Palms', vi: 'Rừng & dừa' } },
  { key: 'mountainsTerrain', swatch: '#6B7268', label: { ru: 'Горы и рельеф', en: 'Mountains', vi: 'Núi & địa hình' } },
  { key: 'sandBeach', swatch: '#E8D5A7', label: { ru: 'Песок: пляж', en: 'Golden Beach', vi: 'Bãi biển cát' } },
  { key: 'waterRiver', swatch: '#0F6E8C', label: { ru: 'Вода + Море', en: 'Water & Sea', vi: 'Sông & Biển' } },
  { key: 'buildingsMaterial', swatch: '#D4CFC7', label: { ru: 'Дома: 3D крыши', en: '3D Buildings', vi: 'Tòa nhà 3D' } },
  { key: 'streetPropsLighting', swatch: '#FDE68A', label: { ru: 'Фонари и знаки', en: 'Lights & Signs', vi: 'Đèn & biển báo' } },
  { key: 'cityPoiBiomes', swatch: '#38BDF8', label: { ru: 'Больницы / Кафе', en: 'City POIs', vi: 'Tiện ích đô thị' } },
];

const enabledCount = computed(() =>
  Object.values(props.biomes).filter(Boolean).length,
);
</script>

<template>
  <aside :class="mapClasses.sidebar">
    <div :class="mapClasses.sidebarHeader">
      <div class="flex items-center gap-2">
        <SlidersHorizontal class="size-4 text-amber-300" />
        <div>
          <div :class="mapClasses.sidebarTitle">Engine · GTA VI Map</div>
          <div :class="mapClasses.sidebarSub">{{ enabledCount }}/12 биомов · Дананг</div>
        </div>
      </div>
      <button
        type="button"
        class="inline-flex size-7 items-center justify-center rounded-lg border border-white/10 text-slate-300 hover:bg-white/10"
        @click="emit('close')"
      >
        <X class="size-3.5" />
      </button>
    </div>

    <div :class="mapClasses.sidebarScroll">
      <!-- Altitude LOD -->
      <div :class="mapClasses.sectionBox">
        <div :class="mapClasses.sectionLabel">
          <span>{{ t('map.altitude') }}</span>
          <span class="font-mono text-amber-300">Z {{ telemetry.zoom.toFixed(1) }}</span>
        </div>
        <div class="grid grid-cols-2 gap-3 text-[11px]">
          <div>
            <div class="mb-1 flex justify-between text-slate-300">
              <span>Зоны</span>
              <span class="font-mono">{{ telemetry.zoneFillPercent }}%</span>
            </div>
            <div :class="mapClasses.lodBarTrack">
              <div :class="mapClasses.lodBarFillZones" :style="{ width: `${telemetry.zoneFillPercent}%` }" />
            </div>
          </div>
          <div>
            <div class="mb-1 flex justify-between text-slate-300">
              <span>Биомы</span>
              <span class="font-mono">{{ telemetry.biomeRevealPercent }}%</span>
            </div>
            <div :class="mapClasses.lodBarTrack">
              <div :class="mapClasses.lodBarFillBiomes" :style="{ width: `${telemetry.biomeRevealPercent}%` }" />
            </div>
          </div>
        </div>
      </div>

      <!-- 12 Biomes -->
      <div :class="mapClasses.sectionBox">
        <div :class="mapClasses.sectionLabel">
          <span class="inline-flex items-center gap-1.5">
            <Layers class="size-3.5 text-amber-300" />
            {{ t('map.biomesTitle') }}
          </span>
          <span class="font-mono text-amber-300">{{ enabledCount }}/12</span>
        </div>

        <div :class="mapClasses.biomeGrid">
          <button
            v-for="item in biomeItems"
            :key="item.key"
            type="button"
            :class="biomes[item.key] ? mapClasses.biomeBtnOn : mapClasses.biomeBtnOff"
            @click="emit('toggleBiome', item.key)"
          >
            <span :class="mapClasses.biomeSwatch" :style="{ backgroundColor: item.swatch }" />
            <span class="truncate">{{ item.label[lang] }}</span>
          </button>
        </div>

        <div :class="mapClasses.presetRow">
          <button type="button" :class="mapClasses.presetBtn" @click="emit('setAllBiomes', true)">
            {{ t('map.allOn') }}
          </button>
          <button type="button" :class="mapClasses.presetBtn" @click="emit('setAllBiomes', false)">
            {{ t('map.schemaOnly') }}
          </button>
        </div>
      </div>

      <!-- Districts + Quick Fly -->
      <div :class="mapClasses.sectionBox">
        <div :class="mapClasses.sectionLabel">
          <span>Районы и локации</span>
        </div>
        <div :class="mapClasses.districtGrid">
          <button
            v-for="dist in DANANG_DISTRICTS.slice(0, 8)"
            :key="dist.id"
            type="button"
            :class="activeDistrictId === dist.id ? mapClasses.districtBtnActive : mapClasses.districtBtn"
            @click="emit('selectDistrict', dist.id)"
          >
            {{ dist.name[lang].split(' (')[0] }}
          </button>
        </div>

        <div class="mt-2.5 grid grid-cols-2 gap-1.5">
          <button
            type="button"
            class="inline-flex items-center justify-center gap-1.5 rounded-lg border border-sky-400/40 bg-sky-500/15 px-2.5 py-2 text-[11px] font-semibold text-sky-200 transition hover:bg-sky-500/25"
            @click="emit('flyAirport')"
          >
            <Plane class="size-3.5" />
            <span>ВПП DAD</span>
          </button>
          <button
            type="button"
            class="inline-flex items-center justify-center gap-1.5 rounded-lg border border-amber-300/40 bg-amber-400/15 px-2.5 py-2 text-[11px] font-semibold text-amber-200 transition hover:bg-amber-400/25"
            @click="emit('openBuilding3D')"
          >
            <Building2 class="size-3.5" />
            <span>198 Lê Ấm 3D</span>
          </button>
        </div>
      </div>

      <!-- Drawing & Grid Tools -->
      <div :class="mapClasses.sectionBox">
        <div :class="mapClasses.sectionLabel">
          <span>{{ t('map.tools') }}</span>
          <span class="font-mono text-slate-400">{{ drawnCount }}</span>
        </div>
        <div class="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            :class="drawTool === 'zone' ? mapClasses.biomeBtnOn : mapClasses.biomeBtnOff"
            @click="emit('setDrawTool', drawTool === 'zone' ? 'none' : 'zone')"
          >
            Зона (полигон)
          </button>
          <button
            type="button"
            :class="drawTool === 'road' ? mapClasses.biomeBtnOn : mapClasses.biomeBtnOff"
            @click="emit('setDrawTool', drawTool === 'road' ? 'none' : 'road')"
          >
            Проезд (линия)
          </button>
        </div>
        <div class="mt-2 flex items-center gap-1.5">
          <button
            type="button"
            :class="showGrid ? mapClasses.biomeBtnOn : mapClasses.biomeBtnOff"
            class="flex-1 justify-center"
            @click="emit('toggleGrid')"
          >
            <Grid3X3 class="size-3.5" />
            <span>{{ t('map.gridLabel') }}</span>
          </button>
          <button
            v-if="drawnCount > 0"
            type="button"
            class="inline-flex h-8 items-center justify-center rounded-lg border border-rose-500/40 bg-rose-500/15 px-2.5 text-rose-300 hover:bg-rose-500/25"
            @click="emit('clearDrawn')"
          >
            <Trash2 class="size-3.5" />
          </button>
        </div>
      </div>
    </div>
  </aside>
</template>
