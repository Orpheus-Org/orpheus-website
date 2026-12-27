<script
  setup
  lang="ts"
>
/**
 * BriefShell - the Client Brief's page chrome: the full-bleed "tinta" (dark)
 * surface, the sticky top bar (brand name, section label, draft controls, exit)
 * and the centered column each `/brief/*` page renders its step into.
 *
 * Replaces the old BriefModal's teleported overlay now that the brief is a real
 * routed flow (one URL per step). Colors are exposed as `--brief-*` custom
 * properties on the root via an explicit `:style` binding, so the shared
 * BaseInput/BaseTextarea/PillGroup atoms and the Brief* step components inherit
 * them unchanged (they read `var(--brief-*)`), and `color-scheme: dark` keeps form
 * controls and scrollbars in the dark palette.
 */
import { brandConfig, serviceLines } from '~/config/brand'

const { t } = useLocale()
const route = useRoute()
const store = useBriefStore()

const briefVars = {
  '--brief-bg': brandConfig.dark.background,
  '--brief-fg': brandConfig.dark.base,
  '--brief-accent': brandConfig.dark.accent,
  '--brief-ia': serviceLines.ia,
}

const seccion = computed(() => {
  const title = t('brief.title') as string
  const seg = route.path.split('/')[2]
  if (seg === 'gracias') return `${title} · Listo`
  if (seg === 'agenda') return `${title} · Agenda`
  return title
})

// Restore a saved draft after mount (post-hydration, so no SSR markup mismatch).
onMounted(() => store.restoreDraft())

function descartar() {
  if (import.meta.client && !window.confirm(t('brief.discardConfirm') as string)) return
  store.discardDraft()
  navigateTo('/brief')
}
</script>

<template>
  <div
    class="brief"
    :style="briefVars"
  >
    <div class="brief-wrap">
      <div class="brief-top">
        <span class="label">{{ brandConfig.name }}</span>
        <span class="b-suave">{{ seccion }}</span>
        <button
          v-if="store.hasDraft"
          type="button"
          class="brief-discard"
          @click="descartar"
        >
          {{ t('brief.discard') }}
        </button>
        <NuxtLink
          to="/"
          class="brief-cerrar"
          :aria-label="t('brief.exit') as string"
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.6"
            stroke-linecap="round"
          >
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </NuxtLink>
      </div>

      <slot />
    </div>
  </div>
</template>

<style scoped>
.brief {
  min-height: 100dvh;
  background: var(--brief-bg);
  color: var(--brief-fg);
  color-scheme: dark;
  padding-top: env(safe-area-inset-top, 0px);
  padding-bottom: env(safe-area-inset-bottom, 0px);
  padding-left: max(16px, env(safe-area-inset-left, 0px));
  padding-right: max(16px, env(safe-area-inset-right, 0px));
}
.brief-wrap {
  max-width: 720px;
  margin: 0 auto;
  padding-bottom: 64px;
  font-size: 16px;
  line-height: 1.5;
}
.brief-top {
  position: sticky;
  top: env(safe-area-inset-top, 0px);
  z-index: 2;
  background: var(--brief-bg);
  display: flex;
  align-items: center;
  gap: 16px;
  padding-block: 24px 14px;
  border-bottom: 1px solid color-mix(in srgb, var(--brief-fg) 24%, transparent);
}
.brief-top .label {
  font-family: var(--font-headers);
  font-weight: 700;
  font-size: 12px;
  letter-spacing: 0.2em;
  text-transform: uppercase;
}
.b-suave {
  margin-left: auto;
  color: color-mix(in srgb, var(--brief-fg) 65%, transparent);
  font-size: 13px;
}
.brief-discard {
  flex: none;
  background: transparent;
  border: none;
  cursor: pointer;
  color: color-mix(in srgb, var(--brief-fg) 65%, transparent);
  font: 500 13px / 1 var(--font-primary);
  text-decoration: underline;
  text-underline-offset: 3px;
  padding: 6px 4px;
}
.brief-discard:hover {
  color: var(--brief-fg);
}
.brief-cerrar {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  border: 1.5px solid var(--brief-fg);
  background: transparent;
  color: var(--brief-fg);
  display: grid;
  place-items: center;
  cursor: pointer;
  padding: 0;
  flex: none;
  text-decoration: none;
}
.brief-cerrar svg {
  width: 18px;
  height: 18px;
}
</style>
