<script setup lang="ts">
/**
 * The week-by-week chart on Reportes (portal mock, `barras()`): one bar per
 * week, the latest in ink with its value on top, the rest receding. Hovering or
 * focusing a bar names its value; the same numbers are in a table for screen
 * readers.
 */
const props = defineProps<{
  titulo: string
  unidad: string
  datos: { etiqueta: string; valor: number }[]
}>()

const W = 560
const H = 220
const PAD_LEFT = 34
const PAD_BOTTOM = 24
const PAD_TOP = 12
const BASE = H - PAD_BOTTOM

/** The axis tops out at the next ten above the tallest bar (at least 10). */
const top = computed(() =>
  Math.max(10, Math.ceil(Math.max(...props.datos.map((d) => d.valor)) / 10) * 10)
)
const y = (v: number) => PAD_TOP + (1 - v / top.value) * (H - PAD_TOP - PAD_BOTTOM)
const slot = computed(() => (W - PAD_LEFT) / props.datos.length)

const bars = computed(() =>
  props.datos.map((d, i) => {
    const x = PAD_LEFT + i * slot.value
    const width = slot.value * 0.56
    const left = x + slot.value * 0.22
    const yTop = y(d.valor)
    // Rounded at the data end only; a bar too short for the radius stays square.
    const r = Math.min(4, Math.max(0, (BASE - yTop) / 2), width / 2)
    return {
      ...d,
      x,
      center: x + slot.value / 2,
      yTop,
      last: i === props.datos.length - 1,
      path: `M${left} ${BASE} V${yTop + r} q0 ${-r} ${r} ${-r} h${width - 2 * r} q${r} 0 ${r} ${r} V${BASE} Z`,
      tip: `${d.etiqueta}: ${d.valor}${props.unidad ? ` ${props.unidad}` : ''}`,
    }
  })
)
const grid = computed(() => [0, top.value / 2, top.value].map((v) => ({ v, y: y(v) })))

const active = ref<number | null>(null)
const tipStyle = computed(() => {
  if (active.value === null) return { opacity: 0 }
  const bar = bars.value[active.value]!
  return {
    opacity: 1,
    left: `${(bar.center / W) * 100}%`,
    top: `${(bar.yTop / H) * 100}%`,
  }
})
</script>

<template>
  <div class="grafica">
    <svg
      :viewBox="`0 0 ${W} ${H}`"
      role="img"
      :aria-label="titulo"
    >
      <g
        v-for="line in grid"
        :key="line.v"
      >
        <line
          class="rejilla"
          :x1="PAD_LEFT"
          :x2="W"
          :y1="line.y"
          :y2="line.y"
        />
        <text
          :x="PAD_LEFT - 6"
          :y="line.y + 4"
          text-anchor="end"
        >
          {{ line.v }}
        </text>
      </g>
      <line
        class="base"
        :x1="PAD_LEFT"
        :x2="W"
        :y1="BASE"
        :y2="BASE"
      />
      <g
        v-for="(bar, i) in bars"
        :key="i"
        class="b"
        tabindex="0"
        :aria-label="bar.tip"
        @pointerenter="active = i"
        @pointerleave="active = null"
        @focus="active = i"
        @blur="active = null"
      >
        <!-- The whole column is the hit target, not just the bar. -->
        <rect
          :x="bar.x"
          :y="PAD_TOP"
          :width="slot"
          :height="H - PAD_TOP - PAD_BOTTOM"
          fill="transparent"
        />
        <path
          :d="bar.path"
          :class="{ ultima: bar.last }"
        />
        <text
          :x="bar.center"
          :y="H - 7"
          text-anchor="middle"
        >
          {{ bar.etiqueta }}
        </text>
        <text
          v-if="bar.last"
          class="valor"
          :x="bar.center"
          :y="bar.yTop - 6"
          text-anchor="middle"
        >
          {{ bar.valor }}
        </text>
      </g>
    </svg>
    <span
      class="tip"
      :style="tipStyle"
      aria-hidden="true"
      >{{ active === null ? '' : bars[active]!.tip }}</span
    >
    <table class="sr">
      <caption>
        {{
          titulo
        }}
      </caption>
      <tbody>
        <tr
          v-for="(d, i) in datos"
          :key="i"
        >
          <th scope="row">{{ d.etiqueta }}</th>
          <td>{{ d.valor }} {{ unidad }}</td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

<style scoped>
.grafica {
  position: relative;
}
svg {
  width: 100%;
  height: auto;
  display: block;
}
text {
  font: 400 11px var(--font-primary);
  fill: var(--ws-gray);
}
text.valor {
  fill: var(--ws-ink);
  font-weight: 600;
}
.rejilla {
  stroke: var(--ws-sheet-2);
}
.base {
  stroke: var(--ws-ink);
}
.b {
  outline: none;
}
.b path {
  fill: color-mix(in srgb, var(--ws-ink) 28%, var(--ws-paper));
}
.b path.ultima,
.b:hover path,
.b:focus-visible path {
  fill: var(--ws-ink);
}
.b:focus-visible rect {
  stroke: var(--ws-ink);
  stroke-width: 1;
  stroke-dasharray: 3 3;
}
.tip {
  position: absolute;
  pointer-events: none;
  background: var(--ws-ink);
  color: var(--ws-paper);
  font-size: 12.5px;
  border-radius: 6px;
  padding: 6px 9px;
  transform: translate(-50%, -110%);
  white-space: nowrap;
  transition: opacity 0.1s;
}
.sr {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
}
</style>
