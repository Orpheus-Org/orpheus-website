<script setup lang="ts">
/**
 * The notice at the top of every section of a client's portal when its account
 * needs attention (portal mock, `avisoCliente`): an overdue payment, activities
 * suspended for it, or a service that has ended. Renders nothing otherwise.
 */
import { accountNotice } from '~/config/brand'
import { type AccountStanding, longDay } from '~/utils/collections'

const props = defineProps<{ standing: AccountStanding | null }>()
defineEmits<{ pagos: [] }>()

const { t } = useLocale()

const kind = computed(() => {
  const s = props.standing
  if (!s) return null
  if (s.canceled) return 'cancelado'
  if (s.suspendedSince) return 'suspendido'
  return s.overdue ? 'vencido' : null
})
const invoiceLabel = computed(() => {
  const invoice = props.standing?.overdue
  if (!invoice) return ''
  return invoice.folio ? `${invoice.concept} (${invoice.folio})` : invoice.concept
})
const surface = {
  '--aviso-surface': accountNotice.warnSurface,
  '--aviso-border': accountNotice.warnBorder,
}
</script>

<template>
  <div
    v-if="kind && standing"
    class="aviso-cuenta"
    :class="{ rojo: kind !== 'vencido' }"
    :style="surface"
    role="status"
  >
    <template v-if="kind === 'cancelado' && standing.canceled">
      <b>{{ t('workspace.cuenta.canceledTitle', { fecha: longDay(standing.canceled.at) }) }}</b>
      ({{ standing.canceled.reason }}).
      {{ t('workspace.cuenta.accessUntil') }}
      <b>{{ longDay(standing.canceled.accessUntil) }}</b
      >.
      {{
        t(
          standing.canceled.offboarded
            ? 'workspace.cuenta.offboardingDelivered'
            : 'workspace.cuenta.offboardingPending'
        )
      }}
      {{ t('workspace.cuenta.resume') }}
    </template>
    <template v-else-if="kind === 'suspendido'">
      <b>{{ t('workspace.cuenta.suspendedTitle', { fecha: longDay(standing.suspendedSince) }) }}</b
      ><template v-if="standing.overdue"
        >: {{ invoiceLabel }},
        {{
          t('workspace.cuenta.overdueSince', { fecha: longDay(standing.overdue.dueDate) })
        }}</template
      >. {{ t('workspace.cuenta.suspendedBody') }}
      <template v-if="standing.stage !== 'ok'">{{
        t('workspace.cuenta.cancelOn', { fecha: longDay(standing.cancelOn) })
      }}</template>
      {{ t('workspace.cuenta.balanceStays') }}
      <button
        type="button"
        class="liga"
        @click="$emit('pagos')"
      >
        {{ t('workspace.cuenta.seePayments') }}
      </button>
    </template>
    <template v-else-if="standing.overdue">
      <b>{{ t('workspace.cuenta.overdueTitle') }}</b>
      {{ invoiceLabel }},
      {{ t('workspace.cuenta.dueOn', { fecha: longDay(standing.overdue.dueDate) }) }}.
      <button
        type="button"
        class="liga"
        @click="$emit('pagos')"
      >
        {{ t('workspace.cuenta.seePayments') }}
      </button>
    </template>
  </div>
</template>

<style scoped>
.aviso-cuenta {
  background: var(--aviso-surface);
  border: 1px solid var(--aviso-border);
  border-radius: 12px;
  padding: 12px 16px;
  font-size: 14.5px;
  line-height: 1.45;
  max-width: 920px;
}
.aviso-cuenta.rojo {
  background: color-mix(in srgb, var(--ws-rojo) 11%, var(--ws-paper));
  border-color: var(--ws-rojo);
}
.liga {
  border: 0;
  background: none;
  padding: 0;
  font: inherit;
  font-weight: 600;
  color: inherit;
  text-decoration: underline;
  text-underline-offset: 3px;
  cursor: pointer;
}
</style>
