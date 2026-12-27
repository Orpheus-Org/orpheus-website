<script
  setup
  lang="ts"
>
/**
 * ProjectCard - the mock's `.proy` card (cat-ia / cat-desarrollo project grids):
 * a screenshot window (`sc-win`) over name, kind pill, lead and a definition list.
 *
 * - `images`: one screenshot, or two that cross-fade (`alterna`, CandyLabs). Stock
 *   illustrations say so in the window bar (`indexCode: "imagen ilustrativa"`).
 * - `fields`: each row is plain text (`dd`) or a bulleted list (`items`, with an
 *   optional bold lead-in) — rows differ per project (Para quién, Stack, Resultado…).
 */
import { brandConfig } from '~/config/brand'

const blanco = brandConfig.light.neutral
const papelBg = brandConfig.light.background
const papelBase = brandConfig.light.base

interface ProjectImage {
  src: string
  alt: string
  width: number
  height: number
  fit?: 'contain'
  position?: 'center'
}
interface ProjectField {
  dt: string
  dd?: string
  items?: Array<{ b?: string; t: string }>
}

defineProps<{
  anchorId: string
  tagString?: string
  indexCode?: string
  name: string
  kindLabel: string
  lead?: string
  images?: ProjectImage[]
  fields?: ProjectField[]
  wide?: boolean
  tray?: boolean
  /** Dark backdrop behind screenshots that don't fill the window. */
  dark?: boolean
  /** Two images cross-fade in the window. */
  alterna?: boolean
  accentColor: string
  accentTextColor: string
}>()
</script>

<template>
  <article
    :id="anchorId"
    class="proy"
    :class="[wide ? 'proy--g' : '', tray ? 'proy--tray' : '']"
  >
    <div
      v-if="!tray"
      class="sc-win"
      :style="{ '--cc': accentColor, '--ct': accentTextColor }"
    >
      <div class="sc-bar">
        <span>{{ tagString }}</span>
        <span>{{ indexCode }}</span>
      </div>
      <div
        class="sc-screen"
        :class="{
          'sc-screen--img': images?.length,
          'sc-screen--osc': dark,
          'sc-alterna': alterna,
        }"
      >
        <template v-if="images?.length">
          <img
            v-for="img in images"
            :key="img.src"
            :src="img.src"
            :alt="img.alt"
            :width="img.width"
            :height="img.height"
            loading="lazy"
            :style="{
              objectFit: img.fit,
              objectPosition: img.fit || img.position ? 'center' : undefined,
            }"
          />
        </template>
        <TbdChip
          v-else
          :label="`POR DEFINIR: captura de ${name}`"
        />
      </div>
    </div>
    <div class="proy-body">
      <div
        class="proy-head"
        :style="{ '--cc': accentColor }"
      >
        <h4>{{ name }}</h4>
        <span class="proy-label">{{ kindLabel }}</span>
      </div>
      <p
        v-if="lead"
        class="proy-lead"
      >
        {{ lead }}
      </p>
      <dl v-if="fields?.length">
        <div
          v-for="field in fields"
          :key="field.dt"
        >
          <dt>{{ field.dt }}</dt>
          <dd>
            <ul
              v-if="field.items"
              class="proy-li"
            >
              <li
                v-for="item in field.items"
                :key="item.t"
              >
                <b v-if="item.b">{{ item.b }}</b> {{ item.t }}
              </li>
            </ul>
            <template v-else>{{ field.dd }}</template>
          </dd>
        </div>
      </dl>
    </div>
  </article>
</template>

<style scoped>
.proy {
  grid-column: span 2;
  display: grid;
  grid-template-rows: auto 1fr;
  background: color-mix(in srgb, v-bind('papelBg') 88%, v-bind('papelBase') 12%);
  min-width: 0;
}
.proy--g {
  grid-column: span 3;
}
.proy--tray {
  background: transparent;
  border: 1.5px dashed color-mix(in srgb, v-bind('papelBase') 40%, transparent);
}
.proy--tray .proy-head {
  border-top-style: dashed;
}
.sc-win {
  border: 0;
  border-bottom: 1px solid color-mix(in srgb, v-bind('papelBase') 40%, transparent);
}
.sc-bar {
  display: flex;
  justify-content: space-between;
  padding: 6px 10px;
  border-bottom: 1px solid color-mix(in srgb, v-bind('papelBase') 40%, transparent);
  font-family: var(--font-headers);
  font-weight: 700;
  font-size: 10px;
  letter-spacing: 0.2em;
  text-transform: uppercase;
  background: var(--cc);
  color: var(--ct);
}
.sc-screen {
  aspect-ratio: 16 / 7;
  display: grid;
  place-items: center;
  padding: 12px;
  text-align: center;
  background-image:
    linear-gradient(color-mix(in srgb, v-bind('papelBase') 24%, transparent) 1px, transparent 1px),
    linear-gradient(
      90deg,
      color-mix(in srgb, v-bind('papelBase') 24%, transparent) 1px,
      transparent 1px
    );
  background-size: 32px 32px;
}
.sc-screen--img {
  padding: 0;
  background: v-bind('blanco');
  background-image: none;
  position: relative;
}
.sc-screen--osc {
  background: #141414;
}
.sc-screen--img img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center top;
  display: block;
}
.sc-alterna img {
  position: absolute;
  inset: 0;
}
.sc-alterna img + img {
  animation: sc-alt 9s ease-in-out infinite;
}
@keyframes sc-alt {
  0%,
  40% {
    opacity: 0;
  }
  50%,
  90% {
    opacity: 1;
  }
  100% {
    opacity: 0;
  }
}
@media (prefers-reduced-motion: reduce) {
  .sc-alterna img + img {
    animation: none;
    opacity: 0;
  }
}
.proy-li {
  margin: 0;
  padding-left: 1.1em;
  display: grid;
  gap: 6px;
}
.proy-li b {
  font-weight: 600;
}
.proy-body {
  padding: clamp(18px, 2vw, 26px);
  display: grid;
  gap: 14px;
  align-content: start;
}
.proy-body > * {
  margin: 0;
}
.proy-head {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 12px;
  flex-wrap: wrap;
  border-top: 6px solid var(--cc);
  padding-top: 12px;
}
.proy h4 {
  font-family: var(--font-logo);
  font-weight: 400;
  font-size: clamp(26px, 2.4vw, 36px);
  line-height: 0.95;
  text-transform: uppercase;
}
.proy-head .label {
  font-family: var(--font-headers);
  font-weight: 700;
  font-size: 12px;
  letter-spacing: 0.2em;
  text-transform: uppercase;
  opacity: 0.65;
}
.proy-label {
  font-family: var(--font-headers);
  font-weight: 700;
  font-size: 10px;
  line-height: 1;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  border: 1.5px solid currentColor;
  border-radius: 999px;
  padding: 6px 10px;
}
.proy dl {
  margin: 0;
  border-top: 1px solid color-mix(in srgb, v-bind('papelBase') 24%, transparent);
}
.proy dl div {
  display: grid;
  grid-template-columns: 124px minmax(0, 1fr);
  gap: 14px;
  padding: 10px 0;
  border-bottom: 1px solid color-mix(in srgb, v-bind('papelBase') 24%, transparent);
}
.proy dt {
  font-family: var(--font-headers);
  font-weight: 700;
  font-size: 11px;
  line-height: 1.6;
  letter-spacing: 0.2em;
  text-transform: uppercase;
}
.proy dd {
  margin: 0;
  font-size: 15px;
  line-height: 1.45;
}
@media (max-width: 560px) {
  .proy dl div {
    grid-template-columns: 1fr;
    gap: 4px;
  }
}
@media (max-width: 760px) {
  .proy,
  .proy--g {
    grid-column: 1 / -1;
  }
}
</style>
