<script
  setup
  lang="ts"
>
/**
 * AccesoForm - the mock's `.acceso-form` right panel (renderAcceso), one
 * component for both screens via `mode`, mirroring the mock's own single
 * render function instead of two near-duplicate components (same precedent as
 * BriefStepForm.vue). Validation is ported from the mock
 * (app/utils/acceso.ts); the actual Supabase call is the page's job — this
 * emits a typed payload and shows whatever `error` the page hands back.
 *
 * Sets `--brief-fg` on its root so the reused BaseInput atom (which reads that
 * var for text/border color — see its own docblock) renders correctly on this
 * screen's dark background too, without needing a second input atom.
 */
import { brandConfig, serviceLines } from '~/config/brand'
import type { ActivationCredentials, LoginCredentials } from '~/types/auth'
import { isEmailValid, validarActivacion } from '~/utils/acceso'

const props = defineProps<{
  mode: 'login' | 'activar'
  error?: string | null
  pending?: boolean
}>()

const emit = defineEmits<{
  login: [payload: LoginCredentials]
  activar: [payload: ActivationCredentials]
}>()

const { t } = useLocale()

const tintaBase = brandConfig.dark.base
const tintaBg = brandConfig.dark.background
const lima = serviceLines.ia

const correo = ref('')
const password = ref('')
const password2 = ref('')
const localError = ref<string | null>(null)

const displayError = computed(() => localError.value || props.error)

function onSubmit() {
  localError.value = null
  if (props.mode === 'login') {
    if (!isEmailValid(correo.value)) {
      localError.value = t('acceso.errors.emailInvalid') as string
      return
    }
    emit('login', { correo: correo.value.trim(), password: password.value })
    return
  }
  const result = validarActivacion(password.value, password2.value)
  if (result?.kind === 'short') {
    localError.value = t('acceso.errors.passwordTooShort') as string
    return
  }
  if (result?.kind === 'mismatch') {
    localError.value = t('acceso.errors.passwordMismatch') as string
    return
  }
  emit('activar', { password: password.value, confirmPassword: password2.value })
}
</script>

<template>
  <div
    class="acceso-form"
    :style="{ '--brief-fg': tintaBase }"
  >
    <template v-if="mode === 'login'">
      <span
        class="label"
        :style="{ color: `color-mix(in srgb, ${tintaBase} 65%, transparent)` }"
      >
        {{ t('acceso.login.eyebrow') }}
      </span>
      <h2>{{ t('acceso.login.title') }}</h2>
      <form
        novalidate
        @submit.prevent="onSubmit"
      >
        <BaseInput
          v-model="correo"
          type="email"
          autocomplete="email"
          :label="t('acceso.login.correoLabel') as string"
          :placeholder="t('acceso.login.correoPlaceholder') as string"
        />
        <BaseInput
          v-model="password"
          type="password"
          autocomplete="current-password"
          :label="t('acceso.login.passwordLabel') as string"
        />
        <p
          class="err"
          role="alert"
        >
          {{ displayError }}
        </p>
        <div class="alt">
          <button
            type="submit"
            class="btn prim"
            :disabled="pending"
          >
            {{ t('acceso.login.submit') }}
          </button>
          <NuxtLink
            class="btn link"
            to="/portal/activar"
          >
            {{ t('acceso.login.invitationLink') }}
          </NuxtLink>
        </div>
      </form>
    </template>
    <template v-else>
      <span
        class="label"
        :style="{ color: lima }"
      >
        {{ t('acceso.activar.eyebrow') }}
      </span>
      <h2>{{ t('acceso.activar.title') }}</h2>
      <p class="nota">{{ t('acceso.activar.body') }}</p>
      <form
        novalidate
        @submit.prevent="onSubmit"
      >
        <BaseInput
          v-model="password"
          type="password"
          autocomplete="new-password"
          :label="t('acceso.activar.password1Label') as string"
          :placeholder="t('acceso.activar.password1Placeholder') as string"
        />
        <BaseInput
          v-model="password2"
          type="password"
          autocomplete="new-password"
          :label="t('acceso.activar.password2Label') as string"
        />
        <p
          class="err"
          role="alert"
        >
          {{ displayError }}
        </p>
        <div class="alt">
          <button
            type="submit"
            class="btn prim"
            :disabled="pending"
          >
            {{ t('acceso.activar.submit') }}
          </button>
          <NuxtLink
            class="btn link"
            to="/portal/login"
          >
            {{ t('acceso.activar.haveAccountLink') }}
          </NuxtLink>
        </div>
      </form>
    </template>
  </div>
</template>

<style scoped>
.acceso-form {
  padding: clamp(24px, 4vw, 56px);
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 22px;
  max-width: 520px;
  width: 100%;
  margin: 0 auto;
  color: v-bind('tintaBase');
}
.label {
  font-family: var(--font-headers);
  font-weight: 700;
  font-size: 11px;
  letter-spacing: 0.18em;
  text-transform: uppercase;
}
h2 {
  font-family: var(--font-primary);
  font-weight: 700;
  font-size: 26px;
  line-height: 1.1;
  letter-spacing: -0.03em;
  margin: 0;
}
.nota {
  font-size: 14px;
  color: color-mix(in srgb, v-bind('tintaBase') 70%, transparent);
  margin: 0;
}
form {
  display: grid;
  gap: 18px;
}
.err {
  color: color-mix(in srgb, var(--color-line-estrategia) 80%, white);
  font-size: 14px;
  min-height: 1.2em;
  margin: 0;
}
.alt {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}
.btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  border-radius: 999px;
  height: 42px;
  padding: 0 20px;
  font-family: var(--font-primary);
  font-weight: 500;
  font-size: 15px;
  line-height: 1;
  border: 1.5px solid currentColor;
  background: transparent;
  color: inherit;
  cursor: pointer;
  text-decoration: none;
  white-space: nowrap;
}
.btn.prim {
  background: v-bind('tintaBase');
  color: v-bind('tintaBg');
  border-color: v-bind('tintaBase');
}
.btn.prim:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}
.btn.link {
  border-color: transparent;
  padding: 0 4px;
}
</style>
