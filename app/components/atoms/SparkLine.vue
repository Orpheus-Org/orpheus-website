<script setup lang="ts">
/**
 * The trend under an indicator (portal mock, `spark()`): one line over a soft
 * fill, with a dot on the latest value. Decorative next to the number it
 * belongs to, so it carries a text alternative and no axes.
 */
const props = defineProps<{
  serie: number[]
  /** Read by screen readers in place of the drawing. */
  label: string
}>()

const W = 200
const H = 42

const geometry = computed(() => {
  const s = props.serie
  if (s.length < 2) return null
  const min = Math.min(...s)
  const max = Math.max(...s)
  const stepX = W / (s.length - 1)
  const y = (v: number) => H - 4 - ((v - min) / Math.max(1e-9, max - min)) * (H - 10)
  const points = s.map((v, i) => `${(i * stepX).toFixed(1)},${y(v).toFixed(1)}`).join(' ')
  return { points, lastY: y(s[s.length - 1]!).toFixed(1) }
})
</script>

<template>
  <svg
    v-if="geometry"
    class="spark"
    :viewBox="`0 0 ${W} ${H}`"
    preserveAspectRatio="none"
    role="img"
    :aria-label="label"
  >
    <polyline
      class="area"
      :points="`0,${H} ${geometry.points} ${W},${H}`"
    />
    <polyline
      class="linea"
      :points="geometry.points"
      vector-effect="non-scaling-stroke"
    />
    <circle
      class="punto"
      :cx="W"
      :cy="geometry.lastY"
      r="3.5"
    />
  </svg>
</template>

<style scoped>
.spark {
  width: 100%;
  height: 42px;
  display: block;
  margin-top: 4px;
  overflow: visible;
}
.area {
  fill: var(--ws-sheet);
  stroke: none;
}
.linea {
  fill: none;
  stroke: var(--ws-ink);
  stroke-width: 2;
  stroke-linejoin: round;
}
.punto {
  fill: var(--ws-ink);
}
</style>
