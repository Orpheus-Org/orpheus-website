<script setup lang="ts">
/**
 * LineBullet - the mock's `.bala`: a service line's number in a filled circle of
 * that line's color, like a metro-line bullet. Colors come from `brand.ts`.
 */
import { brandConfig, serviceLineByNumber, serviceLines, serviceLineTextRole } from '~/config/brand'

const props = defineProps<{ n: number }>()

const line = computed(() => serviceLineByNumber[props.n] ?? 'estrategia')
const style = computed(() => ({
  background: serviceLines[line.value],
  color: brandConfig.light[serviceLineTextRole[line.value]],
}))
</script>

<template>
  <span
    class="bala"
    :style="style"
    >{{ n }}</span
  >
</template>

<style scoped>
.bala {
  display: inline-grid;
  place-items: center;
  flex: none;
  width: 22px;
  height: 22px;
  border-radius: 50%;
  font: 700 11.5px/1 var(--font-primary);
  letter-spacing: -0.02em;
}
</style>
