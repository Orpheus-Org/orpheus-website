<script
  setup
  lang="ts"
>
import { brandConfig } from '~/config/brand'
import type { ActivationCredentials } from '~/types/auth'

// @nuxtjs/supabase's redirectOptions.callback (nuxt.config.ts) — an invite
// email's link lands here. The Supabase client here is `@supabase/ssr`'s
// PKCE-only browser client (useSsrCookies, nuxt.config.ts), which never reads
// an implicit-flow `#access_token=` hash — so the invite email (see
// supabase/templates/invite.html) links here with `?token_hash=&type=invite`
// instead, and `verifyOtp` below is what actually exchanges it for a session.
definePageMeta({ layout: 'portal' })

const supabase = useSupabaseClient()
const route = useRoute()

const tintaBg = brandConfig.dark.background
const tintaBase = brandConfig.dark.base

const error = ref<string | null>(null)
const pending = ref(false)

onMounted(async () => {
  const tokenHash = route.query.token_hash
  const type = route.query.type
  if (typeof tokenHash !== 'string' || typeof type !== 'string') return
  if (type !== 'invite' && type !== 'recovery' && type !== 'email') return
  const { error: verifyError } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type })
  if (verifyError) error.value = verifyError.message
})

async function onActivar(payload: ActivationCredentials) {
  pending.value = true
  error.value = null
  const { error: authError } = await supabase.auth.updateUser({ password: payload.password })
  pending.value = false
  if (authError) {
    error.value = authError.message
    return
  }
  await navigateTo('/portal')
}
</script>

<template>
  <div class="acceso">
    <AccesoArte />
    <AccesoForm
      mode="activar"
      :error="error"
      :pending="pending"
      @activar="onActivar"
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
