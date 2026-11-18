<script setup lang="ts">
import { brandConfig, serviceLines, serviceLineTextRole } from '~/config/brand'

const { t } = useLocale()

const tinta = brandConfig.dark
const tintaBg = tinta.background
const tintaBase = tinta.base

type LineKey = keyof typeof serviceLines

interface MenuItem {
  label: string
  dato: string
}
interface Tab {
  line: LineKey
  n: number
  shortLabel: string
  panelLabel: string
  title: string
  description: string
  items: MenuItem[]
}
interface PricingContent {
  eyebrow: string
  title: string
  items: string[]
  pricingLabel: string
  pricingPending: string
}

function lineColor(line: LineKey) {
  return serviceLines[line]
}
function lineTextColor(line: LineKey) {
  return brandConfig.light[serviceLineTextRole[line]]
}

const tabs = computed(() => t('servicios.tabs') as unknown as Tab[])
const pricingPrincipal = computed(
  () => t('servicios.pricing.principal') as unknown as PricingContent
)
const pricingProyecto = computed(() => t('servicios.pricing.proyecto') as unknown as PricingContent)

const allLines: LineKey[] = [
  'estrategia',
  'contenido',
  'ia',
  'desarrollo',
  'marca',
  'automatizacion',
]
const headerBalas = computed(() =>
  allLines.map((line, i) => ({
    n: i + 1,
    color: lineColor(line),
    textColor: lineTextColor(line),
    title: `Línea ${i + 1} · ${t(`services.lines.${line}`)}`,
  }))
)

const folderRef = ref<HTMLElement | null>(null)
useServiceTabs(folderRef)
</script>

<template>
  <section
    id="servicios"
    class="servicios"
    aria-labelledby="t-servicios"
  >
    <div class="wrap">
      <div class="sec-head">
        <SignalPill
          :label="t('servicios.senal.label') as string"
          :balas="headerBalas"
          theme="dark"
        />
        <h2
          id="t-servicios"
          class="headline"
        >
          {{ t('servicios.headline') }}
        </h2>
      </div>

      <div
        ref="folderRef"
        class="folder"
      >
        <div
          class="folder-tabs"
          role="tablist"
          aria-label="Líneas de servicio"
        >
          <button
            v-for="(tab, i) in tabs"
            :id="`ftab-${i}`"
            :key="tab.line"
            type="button"
            class="ftab"
            role="tab"
            :aria-controls="`fpanel-${i}`"
            :aria-selected="i === 0"
            :tabindex="i === 0 ? 0 : -1"
            :data-texto="lineTextColor(tab.line)"
            :style="{
              '--c': lineColor(tab.line),
              '--t': lineTextColor(tab.line),
              '--tc': lineColor(tab.line),
            }"
          >
            <b>{{ tab.n }}</b>
            {{ tab.shortLabel }}
          </button>
        </div>
        <div class="folder-sheet">
          <div
            v-for="(tab, i) in tabs"
            :id="`fpanel-${i}`"
            :key="tab.line"
            class="fpanel"
            :class="i === 0 ? 'on' : ''"
            role="tabpanel"
            :aria-labelledby="`ftab-${i}`"
            :aria-hidden="i !== 0"
            :style="{ '--pc': lineColor(tab.line), '--pt': lineTextColor(tab.line) }"
          >
            <div class="fpanel-txt">
              <span class="label">{{ tab.panelLabel }}</span>
              <h3>{{ tab.title }}</h3>
              <p>{{ tab.description }}</p>
            </div>
            <ul class="menu">
              <li
                v-for="item in tab.items"
                :key="item.dato"
              >
                <span>{{ item.label }}</span>
                <i aria-hidden="true" />
                <span class="dato">{{ item.dato }}</span>
              </li>
            </ul>
          </div>
        </div>
      </div>

      <div class="formas">
        <PricingCard
          :eyebrow="pricingPrincipal.eyebrow"
          eyebrow-color="var(--color-line-ia)"
          :title="pricingPrincipal.title"
          :items="pricingPrincipal.items"
          :pricing-label="pricingPrincipal.pricingLabel"
          :pricing-pending="pricingPrincipal.pricingPending"
          principal
        />
        <PricingCard
          :eyebrow="pricingProyecto.eyebrow"
          :eyebrow-color="`color-mix(in srgb, ${tintaBase} 65%, transparent)`"
          :title="pricingProyecto.title"
          :items="pricingProyecto.items"
          :pricing-label="pricingProyecto.pricingLabel"
          :pricing-pending="pricingProyecto.pricingPending"
        />
      </div>
    </div>
  </section>
</template>

<style scoped>
.servicios {
  background: v-bind('tintaBg');
  color: v-bind('tintaBase');
}
.wrap {
  padding-inline: clamp(16px, 4vw, 48px);
  padding-block: clamp(72px, 10vw, 150px) clamp(48px, 6vw, 80px);
}
.sec-head {
  display: grid;
  gap: 18px;
  max-width: 1100px;
}
.headline {
  font-family: var(--font-logo);
  font-weight: 400;
  font-size: clamp(44px, 7vw, 96px);
  line-height: 0.92;
  text-transform: uppercase;
}

.folder {
  margin-top: clamp(40px, 6vw, 80px);
}
.folder-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-bottom: 16px;
}
.ftab {
  background: var(--c);
  color: var(--t);
  border: 1.5px solid var(--c);
  border-radius: 999px;
  padding: 14px 24px;
  font-family: var(--font-primary);
  font-weight: 500;
  font-size: clamp(16px, 1.4vw, 20px);
  line-height: 1;
  letter-spacing: -0.01em;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 10px;
  padding-left: 10px;
  transition:
    background 150ms,
    color 150ms,
    border-color 150ms;
}
.ftab b {
  display: inline-grid;
  place-items: center;
  width: 26px;
  height: 26px;
  border-radius: 50%;
  background: var(--t);
  color: var(--c);
  font-family: var(--font-primary);
  font-weight: 700;
  font-size: 14px;
  line-height: 1;
}
.ftab[aria-selected='true'] {
  background: transparent;
  color: var(--tc);
  border-color: var(--c);
}
.ftab[aria-selected='true'] b {
  background: var(--c);
  color: var(--t);
}

.folder-sheet {
  position: relative;
  display: grid;
  min-width: 0;
  background: var(--sc, var(--color-line-estrategia));
  color: var(--st, v-bind('tintaBase'));
  padding: clamp(24px, 3.6vw, 56px);
  min-height: clamp(320px, 34vw, 440px);
  transition:
    background 0.3s var(--ease, cubic-bezier(0.22, 1, 0.36, 1)),
    color 0.3s var(--ease, cubic-bezier(0.22, 1, 0.36, 1));
}
.folder-sheet::before {
  content: '';
  position: absolute;
  bottom: 100%;
  left: var(--tab-x, 0);
  width: var(--tab-w, 140px);
  height: 16px;
  background: inherit;
  border-radius: 12px 12px 0 0;
  transition:
    left 0.3s var(--ease, cubic-bezier(0.22, 1, 0.36, 1)),
    width 0.3s var(--ease, cubic-bezier(0.22, 1, 0.36, 1)),
    background 0.3s var(--ease, cubic-bezier(0.22, 1, 0.36, 1));
}
.fpanel {
  grid-area: 1 / 1;
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1.1fr);
  gap: clamp(24px, 4vw, 72px);
  align-content: start;
}
.fpanel:not(.on) {
  visibility: hidden;
  opacity: 0;
}
.fpanel.on {
  animation: hoja 0.4s cubic-bezier(0.22, 1, 0.36, 1);
}
@keyframes hoja {
  from {
    opacity: 0;
    transform: translateY(14px);
  }
  to {
    opacity: 1;
    transform: none;
  }
}
@media (prefers-reduced-motion: reduce) {
  .fpanel.on {
    animation: none;
  }
}
.fpanel > * {
  min-width: 0;
}
.fpanel-txt {
  display: grid;
  gap: 14px;
  align-content: start;
}
.fpanel-txt .label {
  opacity: 0.7;
  font-family: var(--font-headers);
  font-weight: 700;
  font-size: 12px;
  letter-spacing: 0.2em;
  text-transform: uppercase;
}
.fpanel h3 {
  font-family: var(--font-logo);
  font-weight: 400;
  font-size: clamp(36px, 5.2vw, 80px);
  line-height: 0.88;
  text-transform: uppercase;
  overflow-wrap: anywhere;
}
.fpanel-txt p {
  font-size: clamp(17px, 1.4vw, 20px);
  max-width: 36ch;
}
.menu {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  align-content: start;
  border-top: 1.5px solid currentColor;
}
.menu li {
  display: flex;
  align-items: baseline;
  gap: 12px;
  min-width: 0;
  padding: 16px 0;
  border-bottom: 1px solid currentColor;
  font-size: clamp(17px, 1.5vw, 21px);
}
.menu li i {
  flex: 1;
  border-bottom: 1.5px dotted currentColor;
  opacity: 0.5;
  transform: translateY(-4px);
}
.menu .dato {
  font-family: var(--font-secondary);
  font-size: 13px;
  opacity: 0.75;
}
@media (max-width: 760px) {
  .fpanel {
    grid-template-columns: 1fr;
  }
  .folder-sheet::before {
    display: none;
  }
  .ftab {
    padding: 11px 18px 11px 10px;
  }
}

.formas {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: clamp(20px, 2.5vw, 32px);
  margin-top: clamp(56px, 8vw, 110px);
}
@media (max-width: 760px) {
  .formas {
    grid-template-columns: 1fr;
  }
}
</style>
