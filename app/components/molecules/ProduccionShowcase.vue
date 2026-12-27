<script
  setup
  lang="ts"
>
/**
 * ProduccionShowcase - the `#produccion` filterable reel inside cat-marketing: Renzu
 * Media's photo work, grouped by kind of shoot (retratos, empresarial, …). Filter
 * buttons toggle which frames are visible; useScrollSnapCarousel drives the
 * horizontal scroll/drag/dot-sync over whatever's currently visible. Each photo opens
 * full size in a new tab.
 *
 * Drops the mock's purely-decorative `.sc-band` number/mirrored-tagline strip
 * (no content, not worth the effort relative to the functional parts).
 */
import { brandConfig, serviceLines } from '~/config/brand'

type LineKey = keyof typeof serviceLines

// #casos is a fixed papel composition (not the app-wide theme toggle).
const papelBase = brandConfig.light.base
const papelBg = brandConfig.light.background

interface Tipo {
  tipo: string
  label: string
  desc: string
  /** Chip color: a service line, or `papel` for the plain light chip. */
  line: LineKey | 'papel'
}
interface Frame {
  tipo: string
  caption: string
  src: string
  alt: string
  width: number
  height: number
  /** Landscape photo: wider frame, 4:3. */
  wide?: boolean
}

const props = defineProps<{
  label: string
  title: string
  todo: string
  tipos: Tipo[]
  frames: Frame[]
}>()

const activeFilter = ref<string>('todo')

const visibleFrames = computed(() =>
  activeFilter.value === 'todo'
    ? props.frames
    : props.frames.filter((f) => f.tipo === activeFilter.value)
)

const trackRef = ref<HTMLElement | null>(null)
const count = computed(() => visibleFrames.value.length)
const { activeIndex, goTo } = useScrollSnapCarousel(trackRef, count)

function setFilter(key: string) {
  activeFilter.value = key
  goTo(0)
}

function tipoColor(tipo: string) {
  const line = props.tipos.find((t) => t.tipo === tipo)?.line
  if (!line || line === 'papel') return papelBg
  return serviceLines[line]
}
function tipoLabel(tipo: string) {
  return props.tipos.find((t) => t.tipo === tipo)?.label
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
        aria-label="Filtrar por tipo de trabajo"
      >
        <button
          type="button"
          class="sc-filtro"
          :aria-pressed="activeFilter === 'todo'"
          @click="setFilter('todo')"
        >
          {{ todo }}
        </button>
        <button
          v-for="tipo in tipos"
          :key="tipo.tipo"
          type="button"
          class="sc-filtro"
          :aria-pressed="activeFilter === tipo.tipo"
          @click="setFilter(tipo.tipo)"
        >
          <i :style="{ background: tipoColor(tipo.tipo) }" />
          {{ tipo.label }}
        </button>
      </div>
    </div>

    <dl class="sc-tipos">
      <div
        v-for="tipo in tipos"
        :key="tipo.tipo"
      >
        <dt><i :style="{ background: tipoColor(tipo.tipo) }" />{{ tipo.label }}</dt>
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
        v-for="frame in visibleFrames"
        :key="frame.src"
        class="sc-frame"
        :class="{ 'sc-frame--h': frame.wide }"
      >
        <a
          class="sc-foto"
          :href="frame.src"
          target="_blank"
          rel="noopener"
          :aria-label="`Ver foto completa: ${frame.caption}`"
        >
          <img
            :src="frame.src"
            :alt="frame.alt"
            :width="frame.width"
            :height="frame.height"
            loading="lazy"
            decoding="async"
          />
          <span
            class="sc-chip"
            :style="{ background: tipoColor(frame.tipo) }"
            >{{
              tipoLabel(frame.tipo)
            }}</span
          >
        </a>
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
.sc-head .label {
  font-family: var(--font-headers);
  font-weight: 700;
  font-size: 12px;
  letter-spacing: 0.2em;
  text-transform: uppercase;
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
  border: 1.5px solid v-bind('papelBase');
  border-radius: 999px;
  background: transparent;
  color: v-bind('papelBase');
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
  box-shadow: 0 0 0 1.5px v-bind('papelBase');
  display: inline-block;
}
.sc-filtro[aria-pressed='true'] {
  background: v-bind('papelBase');
  color: v-bind('papelBg');
}
.sc-filtro[aria-pressed='true'] i {
  box-shadow: 0 0 0 1.5px v-bind('papelBg');
}
.sc-tipos {
  margin: 0;
  display: grid;
  align-items: start;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 180px), 1fr));
  gap: 12px clamp(16px, 2.5vw, 32px);
}
.sc-tipos div {
  border-top: 1px solid v-bind('papelBase');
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
  box-shadow: 0 0 0 1.5px v-bind('papelBase');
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
  outline: 2px solid v-bind('papelBase');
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
.sc-frame:nth-child(odd) {
  margin-bottom: clamp(24px, 5vw, 80px);
}
.sc-frame--h {
  width: clamp(220px, 28vw, 400px);
}
.sc-frame--h .sc-foto {
  aspect-ratio: 4 / 3;
}
.sc-frame figcaption {
  opacity: 0.65;
  font-family: var(--font-secondary);
  font-size: 13px;
}
.sc-foto {
  position: relative;
  display: block;
  aspect-ratio: 3 / 4;
  overflow: hidden;
  background: v-bind('papelBase');
  color: inherit;
}
.sc-foto::before {
  content: '';
  position: absolute;
  inset: 10px;
  z-index: 1;
  pointer-events: none;
  border: 1px solid color-mix(in srgb, v-bind('papelBg') 24%, transparent);
}
.sc-foto img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
  transition: transform 0.6s ease;
}
.sc-foto:hover img {
  transform: scale(1.04);
}
.sc-foto:focus-visible {
  outline: 2px solid v-bind('papelBase');
  outline-offset: 4px;
}
@media (prefers-reduced-motion: reduce) {
  .sc-foto img {
    transition: none;
  }
  .sc-foto:hover img {
    transform: none;
  }
}
.sc-chip {
  position: absolute;
  z-index: 2;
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
  color: v-bind('papelBase');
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
  background: color-mix(in srgb, v-bind('papelBase') 24%, transparent);
  cursor: pointer;
  transition: background 150ms;
}
.sc-dots i.on {
  background: v-bind('papelBase');
}
</style>
