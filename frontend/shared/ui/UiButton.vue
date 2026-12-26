<script setup lang="ts">
import { computed } from 'vue';
import { uiButtonClasses } from '@frontend/shared/ui/uiButtonClasses';

const props = withDefaults(
  defineProps<{
    variant?: keyof typeof uiButtonClasses.variants;
    size?: keyof typeof uiButtonClasses.sizes;
    type?: 'button' | 'submit' | 'reset';
    disabled?: boolean;
  }>(),
  {
    variant: 'secondary',
    size: 'md',
    type: 'button',
    disabled: false,
  },
);

const btnClass = computed(() => [
  uiButtonClasses.base,
  uiButtonClasses.sizes[props.size],
  uiButtonClasses.variants[props.variant],
]);
</script>

<template>
  <button :type="type" :disabled="disabled" :class="btnClass">
    <slot />
  </button>
</template>
