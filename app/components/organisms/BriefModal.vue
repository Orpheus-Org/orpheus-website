<script setup lang="ts">
/**
 * BriefModal - the Client Brief wizard's window over the page (`#brief` in the
 * mock). Teleported to body, scroll-locks `<html>` while open, traps Tab focus,
 * closes on Escape, and restores focus to whatever opened it.
 *
 * Simplification vs. the mock: one opacity transition for the whole modal
 * (Vue's <Transition>) instead of its separate backdrop-opacity / scroll-panel-
 * translateY timings — visually close enough not to be worth the extra
 * complexity of coordinating two nested transition timings through a Teleport.
 *
 * Colors are set as CSS custom properties via an explicit `:style` binding on
 * the root element (`briefVars` below), not this codebase's usual scoped-CSS
 * `v-bind()` — Vue's `useCssVars` (what `v-bind()` compiles to) doesn't reach
 * elements under a `<Teleport>`, so every descendant in this modal (including
 * BriefIntro/BriefStepForm/BriefSchedule/BriefThanks/BriefProgress and the
 * shared BaseInput/BaseTextarea/PillGroup atoms) reads `var(--brief-*)`
 * instead, relying on ordinary CSS inheritance from this root.
 */
import { brandConfig, serviceLines } from '~/config/brand'
import type { BriefStepId } from '~/types/brief'

const { t } = useLocale()
const store = useBriefStore()

const tintaBg = brandConfig.dark.background
const tintaBase = brandConfig.dark.base

const briefVars = {
  '--brief-bg': tintaBg,
  '--brief-fg': tintaBase,
  '--brief-accent': brandConfig.dark.accent,
  '--brief-ia': serviceLines.ia,
}

const modalRef = ref<HTMLElement | null>(null)
let lastFocused: HTMLElement | null = null

const seccion = computed(() => {
  const title = t('brief.title') as string
  if (store.screen === 'thanks') return `${title} · Listo`
  if (store.screen === 'schedule') return `${title} · Agenda`
  return title
})

function onKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape') {
    store.close()
    return
  }
  if (e.key !== 'Tab') return
  const root = modalRef.value
  if (!root) return
  const focusables = Array.from(
    root.querySelectorAll<HTMLElement>(
      'a[href], button, input, textarea, [tabindex]:not([tabindex="-1"])'
    )
  ).filter((el) => !el.hasAttribute('disabled'))
  if (focusables.length === 0) return
  const first = focusables[0]!
  const last = focusables[focusables.length - 1]!
  if (e.shiftKey && document.activeElement === first) {
    e.preventDefault()
    last.focus()
  } else if (!e.shiftKey && document.activeElement === last) {
    e.preventDefault()
    first.focus()
  }
}

watch(
  () => store.isOpen,
  (open) => {
    if (!import.meta.client) return
    if (open) {
      lastFocused = document.activeElement as HTMLElement | null
      document.documentElement.classList.add('brief-on')
      nextTick(() => {
        modalRef.value?.querySelector<HTMLElement>('a[href], button, input, textarea')?.focus()
      })
    } else {
      document.documentElement.classList.remove('brief-on')
      store.resetAll()
      lastFocused?.focus()
    }
  }
)

onUnmounted(() => {
  if (import.meta.client) document.documentElement.classList.remove('brief-on')
})
</script>

<template>
  <Teleport to="body">
    <Transition name="brief-fade">
      <div
        v-if="store.isOpen"
        ref="modalRef"
        class="brief"
        :style="briefVars"
        role="dialog"
        aria-modal="true"
        aria-label="Client Brief"
        @keydown="onKeydown"
      >
        <div class="brief-scroll">
          <div class="brief-wrap">
            <div class="brief-top">
              <span class="label">{{ brandConfig.name }}</span>
              <span class="b-suave">{{ seccion }}</span>
              <button
                type="button"
                class="brief-cerrar"
                aria-label="Cerrar"
                @click="store.close()"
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
              </button>
            </div>

            <BriefIntro v-if="store.screen === 'intro'" />
            <BriefStepForm
              v-else-if="store.isFormStep"
              :step="store.screen as BriefStepId"
            />
            <BriefSchedule v-else-if="store.screen === 'schedule'" />
            <BriefThanks v-else-if="store.screen === 'thanks'" />
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.brief {
  position: fixed;
  inset: 0;
  z-index: 200;
  background: var(--brief-bg);
}
.brief-fade-enter-active,
.brief-fade-leave-active {
  transition: opacity 0.25s ease;
}
.brief-fade-enter-from,
.brief-fade-leave-to {
  opacity: 0;
}
@media (prefers-reduced-motion: reduce) {
  .brief-fade-enter-active,
  .brief-fade-leave-active {
    transition: none;
  }
}
.brief-scroll {
  position: absolute;
  inset: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  color: var(--brief-fg);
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
  top: 0;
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
}
.brief-cerrar svg {
  width: 18px;
  height: 18px;
}
</style>
