<script
  setup
  lang="ts"
>
/**
 * SignalPill - the mock's `.senal` pill: the recurring "paper tab" chip used for
 * section-header labels, category nav-links (with a colored `bala` number), and the
 * big final CTA (`variant="salida"`). One component because the structural chrome
 * (border/background/cell-dividers/arrow icon) is identical everywhere it appears —
 * only the content cells and the two color variables below actually change.
 *
 * The pill's own fill (papel bg / tinta text) never changes; what changes by section
 * is the thin outer border + an extra separation ring on dark sections (ports the
 * mock's `.dark .senal` override) — driven by the `theme` prop, not by this
 * component's own section context, since sections choose their composition
 * independently of the app's light/dark toggle (see app/config/brand.ts).
 *
 * @example
 * <SignalPill label="Enfoque y metodología" nota="4 estaciones" theme="dark" />
 * <SignalPill tag="a" href="#cat-estrategia" variant="link" label="Estrategia e innovación"
 *   sublabel="3 casos" :bala="{ n: 1, color: serviceLines.estrategia, textColor: ... }"
 *   arrow-position="end" :magnetic="0.2" />
 * <SignalPill tag="a" href="#contacto" variant="salida" label="agenda tu diagnóstico" theme="dark" />
 */
import { brandConfig } from '~/config/brand'

interface Bala {
  n: number
  color: string
  textColor: string
  title?: string
}

const props = withDefaults(
  defineProps<{
    tag?: 'div' | 'a'
    href?: string
    label: string
    sublabel?: string
    nota?: string
    bala?: Bala
    /** A row of bala badges in the extra cell, instead of a single `nota` note —
     * the mock's "Casos de estudio"/"Servicios" header line-index badges. */
    balas?: Bala[]
    arrow?: boolean
    arrowDirection?: 'forward' | 'up' | number
    arrowPosition?: 'start' | 'end'
    variant?: 'header' | 'link' | 'salida'
    theme?: 'light' | 'dark'
    /** Strength for useMagnetic, or `true` for its default (0.35). Omit to disable. */
    magnetic?: number | boolean
  }>(),
  {
    tag: 'div',
    href: undefined,
    sublabel: undefined,
    nota: undefined,
    bala: undefined,
    balas: undefined,
    arrow: true,
    arrowDirection: 'forward',
    arrowPosition: 'start',
    variant: 'header',
    theme: 'light',
    magnetic: false,
  }
)

const papel = brandConfig.light
const tinta = brandConfig.dark
// The pill's own fill never changes by section — always papel bg / tinta text/top-rule.
const chipBg = papel.background
const chipFg = papel.base
const accent = papel.accent // rojo — same value in both palettes

const elRef = ref<HTMLElement | null>(null)
const innerRef = ref<HTMLElement | null>(null)
if (props.magnetic) {
  useMagnetic(elRef, innerRef, props.magnetic === true ? 0.35 : props.magnetic)
}

const rotation = computed(() => {
  if (typeof props.arrowDirection === 'number') return props.arrowDirection
  return props.arrowDirection === 'up' ? -90 : 90
})

const rootStyle = computed(() => {
  const ring = props.theme === 'dark' ? `0 0 0 1.5px ${chipBg}` : 'none'
  if (props.variant === 'salida') {
    return {
      background: accent,
      color: chipBg,
      border: 'none',
      boxShadow: ring,
    }
  }
  return {
    background: chipBg,
    color: chipFg,
    borderWidth: '1.5px',
    borderStyle: 'solid',
    borderColor: props.theme === 'dark' ? chipBg : chipFg,
    borderTopWidth: '10px',
    borderTopColor: chipFg,
    boxShadow: ring,
  }
})

const flechaStyle = computed(() =>
  props.variant === 'salida' ? { background: tinta.background, color: papel.background } : {}
)
</script>

<template>
  <component
    :is="tag"
    ref="elRef"
    :href="tag === 'a' ? href : undefined"
    class="senal"
    :class="`senal--${variant}`"
    :style="rootStyle"
  >
    <span
      ref="innerRef"
      class="mag-inner"
    >
      <span
        v-if="arrow && arrowPosition === 'start'"
        class="senal-cel senal-flecha"
        :style="flechaStyle"
      >
        <svg
          class="fm"
          viewBox="0 0 24 24"
          :style="{ transform: `rotate(${rotation}deg)` }"
          aria-hidden="true"
        >
          <path
            d="M2.5 9.6h11.4L9 4.7h5L21.5 12 14 19.3H9l4.9-4.9H2.5z"
            fill="currentColor"
          />
        </svg>
      </span>

      <span
        v-if="bala"
        class="senal-cel"
      >
        <span
          class="bala"
          :style="{ '--c': bala.color, '--t': bala.textColor }"
        >
          {{ bala.n }}
        </span>
      </span>

      <span class="senal-cel senal-txt">
        {{ label }}
        <small v-if="sublabel">{{ sublabel }}</small>
      </span>

      <span
        v-if="nota"
        class="senal-cel senal-extra"
      >
        <span class="senal-nota">{{ nota }}</span>
      </span>

      <span
        v-if="balas && balas.length"
        class="senal-cel senal-extra senal-balas"
      >
        <span
          v-for="(b, i) in balas"
          :key="i"
          class="bala"
          :title="b.title"
          :style="{ '--c': b.color, '--t': b.textColor }"
        >
          {{ b.n }}
        </span>
      </span>

      <span
        v-if="arrow && arrowPosition === 'end'"
        class="senal-cel senal-flecha"
        :style="flechaStyle"
      >
        <svg
          class="fm"
          viewBox="0 0 24 24"
          :style="{ transform: `rotate(${rotation}deg)` }"
          aria-hidden="true"
        >
          <path
            d="M2.5 9.6h11.4L9 4.7h5L21.5 12 14 19.3H9l4.9-4.9H2.5z"
            fill="currentColor"
          />
        </svg>
      </span>
    </span>
  </component>
</template>

<style scoped>
.senal {
  position: relative;
  display: inline-flex;
  align-items: stretch;
  max-width: 100%;
  border-radius: 10px;
  overflow: hidden;
  text-decoration: none;
  vertical-align: top;
  will-change: transform;
}
.senal--link {
  cursor: pointer;
  transition: background var(--dur-micro, 150ms);
}
.senal--link:hover {
  filter: brightness(0.96);
}
.mag-inner {
  display: flex;
  align-items: stretch;
  pointer-events: none;
  width: 100%;
}
.senal-cel {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 10px 16px;
  min-width: 0;
}
.senal-cel + .senal-cel {
  border-left: 1.5px solid currentColor;
  opacity: 1;
}
.senal-flecha {
  padding: 10px 14px;
}
.fm {
  width: clamp(26px, 2.6vw, 36px);
  height: auto;
  display: block;
}
.senal-txt {
  font-family: var(--font-primary);
  font-weight: 700;
  font-size: clamp(17px, 1.7vw, 24px);
  line-height: 1.02;
  letter-spacing: -0.03em;
}
.senal-txt small {
  display: block;
  font-family: var(--font-primary);
  font-weight: 500;
  font-size: 12px;
  line-height: 1.2;
  letter-spacing: 0;
  margin-top: 4px;
  opacity: 0.65;
}
.senal-nota {
  font-family: var(--font-primary);
  font-weight: 500;
  font-size: 14px;
  line-height: 1.1;
  letter-spacing: -0.01em;
  align-self: flex-start;
}
.senal-extra {
  align-items: center;
}
.senal-balas {
  gap: 6px;
}
.bala {
  display: inline-grid;
  place-items: center;
  flex: none;
  width: clamp(26px, 2.4vw, 34px);
  aspect-ratio: 1;
  border-radius: 50%;
  background: var(--c);
  color: var(--t);
  font-family: var(--font-primary);
  font-weight: 700;
  font-size: clamp(14px, 1.3vw, 18px);
  line-height: 1;
  letter-spacing: -0.02em;
}
.senal--salida .senal-flecha {
  padding: 16px 22px;
}
.senal--salida .senal-cel + .senal-cel {
  border-left: 0;
}
.senal--salida .senal-txt {
  font-size: clamp(22px, 2.4vw, 34px);
  padding: 16px 26px;
}
.senal--salida .fm {
  width: clamp(32px, 3vw, 44px);
}
@media (max-width: 600px) {
  .senal-extra {
    display: none;
  }
}
</style>
