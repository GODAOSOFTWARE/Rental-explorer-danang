<script setup lang="ts">
import { ref } from 'vue';
import { Globe, ChevronDown } from 'lucide-vue-next';
import {
  LANGUAGE_LABELS,
  LANGUAGE_SHORT,
  useAppI18n,
  type AppLanguage,
} from '@frontend/i18n';
import { switcherClasses } from '@frontend/shared/ui/switcherClasses';

const { lang, setLanguage } = useAppI18n();
const open = ref(false);
const options: AppLanguage[] = ['ru', 'en', 'vi'];

function selectLang(code: AppLanguage): void {
  setLanguage(code);
  open.value = false;
}
</script>

<template>
  <div :class="switcherClasses.wrap">
    <button type="button" :class="switcherClasses.trigger" @click="open = !open">
      <Globe class="size-3.5 text-[var(--t-accent)]" />
      <span>{{ LANGUAGE_SHORT[lang] }}</span>
      <ChevronDown class="size-3 opacity-65" />
    </button>

    <div v-if="open" :class="switcherClasses.menu">
      <button
        v-for="code in options"
        :key="code"
        type="button"
        :class="lang === code ? switcherClasses.itemActive : switcherClasses.item"
        @click="selectLang(code)"
      >
        <span>{{ LANGUAGE_LABELS[code] }}</span>
        <span :class="switcherClasses.subLabel">{{ LANGUAGE_SHORT[code] }}</span>
      </button>
    </div>
  </div>
</template>
