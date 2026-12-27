// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2025-01-01',

  future: {
    compatibilityVersion: 4,
  },

  devtools: { enabled: true },

  modules: [
    '@nuxt/eslint',
    '@pinia/nuxt',
    '@nuxt/devtools',
    'nuxt-i18n-micro',
    '@nuxtjs/supabase',
    'unplugin-fonts/nuxt',
  ],

  // Spanish-only for now (all real site copy is Spanish per orpheus-mocks); schema +
  // composable are already locale-ready (see app/types/locale.ts, useLocale.ts) so
  // adding `en` later is just a new locales/en.json + one entry here, no code changes.
  // `no_prefix`: no reason for a /es/ URL prefix with a single locale — switch to
  // `prefix_except_default` when a second locale is actually added.
  i18n: {
    locales: [{ code: 'es', iso: 'es-MX' }],
    defaultLocale: 'es',
    strategy: 'no_prefix',
    translationDir: 'locales',
    meta: true,
  },

  // Auto-import components without directory prefix
  components: [{ path: '~/components', pathPrefix: false }],

  // Code-based routing - routes defined in app/router.options.ts
  // Pages scanning is enabled but routes are overridden programmatically

  css: ['~/assets/css/main.css'],

  postcss: {
    plugins: {
      '@tailwindcss/postcss': {},
      autoprefixer: {},
      ...(process.env.NODE_ENV === 'production' ? { cssnano: {} } : {}),
    },
  },

  // Brand fonts, self-hosted via @fontsource (bundled by Vite) instead of the
  // Google Fonts CDN — avoids a third-party request/connection on every page
  // load. Family `name`s are @fontsource package slugs, and each needs its
  // package installed (`@fontsource/<name>`, or `@fontsource-variable/<name>`
  // for `variable: true`); see app/config/brand.ts for the brand rationale
  // (Orpheus Studio manual de marca v26).
  //
  // This has to be the Nuxt module: it adds each family's stylesheet to `css`.
  // The bare Vite plugin only injects fonts into an index.html, which a Nuxt
  // app does not have, so with it no font was ever loaded.
  unfonts: {
    fontsource: {
      families: [
        { name: 'anton', weights: [400] }, // font-logo
        { name: 'syne', variable: true }, // font-headers (use font-extrabold for ExtraBold)
        { name: 'inter', variable: true }, // font-primary
        { name: 'ibm-plex-mono', weights: [400, 500] }, // font-secondary
        { name: 'instrument-serif', weights: [400], styles: ['normal', 'italic'] }, // quotes
        { name: 'permanent-marker', weights: [400] }, // hand annotations (bold)
        { name: 'caveat', variable: true }, // hand annotations (script)
      ],
    },
  },

  runtimeConfig: {
    databaseUrl: process.env.DATABASE_URL || '',
    public: {
      appName: process.env.NUXT_PUBLIC_APP_NAME || 'Orpheus Studio',
      // Client Brief wizard (app/stores/brief.ts): posts the brief straight from the
      // browser to Make's "Orpheus · Client Brief" webhook — twice, `brief_enviado`
      // and `cita_agendada` (see toSubmissionPayload). Both values are public by
      // nature (they ship to the browser), so they default to the live ones; set
      // the env var to an empty string to stop sending.
      briefWebhookUrl:
        process.env.NUXT_PUBLIC_BRIEF_WEBHOOK_URL ??
        'https://hook.us2.make.com/8qpxxt8q6x3bxkfuw16fbdzt973paeyr',
      briefAgendaUrl: process.env.NUXT_PUBLIC_BRIEF_AGENDA_URL || '',
      // Added as a guest on the client's Google Calendar event.
      briefCorreoOrpheus: process.env.NUXT_PUBLIC_BRIEF_CORREO_ORPHEUS ?? 'admin@orpheustudio.com',
      // /planes checkout (PlanCheckout.vue): payment gateway link and the Make webhook
      // that receives `plan.contratado` to send the portal invitation. Both
      // POR DEFINIR — empty disables online payment / skips the notification.
      planesPagoUrl: process.env.NUXT_PUBLIC_PLANES_PAGO_URL || '',
      planesWebhookUrl: process.env.NUXT_PUBLIC_PLANES_WEBHOOK_URL || '',
      // Stripe publishable key — safe to expose client-side by design. Empty
      // means the billing UI can't collect card details yet (see server/lib/stripe.ts).
      stripePublishableKey: process.env.STRIPE_PUBLISHABLE_KEY || '',
    },
  },

  nitro: {
    experimental: {
      asyncContext: true,
    },
  },

  // @nuxtjs/supabase: owns auth.users + session cookies (see server/database/schema.ts
  // for the public-schema side: profiles/clientes/team_members). `include`/`exclude`
  // scope the module's automatic redirect to just /portal — the public marketing
  // pages (index, about) stay untouched, so no separate route middleware is needed.
  // `types: false` — no generated database.types.ts yet; the module expects one by
  // default and this avoids a build error until `supabase gen types` is run.
  supabase: {
    // @supabase/ssr throws synchronously if url/key are falsy, and this
    // module's plugin runs with `enforce: "pre"` — before Pinia's own plugin
    // — so an unconfigured project crashes every single route, not just the
    // auth ones. Falling back to an inert placeholder host means the client
    // still constructs; any real auth call against it simply fails (network
    // error), caught by the calling page/composable like any other failed
    // request, instead of taking down the whole app at boot.
    url: process.env.SUPABASE_URL || 'https://placeholder.supabase.co',
    key: process.env.SUPABASE_KEY || 'placeholder-anon-key',
    types: false,
    redirectOptions: {
      login: '/portal/login',
      callback: '/portal/activar',
      include: ['/portal', '/portal/**', '/preview', '/preview/**'],
      exclude: ['/portal/login', '/portal/activar'],
    },
    cookieOptions: {
      sameSite: 'lax',
      // Secure cookies require HTTPS — only enforce it in production so local
      // http://localhost dev sessions aren't silently dropped.
      secure: process.env.NODE_ENV === 'production',
    },
  },

  typescript: {
    strict: true,
    // The vite-plugin-checker-based dev/build overlay this enables has a flaky
    // runtime bug copying TypeScript's lib .d.ts files into its own sandboxed
    // checker directory (unrelated to this project's code — reproduces on a
    // clean install). `yarn type-check` (nuxt typecheck) is the real gate and
    // runs clean; this overlay is DX-only, so it's off rather than chased.
    typeCheck: false,
  },

  eslint: {
    config: {
      standalone: false,
    },
  },
})
