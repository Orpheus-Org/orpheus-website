<script
  setup
  lang="ts"
>
/**
 * CaseStudyCard - one full `.caso` article (#casos cat-estrategia): a media cover +
 * client/tags/lead + Reto/Solución/Resultado.
 *
 * The cover comes in three shapes (`media.kind`), one per kind of evidence:
 * - `tels`: a row of phone screenshots (Hergom's WhatsApp chatbot), each opens full size.
 * - `videos`: a trio of vertical reels (La Zona) that play muted only while in view;
 *   one button turns sound on/off for all three.
 * - `capturas`: a swipeable carousel of desktop screenshots (Eurocantos' Monday
 *   portal), the first one optionally with a "ver completo" link.
 * Two brand-colored strokes (`lineStrokes`) run along the bottom of every cover.
 */
import { brandConfig, serviceLines } from '~/config/brand'

const blanco = brandConfig.light.neutral
const lima = serviceLines.ia

interface Tag {
  n: number
  label: string
  color: string
  textColor: string
}

interface MediaItem {
  src: string
  alt: string
  label: string
  width?: number
  height?: number
  poster?: string
}

interface CaseMedia {
  kind: 'tels' | 'videos' | 'capturas'
  ariaLabel: string
  items: MediaItem[]
  /** `capturas` only: label of the "open full size" link on the first slide. */
  ampliar?: string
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
  media: CaseMedia
  lineStrokes: [string, string]
}>()

const papel = brandConfig.light
const papelBg = papel.background
const papelBase = papel.base
const tinta = brandConfig.dark
const tintaBg = tinta.background
const tintaBase = tinta.base
const hoja = `color-mix(in srgb, ${papelBg} 88%, ${papelBase} 12%)`

// Carousel (capturas)
const trackRef = ref<HTMLElement | null>(null)
const count = computed(() => (props.media.kind === 'capturas' ? props.media.items.length : 0))
const { activeIndex, goTo, next, prev } = useScrollSnapCarousel(trackRef, count)

// Videos: play muted only while mostly in view; the sound button toggles all.
const videoRefs = ref<HTMLVideoElement[]>([])
const conSonido = ref(false)
function tocar(v: HTMLVideoElement) {
  v.play()?.catch(() => {})
}
function toggleSonido() {
  conSonido.value = !conSonido.value
  videoRefs.value.forEach((v) => {
    v.muted = !conSonido.value
    tocar(v)
  })
}
let io: IntersectionObserver | null = null
onMounted(() => {
  if (props.media.kind !== 'videos' || !('IntersectionObserver' in window)) return
  const reducir = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  io = new IntersectionObserver(
    (entries) => {
      entries.forEach((e) => {
        const v = e.target as HTMLVideoElement
        if (e.isIntersecting && e.intersectionRatio > 0.6) {
          if (!reducir || conSonido.value) tocar(v)
        } else v.pause()
      })
    },
    { threshold: [0, 0.6, 1] }
  )
  videoRefs.value.forEach((v) => io?.observe(v))
})
onBeforeUnmount(() => io?.disconnect())
</script>

<template>
  <article
    :id="anchorId"
    class="caso"
    :class="{ 'caso--dark': dark }"
  >
    <!-- Phones: WhatsApp screenshots -->
    <div
      v-if="media.kind === 'tels'"
      class="cover cover--tels"
      role="group"
      :aria-label="media.ariaLabel"
    >
      <svg
        class="cv-lineas"
        viewBox="0 0 400 250"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <g
          fill="none"
          stroke-width="12"
          stroke-linecap="round"
        >
          <path
            d="M-20 214 H420"
            vector-effect="non-scaling-stroke"
            :stroke="lineStrokes[0]"
          />
          <path
            d="M-20 230 H420"
            vector-effect="non-scaling-stroke"
            :stroke="lineStrokes[1]"
          />
        </g>
      </svg>
      <div class="tels">
        <figure
          v-for="item in media.items"
          :key="item.src"
          class="tel"
        >
          <a
            :href="item.src"
            target="_blank"
            rel="noopener"
            :aria-label="`Ver captura completa: ${item.label}`"
          >
            <img
              :src="item.src"
              :alt="item.alt"
              :width="item.width"
              :height="item.height"
              loading="lazy"
            />
          </a>
          <figcaption>
            <span class="est-nota">{{ item.label }}</span>
          </figcaption>
        </figure>
      </div>
    </div>

    <!-- Vertical reels -->
    <div
      v-else-if="media.kind === 'videos'"
      class="cover cover--trio"
      role="group"
      :aria-label="media.ariaLabel"
    >
      <svg
        class="cv-lineas"
        viewBox="0 0 400 250"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <g
          fill="none"
          stroke-width="12"
          stroke-linecap="round"
        >
          <path
            d="M-20 214 H420"
            vector-effect="non-scaling-stroke"
            :stroke="lineStrokes[0]"
          />
          <path
            d="M-20 230 H420"
            vector-effect="non-scaling-stroke"
            :stroke="lineStrokes[1]"
          />
        </g>
      </svg>
      <div class="v-trio">
        <figure
          v-for="item in media.items"
          :key="item.src"
          class="v-pieza"
        >
          <video
            ref="videoRefs"
            :src="item.src"
            :poster="item.poster"
            muted
            loop
            playsinline
            preload="metadata"
            :aria-label="item.alt"
          />
          <figcaption>
            <span
              class="est-dot"
              aria-hidden="true"
            /><span class="est-nota">{{ item.label }}</span>
          </figcaption>
        </figure>
      </div>
      <div class="cv-ctrl">
        <button
          type="button"
          class="cv-btn"
          :aria-pressed="conSonido"
          :aria-label="conSonido ? 'Silenciar' : 'Activar sonido'"
          @click="toggleSonido"
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.6"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <path d="M4 9h4l5-4v14l-5-4H4z" />
            <path
              v-if="conSonido"
              d="M17 8.5a5 5 0 0 1 0 7M19.5 6a8.5 8.5 0 0 1 0 12"
            />
            <path
              v-else
              d="M17 9l4 6M21 9l-4 6"
            />
          </svg>
        </button>
      </div>
    </div>

    <!-- Desktop screenshots carousel -->
    <div
      v-else
      class="cover cover--capturas"
    >
      <div
        ref="trackRef"
        class="slides"
        tabindex="0"
        :aria-label="media.ariaLabel"
      >
        <figure
          v-for="(item, i) in media.items"
          :key="item.src"
          class="slide"
          :aria-label="`Foto ${i + 1} de ${media.items.length}: ${item.label}`"
        >
          <img
            :src="item.src"
            :alt="item.alt"
            :width="item.width"
            :height="item.height"
            loading="lazy"
          />
          <a
            v-if="i === 0 && media.ampliar"
            class="cv-ampliar"
            :href="item.src"
            target="_blank"
            rel="noopener"
            >{{
              media.ampliar
            }}</a
          >
          <figcaption class="slide-label">{{ item.label }}</figcaption>
        </figure>
      </div>
      <svg
        class="cv-lineas cv-lineas--top"
        viewBox="0 0 400 250"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <g
          fill="none"
          stroke-width="12"
          stroke-linecap="round"
        >
          <path
            d="M-20 214 H420"
            vector-effect="non-scaling-stroke"
            :stroke="lineStrokes[0]"
          />
          <path
            d="M-20 230 H420"
            vector-effect="non-scaling-stroke"
            :stroke="lineStrokes[1]"
          />
        </g>
      </svg>
      <div class="cv-ctrl">
        <span class="cv-cnt dato"
          ><b>{{ String(activeIndex + 1).padStart(2, '0') }}</b> /
          {{ String(media.items.length).padStart(2, '0') }}</span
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
          :disabled="activeIndex === media.items.length - 1"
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
          v-for="(_item, i) in media.items"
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
  outline: 2px solid v-bind('lima');
  outline-offset: -6px;
}
.slide {
  flex: 0 0 100%;
  height: 100%;
  margin: 0;
  scroll-snap-align: start;
  position: relative;
}
.cv-lineas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  z-index: 0;
  pointer-events: none;
}

/* tels */
.cover--tels {
  aspect-ratio: 16 / 10;
  background: color-mix(in srgb, v-bind('papelBg') 92%, v-bind('papelBase') 8%);
}
.tels {
  position: absolute;
  inset: 4.5% 3% 0;
  display: flex;
  justify-content: center;
  align-items: flex-start;
  gap: 2.2%;
  z-index: 1;
}
.tel {
  margin: 0;
  height: 62%;
  aspect-ratio: 708 / 1259;
  position: relative;
  transition: transform 0.4s cubic-bezier(0.2, 0.7, 0.2, 1);
}
.tel:nth-child(even) {
  margin-top: 1.6%;
}
.tel a {
  display: block;
  height: 100%;
  border-radius: 12px;
  padding: 3px;
  background: v-bind('tintaBg');
  box-shadow:
    0 10px 24px color-mix(in srgb, v-bind('tintaBg') 22%, transparent),
    0 2px 4px color-mix(in srgb, v-bind('tintaBg') 18%, transparent);
}
.tel img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  border-radius: 9px;
  display: block;
  background: v-bind('blanco');
}
.tel:hover {
  transform: translateY(-6px);
}
.tel figcaption,
.v-pieza figcaption {
  position: absolute;
  left: 50%;
  top: calc(100% + 12px);
  transform: translateX(-50%);
  display: flex;
  align-items: center;
  gap: 6px;
  white-space: nowrap;
}
.est-nota {
  background: v-bind('papelBg');
  color: v-bind('papelBase');
  font-family: var(--font-secondary);
  font-size: 12px;
  line-height: 1;
  padding: 6px 9px;
  border-radius: 999px;
}
.est-dot {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  background: v-bind('papelBg');
  border: 5px solid v-bind('tintaBg');
  flex: none;
}

/* videos */
.cover--trio {
  aspect-ratio: 16 / 10;
  background: v-bind('tintaBg');
}
.v-trio {
  position: absolute;
  inset: 4% 3% 0;
  display: flex;
  justify-content: center;
  gap: 3%;
  z-index: 1;
}
.v-pieza {
  margin: 0;
  height: 74%;
  aspect-ratio: 9 / 16;
  position: relative;
}
.v-pieza video {
  width: 100%;
  height: 100%;
  object-fit: cover;
  border-radius: 10px;
  background: #000;
  display: block;
}
.v-pieza figcaption {
  top: 112%;
  transform: translate(-50%, -50%);
}
.cover--trio .cv-ctrl {
  top: 12px;
  bottom: auto;
}

/* capturas */
.cv-lineas--top {
  z-index: 1;
}
.cover--capturas {
  background: v-bind('blanco');
}
.cover--capturas .slide img {
  position: absolute;
  left: 3%;
  top: 3%;
  width: 94%;
  height: 76%;
  object-fit: contain;
  object-position: center top;
}
.slide-label {
  position: absolute;
  left: 3%;
  top: 81%;
  font-family: var(--font-secondary);
  font-size: 12px;
  background: v-bind('tintaBg');
  color: v-bind('tintaBase');
  padding: 6px 9px;
  border-radius: 999px;
  z-index: 2;
}
.cv-ampliar {
  position: absolute;
  right: 3%;
  top: 3%;
  z-index: 2;
  background: v-bind('tintaBg');
  color: v-bind('tintaBase');
  font-family: var(--font-secondary);
  font-size: 12px;
  line-height: 1;
  padding: 8px 12px;
  border-radius: 999px;
  text-decoration: none;
}
.cv-ampliar:hover {
  background: var(--color-brand-accent);
}

@media (max-width: 600px) {
  .tels {
    inset: 4% 2% 0;
    gap: 2%;
  }
  .tel {
    height: auto;
    width: 23.5%;
  }
  .tel a {
    border-radius: 8px;
    padding: 2px;
  }
  .tel img {
    border-radius: 6px;
  }
  .tel figcaption {
    top: calc(100% + 10px);
  }
  .tel .est-nota {
    font-size: 9px;
    padding: 3px 6px;
  }
  .cover--trio {
    aspect-ratio: 16 / 11.3;
  }
  .v-trio {
    gap: 2.5%;
  }
  .v-pieza {
    height: auto;
    width: 30%;
    align-self: flex-start;
  }
  .v-pieza .est-nota {
    font-size: 10px;
    padding: 4px 7px;
  }
  .est-dot {
    width: 16px;
    height: 16px;
    border-width: 4px;
  }
  .slide-label {
    display: none;
  }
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
