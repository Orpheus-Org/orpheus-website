<script
  setup
  lang="ts"
>
import { brandConfig } from '~/config/brand'
import type { LoginCredentials } from '~/types/auth'

definePageMeta({ layout: 'portal' })

const supabase = useSupabaseClient()
const { t } = useLocale()

const tintaBg = brandConfig.dark.background
const tintaBase = brandConfig.dark.base

const error = ref<string | null>(null)
const pending = ref(false)

async function onLogin(payload: LoginCredentials) {
  pending.value = true
  error.value = null
  const { error: authError } = await supabase.auth.signInWithPassword({
    email: payload.correo,
    password: payload.password,
  })
  pending.value = false
  if (authError) {
    error.value = t('acceso.login.invalidCredentials') as string
    return
  }
  await navigateTo('/portal')
}
</script>

<template>
  <div class="acceso">
    <AccesoArte />
    <AccesoForm
      mode="login"
      :error="error"
      :pending="pending"
      @login="onLogin"
    />
  </div>
</template>

<style scoped>
.acceso {
  min-height: 100vh;
  display: grid;
  grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr);
  background: v-bind('tintaBg');
  color: v-bind('tintaBase');
}
@media (max-width: 820px) {
  .acceso {
    grid-template-columns: 1fr;
  }
}
</style>
