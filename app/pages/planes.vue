<script setup lang="ts">
/**
 * /planes - full plan catalog: every membership with what it includes and doesn't,
 * every service with its price range, the general conditions and the TyC. Each
 * "contratar" opens PlanCheckout; arriving with a hash (`/planes#MEM-02`, from the
 * landing's Planes section) opens that plan directly.
 *
 * Same fixed papel/tinta composition as the landing (no theme toggle), so it skips
 * the default layout and reuses AppHeader/AppFooter, like index.vue.
 */
import { brandConfig, serviceLines } from '~/config/brand'
import { TARIFAS, mxn, type Servicio } from '~/config/tarifas'
import { TERMINOS_VERSION } from '~/config/terminos'

const blanco = brandConfig.light.neutral
const lima = serviceLines.ia

definePageMeta({ layout: false })

const { t } = useLocale()
useHead({ title: `${t('planes.senal.label')} · ${brandConfig.name}` })

const papelBg = brandConfig.light.background
const papelBase = brandConfig.light.base
const destacado = `color-mix(in srgb, ${serviceLines.ia} 22%, ${brandConfig.light.neutral})`

const membresias = TARIFAS.membresias
const servicios: Servicio[] = TARIFAS.servicios
const DEST = 1

const srvNo = TARIFAS.condiciones
  .filter(([titulo]) =>
    ['Herramientas externas', 'Producción externa', 'Consumo de IA', 'Cambios de alcance'].includes(
      titulo
    )
  )
  .map(([titulo, desc]) =>
    titulo === 'Consumo de IA'
      ? `${titulo}: lo que exceda el límite de 100 créditos o tokens se cotiza aparte.`
      : `${titulo}: ${desc}`
  )

function listaDesde(texto: string) {
  return texto
    .split(/,\s*|\s+y\s+/)
    .filter(Boolean)
    .map((x) => x.charAt(0).toUpperCase() + x.slice(1))
}

const pasos = computed(() => t('planes.pagina.pasos') as unknown as string[])

const seleccionado = ref<string | null>(null)
function contratar(cod: string) {
  seleccionado.value = null
  nextTick(() => (seleccionado.value = cod))
}

onMounted(() => {
  const cod = decodeURIComponent(window.location.hash.slice(1))
  const esPlan = [...membresias, ...servicios].some((p) => p.cod === cod)
  if (!esPlan) return
  const esMem = membresias.some((m) => m.cod === cod)
  document.getElementById(esMem ? 'membresias' : 'servicios')?.scrollIntoView()
  contratar(cod)
})
</script>

<template>
  <div>
    <AppHeader />
    <main
      id="portada"
      class="pl"
    >
      <section class="wrap pl-hero">
        <span class="label"
          >{{ t('planes.senal.label') }} · {{ TARIFAS.version.split(' · ')[0] }}</span
        >
        <h1 class="headline">{{ t('planes.headline') }}</h1>
        <p class="pl-intro">{{ t('planes.pagina.intro') }}</p>
        <div
          class="pl-pasos"
          :aria-label="t('planes.pagina.comoFunciona') as string"
        >
          <div
            v-for="(paso, i) in pasos"
            :key="paso"
          >
            <b class="dato">{{ String(i + 1).padStart(2, '0') }}</b
            ><span>{{ paso }}</span>
          </div>
        </div>
      </section>

      <section
        id="membresias"
        class="wrap pl-sec"
        aria-labelledby="t-mem"
      >
        <div class="pl-sec-head">
          <span class="label">{{ t('planes.membresias.label') }}</span>
          <h2
            id="t-mem"
            class="subhead"
          >
            {{ t('planes.membresias.title') }}
          </h2>
        </div>
        <div
          class="pl-tabla-wrap"
          tabindex="0"
          role="region"
          :aria-label="t('planes.membresias.ariaLabel') as string"
        >
          <table class="pl-tabla pl-tabla--mem">
            <thead>
              <tr>
                <th scope="col">
                  <span class="sr-only">{{ t('planes.concepto') }}</span>
                </th>
                <th
                  v-for="(m, i) in membresias"
                  :id="m.cod"
                  :key="m.cod"
                  scope="col"
                  :class="{ dest: i === DEST }"
                  :style="{ '--c': serviceLines[m.linea] }"
                >
                  <span
                    class="bar"
                    aria-hidden="true"
                  /><span class="pl-cod">{{ m.cod }}</span
                  ><b>{{ m.nombre }}</b>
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
                  <span class="pl-precio">{{ mxn(m.precio) }}</span
                  ><small>{{ t('planes.alMes') }}</small>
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
                  <ul class="pl-li">
                    <li
                      v-for="x in m.incluye"
                      :key="x"
                    >
                      <span
                        class="pl-si"
                        aria-hidden="true"
                        >✓</span
                      ><span>{{ x }}</span>
                    </li>
                  </ul>
                </td>
              </tr>
              <tr>
                <th scope="row">{{ t('planes.noIncluye') }}</th>
                <td
                  v-for="(m, i) in membresias"
                  :key="m.cod"
                  class="pl-td-no"
                  :class="{ dest: i === DEST }"
                >
                  <ul class="pl-li">
                    <li
                      v-for="x in m.no"
                      :key="x"
                    >
                      <span
                        class="pl-no"
                        aria-hidden="true"
                        >×</span
                      ><span>{{ x }}</span>
                    </li>
                  </ul>
                  <p
                    v-if="m.nota"
                    class="pl-nota-td"
                  >
                    {{ m.nota }}
                  </p>
                </td>
              </tr>
            </tbody>
            <tfoot>
              <tr>
                <th scope="row">
                  <span class="sr-only">{{ t('planes.contratar') }}</span>
                </th>
                <td
                  v-for="(m, i) in membresias"
                  :key="m.cod"
                  :class="{ dest: i === DEST }"
                >
                  <button
                    class="pill"
                    :class="i === DEST ? 'pill--cta' : 'pill--solid'"
                    type="button"
                    @click="contratar(m.cod)"
                  >
                    {{ t('planes.contratar') }} {{ m.cod }}
                  </button>
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
        <p class="caption pl-nota">{{ TARIFAS.notaMembresias }}</p>
      </section>

      <section
        id="servicios"
        class="wrap pl-sec"
        aria-labelledby="t-srv"
      >
        <div class="pl-sec-head">
          <span class="label">{{ t('planes.servicios.label') }}</span>
          <h2
            id="t-srv"
            class="subhead"
          >
            {{ t('planes.servicios.title') }}
          </h2>
        </div>
        <div
          class="pl-tabla-wrap"
          tabindex="0"
          role="region"
          :aria-label="t('planes.servicios.title') as string"
        >
          <table class="pl-tabla pl-tabla--srv">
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
                :id="s.cod"
                :key="s.cod"
                :style="{ '--c': serviceLines[s.linea] }"
              >
                <th scope="row">
                  <span
                    class="bar"
                    aria-hidden="true"
                  /><span class="pl-cod">{{ s.cod }}</span
                  ><b>{{ s.nombre }}</b>
                </th>
                <td>
                  <ul class="pl-li">
                    <li
                      v-for="x in listaDesde(s.incluye)"
                      :key="x"
                    >
                      <span
                        class="pl-si"
                        aria-hidden="true"
                        >✓</span
                      ><span>{{ x }}</span>
                    </li>
                  </ul>
                </td>
                <td class="num">
                  <span class="pl-precio">{{ mxn(s.min) }}</span
                  ><small
                    >{{ t('planes.hasta', { n: mxn(s.max) })
                    }}<template v-if="s.estimado"> · {{ t('planes.estimado') }}</template></small
                  >
                </td>
                <td>
                  <button
                    class="pill pill--solid"
                    type="button"
                    @click="contratar(s.cod)"
                  >
                    {{ t('planes.contratar') }}
                  </button>
                </td>
              </tr>
            </tbody>
            <tfoot>
              <tr>
                <th scope="row">{{ t('planes.pagina.noIncluyeServicios') }}</th>
                <td colspan="3">
                  <ul class="pl-li">
                    <li
                      v-for="x in srvNo"
                      :key="x"
                    >
                      <span
                        class="pl-no"
                        aria-hidden="true"
                        >×</span
                      ><span>{{ x }}</span>
                    </li>
                  </ul>
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
        <p class="caption pl-nota">{{ TARIFAS.notaOIA }}</p>
        <p class="caption pl-nota">{{ TARIFAS.notaServicios }} {{ TARIFAS.anticipoServicios }}</p>
      </section>

      <section
        class="wrap pl-sec"
        aria-labelledby="t-cond"
      >
        <div class="pl-sec-head">
          <span class="label">{{ t('planes.pagina.antesDeContratar') }}</span>
          <h2
            id="t-cond"
            class="subhead"
          >
            {{ t('planes.pagina.condiciones') }}
          </h2>
        </div>
        <dl class="pl-cond">
          <div
            v-for="[titulo, desc] in TARIFAS.condiciones"
            :key="titulo"
          >
            <dt>{{ titulo }}</dt>
            <dd>{{ desc }}</dd>
          </div>
        </dl>
      </section>

      <section
        id="terminos"
        class="wrap pl-sec"
        aria-labelledby="t-tyc"
      >
        <div class="pl-sec-head">
          <span class="label">{{ t('planes.pagina.version', { version: TERMINOS_VERSION }) }}</span>
          <h2
            id="t-tyc"
            class="subhead"
          >
            {{ t('planes.terminosTitulo') }}
          </h2>
        </div>
        <TerminosTexto />
      </section>
    </main>
    <AppFooter />
    <BriefModal />
    <PlanCheckout
      :cod="seleccionado"
      @close="seleccionado = null"
    />
  </div>
</template>

<style scoped>
.pl {
  background: v-bind('papelBg');
  color: v-bind('papelBase');
  padding-bottom: clamp(72px, 10vw, 150px);
}
.wrap {
  padding-inline: clamp(16px, 4vw, 48px);
}
.label {
  font-family: var(--font-headers);
  font-weight: 700;
  font-size: 12px;
  letter-spacing: 0.2em;
  text-transform: uppercase;
}
.headline {
  font-family: var(--font-logo);
  font-weight: 400;
  font-size: clamp(48px, 8vw, 120px);
  line-height: 0.9;
  text-transform: uppercase;
  max-width: 12ch;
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
  opacity: 0.8;
}
.dato {
  font-family: var(--font-secondary);
}
.pl-hero {
  display: grid;
  gap: clamp(16px, 2vw, 24px);
  padding-top: clamp(56px, 8vw, 110px);
}
.pl-intro {
  max-width: 60ch;
  font-size: clamp(17px, 1.5vw, 20px);
  line-height: 1.45;
}
.pl-pasos {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 16px;
  margin-top: 12px;
}
.pl-pasos div {
  display: grid;
  gap: 6px;
  border-top: 1px solid v-bind('papelBase');
  padding-top: 10px;
}
.pl-sec {
  margin-top: clamp(56px, 7vw, 110px);
  display: grid;
  gap: clamp(16px, 2vw, 24px);
}
.pl-sec-head {
  display: grid;
  gap: 8px;
}
.pl-tabla-wrap {
  overflow-x: auto;
  min-width: 0;
}
.pl-tabla-wrap:focus-visible {
  outline: 2px solid v-bind('papelBase');
  outline-offset: 4px;
}
.pl-tabla {
  width: 100%;
  border-collapse: collapse;
  background: v-bind('blanco');
  border: 1.5px solid v-bind('papelBase');
}
.pl-tabla th,
.pl-tabla td {
  text-align: left;
  vertical-align: top;
  padding: 16px clamp(14px, 1.6vw, 22px);
  border-bottom: 1px solid v-bind('papelBase');
  font-size: 15px;
  line-height: 1.45;
}
.pl-tabla thead th {
  background: v-bind('papelBase');
  color: v-bind('papelBg');
  position: relative;
}
.pl-tabla tbody th,
.pl-tabla tfoot th {
  font-family: var(--font-headers);
  font-weight: 700;
  font-size: 11px;
  letter-spacing: 0.18em;
  text-transform: uppercase;
}
.pl-tabla--mem {
  min-width: 860px;
  table-layout: fixed;
}
.pl-tabla--mem thead th:first-child {
  width: 150px;
}
.pl-tabla--mem thead b {
  display: block;
  font-family: var(--font-logo);
  font-weight: 400;
  font-size: clamp(22px, 2vw, 30px);
  line-height: 0.95;
  text-transform: uppercase;
  margin-top: 8px;
}
.bar {
  display: block;
  height: 6px;
  width: 48px;
  background: var(--c);
  margin-bottom: 10px;
}
.pl-tabla--mem .dest {
  background: v-bind('destacado');
}
.pl-tabla--mem thead .dest {
  background: v-bind('papelBase');
  box-shadow: inset 0 -6px 0 v-bind('lima');
}
.pl-cod {
  font-family: var(--font-headers);
  font-weight: 700;
  font-size: 11px;
  letter-spacing: 0.2em;
  text-transform: uppercase;
}
.pl-precio {
  display: block;
  font-family: var(--font-logo);
  font-size: clamp(30px, 3vw, 44px);
  line-height: 0.9;
  white-space: nowrap;
}
.pl-tabla small {
  display: block;
  font-size: 12px;
  line-height: 1.3;
  margin-top: 6px;
  opacity: 0.75;
}
.pl-li {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 7px;
  font-size: 14px;
  line-height: 1.35;
}
.pl-li li {
  display: grid;
  grid-template-columns: 18px minmax(0, 1fr);
  gap: 4px;
}
.pl-si {
  font-weight: 700;
}
.pl-no {
  font-weight: 700;
  color: var(--color-brand-accent);
}
.pl-td-no {
  color: color-mix(in srgb, v-bind('papelBase') 80%, transparent);
}
.pl-nota-td {
  margin-top: 12px;
  font-size: 13px;
  font-style: italic;
}
.pl-tabla--srv tbody th b {
  display: block;
  font-family: var(--font-primary);
  font-weight: 700;
  font-size: 16px;
  line-height: 1.25;
  letter-spacing: -0.01em;
  text-transform: none;
  margin-top: 6px;
}
.pl-tabla--srv .num {
  text-align: right;
  white-space: nowrap;
}
.pl-tabla--srv td:last-child {
  width: 1%;
  white-space: nowrap;
  vertical-align: middle;
}
.pl-tabla tfoot td {
  vertical-align: middle;
}
.pl-nota {
  max-width: 80ch;
}
.pl-cond {
  margin: 0;
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 260px), 1fr));
  gap: 16px clamp(16px, 2.5vw, 32px);
}
.pl-cond div {
  border-top: 1px solid v-bind('papelBase');
  padding-top: 10px;
  display: grid;
  gap: 6px;
}
.pl-cond dt {
  font-family: var(--font-headers);
  font-weight: 700;
  font-size: 11px;
  letter-spacing: 0.2em;
  text-transform: uppercase;
}
.pl-cond dd {
  margin: 0;
  font-size: 15px;
  line-height: 1.45;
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
  white-space: nowrap;
  border: 1.5px solid currentColor;
  cursor: pointer;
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
.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
}
@media (max-width: 760px) {
  .pl-pasos {
    grid-template-columns: 1fr 1fr;
  }
  .pl-tabla--mem tbody th,
  .pl-tabla--mem tfoot th,
  .pl-tabla--mem thead th:first-child {
    position: sticky;
    left: 0;
    z-index: 1;
    background: v-bind('papelBg');
  }
  .pl-tabla--mem thead th:first-child {
    background: v-bind('papelBase');
  }
  .pl-tabla--srv thead {
    display: none;
  }
  .pl-tabla--srv tr {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    border-bottom: 1px solid v-bind('papelBase');
  }
  .pl-tabla--srv th,
  .pl-tabla--srv td {
    border-bottom: 0;
    padding: 10px 16px;
  }
  .pl-tabla--srv tbody th,
  .pl-tabla--srv tbody td:nth-child(2),
  .pl-tabla--srv tfoot th,
  .pl-tabla--srv tfoot td {
    grid-column: 1 / -1;
  }
  .pl-tabla--srv .num {
    text-align: left;
  }
  .pl-tabla--srv td:last-child {
    width: auto;
    align-self: center;
  }
}
</style>
