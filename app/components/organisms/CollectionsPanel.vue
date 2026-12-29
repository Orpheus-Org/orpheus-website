<script setup lang="ts">
/**
 * "Cobranza y cierres" — Dirección runs the processes of the Terms and
 * Conditions here (portal mock, `panelCobranza`): overdue payments and the
 * notice each one is due, change requests waiting for an answer, canceled
 * services with their closing hand-over, and the notices already sent.
 *
 * Every button that emails a client or ends something asks for a second click
 * (the mock does this only for reactivating): none of them can be undone here.
 */
import { TERMINOS_VERSION } from '~/config/terminos'
import { longDay, OFFBOARDING_ITEMS, type OffboardingItem } from '~/utils/collections'

interface OverdueRow {
  clienteId: string
  empresa: string
  stage: 'vencida' | 'aviso1' | 'espera' | 'aviso2'
  maxDays: number
  daysToCancel: number | null
  invoices: { id: string; folio: string | null; concept: string; dueDate: string; days: number }[]
}
interface ChangeRow {
  id: string
  clienteId: string
  empresa: string
  type: 'change' | 'cancellation'
  title: string
  detail: string | null
  createdAt: string
}
interface ClosureRow {
  clienteId: string
  empresa: string
  canceledAt: string
  cancelReason: string | null
  accessUntil: string | null
  accessOpen: boolean
  checklist: Partial<Record<OffboardingItem, boolean>>
  offboardedAt: string | null
}
interface NoticeRow {
  id: string
  empresa: string
  tipo: string
  asunto: string
  para: string
  entregado: boolean
  createdAt: string
}
interface Panel {
  avisosPorCorreo: boolean
  vencidos: OverdueRow[]
  cambios: ChangeRow[]
  cierres: ClosureRow[]
  comunicaciones: NoticeRow[]
}

const { t } = useLocale()
const tc = (key: string, params?: Record<string, string | number>) =>
  t(`workspace.admin.cobranza.${key}`, params) as string

const panel = ref<Panel | null>(null)
const loadError = ref('')
const notice = ref('')
const actionError = ref('')
/** The action waiting for its second click, e.g. `aviso1:<clienteId>`. */
const confirming = ref('')
const busy = ref(false)

async function load() {
  try {
    panel.value = (await $fetch<{ data: Panel }>('/api/billing/status')).data
    loadError.value = ''
  } catch {
    loadError.value = tc('loadFailed')
  }
}
onMounted(load)

/**
 * Runs `action` on the second click of the button identified by `key`; the
 * first click only arms it. `done` is the line shown once it has happened.
 */
async function act(key: string, action: () => Promise<unknown>, done: string) {
  if (busy.value) return
  if (confirming.value !== key) {
    confirming.value = key
    return
  }
  confirming.value = ''
  busy.value = true
  notice.value = ''
  actionError.value = ''
  try {
    await action()
    notice.value = panel.value?.avisosPorCorreo ? done : `${done} ${tc('notEmailed')}`
  } catch (error) {
    const reason = (error as { data?: { error?: { message?: string } } }).data?.error?.message
    actionError.value = tc('actionFailed', { reason: reason ?? '' })
  } finally {
    busy.value = false
    await load()
  }
}

const post = (url: string, body?: object) => $fetch(url, { method: 'POST', body })
const patch = (url: string, body: object) => $fetch(url, { method: 'PATCH', body })

const sendNotice = (row: OverdueRow, kind: 'first' | 'second') =>
  act(
    `${kind}:${row.clienteId}`,
    () => post(`/api/billing/status/${row.clienteId}/notice`, { kind }),
    tc(kind === 'first' ? 'doneFirst' : 'doneSecond', { empresa: row.empresa })
  )
const registerPayment = (row: OverdueRow, invoice: OverdueRow['invoices'][number]) =>
  act(
    `pago:${invoice.id}`,
    () => post(`/api/billing/invoices/${invoice.id}/paid`),
    tc('donePaid', { empresa: row.empresa })
  )
const answer = (row: ChangeRow, decision: 'approve' | 'reject') =>
  act(
    `${decision}:${row.id}`,
    () => patch(`/api/change-requests/${row.id}`, { decision }),
    tc('doneAnswered', { empresa: row.empresa })
  )
const deliver = (row: ClosureRow) =>
  act(
    `entregar:${row.clienteId}`,
    () => patch(`/api/billing/status/${row.clienteId}`, { delivered: true }),
    tc('doneDelivered', { empresa: row.empresa })
  )
const reactivate = (row: ClosureRow) =>
  act(
    `reactivar:${row.clienteId}`,
    () => patch(`/api/billing/status/${row.clienteId}`, { reactivate: true }),
    tc('doneReactivated', { empresa: row.empresa })
  )

async function tick(row: ClosureRow, item: OffboardingItem, checked: boolean) {
  actionError.value = ''
  try {
    await patch(`/api/billing/status/${row.clienteId}`, { checklist: { [item]: checked } })
  } catch {
    actionError.value = tc('actionFailed', { reason: '' })
  }
  await load()
}

const ready = (row: ClosureRow) => OFFBOARDING_ITEMS.every((item) => row.checklist[item])

function stageText(row: OverdueRow) {
  if (row.stage === 'espera') return tc('stage.espera', { n: row.daysToCancel ?? 0 })
  if (row.stage === 'vencida') return tc('stage.vencida', { n: row.maxDays })
  return tc(`stage.${row.stage}`)
}
const STAGE_VARIANT = { vencida: 'prox', aviso1: 'pend', espera: 'curso', aviso2: 'pend' } as const

/** The label of a two-step button: what it does, then what confirming it means. */
const label = (key: string, idle: string, armed: string) =>
  tc(confirming.value === key ? armed : idle)
</script>

<template>
  <div class="cobranza">
    <p class="suave intro">
      {{ tc('intro', { version: TERMINOS_VERSION }) }}
      <template v-if="panel">{{
        tc(panel.avisosPorCorreo ? 'introMake' : 'introNoMake')
      }}</template>
    </p>
    <p
      v-if="loadError"
      class="error"
      role="alert"
    >
      {{ loadError }}
    </p>
    <p
      v-if="notice"
      class="aviso"
      role="status"
    >
      {{ notice }}
    </p>
    <p
      v-if="actionError"
      class="error"
      role="alert"
    >
      {{ actionError }}
    </p>
    <p
      v-if="!panel && !loadError"
      class="vacio"
    >
      {{ t('workspace.common.loading') }}
    </p>

    <template v-if="panel">
      <BaseCard data-seccion="vencidos">
        <div class="t-head">
          <h2>{{ tc('overdueTitle') }}</h2>
          <span class="suave chico">{{ tc('overdueRule') }}</span>
        </div>
        <div
          v-if="panel.vencidos.length"
          class="tabla-wrap"
        >
          <table>
            <thead>
              <tr>
                <th>{{ tc('colCliente') }}</th>
                <th>{{ tc('colFactura') }}</th>
                <th>{{ tc('colVencio') }}</th>
                <th class="num">{{ tc('colDias') }}</th>
                <th>{{ tc('colEtapa') }}</th>
                <th>{{ tc('colAccion') }}</th>
                <th />
              </tr>
            </thead>
            <tbody>
              <template
                v-for="row in panel.vencidos"
                :key="row.clienteId"
              >
                <tr
                  v-for="(invoice, i) in row.invoices"
                  :key="invoice.id"
                >
                  <td>
                    <NuxtLink
                      v-if="!i"
                      :to="`/preview/${row.clienteId}`"
                      ><b>{{ row.empresa }}</b></NuxtLink
                    >
                  </td>
                  <td class="dato">
                    <template v-if="invoice.folio">{{ invoice.folio }} · </template
                    >{{ invoice.concept }}
                  </td>
                  <td>{{ longDay(invoice.dueDate) }}</td>
                  <td class="num">{{ invoice.days }}</td>
                  <td>
                    <StatusChip
                      v-if="!i"
                      :variant="STAGE_VARIANT[row.stage]"
                      >{{ stageText(row) }}</StatusChip
                    >
                  </td>
                  <td>
                    <template v-if="!i">
                      <button
                        v-if="row.stage === 'aviso1'"
                        class="btn-chico btn-prim"
                        :disabled="busy"
                        @click="sendNotice(row, 'first')"
                      >
                        {{ label(`first:${row.clienteId}`, 'sendFirst', 'confirmFirst') }}
                      </button>
                      <button
                        v-else-if="row.stage === 'aviso2'"
                        class="btn-chico btn-prim"
                        :disabled="busy"
                        @click="sendNotice(row, 'second')"
                      >
                        {{ label(`second:${row.clienteId}`, 'sendSecond', 'confirmSecond') }}
                      </button>
                      <span
                        v-else
                        class="suave"
                        >—</span
                      >
                    </template>
                  </td>
                  <td>
                    <button
                      class="btn-chico"
                      :disabled="busy"
                      @click="registerPayment(row, invoice)"
                    >
                      {{ label(`pago:${invoice.id}`, 'registerPayment', 'confirmPayment') }}
                    </button>
                  </td>
                </tr>
              </template>
            </tbody>
          </table>
        </div>
        <p
          v-else
          class="vacio"
        >
          {{ tc('overdueNone') }}
        </p>
      </BaseCard>

      <BaseCard data-seccion="cambios">
        <div class="t-head">
          <h2>{{ tc('changesTitle') }}</h2>
          <StatusChip
            v-if="panel.cambios.length"
            variant="pend"
            >{{ tc('changesPending', { n: panel.cambios.length }) }}</StatusChip
          >
        </div>
        <ul
          v-if="panel.cambios.length"
          class="lista"
        >
          <li
            v-for="row in panel.cambios"
            :key="row.id"
            class="fila"
          >
            <div>
              <b>{{ row.empresa }} · {{ row.title }}</b>
              <small
                >{{ tc(`changeType.${row.type}`) }} · {{ longDay(row.createdAt)
                }}<template v-if="row.detail"> · {{ row.detail }}</template></small
              >
            </div>
            <span class="acciones">
              <button
                class="btn-chico btn-prim"
                :disabled="busy"
                @click="answer(row, 'approve')"
              >
                {{
                  row.type === 'cancellation'
                    ? label(`approve:${row.id}`, 'confirmCancellation', 'confirmCancellationArmed')
                    : label(`approve:${row.id}`, 'approve', 'approveArmed')
                }}
              </button>
              <button
                class="btn-chico"
                :disabled="busy"
                @click="answer(row, 'reject')"
              >
                {{
                  row.type === 'cancellation'
                    ? label(`reject:${row.id}`, 'contactFirst', 'contactFirstArmed')
                    : label(`reject:${row.id}`, 'reject', 'rejectArmed')
                }}
              </button>
            </span>
          </li>
        </ul>
        <p
          v-else
          class="vacio"
        >
          {{ tc('changesNone') }}
        </p>
        <p class="suave chico nota">{{ tc('changesNote') }}</p>
      </BaseCard>

      <BaseCard data-seccion="cierres">
        <div class="t-head">
          <h2>{{ tc('closuresTitle') }}</h2>
        </div>
        <template v-if="panel.cierres.length">
          <div
            v-for="row in panel.cierres"
            :key="row.clienteId"
            class="cierre"
          >
            <div class="t-head">
              <div>
                <NuxtLink :to="`/preview/${row.clienteId}`"
                  ><b>{{ row.empresa }}</b></NuxtLink
                >
                <small class="suave chico bloque">
                  {{ tc('canceledOn', { fecha: longDay(row.canceledAt) }) }} ·
                  {{ row.cancelReason }} ·
                  {{
                    tc(row.accessOpen ? 'accessUntil' : 'accessClosedSince', {
                      fecha: longDay(row.accessUntil),
                    })
                  }}
                </small>
              </div>
              <StatusChip
                v-if="row.offboardedAt"
                variant="hecho"
                >{{ tc('delivered', { fecha: longDay(row.offboardedAt) }) }}</StatusChip
              >
            </div>
            <template v-if="!row.offboardedAt">
              <div class="checks">
                <label
                  v-for="item in OFFBOARDING_ITEMS"
                  :key="item"
                >
                  <input
                    type="checkbox"
                    :checked="!!row.checklist[item]"
                    :disabled="busy"
                    @change="tick(row, item, ($event.target as HTMLInputElement).checked)"
                  />
                  {{ tc(`offboarding.${item}`) }}
                </label>
              </div>
              <div>
                <button
                  class="btn-chico btn-prim"
                  :disabled="busy || !ready(row)"
                  @click="deliver(row)"
                >
                  {{ label(`entregar:${row.clienteId}`, 'deliver', 'deliverArmed') }}
                </button>
              </div>
            </template>
            <div v-if="!row.accessOpen">
              <button
                class="btn-chico"
                :disabled="busy"
                @click="reactivate(row)"
              >
                {{ label(`reactivar:${row.clienteId}`, 'reactivate', 'reactivateArmed') }}
              </button>
            </div>
          </div>
        </template>
        <p
          v-else
          class="vacio"
        >
          {{ tc('closuresNone') }}
        </p>
        <p class="suave chico nota">{{ tc('closuresNote') }}</p>
      </BaseCard>

      <BaseCard data-seccion="comunicaciones">
        <div class="t-head">
          <h2>{{ tc('noticesTitle') }}</h2>
        </div>
        <ul
          v-if="panel.comunicaciones.length"
          class="lista"
        >
          <li
            v-for="row in panel.comunicaciones"
            :key="row.id"
            class="fila"
          >
            <div>
              <b>{{ row.asunto }}</b>
              <small
                >{{ row.empresa }} · {{ tc('noticeTo', { correo: row.para }) }} ·
                {{ longDay(row.createdAt) }}</small
              >
            </div>
            <span class="acciones">
              <StatusChip
                v-if="!row.entregado"
                variant="rojo"
                >{{ tc('noticeNotEmailed') }}</StatusChip
              >
              <span class="dato suave">{{ row.tipo }}</span>
            </span>
          </li>
        </ul>
        <p
          v-else
          class="vacio"
        >
          {{ tc('noticesNone') }}
        </p>
      </BaseCard>
    </template>
  </div>
</template>

<style scoped>
.cobranza {
  display: grid;
  gap: clamp(14px, 2vw, 22px);
}
.intro {
  margin: 0;
}
.t-head {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 12px;
  flex-wrap: wrap;
  margin-bottom: 10px;
}
h2 {
  font: 800 18px var(--font-headers);
  margin: 0;
}
.suave,
.vacio {
  color: var(--ws-gray);
  font-size: 14px;
}
.vacio {
  margin: 0;
}
.chico {
  font-size: 13px;
}
.bloque {
  display: block;
  margin-top: 3px;
}
.nota {
  margin: 12px 0 0;
}
.tabla-wrap {
  overflow-x: auto;
}
table {
  width: 100%;
  border-collapse: collapse;
  font-size: 14.5px;
}
th {
  text-align: left;
  font: 400 10.5px var(--font-headers);
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--ws-gray);
  padding: 0 10px 10px;
  border-bottom: 1.5px solid var(--ws-ink);
  white-space: nowrap;
}
td {
  padding: 12px 10px;
  border-bottom: 1px solid var(--ws-hairline);
  vertical-align: middle;
}
.num {
  text-align: right;
  font-variant-numeric: tabular-nums;
}
.dato {
  font-family: var(--font-secondary);
  font-size: 13px;
}
a {
  color: inherit;
  text-decoration: none;
}
a:hover {
  text-decoration: underline;
  text-underline-offset: 4px;
}
.lista {
  list-style: none;
  margin: 0;
  padding: 0;
}
.fila {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  padding: 10px 0;
  border-bottom: 1px solid var(--ws-hairline);
}
.fila small {
  display: block;
  color: var(--ws-gray);
  font-size: 13px;
  margin-top: 3px;
}
.acciones {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
  align-items: center;
  justify-content: flex-end;
}
.cierre {
  border: 1px solid var(--ws-hairline);
  border-radius: 12px;
  padding: 14px;
  display: grid;
  gap: 10px;
  margin-bottom: 10px;
}
.cierre .t-head {
  margin: 0;
}
.checks {
  display: grid;
  gap: 6px;
  font-size: 14px;
}
.checks input {
  accent-color: var(--ws-ink);
}
.btn-chico {
  border: 1.5px solid var(--ws-ink);
  border-radius: 999px;
  min-height: 32px;
  padding: 4px 14px;
  font: inherit;
  font-size: 13px;
  background: var(--ws-paper);
  color: var(--ws-ink);
  cursor: pointer;
}
.btn-prim {
  background: var(--ws-ink);
  color: var(--ws-paper);
}
.btn-chico:disabled {
  opacity: 0.45;
  cursor: default;
}
.error {
  color: var(--ws-rojo);
  font-weight: 600;
  margin: 0;
}
.aviso {
  margin: 0;
  font-weight: 600;
}
</style>
