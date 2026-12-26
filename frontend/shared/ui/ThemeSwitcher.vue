<script setup lang="ts">
import { ref } from 'vue';
import { Palette, ChevronDown } from 'lucide-vue-next';
import { useThemeStore, type AppThemeId } from '@frontend/base/themeStore';
import { useAppI18n } from '@frontend/i18n';
import { switcherClasses } from '@frontend/shared/ui/switcherClasses';

const { theme, meta, themes, setTheme } = useThemeStore();
const { lang } = useAppI18n();
const open = ref(false);

function pickTheme(id: AppThemeId): void {
  setTheme(id);
  open.value = false;
}
</script>

<template>
  <div :class="switcherClasses.wrap">
    <button type="button" :class="switcherClasses.trigger" @click="open = !open">
      <Palette class="size-3.5 text-[var(--t-accent)]" />
      <span class="hidden sm:inline">{{ meta.label[lang] }}</span>
      <ChevronDown class="size-3 opacity-65" />
    </button>

    <div v-if="open" :class="switcherClasses.menu">
      <button
        v-for="item in themes"
        :key="item.id"
        type="button"
        :class="theme === item.id ? switcherClasses.itemActive : switcherClasses.item"
        @click="pickTheme(item.id)"
      >
        <span>{{ item.label[lang] }}</span>
        <span :class="switcherClasses.swatchRow">
          <span
            v-for="(hex, idx) in item.swatch"
            :key="idx"
            :class="switcherClasses.swatchDot"
            :style="{ backgroundColor: hex }"
          />
        </span>
      </button>
    </div>
  </div>
</template>
