<script setup lang="ts">
/**
 * What a client sees in place of its portal once the month of access after a
 * cancellation has run out (portal mock: the message on the access screen).
 * Getting back in is arranged with the team; nothing here reopens the account.
 */
import { brandConfig } from '~/config/brand'
import { longDay } from '~/utils/collections'

defineProps<{
  /** The day access closed, `YYYY-MM-DD`. */
  day: string
}>()
defineEmits<{ logout: [] }>()

const { t } = useLocale()
const tintaBase = brandConfig.dark.base
</script>

<template>
  <div class="vencido">
    <span class="label">{{ t('acceso.login.eyebrow') }}</span>
    <h2>{{ t('workspace.cuenta.expired.title') }}</h2>
    <p role="status">
      {{ t('workspace.cuenta.expired.body', { fecha: longDay(day) }) }}
      {{ t('workspace.cuenta.expired.resume', { correo: t('footer.correoValue') as string }) }}
      <NuxtLink to="/planes">{{ t('workspace.cuenta.expired.plans') }}</NuxtLink
      >.
    </p>
    <div>
      <button
        type="button"
        class="salir"
        @click="$emit('logout')"
      >
        {{ t('workspace.cuenta.expired.logout') }}
      </button>
    </div>
  </div>
</template>

<style scoped>
.vencido {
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
p {
  font-size: 15px;
  line-height: 1.5;
  color: color-mix(in srgb, v-bind('tintaBase') 82%, transparent);
  margin: 0;
}
a {
  color: inherit;
  font-weight: 600;
  text-underline-offset: 3px;
}
.salir {
  border: 1.5px solid v-bind('tintaBase');
  border-radius: 999px;
  height: 40px;
  padding: 0 20px;
  background: none;
  color: inherit;
  font: inherit;
  font-size: 14px;
  cursor: pointer;
}
</style>
