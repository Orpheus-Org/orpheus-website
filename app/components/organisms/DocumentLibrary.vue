<script setup lang="ts">
/**
 * "Documentos" — the team's document library (portal mock, `panelBiblioteca`
 * and `vistaDocsCliente`): which documents go with each service, and for each
 * client, every document its project calls for with who has it and where it
 * stands.
 *
 * The documents themselves are written outside the portal for now; this panel
 * tracks them.
 */
import { serviceLines } from '~/config/brand'
import {
  assignableRoles,
  canWriteDoc,
  type ClientDoc,
  clientDocSections,
  COMMERCIAL_BASE,
  COMMERCIAL_SECONDARY,
  CONTRACT_CODES,
  type ContractCode,
  CROSS_PROJECT_DOCS,
  DOC_CATALOG,
  DOC_MATRIX,
  type DocCardRef,
  type DocKindId,
  type DocState,
  type MatrixDoc,
  RESULTS_DOCS,
} from '~/config/docCatalog'
import { TARIFAS } from '~/config/tarifas'
import { PROJECT_MANAGER_ROLES, type TeamRole } from '~/config/workspaceNav'
import { longDay } from '~/utils/collections'

interface Summary {
  clientes: { id: string; empresa: string; contratado: string[]; listos: number; total: number }[]
  mios: { clienteId: string; empresa: string; kind: DocKindId; estado: DocState }[]
}
interface ClientDocs {
  cliente: { id: string; empresa: string; contacto: string; contratado: string[] }
  docs: ClientDoc[]
  team: { id: string; corto: string | null; teamRole: TeamRole | null }[]
  brief: { respondido: boolean; fecha: string | null }
}

const props = defineProps<{ teamRole: TeamRole | null }>()

const { t } = useLocale()
const td = (key: string, params?: Record<string, string | number>) =>
  t(`workspace.admin.documentos.${key}`, params) as string
const roleLabel = (role: TeamRole) => t(`workspace.teamRoles.${role}`) as string

const summary = ref<Summary | null>(null)
const open = ref<ClientDocs | null>(null)
const loadError = ref('')
const actionError = ref('')
const busy = ref(false)
const editingContract = ref(false)

async function loadSummary() {
  try {
    summary.value = (await $fetch<{ data: Summary }>('/api/doc-forms/summary')).data
    loadError.value = ''
  } catch {
    loadError.value = td('loadFailed')
  }
}
onMounted(loadSummary)

async function openClient(clienteId: string) {
  actionError.value = ''
  editingContract.value = false
  try {
    open.value = (await $fetch<{ data: ClientDocs }>(`/api/doc-forms?clienteId=${clienteId}`)).data
    await nextTick()
    document.getElementById('docs-cliente')?.focus({ preventScroll: true })
  } catch {
    loadError.value = td('loadFailed')
  }
}
function backToLibrary() {
  open.value = null
  loadSummary()
}

/** Every write answers with the client's whole document list. */
async function write(path: string, method: 'PATCH' | 'PUT' | 'POST', body: object) {
  if (busy.value || !open.value) return
  busy.value = true
  actionError.value = ''
  try {
    const { data } = await $fetch<{ data: Omit<ClientDocs, 'brief'> }>(
      `/api/doc-forms/${open.value.cliente.id}/${path}`,
      { method, body }
    )
    open.value = { ...open.value, ...data }
  } catch {
    actionError.value = td('actionFailed')
  } finally {
    busy.value = false
  }
}
const setState = (kind: DocKindId, estado: DocState) => write(kind, 'PATCH', { estado })
const assign = (kind: DocKindId, event: Event) =>
  write(kind, 'PATCH', { assignedTo: (event.target as HTMLSelectElement).value || null })
const include = (kind: DocKindId, value: boolean) =>
  write('extra', 'POST', { kind, include: value })
function toggleCode(code: ContractCode, event: Event) {
  const current = open.value!.cliente.contratado
  const checked = (event.target as HTMLInputElement).checked
  write('contract', 'PUT', {
    contratado: checked ? [...current, code] : current.filter((c) => c !== code),
  })
}

const canEditContract = computed(
  () => !!props.teamRole && PROJECT_MANAGER_ROLES.includes(props.teamRole)
)
const sections = computed(() =>
  open.value
    ? clientDocSections(
        open.value.cliente.contratado,
        open.value.docs.map((d) => d.kind)
      )
    : null
)
const docOf = (kind: DocKindId) => open.value!.docs.find((d) => d.kind === kind)!
const memberName = (id: string | null) =>
  (id && open.value?.team.find((m) => m.id === id)?.corto) || null
const assignables = (kind: DocKindId) =>
  open.value!.team.filter((m) => m.teamRole && assignableRoles(kind).includes(m.teamRole))

/** "Mis documentos" shows the ones closest to done; the rest are a count. */
const MINE_SHOWN = 8
const STATE_VARIANT: Record<DocState, 'pend' | 'prox' | 'curso' | 'hecho'> = {
  pendiente: 'pend',
  borrador: 'prox',
  revision: 'curso',
  listo: 'hecho',
}
const PRICED = [...TARIFAS.servicios, ...TARIFAS.membresias]
/** A contract code's dot: the color of its service line. */
const codeColor = (code: string) =>
  serviceLines[PRICED.find((item) => item.cod === code)?.linea ?? 'estrategia']
const matrixRows = (prefix: 'SRV' | 'MEM') =>
  CONTRACT_CODES.filter((code) => code.startsWith(prefix)).map((code) => ({
    code,
    nombre: DOC_MATRIX[code].nombre,
    docs: DOC_MATRIX[code].docs as readonly MatrixDoc[],
  }))
function noteText(nota: NonNullable<DocCardRef['nota']>) {
  return td(`nota.${nota.tipo}`, { valor: nota.valor })
}
/** Who the card says has the document, or prepared it. */
function ownerLine(doc: ClientDoc) {
  const assigned = memberName(doc.assignedTo) ?? roleLabel(DOC_CATALOG[doc.kind].owner)
  if (doc.estado === 'pendiente') return td('turnOf', { quien: assigned })
  return [td('by', { quien: doc.authorName ?? assigned }), doc.fecha && longDay(doc.fecha)]
    .filter(Boolean)
    .join(' · ')
}
</script>

<template>
  <div class="docs">
    <p
      v-if="loadError"
      class="error"
      role="alert"
    >
      {{ loadError }}
    </p>

    <!-- ================= one client's documents ================= -->
    <template v-if="open && sections">
      <div
        id="docs-cliente"
        class="cliente-head"
        tabindex="-1"
      >
        <button
          type="button"
          class="btn-chico"
          @click="backToLibrary"
        >
          {{ td('back') }}
        </button>
        <h2>{{ open.cliente.empresa }}</h2>
      </div>
      <p class="suave">{{ td('clientIntro') }}</p>
      <p
        v-if="actionError"
        class="error"
        role="alert"
      >
        {{ actionError }}
      </p>

      <BaseCard class="contrato">
        <div class="t-head">
          <div>
            <span class="label suave">{{ td('contracted') }}</span>
            <div class="codigos">
              <template
                v-for="code in open.cliente.contratado"
                :key="code"
              >
                <span
                  class="v-item"
                  :style="{ '--c': codeColor(code) }"
                  >{{ code }}</span
                >
                <span class="nombre-cod">{{ DOC_MATRIX[code as ContractCode]?.nombre }}</span>
              </template>
              <span
                v-if="!open.cliente.contratado.length"
                class="suave"
                >{{ td('nothingContracted') }}</span
              >
            </div>
          </div>
          <button
            v-if="canEditContract"
            type="button"
            class="btn-chico"
            :aria-expanded="editingContract"
            @click="editingContract = !editingContract"
          >
            {{ td(editingContract ? 'closeContract' : 'editContract') }}
          </button>
        </div>
        <template v-if="editingContract && canEditContract">
          <fieldset class="v-checks">
            <legend class="sr">{{ td('editContract') }}</legend>
            <label
              v-for="code in CONTRACT_CODES"
              :key="code"
            >
              <input
                type="checkbox"
                :checked="open.cliente.contratado.includes(code)"
                :disabled="busy"
                @change="toggleCode(code, $event)"
              />
              <span
                ><b>{{ code }}</b> {{ DOC_MATRIX[code].nombre }}</span
              >
            </label>
          </fieldset>
          <p class="suave chico">{{ td('contractHint') }}</p>
        </template>
        <p class="suave chico">{{ td('scopeNote') }}</p>
      </BaseCard>

      <h3 class="doc-grupo">{{ td('group.comercial') }}</h3>
      <div class="cards">
        <BaseCard class="doc-card">
          <div class="t-head">
            <span class="quien">{{ open.cliente.contacto }}</span>
            <StatusChip :variant="open.brief.respondido ? 'hecho' : 'pend'">{{
              td(open.brief.respondido ? 'briefAnswered' : 'briefWaiting')
            }}</StatusChip>
          </div>
          <div>
            <h4>{{ td('briefTitle') }}</h4>
            <p class="suave chico">
              {{
                open.brief.respondido
                  ? td('briefAnsweredOn', { fecha: longDay(open.brief.fecha) })
                  : td('briefPending', { contacto: open.cliente.contacto })
              }}
            </p>
            <p class="suave chico">{{ td('briefNote') }}</p>
          </div>
          <NuxtLink
            class="btn-chico"
            :to="`/preview/${open.cliente.id}`"
            >{{ td('briefOpen') }}</NuxtLink
          >
        </BaseCard>
        <DocCard
          v-for="card in sections.comercial.cards"
          :key="card.kind"
          :doc="docOf(card.kind)"
          :note="card.nota && noteText(card.nota)"
          :owner-line="ownerLine(docOf(card.kind))"
          :members="assignables(card.kind)"
          :writable="canWriteDoc(teamRole, card.kind)"
          :busy="busy"
          @state="setState(card.kind, $event)"
          @assign="assign(card.kind, $event)"
          @remove="include(card.kind, false)"
        />
        <BaseCard
          v-for="offer in sections.comercial.ofertas"
          :key="offer.kind"
          class="doc-sec-card"
        >
          <span class="label suave">{{
            td('nota.secundario', { valor: DOC_CATALOG[offer.de].titulo })
          }}</span>
          <h4>{{ DOC_CATALOG[offer.kind].titulo }}</h4>
          <p class="suave">{{ DOC_CATALOG[offer.kind].nombre }}</p>
          <p class="suave chico">{{ offer.uso }}</p>
          <button
            v-if="canWriteDoc(teamRole, offer.kind)"
            type="button"
            class="btn-chico btn-prim"
            :disabled="busy"
            @click="include(offer.kind, true)"
          >
            {{ td('includeInClient') }}
          </button>
        </BaseCard>
      </div>

      <template
        v-for="service in sections.servicios"
        :key="service.code"
      >
        <h3 class="doc-grupo">
          <span
            class="v-item"
            :style="{ '--c': codeColor(service.code) }"
            >{{ service.code }}</span
          >
          {{ service.nombre }}
        </h3>
        <p
          v-if="service.tambienUsa.length"
          class="suave chico"
        >
          {{ td('alsoUses', { docs: service.tambienUsa.join(' · ') }) }}
        </p>
        <div
          v-if="service.cards.length"
          class="cards"
        >
          <DocCard
            v-for="card in service.cards"
            :key="card.kind"
            :doc="docOf(card.kind)"
            :note="card.nota && noteText(card.nota)"
            :owner-line="ownerLine(docOf(card.kind))"
            :members="assignables(card.kind)"
            :writable="canWriteDoc(teamRole, card.kind)"
            :busy="busy"
            @state="setState(card.kind, $event)"
            @assign="assign(card.kind, $event)"
            @remove="include(card.kind, false)"
          />
        </div>
        <div
          v-if="service.opcionales.length"
          class="lista"
        >
          <div
            v-for="option in service.opcionales"
            :key="option.kind"
            class="fila doc-opc"
          >
            <div>
              <b>{{ DOC_CATALOG[option.kind].titulo }}</b>
              <small
                >{{ DOC_CATALOG[option.kind].nombre }} ·
                {{ td('optionalIn', { code: option.code, cond: option.uso }) }}</small
              >
            </div>
            <button
              v-if="canWriteDoc(teamRole, option.kind)"
              type="button"
              class="btn-chico"
              :disabled="busy"
              @click="include(option.kind, true)"
            >
              {{ td('include') }}
            </button>
          </div>
        </div>
      </template>

      <template v-if="sections.agregados.length">
        <h3 class="doc-grupo">{{ td('addedTitle') }}</h3>
        <div class="cards">
          <DocCard
            v-for="card in sections.agregados"
            :key="card.kind"
            :doc="docOf(card.kind)"
            :note="td('nota.agregado')"
            :owner-line="ownerLine(docOf(card.kind))"
            :members="assignables(card.kind)"
            :writable="canWriteDoc(teamRole, card.kind)"
            :busy="busy"
            @state="setState(card.kind, $event)"
            @assign="assign(card.kind, $event)"
            @remove="include(card.kind, false)"
          />
        </div>
      </template>

      <details class="doc-lib">
        <summary>
          <b>{{ td('addAnother') }}</b> <span class="suave">· {{ td('addAnotherHint') }}</span>
        </summary>
        <div class="lista">
          <div
            v-for="item in sections.biblioteca"
            :key="item.kind"
            class="fila"
          >
            <div>
              <b>{{ DOC_CATALOG[item.kind].titulo }}</b>
              <small>{{ DOC_CATALOG[item.kind].nombre }} · {{ item.uso }}</small>
            </div>
            <button
              v-if="canWriteDoc(teamRole, item.kind)"
              type="button"
              class="btn-chico"
              :disabled="busy"
              @click="include(item.kind, true)"
            >
              {{ td('include') }}
            </button>
          </div>
          <p
            v-if="!sections.biblioteca.length"
            class="suave"
          >
            {{ td('allIncluded') }}
          </p>
        </div>
      </details>
    </template>

    <!-- ================= the library ================= -->
    <template v-else-if="summary">
      <p class="suave">{{ td('scopeNote') }}</p>

      <BaseCard
        v-if="summary.mios.length"
        data-seccion="mios"
      >
        <div class="t-head">
          <h2>{{ td('mineTitle') }}</h2>
          <span class="suave"
            >{{ td('mineCount', { n: summary.mios.length })
            }}{{ summary.mios.length > MINE_SHOWN ? td('mineTop', { n: MINE_SHOWN }) : '' }}</span
          >
        </div>
        <div class="lista">
          <div
            v-for="item in summary.mios.slice(0, MINE_SHOWN)"
            :key="item.clienteId + item.kind"
            class="fila"
          >
            <div>
              <b>{{ DOC_CATALOG[item.kind].titulo }}</b>
              <small>{{ item.empresa }} · {{ DOC_CATALOG[item.kind].nombre }}</small>
            </div>
            <span class="acciones">
              <StatusChip :variant="STATE_VARIANT[item.estado]">{{
                td(`state.${item.estado}`)
              }}</StatusChip>
              <button
                type="button"
                class="btn-chico"
                @click="openClient(item.clienteId)"
              >
                {{ td('open') }}
              </button>
            </span>
          </div>
        </div>
      </BaseCard>

      <BaseCard data-seccion="clientes">
        <h2>{{ td('clientsTitle') }}</h2>
        <div class="lista">
          <div
            v-for="cliente in summary.clientes"
            :key="cliente.id"
            class="fila"
          >
            <div>
              <b>{{ cliente.empresa }}</b>
              <small
                >{{ cliente.contratado.join(' · ') || td('noServices') }} ·
                {{ td('readyCount', { listos: cliente.listos, total: cliente.total }) }}</small
              >
            </div>
            <button
              type="button"
              class="btn-chico"
              @click="openClient(cliente.id)"
            >
              {{ td('openDocs') }}
            </button>
          </div>
          <p
            v-if="!summary.clientes.length"
            class="suave"
          >
            {{ td('noClients') }}
          </p>
        </div>
      </BaseCard>

      <BaseCard
        v-for="block in [
          { prefix: 'SRV' as const, title: td('servicesTitle'), col: td('colService') },
          { prefix: 'MEM' as const, title: td('membershipsTitle'), col: td('colMembership') },
        ]"
        :key="block.prefix"
      >
        <h2>{{ block.title }}</h2>
        <div class="tabla-wrap">
          <table class="doc-matriz">
            <thead>
              <tr>
                <th>{{ td('colCode') }}</th>
                <th>{{ block.col }}</th>
                <th>{{ td('colDocs') }}</th>
              </tr>
            </thead>
            <tbody>
              <tr
                v-for="row in matrixRows(block.prefix)"
                :key="row.code"
              >
                <td>
                  <span
                    class="v-item"
                    :style="{ '--c': codeColor(row.code) }"
                    >{{ row.code }}</span
                  >
                </td>
                <td>
                  <b>{{ row.nombre }}</b>
                </td>
                <td>
                  <template
                    v-for="(entry, i) in row.docs"
                    :key="entry.kind"
                    >{{ DOC_CATALOG[entry.kind].titulo
                    }}<span
                      v-if="entry.cond"
                      class="suave"
                    >
                      ({{ entry.cond }})</span
                    >{{ i < row.docs.length - 1 ? '; ' : '' }}</template
                  >
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </BaseCard>

      <div class="grid-2">
        <BaseCard>
          <h2>{{ td('crossTitle') }}</h2>
          <p class="suave chico">{{ td('crossHint') }}</p>
          <div class="lista">
            <div
              v-for="item in CROSS_PROJECT_DOCS"
              :key="item.kind"
              class="fila"
            >
              <div>
                <b>{{ DOC_CATALOG[item.kind].titulo }}</b>
                <small>{{ item.uso }}</small>
              </div>
              <StatusChip>{{ DOC_CATALOG[item.kind].tipo }}</StatusChip>
            </div>
          </div>
        </BaseCard>
        <div class="col">
          <BaseCard>
            <h2>{{ td('resultsTitle') }}</h2>
            <div class="lista">
              <div
                v-for="item in RESULTS_DOCS"
                :key="item.kind"
                class="fila"
              >
                <div>
                  <b>{{ DOC_CATALOG[item.kind].titulo }}</b>
                  <small>{{ item.uso }}</small>
                </div>
                <StatusChip>{{ DOC_CATALOG[item.kind].tipo }}</StatusChip>
              </div>
            </div>
          </BaseCard>
          <BaseCard>
            <h2>{{ td('group.comercial') }}</h2>
            <div class="lista">
              <template
                v-for="kind in COMMERCIAL_BASE"
                :key="kind"
              >
                <div class="fila">
                  <div>
                    <b>{{ DOC_CATALOG[kind].titulo }}</b>
                    <small>{{ DOC_CATALOG[kind].nombre }}</small>
                  </div>
                  <StatusChip>{{ DOC_CATALOG[kind].tipo }}</StatusChip>
                </div>
                <div
                  v-for="second in COMMERCIAL_SECONDARY[kind] ?? []"
                  :key="second.kind"
                  class="fila doc-opc doc-sec"
                >
                  <div>
                    <span class="label suave">{{ td('secondaryOption') }}</span>
                    <b>{{ DOC_CATALOG[second.kind].titulo }}</b>
                    <small>{{ DOC_CATALOG[second.kind].nombre }} · {{ second.uso }}</small>
                  </div>
                  <StatusChip>{{ DOC_CATALOG[second.kind].tipo }}</StatusChip>
                </div>
              </template>
            </div>
          </BaseCard>
        </div>
      </div>
    </template>

    <p
      v-else-if="!loadError"
      class="suave"
    >
      {{ t('workspace.common.loading') }}
    </p>
  </div>
</template>

<style scoped>
.docs {
  display: grid;
  gap: clamp(14px, 2vw, 22px);
}
.cliente-head {
  display: flex;
  align-items: center;
  gap: 14px;
  flex-wrap: wrap;
  outline: none;
}
h2 {
  font: 800 18px var(--font-headers);
  margin: 0 0 10px;
}
.cliente-head h2 {
  margin: 0;
  font-size: 22px;
}
h4 {
  font: 700 15.5px/1.2 var(--font-primary);
  margin: 0;
}
.suave {
  color: var(--ws-gray);
  font-size: 13.5px;
  margin: 0;
}
.chico {
  font-size: 12.5px;
}
.label {
  font: 700 11px/1.3 var(--font-headers);
  letter-spacing: 0.14em;
  text-transform: uppercase;
  display: block;
}
.t-head {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 12px;
  flex-wrap: wrap;
}
.contrato {
  display: grid;
  gap: 12px;
}
.codigos {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
  align-items: center;
  margin-top: 8px;
}
.nombre-cod {
  font-size: 13.5px;
  margin-right: 8px;
}
.v-item {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  border: 1.5px solid var(--ws-ink);
  border-radius: 999px;
  padding: 2px 8px 2px 5px;
  font: 600 11px/1.3 var(--font-secondary);
  white-space: nowrap;
  letter-spacing: 0;
}
.v-item::before {
  content: '';
  width: 9px;
  height: 9px;
  border-radius: 50%;
  background: var(--c);
}
.v-checks {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
  gap: 8px;
  border: 0;
  padding: 0;
  margin: 0;
}
.v-checks label {
  display: flex;
  gap: 8px;
  align-items: baseline;
  font-size: 13.5px;
  padding: 8px 10px;
  border: 1px solid var(--ws-hairline);
  border-radius: 8px;
  cursor: pointer;
}
.v-checks input {
  width: 16px;
  height: 16px;
  accent-color: var(--ws-ink);
  flex: none;
}
.doc-grupo {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
  font: 700 12px/1.3 var(--font-headers);
  letter-spacing: 0.16em;
  text-transform: uppercase;
  margin: 12px 0 0;
  padding-top: 14px;
  border-top: 1.5px solid var(--ws-ink);
}
.cards {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
  gap: clamp(12px, 1.6vw, 20px);
}
.doc-card,
.doc-sec-card {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.doc-card > :last-child,
.doc-sec-card > :last-child {
  margin-top: auto;
  align-self: flex-start;
}
.doc-sec-card {
  border-style: dashed;
  background: transparent;
  gap: 4px;
}
.doc-sec-card h4 {
  font-size: 17px;
  margin-top: 6px;
}
.quien {
  font-size: 12.5px;
  font-weight: 600;
}
.lista {
  display: grid;
}
.fila {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 12px;
  align-items: center;
  padding: 12px 0;
  border-top: 1px solid var(--ws-hairline);
}
.fila:first-child {
  border-top: 0;
}
.fila b {
  font-weight: 600;
}
.fila small {
  display: block;
  color: var(--ws-gray);
  font-size: 13px;
}
.doc-opc {
  background: var(--ws-sheet);
  padding: 10px 12px;
  border-radius: 8px;
  border-top: 0;
  margin-top: 6px;
}
.doc-sec {
  margin-left: 18px;
  border-left: 2px solid var(--ws-ink);
}
.doc-sec .label {
  font-size: 10.5px;
  margin-bottom: 2px;
}
.doc-lib {
  background: var(--ws-paper);
  border: 1px solid var(--ws-hairline);
  border-radius: 12px;
  padding: clamp(16px, 2vw, 24px);
}
.doc-lib summary {
  cursor: pointer;
  list-style: none;
}
.doc-lib summary::-webkit-details-marker {
  display: none;
}
.doc-lib[open] summary {
  margin-bottom: 8px;
}
.acciones {
  display: flex;
  gap: 8px;
  align-items: center;
}
.tabla-wrap {
  overflow-x: auto;
}
table {
  width: 100%;
  border-collapse: collapse;
}
th {
  text-align: left;
  font: 400 10.5px var(--font-headers);
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--ws-gray);
  padding: 0 10px 10px;
  border-bottom: 1.5px solid var(--ws-ink);
}
td {
  padding: 12px 10px;
  border-bottom: 1px solid var(--ws-hairline);
  font-size: 13.5px;
  vertical-align: top;
}
.grid-2 {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
  gap: clamp(14px, 2vw, 22px);
  align-items: start;
}
.col {
  display: grid;
  gap: clamp(14px, 2vw, 22px);
}
.btn-chico {
  border: 1.5px solid var(--ws-ink);
  border-radius: 999px;
  min-height: 32px;
  padding: 0 14px;
  font: inherit;
  font-size: 13px;
  background: var(--ws-paper);
  color: var(--ws-ink);
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  text-decoration: none;
  white-space: nowrap;
}
.btn-prim {
  background: var(--ws-ink);
  color: var(--ws-paper);
}
.btn-chico:disabled {
  opacity: 0.5;
  cursor: default;
}
.error {
  color: var(--ws-rojo);
  font-weight: 600;
  margin: 0;
}
.sr {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
}
</style>
