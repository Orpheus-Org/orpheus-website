<script setup lang="ts">
import { brandConfig } from '~/config/brand'
import type { ActivationCredentials } from '~/types/auth'

// @nuxtjs/supabase's redirectOptions.callback (nuxt.config.ts) — an invite
// email's link lands here, the module exchanges the token for a session before
// this page renders, and submitting just sets a password on that session.
definePageMeta({ layout: 'portal' })

const supabase = useSupabaseClient()

const tintaBg = brandConfig.dark.background
const tintaBase = brandConfig.dark.base

const error = ref<string | null>(null)
const pending = ref(false)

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
