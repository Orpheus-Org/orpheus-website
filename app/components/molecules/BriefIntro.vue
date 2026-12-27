<script
  setup
  lang="ts"
>
import { BRIEF_STEP_ORDER } from '~/config/briefFields'
import { briefStepPath } from '~/utils/briefRoute'

const { t } = useLocale()

function empezar() {
  navigateTo(briefStepPath(BRIEF_STEP_ORDER[0]!))
}
</script>

<template>
  <div>
    <h1 class="b-h1">Client<span class="l2">Brief</span></h1>
    <p class="b-intro">{{ t('brief.intro') }}</p>
    <p class="b-ayuda">{{ t('brief.help') }}</p>
    <div class="b-acciones">
      <button
        type="button"
        class="b-btn prim"
        @click="empezar"
      >
        {{ t('brief.start') }} <span class="b-flecha">→</span>
      </button>
    </div>
  </div>
</template>

<style scoped>
.b-h1 {
  font-family: var(--font-logo);
  font-weight: 400;
  font-size: clamp(84px, 22vw, 150px);
  line-height: 0.9;
  text-transform: uppercase;
  letter-spacing: -0.01em;
  margin: 32px 0 0;
}
.b-h1 .l2 {
  display: block;
  padding-left: 0.95em;
}
.b-intro {
  font-size: 18px;
  max-width: 30em;
  margin: 28px 0 0;
}
.b-ayuda {
  color: color-mix(in srgb, var(--brief-fg) 65%, transparent);
  font-size: 14px;
  margin: 10px 0 0;
}
.b-acciones {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  margin-top: 36px;
  flex-wrap: wrap;
}
.b-btn {
  font-family: var(--font-primary);
  font-weight: 500;
  font-size: 16px;
  line-height: 1;
  border-radius: 999px;
  height: 48px;
  padding: 0 24px;
  display: inline-flex;
  align-items: center;
  gap: 12px;
  cursor: pointer;
  border: 1.5px solid var(--brief-fg);
  background: transparent;
  color: var(--brief-fg);
  text-decoration: none;
}
.b-btn.prim {
  background: var(--brief-fg);
  color: var(--brief-bg);
}
.b-flecha {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  display: inline-grid;
  place-items: center;
  font-size: 15px;
  margin-right: -14px;
}
.b-btn.prim .b-flecha {
  background: var(--brief-bg);
  color: var(--brief-fg);
}
</style>
