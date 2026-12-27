<script setup lang="ts">
/**
 * "Tablero de tareas" — every client's tasks on one station departure board
 * (portal mock, `PANELES.tablero`): filter by who is responsible, state, late
 * or text; change a task's owner, state, due date, priority and whether the
 * client sees it, in place; add a task to a client.
 *
 * Each change is one `PATCH /api/tasks/[id]` and the row shows what the server
 * answered, so the board never shows a change that was not saved.
 */
import {
  departureBoard,
  serviceLineByNumber,
  serviceLines,
  taskStatusFill,
  taskStatusLight,
} from '~/config/brand'
import {
  type BoardFilter,
  type BoardTask,
  boardStatus,
  dueDay,
  EMPTY_FILTER,
  isOverdue,
  matchesFilter,
  TASK_PRIORITIES,
  TASK_STATUSES,
  type TaskStatus,
  TEAM_TASK_STATUSES,
} from '~/utils/taskBoard'

interface TeamMember {
  id: string
  corto: string
  color: string
}
interface BoardCliente {
  id: string
  empresa: string
  contacto: string
  iniciales: string
  tipo: string
  linea: number
  fase: string | null
  cuenta: 'activa' | 'suspendido' | 'cancelado'
  tasks: BoardTask[]
}
interface Board {
  me: string
  team: TeamMember[]
  clientes: BoardCliente[]
}

const { t } = useLocale()

const board = ref<Board | null>(null)
const loadError = ref('')
const notice = ref('')
const failure = ref('')
const filter = reactive<BoardFilter>({ ...EMPTY_FILTER })

async function load() {
  try {
    board.value = (await $fetch<{ data: Board }>('/api/tasks/all')).data
    loadError.value = ''
  } catch {
    loadError.value = t('workspace.admin.tablero.loadFailed') as string
  }
}
onMounted(load)

// --- clock: the board's own time, as the studio's wall clock (Mexico City) ---
const clockFormat = new Intl.DateTimeFormat('es-MX', {
  timeZone: 'America/Mexico_City',
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
})
const clock = ref('')
const today = ref(new Date().toISOString().slice(0, 10))
let clockTimer: ReturnType<typeof setInterval> | undefined
function tick() {
  const now = new Date()
  clock.value = clockFormat.format(now).replace(',', '')
  today.value = now.toISOString().slice(0, 10)
}
onMounted(() => {
  tick()
  clockTimer = setInterval(tick, 20_000)
})
onBeforeUnmount(() => clearInterval(clockTimer))

// --- what the filters keep ---------------------------------------------------

const personas = computed(() => [
  { id: 'todos', label: t('workspace.admin.tablero.filterAll') as string },
  { id: 'mias', label: t('workspace.admin.tablero.filterMine') as string },
  ...(board.value?.team ?? []).map((member) => ({ id: member.id, label: member.corto })),
  { id: 'cliente', label: t('workspace.admin.tablero.filterClients') as string },
])
const memberById = computed(
  () => new Map((board.value?.team ?? []).map((member) => [member.id, member]))
)
function visibleTasks(cliente: BoardCliente): BoardTask[] {
  const context = { me: board.value?.me ?? '', today: today.value }
  return cliente.tasks.filter((task) => matchesFilter(task, cliente.empresa, filter, context))
}
const openCount = (cliente: BoardCliente) =>
  cliente.tasks.filter((task) => boardStatus(task) !== 'done').length

/** A client's tasks by state, as segments of its status bar. */
function statusBar(cliente: BoardCliente) {
  const total = cliente.tasks.length || 1
  return TASK_STATUSES.map((status) => {
    const n = cliente.tasks.filter((task) => boardStatus(task) === status).length
    return { status, n, width: (n / total) * 100, color: taskStatusFill[status] }
  }).filter((segment) => segment.n > 0)
}

const shortDay = new Intl.DateTimeFormat('es-MX', {
  timeZone: 'UTC',
  day: 'numeric',
  month: 'short',
})
/** The line that scrolls under a client's name: who, where the project is, what is next. */
function ticker(cliente: BoardCliente): string[] {
  const open = cliente.tasks.filter((task) => boardStatus(task) !== 'done')
  const next = open
    .filter((task) => task.dueDate)
    .sort((a, b) => (dueDay(a)! < dueDay(b)! ? -1 : 1))
    .slice(0, 3)
  const people = [
    ...new Set(
      cliente.tasks
        .filter((task) => task.owner === 'equipo' && task.assignedTo)
        .map((task) => memberById.value.get(task.assignedTo!)?.corto)
        .filter((name): name is string => !!name)
    ),
  ]
  const late = cliente.tasks.filter((task) => isOverdue(task, today.value)).length
  const withClient = open.filter((task) => task.owner === 'cliente').length
  const tb = (key: string, params?: Record<string, string | number>) =>
    t(`workspace.admin.tablero.ticker.${key}`, params) as string

  const parts = [`${cliente.empresa} · ${cliente.tipo}`, tb('contact', { name: cliente.contacto })]
  if (people.length) parts.push(tb('team', { names: people.join(', ') }))
  if (cliente.fase) parts.push(tb('phase', { name: cliente.fase }))
  if (next.length)
    parts.push(
      tb('next', {
        list: next
          .map(
            (task) =>
              `${task.title} (${shortDay.format(new Date(`${dueDay(task)}T00:00:00Z`)).replace('.', '')})`
          )
          .join(' - '),
      })
    )
  parts.push(tb('open', { n: open.length }))
  if (withClient)
    parts.push(tb('withClient', { n: withClient, name: cliente.contacto.split(' ')[0] ?? '' }))
  if (late) parts.push(tb(late === 1 ? 'lateOne' : 'late', { n: late }))
  return parts
}
/** Scroll speed follows the text's length, so every ticker reads at the same pace. */
const tickerDuration = (parts: string[]) => `${Math.max(18, parts.join('   ').length / 3.2)}s`

const lineColor = (n: number) => serviceLines[serviceLineByNumber[n] ?? 'estrategia']

// --- changes -----------------------------------------------------------------

const saving = ref<string | null>(null)
function serverMessage(err: unknown): string {
  const message =
    err && typeof err === 'object' && 'data' in err
      ? (err as { data?: { error?: { message?: string } } }).data?.error?.message
      : undefined
  return message ?? (err instanceof Error ? err.message : '')
}

async function change(
  cliente: BoardCliente,
  task: BoardTask,
  body: Partial<BoardTask>,
  said: string
) {
  saving.value = task.id
  failure.value = ''
  try {
    const { data } = await $fetch<{ data: BoardTask }>(`/api/tasks/${task.id}`, {
      method: 'PATCH',
      body,
    })
    cliente.tasks = cliente.tasks.map((row) => (row.id === task.id ? data : row))
    notice.value = said
  } catch (err) {
    failure.value = t('workspace.admin.tablero.saveFailed', {
      title: task.title,
      reason: serverMessage(err),
    }) as string
    // Put the controls back to what is actually stored.
    cliente.tasks = [...cliente.tasks]
  } finally {
    saving.value = null
  }
}

const value = (event: Event) => (event.target as HTMLInputElement | HTMLSelectElement).value
function setAssignee(cliente: BoardCliente, task: BoardTask, event: Event) {
  const id = value(event) || null
  void change(
    cliente,
    task,
    { assignedTo: id },
    id
      ? (t('workspace.admin.tablero.saidAssigned', {
          name: memberById.value.get(id)?.corto ?? '',
        }) as string)
      : (t('workspace.admin.tablero.saidUnassigned') as string)
  )
}
function setStatus(cliente: BoardCliente, task: BoardTask, event: Event) {
  const status = value(event) as TaskStatus
  void change(
    cliente,
    task,
    { status },
    `${task.title}: ${t(`workspace.taskStatus.${status}`) as string}`
  )
}
function setDue(cliente: BoardCliente, task: BoardTask, event: Event) {
  void change(
    cliente,
    task,
    { dueDate: value(event) || null },
    t('workspace.admin.tablero.saidUpdated') as string
  )
}
function setPriority(cliente: BoardCliente, task: BoardTask, event: Event) {
  void change(
    cliente,
    task,
    { priority: value(event) as BoardTask['priority'] },
    t('workspace.admin.tablero.saidUpdated') as string
  )
}
function setVisible(cliente: BoardCliente, task: BoardTask, event: Event) {
  const visible = (event.target as HTMLInputElement).checked
  void change(
    cliente,
    task,
    { internalOnly: !visible },
    t(
      visible ? 'workspace.admin.tablero.saidVisible' : 'workspace.admin.tablero.saidInternal'
    ) as string
  )
}

const drafts = reactive<Record<string, string>>({})
async function addTask(cliente: BoardCliente) {
  const title = (drafts[cliente.id] ?? '').trim()
  if (!title || !board.value) return
  failure.value = ''
  try {
    // As in the prototype: a task added from the board is the team's, assigned to
    // whoever added it, and internal until someone decides the client should see it.
    const { data } = await $fetch<{ data: BoardTask }>('/api/tasks', {
      method: 'POST',
      body: {
        clienteId: cliente.id,
        owner: 'equipo',
        title,
        assignedTo: board.value.me,
        linea: cliente.linea,
        internalOnly: true,
      },
    })
    cliente.tasks = [...cliente.tasks, data]
    drafts[cliente.id] = ''
    notice.value = t('workspace.admin.tablero.saidAdded') as string
  } catch (err) {
    failure.value = t('workspace.admin.tablero.saveFailed', {
      title,
      reason: serverMessage(err),
    }) as string
  }
}

const boardVars = {
  '--fl-panel': departureBoard.panel,
  '--fl-row': departureBoard.row,
  '--fl-row-alt': departureBoard.rowAlt,
  '--fl-flap-top': departureBoard.flapTop,
  '--fl-flap-bottom': departureBoard.flapBottom,
  '--fl-door': departureBoard.door,
  '--fl-rule': departureBoard.rule,
  '--fl-text': departureBoard.text,
  '--fl-muted': departureBoard.muted,
  '--fl-amber': departureBoard.amber,
  '--fl-ticker': departureBoard.ticker,
  '--fl-ticker-strong': departureBoard.tickerStrong,
  '--fl-ticker-panel': departureBoard.tickerPanel,
  '--fl-ticker-rule': departureBoard.tickerRule,
  '--fl-late': departureBoard.late,
}
</script>

<template>
  <div
    class="tablero"
    :style="boardVars"
  >
    <div class="fl-reloj">
      <span class="fl-ico"><BaseIcon name="check" /></span>
      <span class="fl-tit">
        <small>{{ t('workspace.admin.tablero.clockLabel') }}</small>
        <b>{{ t('workspace.admin.tablero.title') }}</b>
      </span>
      <span
        class="fl-hora"
        :aria-label="t('workspace.admin.tablero.clockAria') as string"
        >{{ clock }}</span
      >
    </div>

    <p
      v-if="loadError"
      class="error"
      role="alert"
    >
      {{ loadError }}
    </p>
    <p
      v-else-if="!board"
      class="estado"
    >
      {{ t('workspace.common.loading') }}
    </p>

    <template v-else>
      <div class="tb-filtros">
        <div
          class="tipos"
          role="group"
          :aria-label="t('workspace.admin.tablero.colOwner') as string"
        >
          <button
            v-for="persona in personas"
            :key="persona.id"
            type="button"
            :aria-pressed="filter.persona === persona.id"
            @click="filter.persona = persona.id"
          >
            {{ persona.label }}
          </button>
        </div>
        <div class="tb-der">
          <input
            v-model="filter.buscar"
            type="search"
            :placeholder="t('workspace.admin.tablero.search') as string"
            :aria-label="t('workspace.admin.tablero.search') as string"
          />
          <select
            v-model="filter.estado"
            :aria-label="t('workspace.admin.tablero.colStatus') as string"
          >
            <option value="todos">{{ t('workspace.admin.tablero.allStatuses') }}</option>
            <option
              v-for="status in TASK_STATUSES"
              :key="status"
              :value="status"
            >
              {{ t(`workspace.taskStatus.${status}`) }}
            </option>
          </select>
          <label class="tb-check">
            <input
              v-model="filter.atrasadas"
              type="checkbox"
            />
            {{ t('workspace.admin.tablero.onlyLate') }}
          </label>
        </div>
      </div>

      <p
        class="aviso"
        role="status"
      >
        {{ notice }}
      </p>
      <p
        v-if="failure"
        class="error"
        role="alert"
      >
        {{ failure }}
      </p>

      <p
        v-if="!board.clientes.length"
        class="estado"
      >
        {{ t('workspace.admin.clientes.noneYet') }}
      </p>

      <section
        v-for="(cliente, index) in board.clientes"
        :key="cliente.id"
        class="tb-grupo"
        :style="{ '--g': lineColor(cliente.linea) }"
        :aria-label="t('workspace.admin.tablero.groupAria', { empresa: cliente.empresa }) as string"
      >
        <div class="tb-cab">
          <span class="fl-puerta">
            <span><small>NO.</small>{{ String(index + 1).padStart(2, '0') }}</span>
          </span>
          <div class="fl-titulo">
            <span class="fl-eti">{{ cliente.tipo }}</span>
            <NuxtLink
              :to="`/preview/${cliente.id}`"
              class="tb-tog"
              :aria-label="
                t('workspace.admin.tablero.viewPortal', { empresa: cliente.empresa }) as string
              "
            >
              <span
                v-for="(ch, i) in [...cliente.empresa.toUpperCase()]"
                :key="i"
                class="flap"
                :class="{ esp: ch === ' ' }"
                aria-hidden="true"
                >{{ ch === ' ' ? '' : ch }}</span
              >
            </NuxtLink>
          </div>
          <div class="fl-der">
            <StatusChip
              v-if="cliente.cuenta !== 'activa'"
              :variant="cliente.cuenta === 'suspendido' ? 'pend' : 'prox'"
              :title="
                cliente.cuenta === 'suspendido'
                  ? (t('workspace.cuenta.suspendedHint') as string)
                  : undefined
              "
              >{{ t(`workspace.cuenta.state.${cliente.cuenta}`) }}</StatusChip
            >
            <span class="tb-cuenta">{{
              t('workspace.admin.tablero.openCount', { n: openCount(cliente) })
            }}</span>
            <span
              class="tb-bat"
              aria-hidden="true"
            >
              <i
                v-for="segment in statusBar(cliente)"
                :key="segment.status"
                :style="{ width: `${segment.width}%`, background: segment.color }"
              />
            </span>
          </div>
        </div>

        <div
          class="fl-cinta"
          :aria-label="
            t('workspace.admin.tablero.tickerAria', { empresa: cliente.empresa }) as string
          "
        >
          <div
            class="rail"
            :style="{ '--dur': tickerDuration(ticker(cliente)) }"
          >
            <span
              v-for="copy in 2"
              :key="copy"
              :aria-hidden="copy === 2"
            >
              <template
                v-for="(part, i) in ticker(cliente)"
                :key="i"
              >
                <b v-if="i === 0">{{ part }}</b>
                <template v-else>{{ part }}</template>
                <template v-if="i < ticker(cliente).length - 1"> &nbsp;✦&nbsp; </template>
              </template>
            </span>
          </div>
        </div>

        <div class="tabla-wrap">
          <table class="tb">
            <thead>
              <tr>
                <th>{{ t('workspace.admin.tablero.colTask') }}<small>task</small></th>
                <th>{{ t('workspace.admin.tablero.colOwner') }}<small>owner</small></th>
                <th>{{ t('workspace.admin.tablero.colStatus') }}<small>status</small></th>
                <th>{{ t('workspace.admin.tablero.colDue') }}<small>due</small></th>
                <th>{{ t('workspace.admin.tablero.colPriority') }}<small>priority</small></th>
                <th>{{ t('workspace.admin.tablero.colLine') }}<small>line</small></th>
                <th>{{ t('workspace.admin.tablero.colVisible') }}<small>visible</small></th>
              </tr>
            </thead>
            <tbody>
              <tr
                v-for="task in visibleTasks(cliente)"
                :key="task.id"
                :class="{ guardando: saving === task.id }"
              >
                <td>
                  <b>{{ task.title }}</b>
                  <small>{{ task.detail }}</small>
                </td>
                <td>
                  <span
                    v-if="task.owner === 'cliente'"
                    class="tb-resp"
                  >
                    <span
                      class="avatar"
                      :style="{ background: serviceLines.marca }"
                      >{{ cliente.iniciales }}</span
                    >
                    <span>{{
                      t('workspace.admin.tablero.clientOwner', {
                        name: cliente.contacto.split(' ')[0] ?? '',
                      })
                    }}</span>
                  </span>
                  <span
                    v-else
                    class="tb-resp"
                  >
                    <span
                      class="avatar"
                      :style="{
                        background: memberById.get(task.assignedTo ?? '')?.color ?? 'transparent',
                      }"
                      >{{
                        (memberById.get(task.assignedTo ?? '')?.corto ?? '')
                          .slice(0, 2)
                          .toUpperCase()
                      }}</span
                    >
                    <select
                      :value="task.assignedTo ?? ''"
                      :aria-label="t('workspace.admin.tablero.colOwner') as string"
                      @change="setAssignee(cliente, task, $event)"
                    >
                      <option value="">{{ t('workspace.admin.tablero.unassigned') }}</option>
                      <option
                        v-for="member in board.team"
                        :key="member.id"
                        :value="member.id"
                      >
                        {{ member.corto }}
                      </option>
                    </select>
                  </span>
                </td>
                <td
                  class="tb-estado"
                  :style="{ color: taskStatusLight[boardStatus(task)] }"
                >
                  <span v-if="task.owner === 'cliente'">{{
                    t(`workspace.taskStatus.${boardStatus(task)}`)
                  }}</span>
                  <select
                    v-else
                    :value="task.status"
                    :aria-label="t('workspace.admin.tablero.colStatus') as string"
                    @change="setStatus(cliente, task, $event)"
                  >
                    <option
                      v-for="status in task.status === 'waiting_on_client'
                        ? TASK_STATUSES
                        : TEAM_TASK_STATUSES"
                      :key="status"
                      :value="status"
                    >
                      {{ t(`workspace.taskStatus.${status}`) }}
                    </option>
                  </select>
                </td>
                <td :class="{ 'tb-tarde': isOverdue(task, today) }">
                  <input
                    type="date"
                    :value="dueDay(task) ?? ''"
                    :aria-label="t('workspace.admin.tablero.colDue') as string"
                    @change="setDue(cliente, task, $event)"
                  />
                  <small v-if="isOverdue(task, today)">{{
                    t('workspace.admin.tablero.late')
                  }}</small>
                </td>
                <td>
                  <span
                    v-if="task.owner === 'cliente'"
                    class="suave"
                    >—</span
                  >
                  <select
                    v-else
                    :value="task.priority"
                    :aria-label="t('workspace.admin.tablero.colPriority') as string"
                    @change="setPriority(cliente, task, $event)"
                  >
                    <option
                      v-for="priority in TASK_PRIORITIES"
                      :key="priority"
                      :value="priority"
                    >
                      {{ t(`workspace.taskPriority.${priority}`) }}
                    </option>
                  </select>
                </td>
                <td>
                  <LineBullet
                    v-if="task.linea"
                    :n="task.linea"
                  />
                </td>
                <td>
                  <span
                    v-if="task.owner === 'cliente'"
                    class="suave"
                    >{{ t('workspace.admin.tablero.always') }}</span
                  >
                  <label
                    v-else
                    class="tb-check"
                  >
                    <input
                      type="checkbox"
                      :checked="!task.internalOnly"
                      :aria-label="t('workspace.admin.tablero.visibleAria') as string"
                      @change="setVisible(cliente, task, $event)"
                    />
                  </label>
                </td>
              </tr>
              <tr v-if="!visibleTasks(cliente).length">
                <td
                  colspan="7"
                  class="vacio"
                >
                  {{
                    t(
                      cliente.tasks.length
                        ? 'workspace.admin.tablero.noneMatch'
                        : 'workspace.admin.tablero.noneYet'
                    )
                  }}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <form
          class="tb-nueva"
          @submit.prevent="addTask(cliente)"
        >
          <input
            v-model="drafts[cliente.id]"
            type="text"
            :placeholder="
              t('workspace.admin.tablero.addPlaceholder', { empresa: cliente.empresa }) as string
            "
            :aria-label="
              t('workspace.admin.tablero.addAria', { empresa: cliente.empresa }) as string
            "
          />
          <button type="submit">{{ t('workspace.admin.tablero.add') }}</button>
        </form>
      </section>

      <p class="nota">{{ t('workspace.admin.tablero.footnote') }}</p>
    </template>
  </div>
</template>

<style scoped>
.tablero {
  display: grid;
  gap: 14px;
  min-width: 0;
  --mono: var(--font-secondary);
}
.estado,
.nota {
  color: var(--ws-gray);
  font-size: 13.5px;
  margin: 0;
}
.error {
  color: var(--ws-rojo);
  font-weight: 600;
  font-size: 13.5px;
  margin: 0;
}
.aviso {
  min-height: 1.2em;
  margin: 0;
  font-size: 13.5px;
  color: var(--ws-gray);
}

/* ---- clock ---- */
.fl-reloj {
  display: flex;
  align-items: center;
  gap: 14px;
  flex-wrap: wrap;
  background: var(--fl-panel);
  color: var(--fl-text);
  border-radius: 12px;
  padding: 12px 16px;
  font: 500 13px var(--mono);
  letter-spacing: 0.04em;
}
.fl-ico {
  width: 30px;
  height: 30px;
  border-radius: 6px;
  background: var(--fl-amber);
  color: var(--fl-panel);
  display: grid;
  place-items: center;
  flex: none;
}
.fl-ico :deep(svg) {
  width: 18px;
  height: 18px;
}
.fl-tit {
  display: grid;
  line-height: 1.15;
}
.fl-tit small {
  color: var(--fl-muted);
  font-size: 11px;
  letter-spacing: 0.12em;
  text-transform: uppercase;
}
.fl-tit b {
  color: var(--fl-amber);
  font: 700 15px var(--mono);
  letter-spacing: 0.14em;
  text-transform: uppercase;
}
.fl-hora {
  margin-left: auto;
  font: 700 18px var(--mono);
  letter-spacing: 0.06em;
  font-variant-numeric: tabular-nums;
}

/* ---- filters (paper and ink, like the rest of the workspace) ---- */
.tb-filtros {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  align-items: center;
}
.tipos {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
}
.tipos button {
  border: 1.5px solid var(--ws-ink);
  background: transparent;
  color: var(--ws-ink);
  border-radius: 999px;
  padding: 5px 12px;
  font: inherit;
  font-size: 13px;
  cursor: pointer;
}
.tipos button[aria-pressed='true'] {
  background: var(--ws-ink);
  color: var(--ws-paper);
}
.tb-der {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
  align-items: center;
}
.tb-der input[type='search'],
.tb-der select {
  min-width: 180px;
  height: 40px;
  border: 1px solid var(--ws-hairline);
  border-radius: 8px;
  padding: 0 12px;
  font: inherit;
  font-size: 14px;
  background: var(--ws-paper);
  color: var(--ws-ink);
}
.tb-check {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 13.5px;
  cursor: pointer;
}
.tb-check input {
  width: 18px;
  height: 18px;
  accent-color: var(--ws-ink);
  margin: 0;
}

/* ---- one client's board ---- */
.tb-grupo {
  background: var(--fl-panel);
  color: var(--fl-text);
  border-top: 5px solid var(--g);
  border-radius: 12px;
  padding: 16px 16px 14px;
  display: grid;
  gap: 12px;
  min-width: 0;
  color-scheme: dark;
}
.tb-cab {
  display: flex;
  align-items: center;
  gap: 10px 14px;
  flex-wrap: wrap;
}
.fl-puerta {
  display: grid;
  place-items: center;
  min-width: 46px;
  height: 46px;
  border-radius: 6px;
  background: var(--fl-door);
  font: 700 22px var(--mono);
  line-height: 1;
}
.fl-puerta small {
  display: block;
  font: 500 8.5px var(--mono);
  letter-spacing: 0.14em;
  color: var(--fl-muted);
  margin-bottom: 2px;
}
.fl-titulo {
  display: grid;
  gap: 5px;
  min-width: 0;
}
.fl-eti {
  font: 500 10.5px var(--mono);
  letter-spacing: 0.16em;
  text-transform: uppercase;
  color: var(--fl-muted);
}
.tb-tog {
  display: flex;
  flex-wrap: wrap;
  gap: 3px;
  text-decoration: none;
  color: var(--fl-text);
}
.tb-tog:focus-visible {
  outline: 2px solid var(--fl-amber);
  outline-offset: 4px;
  border-radius: 4px;
}
.flap {
  display: inline-grid;
  place-items: center;
  width: 1.18em;
  height: 1.55em;
  font: 700 clamp(17px, 2vw, 24px) / 1 var(--mono);
  color: var(--fl-text);
  background: linear-gradient(
    var(--fl-flap-top) 0 49.5%,
    var(--fl-panel) 49.5% 50.5%,
    var(--fl-flap-bottom) 50.5%
  );
  border-radius: 4px;
  overflow: hidden;
  animation: flap 0.5s ease-out backwards;
}
.flap.esp {
  background: transparent;
  width: 0.55em;
}
@keyframes flap {
  0% {
    transform: scaleY(0.15);
    filter: brightness(0.6);
  }
  100% {
    transform: scaleY(1);
  }
}
.fl-der {
  margin-left: auto;
  display: flex;
  align-items: center;
  gap: 14px;
  flex-wrap: wrap;
}
.tb-cuenta {
  font: 700 13px var(--mono);
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--fl-amber);
}
.tb-bat {
  display: flex;
  width: 160px;
  height: 10px;
  border-radius: 999px;
  overflow: hidden;
  gap: 2px;
  background: var(--fl-door);
}
.tb-bat i {
  display: block;
  height: 100%;
}

/* ---- ticker ---- */
.fl-cinta {
  position: relative;
  overflow: hidden;
  background: var(--fl-ticker-panel);
  border: 1px solid var(--fl-ticker-rule);
  border-radius: 6px;
  height: 34px;
  display: flex;
  align-items: center;
  mask: linear-gradient(90deg, transparent, #000 4%, #000 96%, transparent);
}
.fl-cinta .rail {
  display: flex;
  white-space: nowrap;
  width: max-content;
  animation: cinta var(--dur, 40s) linear infinite;
  will-change: transform;
}
.fl-cinta:hover .rail {
  animation-play-state: paused;
}
.fl-cinta span {
  padding-right: 3em;
  font: 500 14px var(--mono);
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--fl-ticker);
}
.fl-cinta b {
  color: var(--fl-ticker-strong);
  font-weight: 700;
}
@keyframes cinta {
  to {
    transform: translateX(-50%);
  }
}

/* ---- table ---- */
.tabla-wrap {
  overflow-x: auto;
  max-width: 100%;
}
table.tb {
  width: 100%;
  min-width: 980px;
  border-collapse: collapse;
  font-size: 13.5px;
}
table.tb th {
  text-align: left;
  color: var(--fl-text);
  border-bottom: 1px solid var(--fl-rule);
  font: 500 10.5px var(--mono);
  letter-spacing: 0.14em;
  text-transform: uppercase;
  padding: 6px 10px 8px;
  vertical-align: bottom;
}
table.tb th small {
  display: block;
  color: var(--fl-amber);
  font: 500 9.5px var(--mono);
  letter-spacing: 0.1em;
  text-transform: none;
  margin-top: 2px;
}
table.tb td {
  padding: 6px 10px;
  border-bottom: 2px solid var(--fl-panel);
  background: var(--fl-row);
  color: var(--fl-text);
  vertical-align: middle;
}
table.tb tbody tr:nth-child(even) td {
  background: var(--fl-row-alt);
}
table.tb tr.guardando td {
  opacity: 0.6;
}
table.tb td b {
  font: 700 13.5px var(--mono);
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: var(--fl-amber);
}
table.tb td small {
  display: block;
  color: var(--fl-muted);
  font-size: 12px;
}
table.tb select,
table.tb input[type='date'] {
  border: 1px solid transparent;
  background: transparent;
  border-radius: 6px;
  padding: 6px;
  color: var(--fl-text);
  font: 500 12.5px var(--mono);
  letter-spacing: 0.04em;
}
table.tb select:hover,
table.tb input[type='date']:hover {
  border-color: var(--fl-rule);
}
table.tb select option {
  background: var(--fl-row);
  color: var(--fl-text);
}
.tb-resp {
  display: flex;
  align-items: center;
  gap: 6px;
}
.avatar {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  flex: none;
  font: 700 10.5px var(--font-primary);
  color: var(--ws-ink);
}
td.tb-estado {
  text-align: center;
  min-width: 130px;
  background: var(--fl-row) !important;
  font: 700 12.5px var(--mono);
  letter-spacing: 0.1em;
  text-transform: uppercase;
}
td.tb-estado select {
  color: inherit;
  font: 700 12.5px var(--mono);
  letter-spacing: 0.1em;
  text-transform: uppercase;
  text-align: center;
  width: 100%;
}
td.tb-estado span,
td.tb-estado select {
  text-shadow: 0 0 8px currentColor;
}
td.tb-tarde input,
td.tb-tarde small {
  color: var(--fl-late) !important;
  font-weight: 600;
}
.suave {
  color: var(--fl-muted);
}
.tb-grupo .tb-check input {
  accent-color: var(--fl-amber);
}
td.vacio {
  color: var(--fl-muted);
  font-family: var(--mono);
  text-align: center;
  padding: 18px 10px;
}

/* ---- add a task ---- */
.tb-nueva {
  display: flex;
  gap: 8px;
}
.tb-nueva input {
  flex: 1;
  min-width: 0;
  height: 44px;
  border: 1px dashed var(--fl-rule);
  border-radius: 8px;
  padding: 0 12px;
  background: var(--fl-row);
  color: var(--fl-text);
  font: 500 13.5px var(--mono);
}
.tb-nueva input::placeholder {
  color: var(--fl-muted);
}
.tb-nueva button {
  border: 0;
  border-radius: 999px;
  padding: 0 16px;
  background: var(--fl-amber);
  color: var(--fl-panel);
  font: inherit;
  font-size: 13.5px;
  cursor: pointer;
}

@media (prefers-reduced-motion: reduce) {
  .flap,
  .fl-cinta .rail {
    animation: none;
  }
}
</style>
