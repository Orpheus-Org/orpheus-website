<script setup lang="ts">
/**
 * Commissions (portal mock, `panelComisiones`): the two percentages, how a
 * collected amount is split, what each membership and service pays, and the
 * closings with what was collected. Dirección sets the percentages; sales reads
 * them. Every figure is worked out from what was actually collected, as recorded
 * on the won prospect's card.
 */
import {
  commissionPct,
  hasMembership,
  leadCommission,
  REMAINDER_SPLIT,
  type SalesState,
} from '~/config/sales'
import { TARIFAS } from '~/config/tarifas'
import { mxn, rango } from '~/utils/salesFormat'

const props = defineProps<{ state: SalesState; editable: boolean }>()
const emit = defineEmits<{ update: [state: SalesState] }>()

const { t } = useLocale()
const tv = (key: string, params?: Record<string, string | number>) =>
  t(`workspace.ventas.comisiones.${key}`, params) as string

const scheme = computed(() => props.state.esquema)
const pm = computed(() => scheme.value.mensual / 100)
const pa = computed(() => scheme.value.anual / 100)
const cartera = TARIFAS.membresias.reduce((sum, plan) => sum + plan.precio, 0)
const carteraCodes = TARIFAS.membresias.map((plan) => plan.cod).join(', ')

// --- the percentages (Dirección) ---
const draft = reactive({ mensual: 0, anual: 0 })
watch(scheme, (value) => Object.assign(draft, value), { immediate: true })
const saving = ref(false)
const notice = ref('')
const error = ref('')
const dirty = computed(
  () => draft.mensual !== scheme.value.mensual || draft.anual !== scheme.value.anual
)
async function saveScheme() {
  saving.value = true
  error.value = ''
  notice.value = ''
  try {
    const res = await $fetch<{ data: SalesState }>('/api/commissions/scheme', {
      method: 'PUT',
      body: { mensual: Number(draft.mensual), anual: Number(draft.anual) },
    })
    emit('update', res.data)
    notice.value = tv('pct.saved')
  } catch {
    error.value = t('workspace.ventas.saveError') as string
  } finally {
    saving.value = false
  }
}
const SENSITIVITY = [8, 10, 12, 15]
const sensitivity = computed(() =>
  SENSITIVITY.map((pct) => {
    const commission = (10_000 * pct) / 100
    const rest = 10_000 - commission
    return { pct, commission, rest, founder: rest * 0.4, cofounder: rest * 0.32 }
  })
)

// --- how one collected amount is split: the first membership as the example ---
const example = TARIFAS.membresias[0]!
const SPLIT_COLOR: Record<(typeof REMAINDER_SPLIT)[number]['id'], string> = {
  reserva: 'var(--ws-sheet-2)',
  fundadora: 'var(--ws-lima)',
  cofundador: 'var(--ws-aqua)',
  reinversion: 'var(--ws-rosa)',
}
const split = computed(() => {
  const commission = example.precio * pm.value
  const rest = example.precio - commission
  return [
    {
      id: 'seller',
      label: tv('how.seller'),
      amount: commission,
      color: 'var(--ws-rojo)',
      dark: true,
    },
    ...REMAINDER_SPLIT.map((part) => ({
      id: part.id,
      label: tv(`split.${part.id}`),
      amount: (rest * part.pct) / 100,
      color: SPLIT_COLOR[part.id],
      dark: false,
    })),
  ]
})

// --- closings ---
const won = computed(() => props.state.leads.filter((lead) => lead.etapa === 'ganado'))
const total = computed(() =>
  won.value.reduce((sum, lead) => sum + (leadCommission(lead, scheme.value) ?? 0), 0)
)
const missing = computed(() => won.value.filter((lead) => !lead.cobrado).length)
const diff = (annual: number, twelve: number) =>
  `${annual >= twelve ? '+' : '−'}${mxn(Math.abs(annual - twelve))}`
</script>

<template>
  <div class="v-panel">
    <p class="suave">{{ tv('doc') }}. {{ editable ? tv('introEdit') : tv('introRead') }}</p>

    <div class="v-big">
      <div>
        <b>{{ scheme.mensual }}%</b><span>{{ tv('bigMonthly') }}</span>
      </div>
      <div>
        <b>{{ scheme.anual }}%</b><span>{{ tv('bigAnnual') }}</span>
      </div>
      <div>
        <b>{{ mxn(cartera * pm) }}</b
        ><span>{{ tv('bigPortfolio', { codes: carteraCodes, cartera: mxn(cartera) }) }}</span>
      </div>
    </div>

    <BaseCard v-if="editable">
      <div class="t-head">
        <h2 class="v-titulo">{{ tv('pct.title') }}</h2>
        <StatusChip variant="lima">{{ tv('pct.editable') }}</StatusChip>
      </div>
      <form
        class="form-grid"
        data-form="esquema"
        @submit.prevent="saveScheme"
      >
        <label class="campo"
          ><span>{{ tv('pct.mensual') }}</span>
          <span class="pct"
            ><input
              v-model.number="draft.mensual"
              type="number"
              min="0"
              max="50"
              step="0.5"
              required
            />
            %</span
          ></label
        >
        <label class="campo"
          ><span>{{ tv('pct.anual') }}</span>
          <span class="pct"
            ><input
              v-model.number="draft.anual"
              type="number"
              min="0"
              max="50"
              step="0.5"
              required
            />
            %</span
          ></label
        >
        <div class="ancho acciones">
          <button
            type="submit"
            class="btn-chico btn-prim"
            :disabled="saving || !dirty"
          >
            {{ tv('pct.save') }}
          </button>
          <span
            v-if="notice"
            class="aviso"
            role="status"
            >{{ notice }}</span
          >
          <span
            v-if="error"
            class="error"
            role="alert"
            >{{ error }}</span
          >
        </div>
      </form>
      <div class="tabla-wrap">
        <table class="v-tabla">
          <thead>
            <tr>
              <th>{{ tv('pct.colCommission') }}</th>
              <th class="num">{{ tv('pct.colSeller') }}</th>
              <th class="num">{{ tv('pct.colRest') }}</th>
              <th class="num">{{ tv('pct.colFounder') }}</th>
              <th class="num">{{ tv('pct.colCofounder') }}</th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="row in sensitivity"
              :key="row.pct"
              :class="{ actual: row.pct === scheme.mensual }"
            >
              <td>
                <b>{{ row.pct }}%</b>
              </td>
              <td class="num">{{ mxn(row.commission) }}</td>
              <td class="num">{{ mxn(row.rest) }}</td>
              <td class="num">{{ mxn(row.founder) }}</td>
              <td class="num">{{ mxn(row.cofounder) }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p class="suave chico">{{ tv('pct.note') }}</p>
    </BaseCard>

    <BaseCard>
      <h2 class="v-titulo">{{ tv('how.title') }}</h2>
      <div class="pasos">
        <div>
          <span class="paso-n">1</span><b>{{ tv('how.step1Title') }}</b>
          <p>{{ tv('how.step1Body') }}</p>
        </div>
        <div>
          <span class="paso-n">2</span><b>{{ tv('how.step2Title', { pct: scheme.mensual }) }}</b>
          <p>{{ tv('how.step2Body') }}</p>
        </div>
        <div>
          <span class="paso-n">3</span><b>{{ tv('how.step3Title') }}</b>
          <p>{{ tv('how.step3Body') }}</p>
        </div>
      </div>
      <span class="label suave">{{
        tv('how.example', { cod: example.cod, precio: mxn(example.precio) })
      }}</span>
      <!-- One collected amount, cut into who gets what. Each part is named and
           valued in the list below, so the bar never has to be read by color. -->
      <div
        class="reparto"
        role="img"
        :aria-label="tv('how.splitAria', { precio: mxn(example.precio) })"
      >
        <i
          v-for="part in split"
          :key="part.id"
          :style="{ flexGrow: part.amount, background: part.color }"
          :title="`${part.label}: ${mxn(part.amount)}`"
        />
      </div>
      <ul class="reparto-lista">
        <li
          v-for="part in split"
          :key="part.id"
        >
          <span
            class="muestra"
            :style="{ background: part.color }"
          />
          <span>{{ part.label }}</span>
          <b>{{ mxn(part.amount) }}</b>
        </li>
      </ul>
    </BaseCard>

    <BaseCard>
      <h2 class="v-titulo">{{ tv('memberships.title') }}</h2>
      <div class="tabla-wrap">
        <table class="v-tabla">
          <thead>
            <tr>
              <th>{{ tv('memberships.colCode') }}</th>
              <th>{{ tv('memberships.colMembership') }}</th>
              <th class="num">{{ tv('memberships.colPrice') }}</th>
              <th class="num">{{ tv('memberships.colCommission', { pct: scheme.mensual }) }}</th>
              <th class="num">{{ tv('memberships.colRest') }}</th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="plan in TARIFAS.membresias"
              :key="plan.cod"
            >
              <td><CatalogPill :code="plan.cod" /></td>
              <td>{{ plan.nombre }}</td>
              <td class="num">{{ mxn(plan.precio) }}</td>
              <td class="num">
                <b>{{ mxn(plan.precio * pm) }}</b>
              </td>
              <td class="num">{{ mxn(plan.precio * (1 - pm)) }}</td>
            </tr>
            <tr>
              <td />
              <td>
                <b>{{ tv('memberships.total') }}</b>
              </td>
              <td class="num">
                <b>{{ mxn(cartera) }}</b>
              </td>
              <td class="num">
                <b>{{ mxn(cartera * pm) }}</b>
              </td>
              <td class="num">
                <b>{{ mxn(cartera * (1 - pm)) }}</b>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <p class="suave chico">{{ tv('memberships.note', { monto: mxn(cartera * pm) }) }}</p>
    </BaseCard>

    <BaseCard>
      <h2 class="v-titulo">{{ tv('annual.title') }}</h2>
      <p class="texto">
        {{ tv('annual.note', { anual: scheme.anual, mensual: scheme.mensual }) }}
      </p>
      <div class="tabla-wrap">
        <table class="v-tabla">
          <thead>
            <tr>
              <th>{{ tv('annual.colMembership') }}</th>
              <th class="num">{{ tv('annual.colAmount') }}</th>
              <th class="num">{{ tv('annual.colTwelve', { pct: scheme.mensual }) }}</th>
              <th class="num">{{ tv('annual.colAnnual', { pct: scheme.anual }) }}</th>
              <th class="num">{{ tv('annual.colDiff') }}</th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="plan in TARIFAS.membresias"
              :key="plan.cod"
            >
              <td><CatalogPill :code="plan.cod" /></td>
              <td class="num">{{ mxn(plan.precio * 12) }}</td>
              <td class="num">{{ mxn(plan.precio * 12 * pm) }}</td>
              <td class="num">
                <b>{{ mxn(plan.precio * 12 * pa) }}</b>
              </td>
              <td class="num">{{ diff(plan.precio * 12 * pa, plan.precio * 12 * pm) }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </BaseCard>

    <BaseCard>
      <h2 class="v-titulo">{{ tv('services.title') }}</h2>
      <div class="tabla-wrap">
        <table class="v-tabla">
          <thead>
            <tr>
              <th>{{ tv('memberships.colCode') }}</th>
              <th>{{ tv('services.colService') }}</th>
              <th class="num">{{ tv('services.colPrice') }}</th>
              <th class="num">{{ tv('memberships.colCommission', { pct: scheme.mensual }) }}</th>
              <th class="num">{{ tv('memberships.colRest') }}</th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="service in TARIFAS.servicios"
              :key="service.cod"
            >
              <td><CatalogPill :code="service.cod" /></td>
              <td>{{ service.nombre }}</td>
              <td class="num">{{ rango(service.min, service.max) }}</td>
              <td class="num">
                <b>{{ rango(service.min * pm, service.max * pm) }}</b>
              </td>
              <td class="num">{{ rango(service.min * (1 - pm), service.max * (1 - pm)) }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p class="suave chico">{{ tv('services.note') }}</p>
    </BaseCard>

    <BaseCard data-seccion="cierres">
      <div class="t-head">
        <h2 class="v-titulo">{{ editable ? tv('closings.titleTeam') : tv('closings.title') }}</h2>
        <span class="total"
          >{{ mxn(total) }}
          <StatusChip
            v-if="missing"
            variant="prox"
            >{{ tv('closings.missing', { n: missing }) }}</StatusChip
          ></span
        >
      </div>
      <div class="lista">
        <div
          v-for="lead in won"
          :key="lead.id"
          class="fila"
        >
          <div>
            <b>{{ lead.empresa }}</b>
            <small
              >{{ lead.items.join(' + ') }} ·
              <template v-if="lead.cobrado"
                >{{ tv('closings.collected', { monto: mxn(lead.cobrado) })
                }}<template v-if="hasMembership(lead)">
                  · {{ lead.pago === 'anual' ? tv('closings.annual') : tv('closings.monthly') }}
                </template></template
              ><template v-else>{{ tv('closings.noAmount') }}</template></small
            >
          </div>
          <span class="num">
            <StatusChip
              v-if="leadCommission(lead, scheme) == null"
              variant="prox"
              >{{ tv('closings.noCharge') }}</StatusChip
            >
            <template v-else>
              <b>{{ mxn(leadCommission(lead, scheme)!) }}</b>
              <small class="suave">
                {{ commissionPct(lead, scheme) }}%{{
                  hasMembership(lead) && lead.pago !== 'anual' ? ` ${tv('closings.perMonth')}` : ''
                }}</small
              >
            </template>
          </span>
        </div>
        <p
          v-if="!won.length"
          class="vacio"
        >
          {{ tv('closings.none') }}
        </p>
      </div>
      <p class="suave chico">{{ tv('closings.note') }}</p>
    </BaseCard>

    <div class="grid-2">
      <BaseCard>
        <h2 class="v-titulo">{{ tv('evaluation.title') }}</h2>
        <div class="v-cond">
          <div
            v-for="n in 4"
            :key="n"
          >
            <b>{{ tv(`evaluation.e${n}Title`) }}</b>
            <p>{{ tv(`evaluation.e${n}Body`) }}</p>
          </div>
        </div>
      </BaseCard>
      <BaseCard>
        <div class="t-head">
          <h2 class="v-titulo">{{ tv('pending.title') }}</h2>
          <StatusChip variant="pend">{{ tv('pending.chip') }}</StatusChip>
        </div>
        <ul class="pendientes">
          <li
            v-for="n in 5"
            :key="n"
          >
            {{ tv(`pending.p${n}`) }}
          </li>
        </ul>
      </BaseCard>
    </div>
  </div>
</template>

<style scoped>
.v-big {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 12px;
}
.v-big div {
  background: var(--ws-ink);
  color: var(--ws-paper);
  border-radius: 12px;
  padding: 18px;
  display: grid;
  gap: 6px;
}
.v-big b {
  font: 400 clamp(40px, 4.4vw, 60px) / 0.9 var(--font-logo);
  color: var(--ws-lima);
}
.v-big div:first-child b {
  color: var(--ws-paper);
}
.v-big span {
  font-size: 13.5px;
  opacity: 0.75;
}
.pct {
  display: inline-flex;
  gap: 8px;
  align-items: center;
}
.pct input {
  width: 96px;
}
tr.actual td {
  background: var(--ws-sheet);
}
.pasos {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 14px;
}
.pasos div {
  display: grid;
  gap: 4px;
  align-content: start;
}
.pasos p {
  font-size: 13.5px;
  color: var(--ws-gray);
  margin: 0;
}
.paso-n {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  background: var(--ws-ink);
  color: var(--ws-paper);
  display: grid;
  place-items: center;
  font: 700 13px var(--font-primary);
}
.reparto {
  display: flex;
  gap: 2px;
  height: 28px;
}
.reparto i {
  flex-basis: 0;
  min-width: 4px;
  border-radius: 4px;
}
.reparto-lista {
  list-style: none;
  padding: 0;
  margin: 0;
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(190px, 1fr));
  gap: 6px 18px;
  font-size: 13.5px;
}
.reparto-lista li {
  display: grid;
  grid-template-columns: auto 1fr auto;
  gap: 8px;
  align-items: center;
}
.muestra {
  width: 12px;
  height: 12px;
  border-radius: 3px;
  border: 1px solid var(--ws-hairline);
}
.reparto-lista b {
  font-variant-numeric: tabular-nums;
}
.texto {
  margin: 0;
  font-size: 14px;
}
.total {
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  display: inline-flex;
  gap: 8px;
  align-items: center;
}
.pendientes {
  margin: 0;
  padding-left: 20px;
  display: grid;
  gap: 8px;
  font-size: 14px;
}
</style>
