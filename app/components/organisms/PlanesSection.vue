<script
  setup
  lang="ts"
>
/**
 * PlanesSection - `#planes` on the landing, between Servicios and the final CTA:
 * the three monthly memberships side by side (comparison table, the middle one
 * highlighted) and the one-off services with their price range. Every "contratar"
 * links to that plan on `/planes`, which opens its checkout.
 *
 * Prices come from app/config/tarifas.ts (shared with /planes). The section sits on
 * a mid gray (tinta mixed into papel) with papel tables, per the approved artifact.
 */
import { brandConfig, serviceLines } from '~/config/brand'
import { mxn, type Servicio, TARIFAS } from '~/config/tarifas'

const lima = serviceLines.ia

const { t } = useLocale()

const papelBg = brandConfig.light.background
const papelBase = brandConfig.light.base
const gris = `color-mix(in srgb, ${papelBase} 45%, ${papelBg})`
const destacado = `color-mix(in srgb, ${serviceLines.ia} 22%, ${brandConfig.light.neutral})`

/** How many "incluye" lines each membership shows here; the rest live on /planes. */
const VER = 4
const membresias = TARIFAS.membresias
const servicios: Servicio[] = TARIFAS.servicios
const DEST = 1
</script>

<template>
  <section
    id="planes"
    class="planes"
    aria-labelledby="t-planes"
  >
    <div class="wrap">
      <div class="sec-head">
        <SignalPill
          :label="t('planes.senal.label') as string"
          :nota="TARIFAS.version.split(' · ')[0]"
        />
        <h2
          id="t-planes"
          class="headline"
        >
          {{ t('planes.headline') }}
        </h2>
      </div>
      <p class="pn-intro">{{ t('planes.intro') }}</p>

      <div class="pn-bloque">
        <div class="pn-bloque-head">
          <span class="label">{{ t('planes.membresias.label') }}</span>
          <h3 class="subhead">{{ t('planes.membresias.title') }}</h3>
        </div>
        <p
          class="caption pn-desliza"
          aria-hidden="true"
        >
          {{ t('planes.membresias.desliza') }}
        </p>
        <div
          class="pn-scroll"
          tabindex="0"
          role="region"
          :aria-label="t('planes.membresias.ariaLabel') as string"
        >
          <table class="pn-tabla pn-tabla--mem">
            <colgroup>
              <col class="c0" />
              <col
                v-for="m in membresias"
                :key="m.cod"
              />
            </colgroup>
            <thead>
              <tr>
                <th scope="col">
                  <span class="sr-only">{{ t('planes.concepto') }}</span>
                </th>
                <th
                  v-for="(m, i) in membresias"
                  :key="m.cod"
                  scope="col"
                  :class="{ dest: i === DEST }"
                >
                  <span class="pn-cod"
                    ><span
                      class="pn-dot"
                      :style="{ '--c': serviceLines[m.linea] }"
                      aria-hidden="true"
                    />{{ m.cod }}</span
                  >
                  <b>{{ m.nombre }}</b>
                </th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <th scope="row">{{ t('planes.precio') }}</th>
                <td
                  v-for="(m, i) in membresias"
                  :key="m.cod"
                  :class="{ dest: i === DEST }"
                >
                  <span class="pn-precio"
                    >{{ mxn(m.precio) }}<small>{{ t('planes.alMes') }}</small></span
                  >
                </td>
              </tr>
              <tr>
                <th scope="row">{{ t('planes.enResumen') }}</th>
                <td
                  v-for="(m, i) in membresias"
                  :key="m.cod"
                  :class="{ dest: i === DEST }"
                >
                  {{ m.resumen }}
                </td>
              </tr>
              <tr>
                <th scope="row">{{ t('planes.incluye') }}</th>
                <td
                  v-for="(m, i) in membresias"
                  :key="m.cod"
                  :class="{ dest: i === DEST }"
                >
                  <ul class="pn-inc">
                    <li
                      v-for="x in m.incluye.slice(0, VER)"
                      :key="x"
                    >
                      {{ x }}
                    </li>
                    <li
                      v-if="m.incluye.length > VER"
                      class="mas"
                    >
                      <NuxtLink to="/planes#membresias"
                        >+ {{ m.incluye.length - VER }} {{ t('planes.masYNo') }}</NuxtLink
                      >
                    </li>
                  </ul>
                </td>
              </tr>
              <tr>
                <th scope="row">
                  <span class="sr-only">{{ t('planes.contratar') }}</span>
                </th>
                <td
                  v-for="(m, i) in membresias"
                  :key="m.cod"
                  :class="{ dest: i === DEST }"
                >
                  <NuxtLink
                    class="pill"
                    :class="i === DEST ? 'pill--cta' : 'pill--solid'"
                    :to="`/planes#${m.cod}`"
                    :aria-label="`${t('planes.contratar')} ${m.nombre}`"
                    >{{
                      t('planes.contratar')
                    }}</NuxtLink
                  >
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <p class="caption pn-nota">{{ TARIFAS.notaMembresias }}</p>
      </div>

      <div class="pn-bloque">
        <div class="pn-bloque-head">
          <span class="label">{{ t('planes.servicios.label') }}</span>
          <h3 class="subhead">{{ t('planes.servicios.title') }}</h3>
        </div>
        <table class="pn-tabla pn-tabla--srv">
          <thead>
            <tr>
              <th scope="col">{{ t('planes.servicios.servicio') }}</th>
              <th scope="col">{{ t('planes.incluye') }}</th>
              <th
                scope="col"
                class="num"
              >
                {{ t('planes.servicios.desde') }}
              </th>
              <th scope="col">
                <span class="sr-only">{{ t('planes.contratar') }}</span>
              </th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="s in servicios"
              :key="s.cod"
            >
              <th scope="row">
                <span class="pn-cod"
                  ><span
                    class="pn-dot"
                    :style="{ '--c': serviceLines[s.linea] }"
                    aria-hidden="true"
                  />{{ s.cod }}</span
                >
                <b>{{ s.nombre }}</b>
              </th>
              <td class="inc">{{ s.incluye }}</td>
              <td class="num">
                <span class="desde">{{ mxn(s.min) }}</span
                ><small
                  >{{ t('planes.hasta', { n: mxn(s.max) })
                  }}<template v-if="s.estimado"> · {{ t('planes.estimado') }}</template></small
                >
              </td>
              <td>
                <NuxtLink
                  class="pill pill--solid"
                  :to="`/planes#${s.cod}`"
                  :aria-label="`${t('planes.contratar')} ${s.nombre}`"
                  >{{
                    t('planes.contratar')
                  }}</NuxtLink
                >
              </td>
            </tr>
          </tbody>
        </table>
        <p class="caption pn-nota">{{ TARIFAS.notaOIA }}</p>
        <p class="caption pn-nota">{{ TARIFAS.notaServicios }} {{ TARIFAS.anticipoServicios }}</p>
      </div>

      <div class="pn-pie">
        <NuxtLink
          class="pill pill--solid"
          to="/planes"
          >{{
            t('planes.verCompletos')
          }}</NuxtLink
        >
        <NuxtLink
          class="pn-link"
          to="/planes#terminos"
          >{{
            t('planes.terminos')
          }}</NuxtLink
        >
      </div>
    </div>
  </section>
</template>

<style scoped>
.planes {
  background: v-bind('gris');
  color: v-bind('papelBase');
}
.wrap {
  padding-inline: clamp(16px, 4vw, 48px);
  padding-block: clamp(72px, 10vw, 150px);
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
.label {
  font-family: var(--font-headers);
  font-weight: 700;
  font-size: 12px;
  letter-spacing: 0.2em;
  text-transform: uppercase;
}
.subhead {
  font-family: var(--font-logo);
  font-weight: 400;
  font-size: clamp(30px, 3.6vw, 52px);
  line-height: 0.95;
  text-transform: uppercase;
}
.caption {
  font-size: 15px;
  line-height: 1.45;
}
.pn-intro {
  max-width: 60ch;
  font-size: clamp(16px, 1.4vw, 19px);
  line-height: 1.45;
  margin: clamp(18px, 2.4vw, 28px) 0 0;
}
.pn-bloque {
  margin-top: clamp(48px, 6vw, 88px);
  display: grid;
  gap: clamp(16px, 2vw, 24px);
}
.pn-bloque-head {
  display: grid;
  gap: 8px;
}
.pn-scroll {
  overflow-x: auto;
  min-width: 0;
}
.pn-scroll:focus-visible {
  outline: 2px solid v-bind('papelBase');
  outline-offset: 4px;
}
.pn-tabla {
  width: 100%;
  border-collapse: collapse;
  background: v-bind('papelBg');
  border: 1.5px solid v-bind('papelBase');
}
.pn-tabla th,
.pn-tabla td {
  text-align: left;
  vertical-align: top;
  padding: 16px clamp(14px, 1.6vw, 22px);
  border-bottom: 1px solid v-bind('papelBase');
  font-size: 15px;
  line-height: 1.45;
}
.pn-tabla thead th {
  background: v-bind('papelBase');
  color: v-bind('papelBg');
}
.pn-tabla tbody th {
  font-family: var(--font-headers);
  font-weight: 700;
  font-size: 11px;
  line-height: 1.4;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  white-space: nowrap;
}
.pn-tabla tr:last-child > * {
  border-bottom: 0;
}
.pn-dot {
  display: inline-block;
  width: 12px;
  height: 12px;
  border-radius: 50%;
  background: var(--c);
  box-shadow: 0 0 0 1.5px currentColor;
  margin-right: 8px;
  vertical-align: -1px;
}
.pn-cod {
  font-family: var(--font-headers);
  font-weight: 700;
  font-size: 11px;
  line-height: 1;
  letter-spacing: 0.2em;
  text-transform: uppercase;
}
.pn-tabla--mem {
  min-width: 820px;
  table-layout: fixed;
}
.pn-tabla--mem col.c0 {
  width: 150px;
}
.pn-tabla--mem thead b {
  display: block;
  font-family: var(--font-logo);
  font-weight: 400;
  font-size: clamp(22px, 2vw, 30px);
  line-height: 0.95;
  text-transform: uppercase;
  margin-top: 8px;
}
.pn-tabla--mem .dest {
  background: v-bind('destacado');
}
.pn-tabla--mem thead .dest {
  background: v-bind('papelBase');
  box-shadow: inset 0 -6px 0 v-bind('lima');
}
.pn-precio {
  font-family: var(--font-logo);
  font-size: clamp(30px, 3vw, 44px);
  line-height: 0.9;
  white-space: nowrap;
}
.pn-precio small,
.pn-tabla--srv .num small {
  display: block;
  font-family: var(--font-primary);
  font-weight: 500;
  font-size: 12px;
  line-height: 1.3;
  margin-top: 6px;
  opacity: 0.75;
  white-space: normal;
}
.pn-inc {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 7px;
  font-size: 14px;
  line-height: 1.35;
}
.pn-inc li {
  display: grid;
  grid-template-columns: 18px minmax(0, 1fr);
  gap: 4px;
}
.pn-inc li::before {
  content: '✓';
  font-weight: 700;
}
.pn-inc .mas::before {
  content: '';
}
.pn-inc .mas a {
  color: inherit;
  font-weight: 600;
}
.pn-tabla--srv thead th {
  font-family: var(--font-headers);
  font-weight: 700;
  font-size: 11px;
  letter-spacing: 0.18em;
  text-transform: uppercase;
}
.pn-tabla--srv tbody th b {
  display: block;
  font-family: var(--font-primary);
  font-weight: 700;
  font-size: 16px;
  line-height: 1.25;
  letter-spacing: -0.01em;
  text-transform: none;
  white-space: normal;
  margin-top: 6px;
}
.pn-tabla--srv .inc {
  color: color-mix(in srgb, v-bind('papelBase') 80%, transparent);
}
.pn-tabla--srv .num {
  text-align: right;
  white-space: nowrap;
}
.pn-tabla--srv .desde {
  font-family: var(--font-logo);
  font-size: clamp(24px, 2vw, 30px);
  line-height: 1;
}
.pn-tabla--srv td:last-child {
  width: 1%;
  white-space: nowrap;
  vertical-align: middle;
}
.pn-nota {
  max-width: 80ch;
}
.pn-pie {
  display: flex;
  align-items: center;
  gap: 24px;
  flex-wrap: wrap;
  margin-top: clamp(40px, 5vw, 64px);
}
.pn-link {
  color: v-bind('papelBase');
  text-underline-offset: 4px;
  font-weight: 600;
}
.pill {
  display: inline-flex;
  align-items: center;
  border-radius: 999px;
  padding: 9px 16px;
  font-family: var(--font-primary);
  font-weight: 500;
  font-size: 14px;
  line-height: 1;
  text-decoration: none;
  white-space: nowrap;
  border: 1.5px solid currentColor;
}
.pn-pie .pill {
  padding: 11px 20px;
  font-size: 16px;
}
.pill--solid {
  background: v-bind('papelBase');
  border-color: v-bind('papelBase');
  color: v-bind('papelBg');
}
.pill--cta {
  background: v-bind('papelBase');
  border-color: v-bind('papelBase');
  color: v-bind('lima');
}
.pn-desliza {
  display: none;
  margin: 0;
}
.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
}
@media (max-width: 760px) {
  .pn-desliza {
    display: block;
  }
  .pn-tabla--mem {
    min-width: 760px;
  }
  .pn-tabla--mem col.c0 {
    width: 104px;
  }
  .pn-tabla--mem tbody th,
  .pn-tabla--mem thead th:first-child {
    position: sticky;
    left: 0;
    z-index: 1;
    background: v-bind('papelBg');
    white-space: normal;
    padding-inline: 12px;
  }
  .pn-tabla--mem thead th:first-child {
    background: v-bind('papelBase');
  }
  .pn-tabla--srv thead {
    display: none;
  }
  .pn-tabla--srv tr {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    border-bottom: 1px solid v-bind('papelBase');
  }
  .pn-tabla--srv tr:last-child {
    border-bottom: 0;
  }
  .pn-tabla--srv th,
  .pn-tabla--srv td {
    border-bottom: 0;
    padding: 10px 16px;
  }
  .pn-tabla--srv tbody th {
    grid-column: 1 / -1;
    padding-top: 16px;
  }
  .pn-tabla--srv .inc {
    grid-column: 1 / -1;
    padding-top: 0;
  }
  .pn-tabla--srv .num {
    text-align: left;
  }
  .pn-tabla--srv td:last-child {
    width: auto;
    align-self: center;
    padding-bottom: 16px;
  }
}
</style>
