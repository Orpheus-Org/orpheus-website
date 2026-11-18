<script setup lang="ts">
/**
 * ProjectCard - the mock's `.proy` card (cat-ia / cat-desarrollo project grids).
 * `tray` variant (Experiencia y trayectoria) drops the screenshot window entirely.
 */
defineProps<{
  anchorId: string
  tagString?: string
  indexCode?: string
  lead?: string
  leadPending?: string
  stack?: string
  stackPending?: string
  resultado?: string
  resultadoPending?: string
  name: string
  kindLabel: string
  kindPill?: boolean
  wide?: boolean
  tray?: boolean
  accentColor: string
  accentTextColor: string
}>()
</script>

<template>
  <article
    :id="anchorId"
    class="proy"
    :class="[wide ? 'proy--g' : '', tray ? 'proy--tray' : '']"
  >
    <div
      v-if="!tray"
      class="sc-win"
      :style="{ '--cc': accentColor, '--ct': accentTextColor }"
    >
      <div class="sc-bar">
        <span>{{ tagString }}</span>
        <span>{{ indexCode }}</span>
      </div>
      <div class="sc-screen">
        <TbdChip :label="`POR DEFINIR: captura de ${name}`" />
      </div>
    </div>
    <div class="proy-body">
      <div
        class="proy-head"
        :style="{ '--cc': accentColor }"
      >
        <h4>{{ name }}</h4>
        <span :class="kindPill ? 'proy-label' : 'label'">{{ kindLabel }}</span>
      </div>
      <p class="proy-lead">
        <template v-if="leadPending"><TbdChip :label="leadPending" /></template>
        <template v-else>{{ lead }}</template>
      </p>
      <dl>
        <div>
          <dt>Stack</dt>
          <dd>
            <template v-if="stack">{{ stack }} · </template>
            <TbdChip
              v-if="stackPending"
              :label="stackPending"
            />
          </dd>
        </div>
        <div>
          <dt>Resultado</dt>
          <dd>
            <TbdChip
              v-if="resultadoPending"
              :label="resultadoPending"
            />
            <template v-else>{{ resultado }}</template>
          </dd>
        </div>
      </dl>
    </div>
  </article>
</template>

<style scoped>
.proy {
  grid-column: span 2;
  display: grid;
  grid-template-rows: auto 1fr;
  background: color-mix(in srgb, var(--color-brand-background) 88%, var(--color-brand-base) 12%);
  min-width: 0;
}
.proy--g {
  grid-column: span 3;
}
.proy--tray {
  background: transparent;
  border: 1.5px dashed color-mix(in srgb, var(--color-brand-base) 40%, transparent);
}
.proy--tray .proy-head {
  border-top-style: dashed;
}
.sc-win {
  border: 0;
  border-bottom: 1px solid color-mix(in srgb, var(--color-brand-base) 40%, transparent);
}
.sc-bar {
  display: flex;
  justify-content: space-between;
  padding: 6px 10px;
  border-bottom: 1px solid color-mix(in srgb, var(--color-brand-base) 40%, transparent);
  font-family: var(--font-headers);
  font-weight: 700;
  font-size: 10px;
  letter-spacing: 0.2em;
  text-transform: uppercase;
  background: var(--cc);
  color: var(--ct);
}
.sc-screen {
  aspect-ratio: 16 / 7;
  display: grid;
  place-items: center;
  padding: 12px;
  text-align: center;
  background-image:
    linear-gradient(
      color-mix(in srgb, var(--color-brand-base) 24%, transparent) 1px,
      transparent 1px
    ),
    linear-gradient(
      90deg,
      color-mix(in srgb, var(--color-brand-base) 24%, transparent) 1px,
      transparent 1px
    );
  background-size: 32px 32px;
}
.proy-body {
  padding: clamp(18px, 2vw, 26px);
  display: grid;
  gap: 14px;
  align-content: start;
}
.proy-body > * {
  margin: 0;
}
.proy-head {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 12px;
  flex-wrap: wrap;
  border-top: 6px solid var(--cc);
  padding-top: 12px;
}
.proy h4 {
  font-family: var(--font-logo);
  font-weight: 400;
  font-size: clamp(26px, 2.4vw, 36px);
  line-height: 0.95;
  text-transform: uppercase;
}
.proy-head .label {
  font-family: var(--font-headers);
  font-weight: 700;
  font-size: 12px;
  letter-spacing: 0.2em;
  text-transform: uppercase;
  opacity: 0.65;
}
.proy-label {
  font-family: var(--font-headers);
  font-weight: 700;
  font-size: 10px;
  line-height: 1;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  border: 1.5px solid currentColor;
  border-radius: 999px;
  padding: 6px 10px;
}
.proy dl {
  margin: 0;
  border-top: 1px solid color-mix(in srgb, var(--color-brand-base) 24%, transparent);
}
.proy dl div {
  display: grid;
  grid-template-columns: 96px minmax(0, 1fr);
  gap: 14px;
  padding: 10px 0;
  border-bottom: 1px solid color-mix(in srgb, var(--color-brand-base) 24%, transparent);
}
.proy dt {
  font-family: var(--font-headers);
  font-weight: 700;
  font-size: 11px;
  line-height: 1.6;
  letter-spacing: 0.2em;
  text-transform: uppercase;
}
.proy dd {
  margin: 0;
  font-size: 15px;
  line-height: 1.45;
}
@media (max-width: 760px) {
  .proy,
  .proy--g {
    grid-column: 1 / -1;
  }
}
</style>
