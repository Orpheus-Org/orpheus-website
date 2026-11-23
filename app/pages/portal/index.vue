<script setup lang="ts">
// Stub landing page for an authenticated session — the real workspace (desktop,
// tareas, documentos, etc. from the mock) is a later increment; this just proves
// the login -> protected route -> logout loop works end to end.
definePageMeta({ layout: 'portal' })

const supabase = useSupabaseClient()
const user = useSupabaseUser()

async function onLogout() {
  await supabase.auth.signOut()
  await navigateTo('/portal/login')
}
</script>

<template>
  <div class="stub">
    <p class="bienvenida">Bienvenida/o, {{ user?.email }}.</p>
    <p class="suave">El resto del portal está en construcción.</p>
    <button
      type="button"
      class="salir"
      @click="onLogout"
    >
      cerrar sesión
    </button>
  </div>
</template>

<style scoped>
.stub {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 16px;
  background: var(--color-brand-background);
  color: var(--color-brand-base);
  font-family: var(--font-primary);
  text-align: center;
  padding: 24px;
}
.bienvenida {
  font-family: var(--font-headers);
  font-weight: 700;
  font-size: 22px;
  margin: 0;
}
.suave {
  color: color-mix(in srgb, var(--color-brand-base) 65%, transparent);
  margin: 0;
}
.salir {
  margin-top: 12px;
  border: 1.5px solid var(--color-brand-base);
  border-radius: 999px;
  height: 42px;
  padding: 0 20px;
  background: transparent;
  color: inherit;
  font: inherit;
  cursor: pointer;
}
</style>
