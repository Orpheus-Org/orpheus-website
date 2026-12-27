<script
  setup
  lang="ts"
>
/**
 * AccesoArte - the login/activation screen's left panel (mock's `.acceso-arte`):
 * fixed decorative line-map SVG + headline + tagline. Purely presentational, same
 * on both the login and activation screens, so it takes no props.
 */
import { brandConfig } from '~/config/brand'

const { t } = useLocale()

// Always the tinta composition, independent of the site's light/dark toggle —
// same reasoning as AppFooter.vue's `.pie` (a fixed design choice, like the mock).
const tinta = brandConfig.dark
const tintaBg = tinta.background
const tintaBase = tinta.base
</script>

<template>
  <div class="acceso-arte">
    <svg
      class="mapa"
      viewBox="0 0 600 600"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <g
        fill="none"
        stroke-width="14"
        stroke-linecap="round"
        stroke-linejoin="round"
      >
        <path
          d="M-20 470 H220 L330 360 H620"
          stroke="#e63323"
        />
        <path
          d="M-20 494 H236 L346 384 H620"
          stroke="#d8eb47"
        />
        <path
          d="M460 -20 V180 L380 260 V620"
          stroke="#0e5838"
        />
        <path
          d="M-20 140 H140 L240 240 V620"
          stroke="#69e7f2"
          opacity=".85"
        />
        <path
          d="M620 520 H520 L470 470"
          stroke="#f2711c"
        />
      </g>
      <g
        fill="#fff"
        stroke="#111"
        stroke-width="4"
      >
        <circle
          cx="330"
          cy="360"
          r="11"
        />
        <circle
          cx="380"
          cy="372"
          r="11"
        />
        <circle
          cx="240"
          cy="240"
          r="11"
        />
        <circle
          cx="460"
          cy="180"
          r="11"
        />
        <circle
          cx="140"
          cy="140"
          r="11"
        />
      </g>
    </svg>
    <div class="acceso-contenido">
      <h1>
        {{ t('acceso.arte.headlineLine1') }}<br />
        {{ t('acceso.arte.headlineLine2') }}
      </h1>
      <p>{{ t('acceso.arte.body') }}</p>
    </div>
  </div>
</template>

<style scoped>
.acceso-arte {
  position: relative;
  overflow: hidden;
  padding: clamp(24px, 4vw, 56px);
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  gap: 32px;
  min-height: 300px;
  background: v-bind('tintaBg');
  color: v-bind('tintaBase');
}
.mapa {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  opacity: 0.5;
}
.acceso-contenido {
  position: relative;
  display: grid;
  gap: 18px;
}
h1 {
  font-family: var(--font-logo);
  font-weight: 400;
  font-size: clamp(40px, 6vw, 90px);
  line-height: 0.95;
  text-transform: uppercase;
  margin: 0;
}
p {
  margin: 0;
  max-width: 36ch;
  color: color-mix(in srgb, v-bind('tintaBase') 80%, transparent);
  font-size: 16px;
}
</style>
