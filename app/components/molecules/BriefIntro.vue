<script setup lang="ts">
import { brandConfig } from '~/config/brand'

const { t } = useLocale()
const store = useBriefStore()

const tintaBg = brandConfig.dark.background
const tintaBase = brandConfig.dark.base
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
        @click="store.start()"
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
  color: color-mix(in srgb, v-bind('tintaBase') 65%, transparent);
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
  border: 1.5px solid v-bind('tintaBase');
  background: transparent;
  color: v-bind('tintaBase');
  text-decoration: none;
}
.b-btn.prim {
  background: v-bind('tintaBase');
  color: v-bind('tintaBg');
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
  background: v-bind('tintaBg');
  color: v-bind('tintaBase');
}
</style>
