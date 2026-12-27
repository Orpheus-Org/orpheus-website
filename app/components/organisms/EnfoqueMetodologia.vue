<script
  setup
  lang="ts"
>
import { brandConfig } from '~/config/brand'

const { t } = useLocale()

const tinta = brandConfig.dark
// Flat (dot-free) copies for `v-bind()` in <style> — see the comment in AppHeader.vue.
const tintaBg = tinta.background
const tintaBase = tinta.base

const ruta = computed(
  () =>
    t('enfoque.ruta') as unknown as Array<{
      num: string
      title: string
      body: string
      dato: string
    }>
)
</script>

<template>
  <section
    id="enfoque"
    class="enfoque"
    aria-labelledby="t-enfoque"
  >
    <div class="wrap">
      <div class="sec-head">
        <SignalPill
          :label="t('enfoque.senal.label') as string"
          :nota="t('enfoque.senal.nota') as string"
          theme="dark"
        />
        <h2
          id="t-enfoque"
          class="headline"
        >
          {{ t('enfoque.headline') }}
        </h2>
      </div>

      <div class="modos">
        <div>
          <h3>
            {{ t('enfoque.modos.estrategico.titlePlain') }}
            <em>{{ t('enfoque.modos.estrategico.titleAccent') }}</em>
          </h3>
          <p>{{ t('enfoque.modos.estrategico.body') }}</p>
        </div>
        <div>
          <h3>{{ t('enfoque.modos.ejecucion.title') }}</h3>
          <p>{{ t('enfoque.modos.ejecucion.body') }}</p>
        </div>
      </div>

      <ol class="ruta">
        <li
          v-for="paso in ruta"
          :key="paso.num"
        >
          <span class="num">{{ paso.num }}</span>
          <h3>{{ paso.title }}</h3>
          <p>{{ paso.body }}</p>
          <span class="dato">{{ paso.dato }}</span>
        </li>
      </ol>

      <PullQuote
        :lead="t('enfoque.cita.lead') as string"
        :accent="t('enfoque.cita.accent') as string"
      />
    </div>
  </section>
</template>

<style scoped>
.enfoque {
  background: v-bind('tintaBg');
  color: v-bind('tintaBase');
}
.wrap {
  padding-inline: clamp(16px, 4vw, 48px);
  padding-block: clamp(72px, 10vw, 150px);
}
.sec-head {
  display: grid;
  gap: 18px;
  max-width: 1100px;
}
.headline {
  font-family: var(--font-logo);
  font-weight: 400;
  font-size: clamp(44px, 7vw, 96px);
  line-height: 0.92;
  text-transform: uppercase;
}
.modos {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: clamp(24px, 4vw, 64px);
  margin-top: clamp(40px, 6vw, 80px);
  border-top: 1px solid color-mix(in srgb, v-bind('tintaBase') 24%, transparent);
  padding-top: 28px;
}
.modos h3 {
  font-family: var(--font-headers);
  font-weight: 700;
  font-size: clamp(18px, 1.8vw, 24px);
  line-height: 1.15;
  text-transform: uppercase;
  letter-spacing: 0.02em;
  margin-bottom: 10px;
}
.modos h3 em {
  font-family: var(--font-quote);
  font-style: italic;
  font-weight: 400;
  font-size: 1.25em;
  line-height: 1;
  text-transform: none;
  letter-spacing: 0;
  color: var(--color-line-ia);
}
.modos p {
  color: color-mix(in srgb, v-bind('tintaBase') 84%, transparent);
  max-width: 52ch;
}
@media (max-width: 760px) {
  .modos {
    grid-template-columns: 1fr;
  }
}

.ruta {
  position: relative;
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 28px;
  margin-top: clamp(56px, 8vw, 110px);
  list-style: none;
  padding: 0;
}
.ruta::before {
  content: '';
  position: absolute;
  left: 0;
  right: 0;
  top: 14px;
  height: 12px;
  border-radius: 999px;
  background: var(--color-brand-accent);
}
.ruta li {
  position: relative;
  padding-top: 58px;
  display: grid;
  gap: 10px;
  align-content: start;
}
.ruta li::before {
  content: '';
  position: absolute;
  left: 0;
  top: 4px;
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background: v-bind('tintaBase');
  border: 6px solid v-bind('tintaBg');
}
.ruta .num {
  font-family: var(--font-logo);
  font-weight: 400;
  font-size: 56px;
  line-height: 0.9;
  color: v-bind('tintaBase');
}
.ruta h3 {
  font-family: var(--font-headers);
  font-weight: 700;
  font-size: 18px;
  line-height: 1.15;
  text-transform: uppercase;
  letter-spacing: 0.04em;
}
.ruta p {
  color: color-mix(in srgb, v-bind('tintaBase') 84%, transparent);
  font-size: 16px;
  line-height: 1.5;
}
.ruta .dato {
  font-family: var(--font-secondary);
  font-size: 13px;
  color: color-mix(in srgb, v-bind('tintaBase') 65%, transparent);
}
@media (max-width: 900px) {
  .ruta {
    grid-template-columns: 1fr;
    gap: 40px;
    padding-left: 52px;
  }
  .ruta::before {
    left: 10px;
    right: auto;
    top: 0;
    bottom: 0;
    width: 12px;
    height: auto;
  }
  .ruta li {
    padding-top: 0;
  }
  .ruta li::before {
    left: -52px;
    top: 0;
  }
}
</style>
