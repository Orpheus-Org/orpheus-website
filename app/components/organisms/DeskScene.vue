<script
  setup
  lang="ts"
>
/**
 * The portal mock's illustrated "desk" home screen (`dkDibujo`/`dkEscena`/
 * `escritorioHTML`, orpheus-mocks-pr2 portal.html lines ~1266-1384) — ported
 * near-verbatim as computed SVG-string builders (same hand-authored-SVG
 * approach as the mock; rewriting these as nested Vue templates would be a
 * much larger, riskier rewrite for zero visual difference). The camera/pan/
 * zoom/genie-panel interaction lives in `useEscritorio.ts`.
 */
import {
  DESK_COL,
  DESK_TAG,
  type DeskDatos,
  type DeskObjectDef,
  type DeskObjectId,
  escDesk,
  useEscritorio,
} from '~/composables/useEscritorio'

const props = defineProps<{
  subtitle: string
  datos: DeskDatos
  objects: Partial<Record<DeskObjectId, DeskObjectDef>>
}>()
const emit = defineEmits<{ navigate: [target: string] }>()

const { t } = useLocale()

const DK_OCULTO_KEY = 'orpheus-escritorio-oculto'
const oculto = ref(false)
onMounted(() => {
  try {
    oculto.value = localStorage.getItem(DK_OCULTO_KEY) === '1'
  } catch {
    oculto.value = false
  }
})
function toggleOculto() {
  oculto.value = !oculto.value
  if (oculto.value) cerrar(true)
  try {
    localStorage.setItem(DK_OCULTO_KEY, oculto.value ? '1' : '0')
  } catch {
    /* localStorage unavailable (private mode) — toggle still works this session */
  }
}

function dkTxt(s: string | number | undefined, n: number) {
  const str = String(s ?? '')
  return escDesk(str.length > n ? `${str.slice(0, n - 1)}…` : str)
}

function dkDibujo(id: DeskObjectId, d: DeskDatos): string {
  if (id === 'camara')
    return `<ellipse cx="185" cy="606" rx="100" ry="10" fill="rgba(0,0,0,.22)"/>
    <rect x="150" y="488" width="70" height="24" rx="6" fill="#111"/><rect x="95" y="505" width="180" height="100" rx="14" fill="#111"/>
    <rect x="95" y="540" width="180" height="30" fill="#232323"/><rect x="110" y="518" width="26" height="14" rx="3" fill="#3a3a3a"/>
    <circle cx="185" cy="555" r="40" fill="#2b2b2b" stroke="#4d4d4d" stroke-width="6"/><circle cx="185" cy="555" r="22" fill="#070707"/><circle cx="176" cy="546" r="6" fill="#fff" opacity=".45"/>
    <circle cx="252" cy="500" r="7" fill="#e63323"/><text x="232" y="595" font-family="IBM Plex Mono,monospace" font-size="10" fill="#8c8c8c">${dkTxt(d.camara, 6)}</text>`
  if (id === 'repisa') {
    const cols = ['#e63323', '#f2711c', '#d8eb47', '#69e7f2']
    return `<rect x="150" y="255" width="620" height="18" rx="2" fill="#8a5a33"/><rect x="150" y="270" width="620" height="5" fill="#6d4426"/>
      <path d="M210 273h16l-16 26zM694 273h16l-16 26z" fill="#111"/>
      ${[0, 1, 2, 3]
        .map((i) => {
          const x = 185 + i * 145
          const on = i < d.bolsas
          return `<g opacity="${on ? 1 : 0.45}"><path d="M${x} 137h110v114a4 4 0 0 1-4 4h-102a4 4 0 0 1-4-4z" fill="#c9a37c"/><path d="M${x + 4} 115h102l4 22h-110z" fill="#b48d66"/>
          <path d="M${x + 55} 120v14" stroke="#8f6c4a" stroke-width="3"/>
          <rect x="${x + 16}" y="168" width="78" height="56" rx="3" fill="#fff"/><circle cx="${x + 55}" cy="190" r="12" fill="${cols[i]}"/>
          <text x="${x + 55}" y="195" text-anchor="middle" font-family="Inter,sans-serif" font-weight="700" font-size="13" fill="${i === 0 ? '#fff' : '#111'}">${i + 1}</text>
          <rect x="${x + 30}" y="210" width="50" height="4" rx="2" fill="#111" opacity=".5"/></g>`
        })
        .join('')}`
  }
  if (id === 'corcho') {
    const cols = ['#d8eb47', '#f4c3c2', '#69e7f2', '#f2711c', '#ffffff', '#d8eb47']
    const n = Math.max(2, Math.min(6, d.notas || 0))
    return `<rect x="1080" y="80" width="380" height="260" rx="6" fill="#111"/><rect x="1092" y="92" width="356" height="236" fill="url(#dk-corcho)"/>
      ${Array.from({ length: n }, (_, i) => {
        const c = i % 3
        const r = Math.floor(i / 3)
        const x = 1112 + c * 112
        const y = 108 + r * 112
        const rot = [-4, 3, -2, 4, -3, 2][i]
        const vacia = !d.notas
        return `<g transform="rotate(${rot} ${x + 46} ${y + 44})"><rect x="${x}" y="${y}" width="92" height="88" fill="${vacia ? '#fff' : cols[i]}" filter="url(#dk-sombra-s)"/>
          ${
            vacia
              ? `<path d="M${x + 30} ${y + 46}l12 12 22-26" fill="none" stroke="#0e5838" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>`
              : `<rect x="${x + 12}" y="${y + 26}" width="62" height="5" rx="2" fill="#111" opacity=".55"/><rect x="${x + 12}" y="${y + 40}" width="50" height="5" rx="2" fill="#111" opacity=".35"/><rect x="${x + 12}" y="${y + 54}" width="56" height="5" rx="2" fill="#111" opacity=".35"/>`
          }
          <circle cx="${x + 46}" cy="${y + 8}" r="5" fill="#e63323"/></g>`
      }).join('')}
      ${d.notas ? `<circle cx="1450" cy="92" r="20" fill="#e63323" stroke="#fff" stroke-width="4"/><text x="1450" y="99" text-anchor="middle" font-family="Inter,sans-serif" font-weight="700" font-size="18" fill="#fff">${d.notas}</text>` : ''}`
  }
  if (id === 'laptop') {
    const w = 352
    const x0 = 624
    const p = Math.max(0, Math.min(100, d.pct || 0))
    return `<ellipse cx="800" cy="768" rx="300" ry="16" fill="rgba(0,0,0,.25)" filter="url(#dk-blur)"/>
      <rect x="590" y="400" width="420" height="282" rx="14" fill="#1b1b1b"/><rect x="606" y="414" width="388" height="248" rx="3" fill="#0f0f0f"/>
      <rect x="606" y="414" width="388" height="18" fill="#1f1f1f"/><circle cx="618" cy="423" r="3.5" fill="#e63323"/><circle cx="629" cy="423" r="3.5" fill="#f2711c"/><circle cx="640" cy="423" r="3.5" fill="#d8eb47"/>
      <text x="800" y="426.5" text-anchor="middle" font-family="IBM Plex Mono,monospace" font-size="9" fill="#8c8c8c">orpheus.studio/portal</text>
      <text x="${x0}" y="458" font-family="Syne,Arial Black,sans-serif" font-weight="700" font-size="9" letter-spacing="1.8" fill="#d8eb47">${escDesk(d.pantallaLabel)}</text>
      <text x="${x0}" y="478" font-family="Inter,sans-serif" font-weight="600" font-size="14" fill="#fff">${dkTxt(d.proyecto, 40)}</text>
      <text class="dk-pct" x="${x0}" y="566" font-family="Anton,Impact,sans-serif" font-size="78" fill="#fff">${p}%<tspan class="dk-cursor" fill="#d8eb47">_</tspan></text>
      <rect x="${x0}" y="602" width="${w}" height="7" rx="3.5" fill="#2e2e2e"/><rect x="${x0}" y="602" width="${((w * p) / 100).toFixed(1)}" height="7" rx="3.5" fill="${d.lineaCol}"/>
      ${[0, 1, 2, 3, 4].map((i) => `<circle cx="${x0 + (i * w) / 4}" cy="605.5" r="7" fill="${i * 25 <= p ? '#fff' : '#111'}" stroke="${i * 25 <= p ? '#fff' : '#555'}" stroke-width="3"/>`).join('')}
      <text x="${x0}" y="640" font-family="Inter,sans-serif" font-size="11" fill="#8c8c8c">${dkTxt(d.pie, 58)}</text>
      <rect x="590" y="680" width="420" height="9" fill="#9c9c9c"/>
      <path d="M560 688h480l50 74H510z" fill="url(#dk-alu)"/><path d="M600 698h400l26 36H574z" fill="#2a2a2a" opacity=".88"/>
      ${Array.from({ length: 4 }, (_, r) => `<path d="M${604 - r * 7} ${704 + r * 8}h${392 + r * 14}" stroke="#444" stroke-width="1"/>`).join('')}
      <path d="M738 740h124l6 16H732z" fill="#c4c4c4"/><rect x="510" y="760" width="580" height="7" rx="3" fill="#a3a3a3"/>`
  }
  if (id === 'carpeta')
    return `<ellipse cx="180" cy="888" rx="160" ry="8" fill="rgba(0,0,0,.2)"/>
    <path d="M62 785v-14a6 6 0 0 1 6-6h78l12 20z" fill="#d9b67c"/>
    <rect x="76" y="752" width="190" height="44" fill="#fff" transform="rotate(-4 170 774)"/><rect x="92" y="760" width="170" height="40" fill="#d8eb47" transform="rotate(3 176 780)"/>
    <path d="M50 785h250l30 100H20z" fill="#e2c28c"/><path d="M50 785h250l3 10H47z" fill="#cfae76"/>
    <rect x="118" y="826" width="114" height="30" rx="3" fill="#fff"/><text x="128" y="846" font-family="IBM Plex Mono,monospace" font-size="12" fill="#111">${escDesk(d.carpetaLabel)}</text>
    ${d.carpeta ? `<circle cx="300" cy="790" r="16" fill="#111"/><text x="300" y="796" text-anchor="middle" font-family="Inter,sans-serif" font-weight="700" font-size="15" fill="#fff">${d.carpeta}</text>` : ''}`
  if (id === 'taza')
    return `<g class="dk-vapor" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".9">
      <path d="M448 735q-14-22 0-44t0-44"/><path d="M472 738q-14-22 0-44t0-44"/><path d="M496 735q-14-22 0-44t0-44"/></g>
    <ellipse cx="470" cy="842" rx="94" ry="21" fill="#fff" stroke="#d6d6d6" stroke-width="2"/><ellipse cx="470" cy="838" rx="58" ry="10" fill="#ececec"/>
    <path d="M528 770q38-4 34 26-4 24-40 22" fill="none" stroke="#111" stroke-width="9"/>
    <path d="M408 752h124l-10 78q-2 12-14 12h-76q-12 0-14-12z" fill="#fff" stroke="#111" stroke-width="3"/>
    <rect x="412" y="786" width="116" height="16" fill="${d.lineaCol}"/>
    <ellipse cx="470" cy="752" rx="62" ry="10" fill="#c58b57" stroke="#111" stroke-width="3"/><path d="M470 758c-10-8-14-2-10 2l10 6 10-6c4-4 0-10-10-2z" fill="#f3e3cc"/>
    <text x="470" y="822" text-anchor="middle" font-family="Anton,Impact,sans-serif" font-size="14" fill="#111">${escDesk(d.tazaLabel)}</text>`
  if (id === 'telefono')
    return `<g transform="rotate(-8 1171 800)"><ellipse cx="1175" cy="884" rx="56" ry="7" fill="rgba(0,0,0,.25)"/>
      <rect x="1125" y="715" width="92" height="170" rx="15" fill="#111"/><rect x="1131" y="722" width="80" height="156" rx="10" fill="#fff"/><rect x="1158" y="726" width="26" height="6" rx="3" fill="#111"/>
      <rect x="1138" y="744" width="52" height="16" rx="8" fill="#ebebeb"/><rect x="1150" y="766" width="54" height="16" rx="8" fill="#111"/><rect x="1138" y="788" width="46" height="16" rx="8" fill="#ebebeb"/>
      <rect x="1146" y="810" width="58" height="16" rx="8" fill="#d8eb47"/><rect x="1138" y="852" width="66" height="14" rx="7" fill="none" stroke="#d6d6d6" stroke-width="2"/>
      ${d.telefono ? `<circle cx="1213" cy="719" r="13" fill="#e63323" stroke="#fff" stroke-width="3"/><text x="1213" y="724" text-anchor="middle" font-family="Inter,sans-serif" font-weight="700" font-size="13" fill="#fff">${escDesk(String(d.telefono))}</text>` : ''}</g>`
  if (id === 'cuaderno')
    return `<g transform="rotate(-10 1380 795)"><ellipse cx="1384" cy="882" rx="108" ry="8" fill="rgba(0,0,0,.22)"/>
      <rect x="1282" y="870" width="196" height="8" fill="#f3efe6"/><rect x="1280" y="715" width="200" height="160" rx="6" fill="#e63323"/><rect x="1280" y="715" width="16" height="160" rx="4" fill="#b5281b"/>
      <rect x="1442" y="715" width="10" height="160" fill="#111"/>
      <rect x="1312" y="742" width="112" height="72" rx="3" fill="#fff"/>
      <text x="1322" y="762" font-family="Syne,Arial Black,sans-serif" font-weight="700" font-size="8.5" letter-spacing="1.4" fill="#111">${escDesk(d.cuadernoLabel)}</text>
      <text x="1322" y="804" font-family="Anton,Impact,sans-serif" font-size="36" fill="#111">${d.cuaderno}</text></g>`
  return ''
}

function dkDecor() {
  return `<rect width="1600" height="600" fill="url(#dk-pared)"/>
    <g><rect x="840" y="110" width="160" height="210" fill="#fff" stroke="#111" stroke-width="8"/>
      <path d="M858 280h50l40-40h40" fill="none" stroke="#e63323" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M858 296h62l40-40h28" fill="none" stroke="#d8eb47" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M940 128v60l-30 30v40" fill="none" stroke="#0e5838" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="928" cy="260" r="8" fill="#fff" stroke="#111" stroke-width="4"/><circle cx="940" cy="188" r="8" fill="#fff" stroke="#111" stroke-width="4"/></g>
    <rect y="556" width="1600" height="344" fill="url(#dk-madera)"/><rect y="556" width="1600" height="6" fill="#d39b63"/>
    <g stroke="#6b4122" stroke-width="2" fill="none" opacity=".16"><path d="M0 640q400-14 800 0t800-6"/><path d="M0 720q360 12 760 2t840 8"/><path d="M0 810q420-10 820 4t780-4"/></g>`
}
function dkDecorMesa() {
  return `<g transform="translate(1086 618)"><ellipse cx="62" cy="30" rx="66" ry="6" fill="rgba(0,0,0,.18)"/>
      <ellipse cx="30" cy="12" rx="28" ry="18" fill="#111"/><ellipse cx="94" cy="12" rx="28" ry="18" fill="#111"/><path d="M56 8q6-6 12 0" stroke="#111" stroke-width="5" fill="none"/>
      <ellipse cx="24" cy="8" rx="8" ry="4" fill="#fff" opacity=".25"/></g>
    <g transform="translate(588 812)"><rect width="60" height="46" rx="18" fill="#fff" stroke="#d6d6d6" stroke-width="2"/><path d="M4 18h52" stroke="#d6d6d6" stroke-width="2"/><circle cx="30" cy="30" r="3" fill="#d8eb47"/></g>`
}

const ORDEN: DeskObjectId[] = [
  'camara',
  'repisa',
  'corcho',
  'laptop',
  'carpeta',
  'taza',
  'telefono',
  'cuaderno',
]
const FONDO: DeskObjectId[] = ['repisa', 'corcho', 'camara']

function dkObj(id: DeskObjectId, i: number): string {
  const o = props.objects[id]
  if (!o) return ''
  const [tx, ty] = DESK_TAG[id]
  const tw = Math.round(o.nombre.length * 8.6 + 54)
  return `<g class="obj" data-o="${id}" tabindex="0" role="button" aria-label="${escDesk(t('workspace.desk.approach', { nombre: o.nombre }) as string)}" style="--i:${i}">
      <g class="obj-in">${dkDibujo(id, props.datos)}</g>
      <g class="dk-hot" transform="translate(${tx} ${ty + 22})"><circle class="anillo" r="9" fill="none" stroke="#fff" stroke-width="3"/><circle r="9" fill="#fff" stroke="#111" stroke-width="4"/></g>
      <g transform="translate(${tx} ${ty})"><g class="dk-tag"><rect x="${-tw / 2}" y="-38" width="${tw}" height="32" rx="16" fill="#111"/>
        <circle cx="${-tw / 2 + 16}" cy="-22" r="10" fill="${DESK_COL[o.n]}"/><text x="${-tw / 2 + 16}" y="-18" text-anchor="middle" font-family="Inter,sans-serif" font-weight="700" font-size="11" fill="${o.n === 1 || o.n === 4 ? '#fff' : '#111'}">${o.n}</text>
        <text x="${-tw / 2 + 32}" y="-17" font-family="Inter,sans-serif" font-weight="600" font-size="14" fill="#fff">${escDesk(o.nombre)}</text></g></g></g>`
}

const sceneHtml = computed(() => {
  const d = props.datos
  return `<svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" role="group" aria-label="${escDesk(t('workspace.desk.sceneLabel', { quien: d.quien }) as string)}">
    <defs><linearGradient id="dk-pared" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f3f0eb"/><stop offset="1" stop-color="#e2ddd4"/></linearGradient>
      <linearGradient id="dk-madera" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b9824e"/><stop offset="1" stop-color="#8a5830"/></linearGradient>
      <linearGradient id="dk-alu" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#dcdcdc"/><stop offset="1" stop-color="#b5b5b5"/></linearGradient>
      <pattern id="dk-corcho" width="14" height="14" patternUnits="userSpaceOnUse"><rect width="14" height="14" fill="#c8986a"/><circle cx="3" cy="4" r="1.3" fill="#a77748"/><circle cx="10" cy="10" r="1" fill="#dcae80"/></pattern>
      <filter id="dk-blur"><feGaussianBlur stdDeviation="8"/></filter><filter id="dk-sombra-s" x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx="0" dy="4" stdDeviation="3" flood-opacity=".22"/></filter></defs>
    <g class="dk-capa" data-capa="fondo">${dkDecor()}${ORDEN.filter((id) => FONDO.includes(id))
      .map((id) => dkObj(id, ORDEN.indexOf(id)))
      .join('')}</g>
    <g class="dk-capa" data-capa="mesa">${dkDecorMesa()}${ORDEN.filter((id) => !FONDO.includes(id))
      .map((id) => dkObj(id, ORDEN.indexOf(id)))
      .join('')}</g>
  </svg>`
})

const rootEl = ref<HTMLElement | null>(null)
const stageEl = ref<HTMLElement | null>(null)
const camEl = ref<HTMLElement | null>(null)
const panelEl = ref<HTMLElement | null>(null)

const { abrir, cerrar } = useEscritorio({
  rootEl,
  stageEl,
  camEl,
  panelEl,
  objects: props.objects,
  onNavigate: (target) => emit('navigate', target),
  backButtonLabel: t('workspace.desk.backButton') as string,
})

const objectEntries = computed(
  () => Object.entries(props.objects) as [DeskObjectId, DeskObjectDef][]
)
</script>

<template>
  <section
    ref="rootEl"
    class="desk entra"
    :class="{ oculto }"
  >
    <div class="desk-cab">
      <div>
        <span class="label">{{ t('workspace.desk.title') }}</span>
        <p>{{ subtitle }}</p>
      </div>
      <button
        type="button"
        class="btn-chico"
        :aria-expanded="!oculto"
        @click="toggleOculto"
      >
        {{ oculto ? t('workspace.desk.show') : t('workspace.desk.hide') }}
      </button>
    </div>

    <div
      ref="stageEl"
      class="desk-stage"
    >
      <div
        ref="camEl"
        class="desk-cam"
        v-html="sceneHtml"
      />
      <div
        ref="panelEl"
        class="desk-pantalla"
        role="dialog"
        aria-modal="false"
        hidden
      />
      <nav
        class="dk-dock"
        :aria-label="t('workspace.desk.windowsNav') as string"
      >
        <button
          v-for="[ id, o ] in objectEntries"
          :key="id"
          type="button"
          class="dk-app"
          :data-app="id"
          :style="{ '--c': DESK_COL[o.n], '--t': o.n === 1 || o.n === 4 ? '#111' : '#111' }"
          :aria-label="o.nombre"
        >
          {{ o.n }}
          <span class="dk-tip">{{ o.nombre }}</span>
        </button>
        <button
          type="button"
          class="dk-dock-cerrar"
          data-desk-cerrar-dock
          :aria-label="t('workspace.desk.backToDesk') as string"
        >
          ×
        </button>
      </nav>
    </div>

    <div
      class="desk-atajos"
      role="group"
      :aria-label="t('workspace.desk.goTo') as string"
    >
      <button
        v-for="[ id, o ] in objectEntries"
        :key="id"
        type="button"
        :data-atajo="id"
        @click="abrir(id)"
      >
        <span
          class="bala"
          :style="{ background: DESK_COL[o.n], color: o.n === 1 || o.n === 4 ? '#fff' : '#111' }"
        >
          {{ o.n }}
        </span>
        {{ o.nombre }}
      </button>
    </div>
  </section>
</template>

<style scoped>
.desk {
  display: grid;
  gap: 12px;
}
.desk-cab {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  gap: 12px;
  flex-wrap: wrap;
}
.desk-cab .label {
  color: var(--ws-gray);
  font: 700 11px / 1.3 var(--font-headers);
  letter-spacing: 0.1em;
  text-transform: uppercase;
}
.desk-cab p {
  font-size: 14px;
  color: var(--ws-gray);
  margin: 4px 0 0;
}
.desk.oculto .desk-stage,
.desk.oculto .desk-atajos {
  display: none;
}
.btn-chico {
  border: 1.5px solid var(--ws-ink);
  border-radius: 999px;
  height: 34px;
  padding: 0 14px;
  background: transparent;
  color: inherit;
  font: 500 13.5px / 1 var(--font-primary);
  cursor: pointer;
}
.desk-stage {
  position: relative;
  aspect-ratio: 16 / 9;
  overflow: hidden;
  border-radius: 16px;
  background: #e8e4dd;
  isolation: isolate;
  box-shadow: inset 0 0 0 1px var(--ws-hairline);
}
.desk-cam {
  position: absolute;
  inset: 0;
  transform-origin: 0 0;
  will-change: transform;
}
.desk-cam :deep(svg) {
  display: block;
  width: 100%;
  height: 100%;
}
.desk-cam :deep(.dk-capa) {
  transition: transform 0.9s cubic-bezier(0.22, 1, 0.36, 1);
}
.desk-cam :deep(.obj) {
  cursor: pointer;
  outline: none;
}
.desk-cam :deep(.obj-in) {
  transition:
    transform 0.45s cubic-bezier(0.22, 1, 0.36, 1),
    filter 0.45s cubic-bezier(0.22, 1, 0.36, 1);
  transform-box: fill-box;
  transform-origin: 50% 100%;
}
.desk-cam :deep(.obj:hover .obj-in),
.desk-cam :deep(.obj:focus-visible .obj-in) {
  transform: translateY(-10px);
  filter: drop-shadow(0 14px 10px rgba(0, 0, 0, 0.18));
}
.desk-cam :deep(.dk-tag) {
  opacity: 0;
  transform: translateY(8px);
  transition:
    opacity 0.25s,
    transform 0.35s cubic-bezier(0.22, 1, 0.36, 1);
  pointer-events: none;
}
.desk-cam :deep(.obj:hover .dk-tag),
.desk-cam :deep(.obj:focus-visible .dk-tag) {
  opacity: 1;
  transform: none;
}
.desk-cam :deep(.obj:focus-visible .dk-hot circle:first-child) {
  stroke: var(--ws-lima);
}
.desk-cam :deep(.dk-hot .anillo) {
  transform-box: fill-box;
  transform-origin: center;
  animation: dk-pulso 2.2s ease-out infinite;
}
@keyframes dk-pulso {
  from {
    transform: scale(1);
    opacity: 0.75;
  }
  to {
    transform: scale(2.8);
    opacity: 0;
  }
}
.desk-cam :deep(.dk-vapor path) {
  stroke-dasharray: 40 140;
  animation: dk-vapor 3.2s linear infinite;
}
.desk-cam :deep(.dk-vapor path:nth-child(2)) {
  animation-delay: -1.1s;
}
.desk-cam :deep(.dk-vapor path:nth-child(3)) {
  animation-delay: -2.2s;
}
@keyframes dk-vapor {
  from {
    stroke-dashoffset: 180;
    opacity: 0;
  }
  30% {
    opacity: 0.8;
  }
  to {
    stroke-dashoffset: 0;
    opacity: 0;
  }
}
.desk-cam :deep(.dk-cursor) {
  animation: dk-parpadeo 1.1s steps(1) infinite;
}
@keyframes dk-parpadeo {
  50% {
    opacity: 0;
  }
}
.desk.entra .desk-cam :deep(.obj-in) {
  animation: dk-entra 0.9s cubic-bezier(0.22, 1, 0.36, 1) backwards;
  animation-delay: calc(var(--i) * 80ms + 0.15s);
}
@keyframes dk-entra {
  from {
    opacity: 0;
    transform: translateY(28px);
  }
}
.desk.entra .desk-cam {
  animation: dk-cam 1.4s cubic-bezier(0.22, 1, 0.36, 1) backwards;
}
@keyframes dk-cam {
  from {
    transform: scale(1.07) translate(-1.5%, -2%);
  }
}
.desk-stage:deep(.zoom) .obj {
  pointer-events: none;
}
.desk-stage.zoom :deep(.obj) {
  pointer-events: none;
}
.desk-stage.zoom :deep(.dk-tag),
.desk-stage.zoom :deep(.dk-hot) {
  opacity: 0;
  transition: opacity 0.2s;
}
.desk-stage::after {
  content: '';
  position: absolute;
  inset: 0;
  background: radial-gradient(ellipse at center, transparent 55%, rgba(17, 17, 17, 0.28));
  opacity: 0;
  transition: opacity 0.6s;
  pointer-events: none;
  z-index: 2;
}
.desk-stage.zoom::after {
  opacity: 1;
}

.desk-pantalla {
  position: absolute;
  z-index: 4;
  background: var(--ws-paper);
  color: var(--ws-ink);
  border-radius: 12px;
  box-shadow:
    0 30px 80px rgba(0, 0, 0, 0.35),
    0 0 0 1px rgba(0, 0, 0, 0.08);
  overflow: hidden;
  display: grid;
  grid-template-rows: auto 1fr;
  will-change: transform, clip-path;
}
.desk-pantalla[hidden] {
  display: none;
}
.desk-pantalla:deep(.osc) {
  background: var(--ws-ink);
  color: var(--ws-paper);
}
.desk-pantalla.osc {
  background: var(--ws-ink);
  color: var(--ws-paper);
}
.desk-pantalla :deep(.dk-barra) {
  display: grid;
  background: var(--ws-sheet);
  border-bottom: 1px solid var(--ws-hairline);
  position: relative;
}
.desk-pantalla.osc :deep(.dk-barra) {
  background: #1d1d1d;
  border-color: var(--ws-hairline-on-ink);
}
.desk-pantalla :deep(.dk-tabs) {
  display: flex;
  align-items: flex-end;
  gap: 6px;
  padding: 8px 10px 0;
  min-width: 0;
}
.desk-pantalla :deep(.dk-luces) {
  display: flex;
  gap: 7px;
  align-self: center;
  padding: 0 8px 6px 2px;
}
.desk-pantalla :deep(.dk-luces i) {
  width: 11px;
  height: 11px;
  border-radius: 50%;
  display: block;
}
.desk-pantalla :deep(.dk-luces i:nth-child(1)) {
  background: var(--ws-rojo);
}
.desk-pantalla :deep(.dk-luces i:nth-child(2)) {
  background: var(--ws-naranja);
}
.desk-pantalla :deep(.dk-luces i:nth-child(3)) {
  background: var(--ws-lima);
}
.desk-pantalla :deep(.dk-tab) {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  max-width: 240px;
  padding: 8px 12px;
  border-radius: 9px 9px 0 0;
  font: 500 12.5px / 1 var(--font-primary);
  white-space: nowrap;
  color: var(--ws-gray);
}
.desk-pantalla :deep(.dk-tab.on) {
  background: var(--ws-paper);
  color: var(--ws-ink);
}
.desk-pantalla.osc :deep(.dk-tab.on) {
  background: var(--ws-ink);
  color: var(--ws-paper);
}
.desk-pantalla :deep(.dk-tab .bala) {
  display: inline-grid;
  place-items: center;
  width: 18px;
  height: 18px;
  border-radius: 50%;
  background: var(--c);
  color: var(--t);
  font-size: 10px;
  font-weight: 700;
}
.desk-pantalla :deep(.dk-tab span:last-child) {
  overflow: hidden;
  text-overflow: ellipsis;
}
.desk-pantalla :deep(.dk-dir) {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 12px;
  background: var(--ws-paper);
  border-top: 1px solid var(--ws-hairline);
}
.desk-pantalla.osc :deep(.dk-dir) {
  background: var(--ws-ink);
  border-color: var(--ws-hairline-on-ink);
}
.desk-pantalla :deep(.dk-flechas) {
  display: flex;
  gap: 10px;
  color: var(--ws-gray);
  font-size: 15px;
  line-height: 1;
}
.desk-pantalla :deep(.dk-url) {
  flex: 1;
  min-width: 0;
  font: 400 12px / 1 var(--font-secondary);
  color: var(--ws-gray);
  background: var(--ws-sheet);
  border-radius: 999px;
  padding: 7px 12px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.desk-pantalla.osc :deep(.dk-url) {
  background: #262626;
  color: var(--ws-gray-soft);
}
.desk-pantalla :deep(.dk-url b) {
  font-weight: 400;
  color: var(--ws-ink);
}
.desk-pantalla.osc :deep(.dk-url b) {
  color: var(--ws-paper);
}
.desk-pantalla :deep(.dk-url .caret) {
  display: inline-block;
  width: 1px;
  height: 12px;
  background: currentColor;
  vertical-align: -2px;
  margin-left: 1px;
  animation: dk-parpadeo 1s steps(1) infinite;
}
.desk-pantalla :deep(.dk-carga) {
  position: absolute;
  left: 0;
  top: 0;
  height: 2px;
  background: var(--ws-lima);
  width: 0;
}
.desk-pantalla.cargando :deep(.dk-carga) {
  animation: dk-carga 0.9s cubic-bezier(0.22, 1, 0.36, 1) forwards;
}
@keyframes dk-carga {
  to {
    width: 100%;
    opacity: 0;
  }
}
.desk-pantalla.entra :deep([data-st]) {
  animation: dk-sube 0.6s cubic-bezier(0.22, 1, 0.36, 1) backwards;
  animation-delay: calc(var(--k) * 55ms + 0.5s);
}
@keyframes dk-sube {
  from {
    opacity: 0;
    transform: translateY(18px);
  }
}
.desk-pantalla :deep(.dk-cuerpo) {
  overflow: auto;
  padding: clamp(16px, 2vw, 24px);
  display: grid;
  align-content: start;
  gap: 14px;
}
.desk-pantalla :deep(.dk-cuerpo h3) {
  font: 400 clamp(28px, 3vw, 40px) / 0.95 var(--font-logo);
  text-transform: uppercase;
}
.desk-pantalla :deep(.dk-pct) {
  font: 400 clamp(48px, 6vw, 84px) / 0.9 var(--font-logo);
}
.desk-pantalla :deep(.dk-acc) {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
  padding-top: 4px;
}
.desk-pantalla :deep(.btn-chico) {
  border: 1.5px solid var(--ws-ink);
  border-radius: 999px;
  height: 34px;
  padding: 0 14px;
  background: transparent;
  color: inherit;
  font: 500 13.5px / 1 var(--font-primary);
  cursor: pointer;
}
.desk-pantalla :deep(.btn-chico.prim) {
  background: var(--ws-ink);
  color: var(--ws-paper);
  border-color: var(--ws-ink);
}
.desk-pantalla.osc :deep(.btn-chico:not(.prim)) {
  border-color: var(--ws-paper);
  color: var(--ws-paper);
}
.desk-pantalla.osc :deep(.btn-chico.prim) {
  background: var(--ws-lima);
  color: var(--ws-ink);
  border-color: var(--ws-lima);
}
.desk-pantalla :deep(.dk-lista) {
  display: grid;
  border-top: 1px solid var(--ws-hairline);
}
.desk-pantalla :deep(.dk-lista > div) {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  align-items: center;
  padding: 10px 0;
  border-bottom: 1px solid var(--ws-hairline);
}
.desk-pantalla :deep(.dk-lista small) {
  color: var(--ws-gray);
  font-size: 12.5px;
}
.desk-pantalla :deep(.dk-notas) {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
  gap: 12px;
}
.desk-pantalla.entra :deep(.dk-nota[data-st]) {
  animation-name: dk-pega;
  animation-duration: 0.7s;
}
@keyframes dk-pega {
  from {
    opacity: 0;
    transform: translateY(-30px) rotate(calc(var(--r, 0deg) * -4)) scale(0.85);
  }
  60% {
    opacity: 1;
  }
}
.desk-pantalla :deep(.dk-nota) {
  background: var(--c);
  color: var(--ws-ink);
  padding: 14px;
  min-height: 110px;
  display: grid;
  align-content: start;
  gap: 6px;
  box-shadow: 0 6px 14px rgba(0, 0, 0, 0.12);
  transform: rotate(var(--r, 0deg));
}
.desk-pantalla :deep(.dk-chat) {
  display: grid;
  gap: 10px;
}
.desk-pantalla.entra :deep(.msg[data-st]) {
  animation-name: dk-burbuja;
}
@keyframes dk-burbuja {
  from {
    opacity: 0;
    transform: scale(0.6) translateY(10px);
  }
}
.desk-pantalla :deep(.dk-kpis) {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
  gap: 10px;
}
.desk-pantalla :deep(.dk-kpis div) {
  border-top: 2px solid var(--ws-ink);
  padding-top: 8px;
  display: grid;
  gap: 2px;
}
.desk-pantalla :deep(.dk-kpis b) {
  font: 400 34px / 1 var(--font-logo);
}
.desk-pantalla :deep(.dk-kpis small) {
  color: var(--ws-gray);
  font-size: 12.5px;
}
.desk-pantalla :deep(.sr) {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
}

.dk-dock {
  position: absolute;
  left: 50%;
  bottom: 10px;
  z-index: 5;
  display: flex;
  gap: 8px;
  padding: 8px 10px;
  border-radius: 18px;
  background: rgba(255, 255, 255, 0.55);
  backdrop-filter: blur(14px);
  box-shadow:
    0 10px 30px rgba(0, 0, 0, 0.18),
    inset 0 0 0 1px rgba(255, 255, 255, 0.6);
  transform: translate(-50%, 140%);
  transition: transform 0.55s cubic-bezier(0.22, 1, 0.36, 1);
}
.desk-stage.zoom .dk-dock {
  transform: translate(-50%, 0);
}
.dk-app {
  position: relative;
  width: 38px;
  height: 38px;
  border-radius: 10px;
  border: 0;
  padding: 0;
  background: var(--c);
  color: var(--t);
  font: 700 15px / 1 var(--font-primary);
  cursor: pointer;
  transition: transform 0.25s cubic-bezier(0.22, 1, 0.36, 1);
  box-shadow: inset 0 0 0 1px rgba(0, 0, 0, 0.12);
}
.dk-app:hover,
.dk-app:focus-visible {
  transform: translateY(-8px) scale(1.18);
}
.dk-app.on::after {
  content: '';
  position: absolute;
  left: 50%;
  bottom: -6px;
  width: 4px;
  height: 4px;
  margin-left: -2px;
  border-radius: 50%;
  background: var(--ws-ink);
}
.dk-app .dk-tip {
  position: absolute;
  bottom: calc(100% + 10px);
  left: 50%;
  transform: translateX(-50%);
  background: var(--ws-ink);
  color: var(--ws-paper);
  font: 500 12px / 1 var(--font-primary);
  padding: 6px 9px;
  border-radius: 6px;
  white-space: nowrap;
  opacity: 0;
  pointer-events: none;
  transition: opacity 0.2s;
}
.dk-app:hover .dk-tip,
.dk-app:focus-visible .dk-tip {
  opacity: 1;
}
.dk-dock-cerrar {
  width: 38px;
  height: 38px;
  border-radius: 10px;
  border: 1.5px solid var(--ws-ink);
  background: var(--ws-paper);
  cursor: pointer;
  font: 600 16px / 1 var(--font-primary);
}
@media (max-width: 700px) {
  .desk-stage.zoom {
    z-index: 80;
  }
  .dk-dock {
    display: none;
  }
  .desk-pantalla {
    position: fixed !important;
    left: 8px !important;
    right: 8px;
    top: auto !important;
    bottom: 8px;
    width: auto !important;
    height: auto !important;
    max-height: 76vh;
    z-index: 70;
  }
}
.desk-atajos {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}
.desk-atajos button {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  border: 1.5px solid var(--ws-ink);
  background: var(--ws-paper);
  border-radius: 999px;
  padding: 6px 12px 6px 6px;
  font: 500 13.5px / 1 var(--font-primary);
  cursor: pointer;
}
.desk-atajos button:hover {
  background: var(--ws-ink);
  color: var(--ws-paper);
}
.bala {
  display: inline-grid;
  place-items: center;
  flex: none;
  width: 22px;
  height: 22px;
  border-radius: 50%;
  font: 700 11.5px / 1 var(--font-primary);
}
@media (prefers-reduced-motion: reduce) {
  .desk-cam :deep(.obj-in),
  .desk-cam :deep(.dk-tag),
  .desk-cam :deep(.dk-capa),
  .desk-pantalla,
  .dk-dock {
    transition: none;
  }
  .desk-pantalla.entra :deep([data-st]),
  .desk-pantalla :deep(.dk-tab.nueva) {
    animation: none;
  }
  .desk-cam :deep(.dk-hot .anillo),
  .desk-cam :deep(.dk-vapor path),
  .desk-cam :deep(.dk-cursor),
  .desk.entra .desk-cam :deep(.obj-in),
  .desk.entra .desk-cam {
    animation: none;
  }
}
</style>
