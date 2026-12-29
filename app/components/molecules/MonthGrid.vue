<script setup lang="ts">
/**
 * A month as a seven-column grid, Monday first, with the arrows to move to
 * another month (portal mock, `.cal`). What goes in each day is the `day` slot;
 * an element with class `post` there gets the grid's entry shape.
 *
 * Seven columns do not fit a phone: there the grid is hidden, and whoever uses
 * it lists the same entries below.
 */
const props = defineProps<{
  /** Today as `YYYY-MM-DD`, to outline its cell. */
  today: string
  label: string
  prevLabel: string
  nextLabel: string
}>()
/** The month on screen, as `YYYY-MM`. */
const month = defineModel<string>({ required: true })

const parts = computed(() => month.value.split('-').map(Number) as [number, number])
function shift(by: number) {
  const [y, m] = parts.value
  month.value = new Date(Date.UTC(y, m - 1 + by, 1)).toISOString().slice(0, 7)
}
const name = computed(() => {
  const [y, m] = parts.value
  const text = new Intl.DateTimeFormat('es-MX', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(Date.UTC(y, m - 1, 1)))
  return text.charAt(0).toUpperCase() + text.slice(1)
})
// 2024-01-01 was a Monday.
const weekdays = Array.from({ length: 7 }, (_, i) =>
  new Intl.DateTimeFormat('es-MX', { weekday: 'short', timeZone: 'UTC' })
    .format(new Date(Date.UTC(2024, 0, 1 + i)))
    .replace('.', '')
)
const cells = computed(() => {
  const [y, m] = parts.value
  const offset = (new Date(Date.UTC(y, m - 1, 1)).getUTCDay() + 6) % 7
  const days = new Date(Date.UTC(y, m, 0)).getUTCDate()
  return [
    ...Array.from({ length: offset }, () => null),
    ...Array.from({ length: days }, (_, i) => ({
      n: i + 1,
      iso: `${month.value}-${String(i + 1).padStart(2, '0')}`,
    })),
  ]
})
</script>

<template>
  <div class="mes-cal">
    <div class="t-head">
      <div class="mes">
        <button
          type="button"
          class="btn-chico"
          :aria-label="props.prevLabel"
          @click="shift(-1)"
        >
          ←
        </button>
        <h2
          class="v-titulo"
          aria-live="polite"
        >
          {{ name }}
        </h2>
        <button
          type="button"
          class="btn-chico"
          :aria-label="props.nextLabel"
          @click="shift(1)"
        >
          →
        </button>
      </div>
      <slot name="legend" />
    </div>
    <div
      class="cal"
      role="group"
      :aria-label="props.label"
    >
      <div
        class="cal-sem"
        aria-hidden="true"
      >
        <span
          v-for="day in weekdays"
          :key="day"
          >{{ day }}</span
        >
      </div>
      <div class="cal-grid">
        <div
          v-for="(cell, i) in cells"
          :key="cell?.iso ?? `v${i}`"
          class="dia"
          :class="{ 'vacio-d': !cell, hoy: cell?.iso === props.today }"
          :data-dia="cell?.iso"
        >
          <template v-if="cell">
            <span class="dia-n">{{ cell.n }}</span>
            <slot
              name="day"
              :iso="cell.iso"
            />
          </template>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.mes-cal {
  display: grid;
  gap: 14px;
  min-width: 0;
}
.mes {
  display: flex;
  gap: 8px;
  align-items: center;
}
.mes h2 {
  min-width: 150px;
  text-align: center;
}
.cal-sem,
.cal-grid {
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  gap: 4px;
}
.cal-sem span {
  font: 700 10.5px var(--font-headers);
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--ws-gray);
  padding: 4px;
}
.dia {
  min-height: 92px;
  border: 1px solid var(--ws-hairline);
  border-radius: 8px;
  padding: 5px;
  display: grid;
  gap: 4px;
  align-content: start;
  min-width: 0;
}
.dia.vacio-d {
  border: 0;
}
.dia.hoy {
  border: 2px solid var(--ws-ink);
}
.dia-n {
  font: 600 12px var(--font-primary);
  color: var(--ws-gray);
}
:slotted(.post) {
  border: 0;
  border-radius: 6px;
  padding: 4px 6px;
  font: 500 11px/1.25 var(--font-primary);
  color: var(--ws-ink);
  background: var(--ws-sheet-2);
  text-decoration: none;
  text-align: left;
  display: grid;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
:slotted(button.post) {
  cursor: pointer;
}
@media (max-width: 640px) {
  .cal {
    display: none;
  }
}
</style>
