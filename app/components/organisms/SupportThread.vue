<script setup lang="ts">
/**
 * "Soporte" — the one thread between a client and the team (portal mock,
 * `VISTAS.soporte`). `side` is who is looking: a client writes messages that
 * say what they are (a question, a change, an agreement); a team member who
 * may answer writes plain replies; `null` reads only.
 */
import { SUPPORT_KINDS, type SupportKind, type SupportMessage } from '~/config/clientModules'

const props = defineProps<{ clienteId: string; side: 'cliente' | 'equipo' | null }>()
const emit = defineEmits<{ sent: [] }>()

const { t } = useLocale()
const ts = (key: string, params?: Record<string, string | number>) =>
  t(`workspace.client.soporte.${key}`, params) as string

const messages = ref<SupportMessage[] | null>(null)
const loadError = ref('')
const sendError = ref('')
const sending = ref(false)
const text = ref('')
const kind = ref<SupportKind>('duda')
const thread = ref<HTMLElement | null>(null)

async function load() {
  try {
    messages.value = (
      await $fetch<{ data: SupportMessage[] }>(`/api/support?clienteId=${props.clienteId}`)
    ).data
    loadError.value = ''
    // The newest message is at the bottom: start there, as a chat does.
    await nextTick()
    if (thread.value) thread.value.scrollTop = thread.value.scrollHeight
  } catch {
    loadError.value = ts('loadFailed')
  }
}
onMounted(load)

async function send() {
  const body = text.value.trim()
  if (!body || sending.value || !props.side) return
  sending.value = true
  sendError.value = ''
  try {
    await $fetch('/api/support', {
      method: 'POST',
      body:
        props.side === 'cliente'
          ? { body, kind: kind.value }
          : { clienteId: props.clienteId, body },
    })
    text.value = ''
    await load()
    emit('sent')
  } catch {
    sendError.value = ts('sendFailed')
  } finally {
    sending.value = false
  }
}

const stamp = new Intl.DateTimeFormat('es-MX', {
  day: 'numeric',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
})
function header(message: SupportMessage) {
  return [
    message.authorName,
    message.kind && ts(`kind.${message.kind}`),
    stamp.format(new Date(message.createdAt)),
  ]
    .filter(Boolean)
    .join(' · ')
}
/** The viewer's own side sits on the right; a read-only viewer sees the client there. */
const mine = (message: SupportMessage) => message.author === (props.side ?? 'cliente')
</script>

<template>
  <BaseCard class="soporte">
    <p
      v-if="loadError"
      class="error"
      role="alert"
    >
      {{ loadError }}
    </p>
    <p
      v-else-if="!messages"
      class="suave"
    >
      {{ t('workspace.common.loading') }}
    </p>
    <template v-else>
      <div
        ref="thread"
        class="hilo"
        tabindex="0"
        :aria-label="ts('threadLabel')"
      >
        <p
          v-if="!messages.length"
          class="suave"
        >
          {{ ts('empty') }}
        </p>
        <div
          v-for="message in messages"
          :key="message.id"
          class="msg"
          :class="mine(message) ? 'yo' : 'ella'"
        >
          <small>{{ header(message) }}</small>
          <span class="cuerpo">{{ message.body }}</span>
        </div>
      </div>

      <template v-if="side">
        <div
          v-if="side === 'cliente'"
          class="tipos"
          role="group"
          :aria-label="ts('kindLabel')"
        >
          <button
            v-for="option in SUPPORT_KINDS"
            :key="option"
            type="button"
            :aria-pressed="kind === option"
            @click="kind = option"
          >
            {{ ts(`kind.${option}`) }}
          </button>
        </div>
        <form
          class="componer"
          @submit.prevent="send"
        >
          <label class="campo">
            <span class="sr">{{ ts('messageLabel') }}</span>
            <textarea
              v-model="text"
              maxlength="4000"
              :placeholder="ts(side === 'cliente' ? 'placeholder' : 'replyPlaceholder')"
            />
          </label>
          <button
            class="btn-prim"
            type="submit"
            :disabled="sending || !text.trim()"
          >
            {{ ts('send') }}
          </button>
        </form>
        <p
          v-if="sendError"
          class="error"
          role="alert"
        >
          {{ sendError }}
        </p>
      </template>
      <p class="suave chico">{{ ts(side === 'cliente' ? 'hours' : 'teamNote') }}</p>
    </template>
  </BaseCard>
</template>

<style scoped>
.soporte {
  display: grid;
  gap: 14px;
  max-width: 760px;
}
.hilo {
  display: grid;
  gap: 12px;
  max-height: 420px;
  overflow-y: auto;
  padding-right: 4px;
}
.msg {
  max-width: 78%;
  padding: 10px 14px;
  border-radius: 14px;
  font-size: 14.5px;
  display: grid;
  gap: 4px;
}
/* A message keeps the line breaks its author typed. */
.cuerpo {
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}
.msg small {
  font-size: 11.5px;
  color: var(--ws-gray);
}
.msg.ella {
  background: var(--ws-sheet);
  justify-self: start;
  border-bottom-left-radius: 4px;
}
.msg.yo {
  background: var(--ws-ink);
  color: var(--ws-paper);
  justify-self: end;
  border-bottom-right-radius: 4px;
}
.msg.yo small {
  color: color-mix(in srgb, var(--ws-paper) 65%, transparent);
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
.componer {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 10px;
  align-items: end;
}
.campo textarea {
  width: 100%;
  min-height: 52px;
  border: 1.5px solid var(--ws-ink);
  border-radius: 10px;
  padding: 10px 12px;
  background: var(--ws-paper);
  color: var(--ws-ink);
  font: inherit;
  font-size: 14.5px;
  resize: vertical;
}
.btn-prim {
  border: 1.5px solid var(--ws-ink);
  border-radius: 999px;
  height: 42px;
  padding: 0 20px;
  background: var(--ws-ink);
  color: var(--ws-paper);
  font: inherit;
  font-size: 14px;
  cursor: pointer;
}
.btn-prim:disabled {
  opacity: 0.45;
  cursor: default;
}
.suave {
  color: var(--ws-gray);
  font-size: 14px;
  margin: 0;
}
.chico {
  font-size: 13px;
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
