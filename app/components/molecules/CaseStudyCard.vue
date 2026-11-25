<script setup lang="ts">
/**
 * CaseStudyCard - one full `.caso` article (#casos cat-estrategia): photo carousel
 * + client/tags/lead + Reto/Solución/Resultado. See useScrollSnapCarousel's
 * docblock for the decorative simplifications vs. the mock's cover.
 */
import { brandConfig } from '~/config/brand'

interface Tag {
  n: number
  label: string
  color: string
  textColor: string
}

const props = defineProps<{
  anchorId: string
  clientName: string
  labelMeta: string
  dark?: boolean
  tags: Tag[]
  lead: string
  reto: string
  solucion: string
  resultado?: string
  resultadoPending?: string
  photos: string[]
}>()

const papel = brandConfig.light
const papelBg = papel.background
const papelBase = papel.base
const tinta = brandConfig.dark
const tintaBg = tinta.background
const tintaBase = tinta.base
const hoja = `color-mix(in srgb, ${papelBg} 88%, ${papelBase} 12%)`

const trackRef = ref<HTMLElement | null>(null)
const count = computed(() => props.photos.length)
const { activeIndex, goTo, next, prev } = useScrollSnapCarousel(trackRef, count)
</script>

<template>
  <article
    :id="anchorId"
    class="caso"
    :class="{ 'caso--dark': dark }"
  >
    <div class="cover">
      <div
        ref="trackRef"
        class="slides"
        tabindex="0"
        :aria-label="`Fotos del caso ${clientName}. Desliza para ver más`"
      >
        <figure
          v-for="(photo, i) in photos"
          :key="i"
          class="slide"
        >
          <div class="ph">
            <span class="ph-num">Foto {{ String(i + 1).padStart(2, '0') }}</span>
            <TbdChip :label="`POR DEFINIR: foto · ${photo}`" />
          </div>
        </figure>
      </div>
      <div class="cv-ctrl">
        <span class="cv-cnt dato"
          ><b>{{ String(activeIndex + 1).padStart(2, '0') }}</b> /
          {{ String(photos.length).padStart(2, '0') }}</span
        >
        <button
          type="button"
          class="cv-btn"
          :disabled="activeIndex === 0"
          aria-label="Foto anterior"
          @click="prev"
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.6"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <path d="M15 5l-7 7 7 7" />
          </svg>
        </button>
        <button
          type="button"
          class="cv-btn"
          :disabled="activeIndex === photos.length - 1"
          aria-label="Foto siguiente"
          @click="next"
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.6"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <path d="M9 5l7 7-7 7" />
          </svg>
        </button>
      </div>
      <div
        class="cv-dots"
        aria-hidden="true"
      >
        <i
          v-for="(_photo, i) in photos"
          :key="i"
          :class="i === activeIndex ? 'on' : ''"
          @click="goTo(i)"
        />
      </div>
    </div>

    <div class="caso-body">
      <div class="caso-head">
        <h3>{{ clientName }}</h3>
        <span class="label">{{ labelMeta }}</span>
      </div>
      <ul class="tags">
        <LineTag
          v-for="tag in tags"
          :key="tag.label"
          v-bind="tag"
        />
      </ul>
      <p class="caso-lead">{{ lead }}</p>
      <dl>
        <div>
          <dt>Reto</dt>
          <dd>{{ reto }}</dd>
        </div>
        <div>
          <dt>Solución</dt>
          <dd>{{ solucion }}</dd>
        </div>
        <div>
          <dt>Resultado</dt>
          <dd>
            <TbdChip
              v-if="resultadoPending"
              :label="resultadoPending"
            />
            <template v-else>{{ resultado }}</template>
          </dd>
        </div>
      </dl>
    </div>
  </article>
</template>

<style scoped>
.caso {
  display: grid;
  grid-template-rows: auto 1fr;
  background: v-bind('hoja');
  color: v-bind('papelBase');
  min-width: 0;
}
.caso--dark {
  background: #191817;
  color: v-bind('tintaBase');
}
.cover {
  position: relative;
  aspect-ratio: 16 / 10;
  max-width: 100%;
  overflow: hidden;
  background: #2b2925;
}
.slides {
  display: flex;
  width: 100%;
  height: 100%;
  overflow-x: auto;
  scroll-snap-type: x mandatory;
  scrollbar-width: none;
  overscroll-behavior-x: contain;
  cursor: grab;
  touch-action: pan-x pan-y;
}
.slides::-webkit-scrollbar {
  display: none;
}
.slides.arrastrando {
  scroll-snap-type: none;
  cursor: grabbing;
  user-select: none;
}
.slides:focus-visible {
  outline: 2px solid var(--color-line-ia);
  outline-offset: -6px;
}
.slide {
  flex: 0 0 100%;
  height: 100%;
  margin: 0;
  scroll-snap-align: start;
  position: relative;
}
.ph {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  gap: 12px;
}
.ph-num {
  font-family: var(--font-logo);
  font-weight: 400;
  font-size: clamp(32px, 5vw, 64px);
  line-height: 1;
  text-transform: uppercase;
  color: rgba(255, 255, 255, 0.1);
  position: absolute;
  top: 10%;
  left: 8%;
}
.cv-ctrl {
  position: absolute;
  right: 12px;
  bottom: 12px;
  z-index: 3;
  display: flex;
  align-items: center;
  gap: 6px;
}
.cv-cnt {
  background: v-bind('tintaBg');
  color: color-mix(in srgb, v-bind('tintaBase') 65%, transparent);
  border-radius: 999px;
  padding: 8px 12px;
  font-size: 12px;
  font-family: var(--font-secondary);
}
.cv-cnt b {
  font-weight: 400;
  color: v-bind('tintaBase');
}
.cv-btn {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  border: 0;
  background: v-bind('papelBg');
  color: v-bind('tintaBg');
  display: grid;
  place-items: center;
  cursor: pointer;
  padding: 0;
}
.cv-btn svg {
  width: 18px;
  height: 18px;
}
.cv-btn:disabled {
  opacity: 0.4;
  cursor: default;
}
.cv-dots {
  position: absolute;
  left: 12px;
  bottom: 18px;
  z-index: 3;
  display: flex;
  gap: 6px;
}
.cv-dots i {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.4);
  cursor: pointer;
  transition: background 150ms;
}
.cv-dots i.on {
  background: v-bind('papelBg');
}

.caso-body {
  padding: clamp(20px, 2.4vw, 32px);
  display: grid;
  gap: 18px;
  align-content: start;
}
.caso-head {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 16px;
  flex-wrap: wrap;
  border-top: 6px solid currentColor;
  padding-top: 12px;
}
.caso h3 {
  font-family: var(--font-logo);
  font-weight: 400;
  font-size: clamp(34px, 3.4vw, 46px);
  line-height: 0.95;
  text-transform: uppercase;
}
.caso-head .label {
  font-family: var(--font-headers);
  font-weight: 700;
  font-size: 12px;
  letter-spacing: 0.2em;
  text-transform: uppercase;
  opacity: 0.65;
}
.tags {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.caso-lead {
  font-size: clamp(18px, 1.5vw, 20px);
  line-height: 1.3;
  max-width: 40ch;
}
.caso dl {
  margin: 0;
  display: grid;
  gap: 0;
  border-top: 1px solid color-mix(in srgb, currentColor 24%, transparent);
}
.caso dl div {
  display: grid;
  grid-template-columns: 120px minmax(0, 1fr);
  gap: 16px;
  padding: 12px 0;
  border-bottom: 1px solid color-mix(in srgb, currentColor 24%, transparent);
}
.caso dt {
  font-family: var(--font-headers);
  font-weight: 700;
  font-size: 11px;
  line-height: 1.6;
  letter-spacing: 0.2em;
  text-transform: uppercase;
  padding-top: 2px;
}
.caso dd {
  margin: 0;
  font-size: 16px;
  line-height: 1.5;
}

/* Deep-link highlight (#caso-hergom etc.) */
.caso:target {
  outline: 4px solid var(--color-brand-accent);
  outline-offset: 6px;
  animation: destino 1.6s ease-out 1;
}
@keyframes destino {
  from {
    outline-offset: 22px;
  }
  to {
    outline-offset: 6px;
  }
}
@media (prefers-reduced-motion: reduce) {
  .caso:target {
    animation: none;
  }
}
</style>
