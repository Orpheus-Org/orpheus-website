<script setup lang="ts">
/**
 * "Solicitudes de cambio" on the client's billing section (portal mock,
 * `tarjetasTyC`): what the client has asked to change, the answer to each, and
 * the form to ask — a change of scope, or the end of its membership, which is
 * only ever requested here and with its reason.
 *
 * `readOnly` is the team looking at a client's portal: the list, no form.
 */
import { longDay } from '~/utils/collections'

interface ChangeRequest {
  id: string
  type: 'change' | 'cancellation'
  title: string
  detail: string | null
  status: 'submitted' | 'approved' | 'rejected'
  response: string | null
  createdAt: string
}
interface Loaded {
  requests: ChangeRequest[]
  membership: boolean
  ended: boolean
}

const props = defineProps<{ clienteId: string; readOnly?: boolean }>()
const emit = defineEmits<{ sent: [] }>()

const { t } = useLocale()
const loaded = ref<Loaded | null>(null)
const loadError = ref('')

const type = ref<'change' | 'cancellation'>('change')
const title = ref('')
const detail = ref('')
const formError = ref('')
const notice = ref('')
const sending = ref(false)
const detailInput = ref<HTMLTextAreaElement | null>(null)

async function load() {
  try {
    loaded.value = (
      await $fetch<{ data: Loaded }>(`/api/change-requests?clienteId=${props.clienteId}`)
    ).data
  } catch {
    loadError.value = t('workspace.client.cambios.loadFailed') as string
  }
}
onMounted(load)

watch(type, (value) => {
  if (value === 'cancellation' && !title.value)
    title.value = t('workspace.client.cambios.cancelTitleDefault') as string
})

async function send() {
  formError.value = ''
  notice.value = ''
  const cleanTitle = title.value.trim()
  const cleanDetail = detail.value.trim()
  if (!cleanTitle) {
    formError.value = t('workspace.client.cambios.needTitle') as string
    return
  }
  if (type.value === 'cancellation' && cleanDetail.length < 10) {
    formError.value = t('workspace.client.cambios.needReason') as string
    detailInput.value?.focus()
    return
  }
  sending.value = true
  try {
    await $fetch('/api/change-requests', {
      method: 'POST',
      body: { type: type.value, title: cleanTitle, detail: cleanDetail || undefined },
    })
    type.value = 'change'
    title.value = ''
    detail.value = ''
    notice.value = t('workspace.client.cambios.sent') as string
    await load()
    emit('sent')
  } catch {
    formError.value = t('workspace.client.cambios.sendFailed') as string
  } finally {
    sending.value = false
  }
}

const VARIANT = { submitted: 'pend', approved: 'hecho', rejected: 'rojo' } as const
</script>

<template>
  <BaseCard id="cambios">
    <div class="t-head">
      <h2>{{ t('workspace.client.cambios.title') }}</h2>
      <span class="suave chico">Change Request</span>
    </div>
    <p class="suave">
      {{ t('workspace.client.cambios.intro') }}
      <template v-if="loaded?.membership">{{
        t('workspace.client.cambios.introMembership')
      }}</template>
    </p>
    <p
      v-if="loadError"
      class="error"
      role="alert"
    >
      {{ loadError }}
    </p>

    <ul
      v-if="loaded?.requests.length"
      class="lista"
    >
      <li
        v-for="request in loaded.requests"
        :key="request.id"
        class="fila"
      >
        <div>
          <b>{{ request.title }}</b>
          <small
            >{{ t(`workspace.client.cambios.type.${request.type}`) }} ·
            {{ longDay(request.createdAt)
            }}<template v-if="request.response"> · {{ request.response }}</template></small
          >
        </div>
        <StatusChip :variant="VARIANT[request.status]">{{
          t(`workspace.client.cambios.status.${request.status}`)
        }}</StatusChip>
      </li>
    </ul>

    <form
      v-if="loaded && !loaded.ended && !readOnly"
      class="form"
      novalidate
      @submit.prevent="send"
    >
      <label class="campo">
        <span>{{ t('workspace.client.cambios.typeLabel') }}</span>
        <select v-model="type">
          <option value="change">{{ t('workspace.client.cambios.type.change') }}</option>
          <option
            v-if="loaded.membership"
            value="cancellation"
          >
            {{ t('workspace.client.cambios.cancelOption') }}
          </option>
        </select>
      </label>
      <label class="campo">
        <span>{{ t('workspace.client.cambios.titleLabel') }}</span>
        <input
          v-model="title"
          maxlength="160"
          :placeholder="t('workspace.client.cambios.titlePlaceholder') as string"
        />
      </label>
      <label class="campo ancho">
        <span>{{
          t(
            type === 'cancellation'
              ? 'workspace.client.cambios.reasonLabel'
              : 'workspace.client.cambios.detailLabel'
          )
        }}</span>
        <textarea
          ref="detailInput"
          v-model="detail"
          rows="3"
          maxlength="2000"
        />
      </label>
      <p
        v-if="formError"
        class="error ancho"
        role="alert"
      >
        {{ formError }}
      </p>
      <div class="ancho">
        <button
          class="btn-chico btn-prim"
          type="submit"
          :disabled="sending"
        >
          {{ t('workspace.client.cambios.send') }}
        </button>
      </div>
    </form>
    <p
      v-if="notice"
      class="aviso"
      role="status"
    >
      {{ notice }}
    </p>
  </BaseCard>
</template>

<style scoped>
.t-head {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 12px;
  margin-bottom: 8px;
}
h2 {
  font: 800 18px var(--font-headers);
  margin: 0;
}
.suave {
  color: var(--ws-gray);
  font-size: 14px;
  margin: 0 0 10px;
}
.chico {
  font-size: 13px;
}
.lista {
  list-style: none;
  margin: 0 0 14px;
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
.form {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 12px;
}
.ancho {
  grid-column: 1 / -1;
}
.campo {
  display: grid;
  gap: 5px;
  font-size: 13px;
  font-weight: 600;
}
.campo input,
.campo select,
.campo textarea {
  border: 1.5px solid var(--ws-ink);
  border-radius: 10px;
  padding: 8px 10px;
  background: var(--ws-paper);
  color: var(--ws-ink);
  font: inherit;
  font-size: 14px;
  font-weight: 400;
}
.campo input,
.campo select {
  height: 38px;
}
.btn-chico {
  border: 1.5px solid var(--ws-ink);
  border-radius: 999px;
  height: 32px;
  padding: 0 14px;
  font: inherit;
  font-size: 13px;
  cursor: pointer;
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
.aviso {
  margin: 10px 0 0;
  font-size: 14px;
}
</style>
