<script
  setup
  lang="ts"
>
/**
 * AppFooter - the mock's `.pie` closing footer: contact details (correo, WhatsApp,
 * base), the two brand taglines, copyright + planes/portal links, "volver arriba".
 * Previously a leftover generic template stub ("© Nuxt Site...") not even wired into
 * index.vue — this is a full rebuild, not an edit.
 *
 * The mock's own CSS has two conflicting `.pie` rules (one `display:grid`, a later
 * one `display:flex`) left over from an earlier revision; the markup (a `.datos`
 * table stacked above the closing tagline row) only reads sensibly under the grid
 * interpretation, so that's what's ported here.
 */
import { brandConfig } from '~/config/brand'

const { t } = useLocale()

const year = new Date().getFullYear()

const tinta = brandConfig.dark
const tintaBg = tinta.background
const tintaBase = tinta.base

interface DatoRow {
  label: string
  value: string
  href?: string
}

const datos = computed<DatoRow[]>(() => {
  const correo = t('footer.correoValue') as string
  const whatsapp = t('footer.whatsappValue') as string
  return [
    { label: t('footer.correoLabel') as string, value: correo, href: `mailto:${correo}` },
    {
      label: t('footer.whatsappLabel') as string,
      value: whatsapp,
      // wa.me wants the full international number: México (52) + 10 digits.
      href: `https://wa.me/52${whatsapp.replace(/\D/g, '')}`,
    },
    { label: t('footer.baseLabel') as string, value: t('footer.baseValue') as string },
  ]
})
</script>

<template>
  <footer class="pie">
    <dl class="datos">
      <div
        v-for="row in datos"
        :key="row.label"
      >
        <dt>{{ row.label }}</dt>
        <dd>
          <a
            v-if="row.href"
            :href="row.href"
            :target="row.href.startsWith('http') ? '_blank' : undefined"
            :rel="row.href.startsWith('http') ? 'noopener' : undefined"
            >{{
              row.value
            }}</a
          >
          <template v-else>{{ row.value }}</template>
        </dd>
      </div>
    </dl>

    <div class="pie-cierre">
      <div class="pie-firma">
        <!-- Both lines are fixed brand art direction (manual: "siempre en inglés, con
             la redacción exacta") — not translatable, hence not read from t(). The
             two sentences are brandConfig.tagline[1]/[0] respectively. -->
        <p class="stmt">Build today, to inspire tomorrow.</p>
        <p class="slog">Rooted in creativity, <b>driven by innovation.</b></p>
        <p class="caption">
          © {{ year }} {{ brandConfig.name }} ·
          <NuxtLink to="/planes">{{ t('footer.planesLink') }}</NuxtLink> ·
          <a href="/portal">{{ t('nav.accesoClientes') }}</a>
        </p>
      </div>
      <SignalPill
        tag="a"
        href="#portada"
        variant="link"
        theme="dark"
        arrow-direction="up"
        :label="t('footer.volverArriba') as string"
        :magnetic="0.3"
      />
    </div>
  </footer>
</template>

<style scoped>
.pie {
  background: v-bind('tintaBg');
  color: v-bind('tintaBase');
  display: grid;
  gap: clamp(40px, 5vw, 64px);
  padding: 0 clamp(16px, 4vw, 48px) clamp(56px, 8vw, 110px);
}
.datos {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 0;
  border-top: 1px solid color-mix(in srgb, v-bind('tintaBase') 24%, transparent);
  border-bottom: 1px solid color-mix(in srgb, v-bind('tintaBase') 24%, transparent);
  margin: 0;
}
.datos div {
  display: grid;
  grid-template-columns: 1fr;
  gap: 6px;
  padding: 16px 16px 16px 0;
  align-items: center;
}
.datos dt {
  font-family: var(--font-headers);
  font-weight: 700;
  font-size: 11px;
  line-height: 1.4;
  letter-spacing: 0.2em;
  text-transform: uppercase;
  color: color-mix(in srgb, v-bind('tintaBase') 65%, transparent);
  margin: 0;
}
.datos dd {
  margin: 0;
  font-size: 17px;
}
.datos dd a {
  color: inherit;
  text-underline-offset: 4px;
}
@media (max-width: 760px) {
  .datos {
    grid-template-columns: 1fr 1fr;
  }
}
@media (max-width: 420px) {
  .datos {
    grid-template-columns: 1fr;
  }
}
.pie-cierre {
  display: flex;
  justify-content: space-between;
  align-items: end;
  gap: 24px;
  flex-wrap: wrap;
}
.pie-firma {
  display: grid;
  gap: 10px;
}
.stmt {
  font-family: var(--font-primary);
  font-weight: 600;
  font-size: clamp(24px, 3vw, 40px);
  line-height: 1.05;
  letter-spacing: -0.02em;
}
.slog {
  font-family: var(--font-primary);
  font-weight: 400;
  font-size: clamp(18px, 1.8vw, 24px);
  line-height: 1.1;
  letter-spacing: -0.03em;
}
.slog b {
  font-weight: 400;
  color: var(--color-line-ia);
}
.caption {
  font-family: var(--font-primary);
  font-weight: 400;
  font-size: 13px;
  line-height: 1.35;
  letter-spacing: 0.01em;
  color: color-mix(in srgb, v-bind('tintaBase') 65%, transparent);
}
.caption a {
  color: inherit;
  text-decoration: underline;
}
</style>
