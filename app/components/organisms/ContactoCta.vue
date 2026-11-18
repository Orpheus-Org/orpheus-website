<script setup lang="ts">
import { brandConfig } from '~/config/brand'

const { t } = useLocale()
const briefStore = useBriefStore()

const tinta = brandConfig.dark
const tintaBg = tinta.background
const tintaBase = tinta.base
</script>

<template>
  <section
    id="contacto"
    class="contacto"
    aria-labelledby="t-contacto"
  >
    <div class="wrap">
      <div class="cta-final">
        <h2
          id="t-contacto"
          class="label eyebrow"
        >
          {{ t('contacto.eyebrow') }}
        </h2>
        <SignalPill
          tag="a"
          href="#contacto"
          variant="salida"
          theme="dark"
          :arrow-direction="-45"
          :label="t('contacto.cta') as string"
          :magnetic="0.3"
          @click.prevent="briefStore.open()"
        />
        <p class="cta-nota">{{ t('contacto.nota') }}</p>
      </div>
    </div>
  </section>
</template>

<style scoped>
.contacto {
  background: v-bind('tintaBg');
  color: v-bind('tintaBase');
}
.wrap {
  padding-inline: clamp(16px, 4vw, 48px);
  padding-block: clamp(56px, 8vw, 110px) clamp(40px, 5vw, 64px);
}
.cta-final {
  display: grid;
  justify-items: start;
  gap: clamp(18px, 2.4vw, 28px);
  border-top: 1px solid v-bind('tintaBase');
  padding-top: clamp(40px, 6vw, 80px);
}
.eyebrow {
  font-family: var(--font-headers);
  font-weight: 700;
  font-size: 12px;
  letter-spacing: 0.2em;
  text-transform: uppercase;
  color: color-mix(in srgb, v-bind('tintaBase') 65%, transparent);
}
.cta-nota {
  font-size: clamp(17px, 1.5vw, 20px);
  color: color-mix(in srgb, v-bind('tintaBase') 65%, transparent);
}
</style>
