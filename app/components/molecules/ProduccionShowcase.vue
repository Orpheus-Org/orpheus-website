<script setup lang="ts">
/**
 * ProduccionShowcase - the mock's `#produccion` filterable reel inside cat-marketing.
 * Filter buttons toggle which frames are visible; useScrollSnapCarousel drives the
 * horizontal scroll/drag/dot-sync over whatever's currently visible.
 *
 * Drops the mock's purely-decorative `.sc-band` number/mirrored-tagline strip
 * (no content, not worth the effort relative to the functional parts).
 */
interface Frame {
  tipo: 'propia' | 'direccion' | 'externa'
  caption: string
}

const props = defineProps<{
  label: string
  title: string
  filtros: { todo: string; propia: string; direccion: string; externa: string }
  tipos: Array<{ label: string; desc: string; tipo: 'propia' | 'direccion' | 'externa' }>
  frames: Frame[]
}>()

type FilterKey = 'todo' | 'propia' | 'direccion' | 'externa'
const activeFilter = ref<FilterKey>('todo')

const visibleFrames = computed(() =>
  activeFilter.value === 'todo'
    ? props.frames
    : props.frames.filter((f) => f.tipo === activeFilter.value)
)

const trackRef = ref<HTMLElement | null>(null)
const count = computed(() => visibleFrames.value.length)
const { activeIndex, goTo } = useScrollSnapCarousel(trackRef, count)

function setFilter(key: FilterKey) {
  activeFilter.value = key
}

const tipoColorVar: Record<Frame['tipo'], string> = {
  propia: 'var(--color-line-contenido)',
  direccion: 'var(--color-line-marca)',
  externa: 'var(--color-brand-base)',
}
</script>

<template>
  <div
    id="produccion"
    class="showcase"
  >
    <div class="sc-head">
      <div class="sc-head-txt">
        <span class="label">{{ label }}</span>
        <h3>{{ title }}</h3>
      </div>
      <div
        class="sc-filtros"
        role="group"
        aria-label="Filtrar por tipo de participación"
      >
        <button
          type="button"
          class="sc-filtro"
          :aria-pressed="activeFilter === 'todo'"
          @click="setFilter('todo')"
        >
          {{ filtros.todo }}
        </button>
        <button
          v-for="tipo in tipos"
          :key="tipo.tipo"
          type="button"
          class="sc-filtro"
          :aria-pressed="activeFilter === tipo.tipo"
          @click="setFilter(tipo.tipo)"
        >
          <i :style="{ background: tipoColorVar[tipo.tipo] }" />
          {{ tipo.label }}
        </button>
      </div>
    </div>

    <dl class="sc-tipos">
      <div
        v-for="tipo in tipos"
        :key="tipo.tipo"
      >
        <dt><i :style="{ background: tipoColorVar[tipo.tipo] }" />{{ tipo.label }}</dt>
        <dd>{{ tipo.desc }}</dd>
      </div>
    </dl>

    <div
      ref="trackRef"
      class="sc-row"
      tabindex="0"
      aria-label="Trabajos de producción"
    >
      <figure
        v-for="(frame, i) in visibleFrames"
        :key="i"
        class="sc-frame"
      >
        <div class="sc-foto">
          <span
            class="sc-chip"
            :style="{ background: tipoColorVar[frame.tipo] }"
            >{{ tipos.find((t) => t.tipo === frame.tipo)?.label }}</span
          >
          <TbdChip label="POR DEFINIR: proyecto de producción" />
        </div>
        <figcaption class="dato">{{ frame.caption }}</figcaption>
      </figure>
    </div>
    <div
      class="sc-dots"
      aria-hidden="true"
    >
      <i
        v-for="(_frame, i) in visibleFrames"
        :key="i"
        :class="i === activeIndex ? 'on' : ''"
        @click="goTo(i)"
      />
    </div>
  </div>
</template>

<style scoped>
.showcase {
  grid-column: 1 / -1;
  display: grid;
  gap: clamp(12px, 2vw, 24px);
  min-width: 0;
}
.sc-head {
  display: flex;
  justify-content: space-between;
  align-items: end;
  gap: 20px;
  flex-wrap: wrap;
}
.sc-head-txt {
  display: grid;
  gap: 10px;
}
.sc-head h3 {
  font-family: var(--font-logo);
  font-weight: 400;
  font-size: clamp(34px, 4.4vw, 64px);
  line-height: 0.95;
  text-transform: uppercase;
}
.sc-filtros {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.sc-filtro {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  border: 1.5px solid var(--color-brand-base);
  border-radius: 999px;
  background: transparent;
  color: var(--color-brand-base);
  padding: 8px 14px;
  font-family: var(--font-primary);
  font-weight: 500;
  font-size: 14px;
  line-height: 1;
  cursor: pointer;
}
.sc-filtro i {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  box-shadow: 0 0 0 1.5px var(--color-brand-base);
  display: inline-block;
}
.sc-filtro[aria-pressed='true'] {
  background: var(--color-brand-base);
  color: var(--color-brand-background);
}
.sc-filtro[aria-pressed='true'] i {
  box-shadow: 0 0 0 1.5px var(--color-brand-background);
}
.sc-tipos {
  margin: 0;
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px clamp(16px, 2.5vw, 32px);
}
.sc-tipos div {
  border-top: 1px solid var(--color-brand-base);
  padding-top: 10px;
  display: grid;
  gap: 6px;
}
.sc-tipos dt {
  display: flex;
  align-items: center;
  gap: 8px;
  font-family: var(--font-headers);
  font-weight: 700;
  font-size: 11px;
  line-height: 1.4;
  letter-spacing: 0.2em;
  text-transform: uppercase;
}
.sc-tipos dt i {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  box-shadow: 0 0 0 1.5px var(--color-brand-base);
  display: inline-block;
}
.sc-tipos dd {
  margin: 0;
  font-size: 15px;
  line-height: 1.4;
  opacity: 0.75;
}
@media (max-width: 760px) {
  .sc-tipos {
    grid-template-columns: 1fr;
  }
}

.sc-row {
  display: flex;
  gap: clamp(16px, 2.5vw, 40px);
  overflow-x: auto;
  scroll-snap-type: x mandatory;
  scrollbar-width: none;
  padding-block: 20px;
  overscroll-behavior-x: contain;
  min-width: 0;
  align-items: flex-end;
}
.sc-row::-webkit-scrollbar {
  display: none;
}
.sc-row:focus-visible {
  outline: 2px solid var(--color-brand-base);
  outline-offset: 4px;
}
.sc-frame {
  flex: none;
  margin: 0;
  display: grid;
  gap: 8px;
  scroll-snap-align: start;
  width: clamp(140px, 16vw, 230px);
}
.sc-frame figcaption {
  opacity: 0.65;
  font-family: var(--font-secondary);
  font-size: 13px;
}
.sc-foto {
  position: relative;
  aspect-ratio: 3 / 4;
  background: var(--color-brand-base);
  display: grid;
  place-items: center;
  padding: 12px;
  text-align: center;
  gap: 8px;
}
.sc-foto::before {
  content: '';
  position: absolute;
  inset: 10px;
  border: 1px solid color-mix(in srgb, var(--color-brand-background) 24%, transparent);
}
.sc-chip {
  position: absolute;
  top: 18px;
  left: 18px;
  font-family: var(--font-headers);
  font-weight: 700;
  font-size: 10px;
  line-height: 1;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  padding: 6px 8px;
  border-radius: 999px;
  color: var(--color-brand-base);
}
.sc-dots {
  display: flex;
  justify-content: center;
  gap: 8px;
}
.sc-dots i {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: color-mix(in srgb, var(--color-brand-base) 24%, transparent);
  cursor: pointer;
  transition: background 150ms;
}
.sc-dots i.on {
  background: var(--color-brand-base);
}
</style>
