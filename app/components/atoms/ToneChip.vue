<script setup lang="ts">
/** A small pill in one of the workspace's color families (a content stage, a
 * script's state, a kind of shooting date). Its text carries the meaning. */
import type { Tone } from '~/config/production'
import { TONE_STYLE } from '~/utils/tones'

defineProps<{ tone: Tone }>()
</script>

<template>
  <span
    class="chip"
    :style="TONE_STYLE[tone]"
  >
    <slot />
  </span>
</template>

<style scoped>
.chip {
  display: inline-flex;
  align-items: center;
  border-radius: 999px;
  padding: 4px 10px;
  font: 600 12px/1 var(--font-primary);
  white-space: nowrap;
}
</style>
