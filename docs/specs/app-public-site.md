# App · Public site (landing, /about, /planes, Client Brief)

> Source: `app/pages/{index,about,planes}.vue`, `app/pages/brief/*.vue`, `app/layouts/default.vue`,
> `app/error.vue`, `app/components/organisms/{AppHeader,AppFooter,HeroPortada,IsotypeTransition,EnfoqueMetodologia,CasosEstudio,EquipoCapacidades,ServiciosContacto,PlanesSection,ContactoCta,PlanCheckout,BriefShell}.vue`,
> `app/components/molecules/{SignalPill,CaseStudyCard,ProjectCard,ProduccionShowcase,DisciplinaList,PersonaCard,PullQuote,TerminosTexto,PillGroup,BriefIntro,BriefProgress,BriefStepForm,BriefSchedule,BriefThanks}.vue`,
> `app/components/atoms/{BaseInput,BaseTextarea,TbdChip,LineTag}.vue`, `app/stores/brief.ts`,
> `app/utils/{clientBrief,briefRoute}.ts`, `app/composables/{useDraftPersistence,useHeroDeck,useIsotypeTransition,useServiceTabs,useScrollSnapCarousel,useMagnetic}.ts`,
> `app/config/{portfolio,tarifas,terminos,briefFields}.ts`, `app/types/brief.ts`, `nuxt.config.ts`,
> `locales/es.json` · app commit `c81228f` (branch `e2e/site-map-and-flows`, working tree)

Notation used in this file

- **Copy** is given as `i18n.key` → "resolved Spanish value" (from `locales/es.json`), or marked
  _literal_ when it is hard-coded in the component. `locales/pages/*/es.json` are 0-byte files
  (git-ignored, `.gitignore:49`); all copy comes from `locales/es.json`.
- **Locator** is the ARIA role plus accessible name a Playwright test should use
  (`page.getByRole(role, { name })`). Playwright matches names case-insensitively and by
  substring unless `exact: true` is passed. Names that need `exact: true` or a scope are flagged.
- **Nav type**: `href` = a real `<a href>` (works before hydration, full page load unless it is a
  `NuxtLink`); `NuxtLink` = `<a href>` with client-side routing after hydration; `navigateTo` =
  only works after hydration; `anchor` = in-page hash link; `dialog` = opens the `<dialog>`;
  `external` = leaves the site or opens a new tab.
- "Inferred" marks behaviour deduced from CSS, a library, or the platform and not read directly
  from a handler. Everything else was read in the cited lines.

## 1. Overview

The public surface is what a visitor without a session can reach: the one-page marketing landing
(`/`), the full plan catalog with its contracting dialog (`/planes`), the routed Client Brief
wizard (`/brief` → six form steps → `/brief/agenda` → `/brief/gracias`), and a leftover template
page (`/about`). There is no route middleware in `app/` (no `app/middleware/`, no `app/plugins/`);
the only access control is the `@nuxtjs/supabase` module's global redirect, which is scoped to
`/portal/**` and `/preview/**` (`nuxt.config.ts:115-120`), so none of these pages needs a session.
All copy is Spanish (`es`, strategy `no_prefix`, `nuxt.config.ts:20-26`), so URLs carry no locale
prefix. The landing and `/planes` share one sticky header and one footer; the brief has its own
dark chrome (`BriefShell`) with no header or footer. No public page calls `/api/*`; the only
outbound requests are two browser-side webhooks (brief and plan contracting), a Google Calendar
link, and a payment-gateway redirect, all driven by `runtimeConfig.public` (section 4a).

## 1a. Routes

Nuxt default `ssr: true`; `nuxt.config.ts:1-144` has no `ssr: false` and no `routeRules`, so every
route below server-renders and then hydrates.

| Path                                                                                                                  | Page file                         | Layout                                                                                                       | Session required                                                                                                                                                                                                                | SSR                                                     | Ways in (links in the app that point to it)                                                                                                                                                                                                                                                                                                                                                                                         |
| --------------------------------------------------------------------------------------------------------------------- | --------------------------------- | ------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/`                                                                                                                   | `app/pages/index.vue:1-24`        | none (`layout: false`, line 6); composes `AppHeader` + `<main>` + `AppFooter` itself                         | No. Not in the Supabase `include` list (`nuxt.config.ts:118`)                                                                                                                                                                   | Yes                                                     | Header logo and the six header nav links from `/planes` and `/about` (as `/#…`, `AppHeader.vue:26,35,43`); "← Back to Home" on `/about` (`about.vue:59-64`); brief × "volver al sitio" (`BriefShell.vue:62-76`); "volver al portafolio" on `/brief/gracias` (`BriefThanks.vue:20-23`); "volver al sitio" in checkout step 3 (`PlanCheckout.vue:637-641`); "Go Home" on the error page (`error.vue:8,28-34`)                         |
| `/about`                                                                                                              | `app/pages/about.vue:1-66`        | `default` (`app/layouts/default.vue:5-15`: `AppHeader` + `<main>` + `AppFooter`)                             | No                                                                                                                                                                                                                              | Yes                                                     | **None. Orphan route** (no `to="/about"` or `href="/about"` anywhere in `app/`)                                                                                                                                                                                                                                                                                                                                                     |
| `/planes`                                                                                                             | `app/pages/planes.vue:1-390`      | none (`layout: false`, line 18); composes `AppHeader` + `<main id="portada">` + `AppFooter` + `PlanCheckout` | No                                                                                                                                                                                                                              | Yes                                                     | Footer "planes" on `/`, `/planes`, `/about` (`AppFooter.vue:75`); on the landing's `#planes` section: "ver planes completos" (`PlanesSection.vue:230-234`), "+ N más y qué no incluye" → `/planes#membresias` (139-141), "contratar …" → `/planes#<COD>` (155-161, 215-220), "condiciones y términos" → `/planes#terminos` (235-239). **The header nav link "planes" does not lead here**; it goes to the landing section `#planes` |
| `/brief`                                                                                                              | `app/pages/brief/index.vue:1-11`  | none (`layout: false`); `BriefShell` + `BriefIntro`                                                          | No                                                                                                                                                                                                                              | Yes                                                     | Header CTA "agenda tu diagnóstico" on `/`, `/planes`, `/about` (`AppHeader.vue:73-85`); landing `#contacto` CTA "agenda tu diagnóstico" (`ContactoCta.vue:25-34`); "volver al inicio" on `/brief/contacto` (`BriefStepForm.vue:25-28,117-123`); "descartar borrador" from any brief page (`BriefShell.vue:38-42`)                                                                                                                   |
| `/brief/contacto`, `/brief/negocio`, `/brief/situacion`, `/brief/necesidades`, `/brief/objetivos`, `/brief/inversion` | `app/pages/brief/[step].vue:1-20` | none; `BriefShell` + `BriefStepForm`                                                                         | No                                                                                                                                                                                                                              | Yes. `validate` (line 9) returns 404 for any other slug | Only from inside the flow: "empezar el brief" → `/brief/contacto` (`BriefIntro.vue:7-9`); "siguiente" / "← anterior" between steps (`BriefStepForm.vue:17-28`); "← revisar brief" on `/brief/agenda` → `/brief/inversion` (`BriefSchedule.vue:11-13`). No link from outside the brief                                                                                                                                               |
| `/brief/agenda`                                                                                                       | `app/pages/brief/agenda.vue:1-9`  | none; `BriefShell` + `BriefSchedule`                                                                         | No                                                                                                                                                                                                                              | Yes                                                     | Only "enviar y elegir horario" on `/brief/inversion` (`BriefStepForm.vue:21-22`, `briefRoute.ts:37-42`)                                                                                                                                                                                                                                                                                                                             |
| `/brief/gracias`                                                                                                      | `app/pages/brief/gracias.vue:1-9` | none; `BriefShell` + `BriefThanks`                                                                           | No                                                                                                                                                                                                                              | Yes                                                     | Only the "agendar en Google Calendar" click on `/brief/agenda` (300 ms timer, `BriefSchedule.vue:36-45`)                                                                                                                                                                                                                                                                                                                            |
| any other path, and `/brief/<unknown>`                                                                                | `app/error.vue:1-37`              | none                                                                                                         | No                                                                                                                                                                                                                              | Yes (HTTP 404)                                          | Not linked                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `/portal` (out of scope, noted only)                                                                                  | `app/pages/portal/index.vue`      | portal                                                                                                       | **Yes**: `@nuxtjs/supabase` global route middleware `global-auth` redirects to `/portal/login` when there is no session (`nuxt.config.ts:115-120`; `node_modules/@nuxtjs/supabase/dist/runtime/plugins/auth-redirect.js:13-37`) | Yes                                                     | Header "acceso clientes" (`AppHeader.vue:67-72`) and footer "acceso clientes" (`AppFooter.vue:76`), both plain `<a href="/portal">`                                                                                                                                                                                                                                                                                                 |

There are **no order guards** in the brief: every `/brief/*` URL above can be opened directly,
in any order, with an empty store (see `brief.*` screens and Observations 5).

## 2. Screens

### Shared chrome · header (`AppHeader`)

Rendered on `/`, `/planes` and `/about`. Not rendered on `/brief/*`.
`<header class="topbar">` is `position: sticky; top: env(safe-area-inset-top, 0px); z-index: 50`
(`AppHeader.vue:92-99`), so it stays at the top of the viewport and overlaps the top of any anchor
target (its height, roughly 55 px, is inferred from the CSS). Only the `#casos .cat` blocks set
`scroll-margin-top: 84px` (`CasosEstudio.vue:401-405`).

`base` is `''` on `/` and `'/'` on every other path (`AppHeader.vue:25-26`), so the logo and the six
nav links are in-page anchors on the landing and `/#…` full-page-load links elsewhere. They are
plain `<a>`, not `NuxtLink` (lines 42-63).

| Control               | Element                                    | Locator                                                                                                                                                           | What it does (nav type)                                                                                      | Leads to                    | Source                   |
| --------------------- | ------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ | --------------------------- | ------------------------ |
| Logo                  | `<a class="marca">` wrapping `<img alt>`   | link · "Orpheus Studio, inicio" (_literal_ template `` `${brandConfig.name}, inicio` ``)                                                                          | `anchor` `#portada` on `/` (target `section#portada`, `HeroPortada.vue:76-79`); `href` `/#portada` elsewhere | `public.home#portada`       | `AppHeader.vue:42-51`    |
| nosotros              | `<a>` in `<nav aria-label="Secciones">`    | link · `nav.nosotros` → "nosotros". Scope: `getByRole('navigation', { name: 'Secciones' })`                                                                       | `anchor` `#equipo` on `/` (target exists, `EquipoCapacidades.vue:49-53`); `href` `/#equipo` elsewhere        | `public.home#equipo`        | `AppHeader.vue:29,57-63` |
| servicios             | same                                       | link · `nav.servicios` → "servicios"                                                                                                                              | `#servicios` (target `ServiciosContacto.vue:57-61`) / `/#servicios`                                          | `public.home#servicios`     | `AppHeader.vue:30,57-63` |
| portafolio            | same                                       | link · `nav.portafolio` → "portafolio"                                                                                                                            | `#casos` (target `CasosEstudio.vue:163-167`) / `/#casos`                                                     | `public.home#casos`         | `AppHeader.vue:31,57-63` |
| planes                | same                                       | link · `nav.planes` → "planes". **Use `exact: true` and the nav scope**: the footer has another link named "planes", and "ver planes completos" contains the word | `#planes` (target `PlanesSection.vue:31-35`) / `/#planes`. It never goes to the `/planes` page               | `public.home#planes`        | `AppHeader.vue:32,57-63` |
| metodología           | same                                       | link · `nav.metodologia` → "metodología"                                                                                                                          | `#enfoque` (target `EnfoqueMetodologia.vue:23-27`) / `/#enfoque`                                             | `public.home#enfoque`       | `AppHeader.vue:33,57-63` |
| contacto              | same                                       | link · `nav.contacto` → "contacto"                                                                                                                                | `#contacto` (target `ContactoCta.vue:12-16`) / `/#contacto`                                                  | `public.home#contacto`      | `AppHeader.vue:34,57-63` |
| acceso clientes       | `<a class="acceso-link" href="/portal">`   | link · `nav.accesoClientes` → "acceso clientes". Scope to `getByRole('banner')`: the footer repeats it                                                            | `href` `/portal`, full page load; without a session the Supabase middleware redirects to `/portal/login`     | `acceso.login` (other spec) | `AppHeader.vue:67-72`    |
| agenda tu diagnóstico | `<a class="pill pill--cta" href="/brief">` | link · `nav.agendaDiagnostico` → "agenda tu diagnóstico". Scope to `getByRole('banner')`: `#contacto` has a link with the same name                               | `navigateTo('/brief')` in `@click.prevent` after hydration; plain `href="/brief"` before                     | `brief.intro`               | `AppHeader.vue:73-85`    |

- **Mobile:** at viewport width ≤ 860 px the whole `<nav>` is `display: none`
  (`AppHeader.vue:133-137`). There is no hamburger or drawer. Only the logo, "acceso clientes" and
  "agenda tu diagnóstico" remain. At ≤ 520 px those two shrink (178-187).
- The CTA has a mouse-only "magnetic" hover effect (`useMagnetic`, `AppHeader.vue:19-21`); see 4b.

### Shared chrome · footer (`AppFooter`)

Rendered on `/`, `/planes` and `/about`. `<footer class="pie">` (role `contentinfo`).

- **Identifying content:** `<dt>` labels `footer.correoLabel` → "correo", `footer.whatsappLabel` →
  "whatsapp", `footer.baseLabel` → "base"; `footer.baseValue` → "Querétaro, México. Trabajamos
  remoto en todo el país."; _literal_ "Build today, to inspire tomorrow." and "Rooted in
  creativity, driven by innovation."; caption "© {year} Orpheus Studio · planes · acceso clientes"
  where `{year}` is `new Date().getFullYear()` (`AppFooter.vue:17,74`).

| Control                | Element                              | Locator                                                                                | What it does (nav type)                                                                                                                                          | Leads to                    | Source                      |
| ---------------------- | ------------------------------------ | -------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------- | --------------------------- |
| admin@orpheustudio.com | `<a href="mailto:…">`                | link · `footer.correoValue` → "admin@orpheustudio.com"                                 | `external` `mailto:admin@orpheustudio.com` (no `target`)                                                                                                         | mail client                 | `AppFooter.vue:33,54-60`    |
| 442 282 0766           | `<a target="_blank" rel="noopener">` | link · `footer.whatsappValue` → "442 282 0766"                                         | `external` `https://wa.me/524422820766` (pattern `https://wa.me/52` + the digits of the value, line 38), new tab                                                 | WhatsApp                    | `AppFooter.vue:34-39,54-60` |
| planes                 | `NuxtLink to="/planes"`              | link · `footer.planesLink` → "planes". Scope `getByRole('contentinfo')`, `exact: true` | `NuxtLink`                                                                                                                                                       | `planes.catalogo`           | `AppFooter.vue:75`          |
| acceso clientes        | `<a href="/portal">`                 | link · `nav.accesoClientes` → "acceso clientes". Scope `getByRole('contentinfo')`      | `href`, full page load                                                                                                                                           | `acceso.login` (other spec) | `AppFooter.vue:76`          |
| volver arriba          | `SignalPill tag="a" href="#portada"` | link · `footer.volverArriba` → "volver arriba"                                         | `anchor` `#portada`. Target exists on `/` (`HeroPortada.vue:77`) and on `/planes` (`<main id="portada">`, `planes.vue:71-74`). **It does not exist on `/about`** | top of the current page     | `AppFooter.vue:79-87`       |

The third row of the `<dl>` ("base") is text only (`AppFooter.vue:40,61`).

---

### `public.home` · Landing page

- **Role(s):** `publico` (and anyone signed in; nothing is hidden by session).
- **Reached from:** direct URL; see the `/` row in 1a.
- **Identifying content:** document title "Orpheus Studio" (no page title; `app.vue:7`); the
  visually hidden `<h1 class="sr">` "Orpheus Studio. Rooted in creativity, driven by innovation."
  (`HeroPortada.vue:23,93`); section headings listed below.
- **Sections (DOM order, `index.vue:11-22`):** header · `section#portada` (HeroPortada) ·
  `div.transicion` (IsotypeTransition, no id, `aria-hidden="true"`) · `section#enfoque` ·
  `section#casos` · `section#equipo` · `section#servicios` · `section#planes` ·
  `section#contacto` · footer. The header nav order is different: nosotros (`#equipo`), servicios,
  portafolio (`#casos`), planes, metodología (`#enfoque`), contacto.
- **Controls:** header and footer (above) plus the controls of each section below.
- **States and rules:** every section is in the server HTML. `#enfoque`, `#casos`, `#equipo`,
  `#servicios`, `#planes`, `#contacto` carry `aria-labelledby` on a `<section>`, so each is a
  `region` landmark named by its `<h2>`. Client-only behaviour is in 4b.
- **Source:** `app/pages/index.vue:1-24`.

### `public.home#portada` · Portada (hero)

- **Role(s):** `publico`.
- **Reached from:** `public.home` on load; header logo; footer "volver arriba".
- **Identifying content:** `hero.meta.portfolioLabel` → "Portafolio conjunto · 2026";
  `hero.meta.locationLabel` → "Querétaro, México · remoto en todo el país";
  `hero.posicion.lead` → "Somos estrategia de marketing e innovación curada y humana.";
  `hero.posicion.paragraph2` → "La IA es herramienta. El criterio es nuestro."
- **Sections:**
  - Slogan wordmark (`aria-hidden="true"`, lines 94-266): _literal_ "Rooted in creativity, driven
    by innovation." with three colour tags `services.lines.estrategia|contenido|ia` lower-cased →
    "estrategia", "contenido", "ia".
  - Deck side labels: `hero.deckSide.projectLabel` → "Proyecto" + the active card's client
    (starts "Hergom Chimenea"); `hero.deckSide.projectsLabel` → "Proyectos" + counter "01 / 08"
    (lines 269-278; both are rewritten by `useHeroDeck` while scrolling, `useHeroDeck.ts:71-76`).
  - Project card deck: eight cards from `heroDeckProjects` (`app/config/portfolio.ts:36-125`).
  - Ledger (three `<h2 class="label">`): `hero.ledger.estudio.title` → "Estudio" (members "Ana
    Sofía Urrutia", "CEO y brand strategist", "Daniel Colin · socio desarrollador", "Renzu Media ·
    producción audiovisual", and `operatingSince` → "En operación desde nov 2025");
    `hero.ledger.clientes.title` → "Clientes seleccionados" ("Hergom Chimenea", "Eurocantos", "La
    Zona Bienes Raíces", "Grupo BLOCK", "Coliving para adultos mayores");
    `hero.ledger.lineas.title` → "Líneas de servicio" (six non-interactive pills "1 Estrategia",
    "2 Contenido", "3 IA", "4 Automatización", "5 Desarrollo", "6 Marca").
  - Position text: `hero.posicion.lead`, `paragraph1` → "Unimos creatividad con herramientas de IA
    para que tu negocio dé el siguiente paso sin perder su esencia.", `paragraph2`.
- **Controls:**

  | Control                 | Element                                         | Locator                                                                                                                                                                                                                                                            | What it does (nav type)             | Leads to              | Source                                                |
  | ----------------------- | ----------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------- | --------------------- | ----------------------------------------------------- |
  | Deck card (×8, pattern) | `<a class="deck-card" :href :data-cliente>`     | No `aria-label`. Accessible name is the card's text run together: "{lineLabel} {NN} {title} {chip}", e.g. "Caso 01 Hergom Chimenea venta asistida por IA" (inferred). **Stable locator: `a.deck-card[href="#caso-hergom"]`** or `[data-cliente="Hergom Chimenea"]` | `anchor` to the card's `href`       | see list below        | `HeroPortada.vue:281-325`; data `portfolio.ts:36-125` |
  | Enfoque y metodología   | `<a class="senal senal--link" href="#enfoque">` | link · `hero.posicion.cta` → "Enfoque y metodología" (scope `#portada`; the text also appears as a non-link pill in `#enfoque`)                                                                                                                                    | `anchor` `#enfoque` (target exists) | `public.home#enfoque` | `HeroPortada.vue:382-406`                             |

  Deck cards, in order (`NN` · `lineLabel` · title · chip · `data-cliente` → `href`; every target id
  exists in the page):
  1. 01 · Caso · "Hergom Chimenea" · "venta asistida por IA" · "Hergom Chimenea" → `#caso-hergom`
  2. 02 · Caso · "La Zona" · "reels con muebles por IA" · "La Zona Bienes Raíces" → `#caso-lazona`
  3. 03 · Caso · "Euro cantos" · "almacén ⇄ ventas en monday" · "Eurocantos" → `#caso-eurocantos`
  4. 04 · Producción · "Produc ción" · "video · fotografía" · "Equipo de producción" → `#produccion`
  5. 05 · App · "Dop Me" · "app · adopción de perros" · "DopMe" → `#proy-dopme`
  6. 06 · App · "Ticket Saver" · "app" · "TicketSaver" → `#proy-ticketsaver`
  7. 07 · App · "Candy Labs" · "app" · "CandyLabs" → `#proy-candylabs`
  8. 08 · App · "Train On" · "app · fitness" · "TrainOn" → `#proy-trainon`

  (Titles are split across two lines with `<br>`, so the DOM text is e.g. "Euro" + "cantos".)

- **States and rules:**
  - Card position and opacity come from the CSS custom properties `--d` / `--ad`
    (`HeroPortada.vue:621-642`): `opacity: clamp(0, 1 - (ad - 2.2) * 0.6, 1)`. In the server HTML
    `--ad` equals the card index (`cardInitialStyle`, lines 63-72), so cards 05 to 08 (index ≥ 4)
    have opacity 0 and card 04 about 0.52 until the user scrolls through the pinned deck
    (`useHeroDeck.ts:82-97`). **Do not click cards 02 to 08 directly; assert their `href` and that
    the target id exists.** Card 01 has the highest `z-index` (100) and is on top at rest.
  - With `prefers-reduced-motion: reduce` the composable returns before any animation
    (`useHeroDeck.ts:52-56`): no entrance, no pin, cards stay as in the server HTML.
  - ≤ 860 px: the deck stops being a full-viewport stage and becomes a grid (CSS lines 690-721);
    `acomodar()` clears the inline height (`useHeroDeck.ts:34-38`).
- **Source:** `app/components/organisms/HeroPortada.vue:75-412`; `app/composables/useHeroDeck.ts:18-108`.

### `public.home` · Isotype transition (no id)

- **Role(s):** `publico`. Decorative: the whole block is `aria-hidden="true"` (`IsotypeTransition.vue:18-22`).
- **Identifying content:** `hero.transicion.pre` → "sigue bajando"; `hero.transicion.postLabel` →
  "Del diagnóstico a la ejecución"; `postHeadlineLine1` → "Enfoque y" + `postHeadlineLine2` →
  "metodología".
- **Controls:** none.
- **States and rules:** without reduced motion the block is 100 svh tall, pinned for an extra 160 %
  of scroll, and the "post" text starts at `opacity: 0` and fades in at the end of the scrub
  (`IsotypeTransition.vue:128-169`, `useIsotypeTransition.ts:33-60`). With reduced motion "sigue
  bajando" and the "O" are `display: none` and the post text is static. A WebGL canvas animates
  only while on screen (`IntersectionObserver`, `useIsotypeTransition.ts:200-205`) and is removed if
  WebGL is unavailable.
- **Source:** `app/components/organisms/IsotypeTransition.vue:17-45`; `app/composables/useIsotypeTransition.ts:19-70`.

### `public.home#enfoque` · Enfoque y metodología

- **Role(s):** `publico`.
- **Reached from:** header "metodología"; hero "Enfoque y metodología".
- **Identifying content:** `<h2 id="t-enfoque">` `enfoque.headline` → "Primero entendemos tu
  negocio. Después creamos."; pill `enfoque.senal.label` → "Enfoque y metodología" with note
  `enfoque.senal.nota` → "4 estaciones"; quote `enfoque.cita.lead` → "Con raíces," +
  `enfoque.cita.accent` → "sin miedo al cambio."
- **Sections:** two modes: "Pensamiento estratégico" (`enfoque.modos.estrategico.titlePlain` +
  `titleAccent`) and `enfoque.modos.ejecucion.title` → "Ejecución"; an ordered route of four
  stations (`enfoque.ruta`, es.json:113-138): "01 Diagnóstico", "02 Estrategia", "03 Ejecución",
  "04 Acompañamiento", each with body and a `dato` line (e.g. "métricas · flujo del cliente ·
  entrevistas"); the pull quote.
- **Controls:** none (the "Enfoque y metodología" pill here is a `<div>`, `SignalPill` default `tag`).
- **States and rules:** static.
- **Source:** `app/components/organisms/EnfoqueMetodologia.vue:22-75`; `PullQuote.vue:18-22`.

### `public.home#casos` · Casos de estudio (portfolio)

- **Role(s):** `publico`.
- **Reached from:** header "portafolio"; hero deck cards (to the inner anchors).
- **Identifying content:** `<h2 id="t-casos">` `casos.headline` → "Trabajo reciente"; pill
  `casos.senal.label` → "Casos de estudio"; `casos.caption` → "Proyectos que combinan estrategia,
  contenido, IA, automatización y desarrollo. Cada uno lleva las líneas que usó."
- **Sections (inner anchors, all present):**
  - `nav.cat-indice`: four index links (below).
  - `div#cat-estrategia` · `<h3 id="t-cat-estrategia">` "Estrategia, innovación y transformación
    empresarial" (label "Línea 1 · 3 casos"). Three `CaseStudyCard` articles:
    `article#caso-hergom` (h3 "Hergom Chimenea", meta "Grupo BLOCK · 2026", cover `tels`),
    `article#caso-lazona` (h3 "La Zona", meta "Bienes raíces · 2026", cover `videos`),
    `article#caso-eurocantos` (h3 "Eurocantos", meta "2026", cover `capturas`). Each has tags, a
    lead and a `<dl>` with _literal_ `<dt>` "Reto", "Solución", "Resultado".
  - `div#cat-marketing` · h3 "Marketing, contenido y posicionamiento" (label "Línea 2 · 9
    disciplinas"). `DisciplinaList` of nine items "01 Estrategia de marketing y comunicación" …
    "09 Animación y recursos visuales" (not interactive), then `div#produccion`
    (`ProduccionShowcase`): label "Producción · Renzu Media", h3 "Producción y trabajos".
  - `div#cat-ia` · h3 "Inteligencia artificial y automatización" (label "Línea 3 · 4 proyectos").
    Four `ProjectCard` articles: `#proy-pathos` "PATHOS", `#proy-prospectos` "Pipeline de
    generación de prospectos", `#proy-comfyui` "Automatización con ComfyUI", `#proy-mcp` "Agentes
    de IA e integraciones MCP".
  - `div#cat-desarrollo` · h3 "Desarrollo de software e integraciones" (label "Línea 4 · 9
    proyectos"). Three groups: "Desarrollo de apps" (`#proy-dopme` "DopMe", `#proy-ticketsaver`
    "TicketSaver", `#proy-candylabs` "CandyLabs", `#proy-trainon` "TrainOn", `#proy-yoga`
    "Aplicación web para negocio de yoga"); "Software e integraciones" (`#proy-kdenlive`
    "Integraciones Kdenlive", `#proy-apis` "APIs y sistemas personalizados"); "Experiencia y
    trayectoria" (`#proy-blockchain` "Soluciones blockchain", `#proy-embebido` "Software
    embebido"). `ProjectCard` has no controls (h4 name, kind label, lead, `<dl>`).
- **Controls:**

  | Control                         | Element                                                                                                     | Locator                                                                                                                                                                                                                                                                   | What it does (nav type)                                                                                                                                                | Leads to         | Source                                                          |
  | ------------------------------- | ----------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------- | --------------------------------------------------------------- |
  | Category index (×4, pattern)    | `SignalPill tag="a"` in `<nav class="cat-indice">` (the nav has no `aria-label`)                            | link · name is "{n} {label} {sublabel}", e.g. "1 Estrategia e innovación 3 casos" (composition inferred from the DOM text). Match by label: `locator('#casos nav').getByRole('link', { name: 'Estrategia e innovación' })`                                                | `anchor` to `item.href`                                                                                                                                                | below            | `CasosEstudio.vue:183-196`; data `casos.indice` es.json:343-372 |
  | Hergom screenshot (×4, pattern) | `<a target="_blank" rel="noopener">` wrapping `<img>` inside `div[role="group"]`                            | link · _literal_ "Ver captura completa: {label}" → "Ver captura completa: Bandeja", "… Primera respuesta", "… Filtro", "… Paso al equipo". Group: `getByRole('group', { name: 'Capturas del chatbot de Hergom Chimenea en WhatsApp, con teléfonos y nombres tachados' })` | `external` (same origin, new tab) to the image file: `/portafolio/casos/hergom-1-chats.jpg`, `hergom-2-consulta.jpg`, `hergom-3-filtro.jpg`, `hergom-4-cotizacion.jpg` | image in new tab | `CaseStudyCard.vue:111-165`                                     |
  | La Zona sound toggle            | `<button class="cv-btn" :aria-pressed>` (icon only)                                                         | button · _literal_ "Activar sonido" while muted, "Silenciar" while on. Scope `#caso-lazona`                                                                                                                                                                               | Toggles `muted` on the three `<video>` and calls `play()` on each (`toggleSonido`, lines 77-83). No navigation                                                         | stays            | `CaseStudyCard.vue:221-249`                                     |
  | La Zona videos (×3)             | `<video muted loop playsinline preload="metadata">`, no `controls` attribute                                | `#caso-lazona video`; `aria-label` = item `alt`, e.g. "Transformación del patio: recorrido real con ambientación por IA"                                                                                                                                                  | Autoplay by `IntersectionObserver` (4b). Not user-operable                                                                                                             | —                | `CaseStudyCard.vue:198-219`                                     |
  | Eurocantos carousel track       | `<div class="slides" tabindex="0" aria-label>` (no role)                                                    | `#caso-eurocantos .slides`; `aria-label` "Capturas del caso Eurocantos. Desliza para ver más"                                                                                                                                                                             | Focusable; `ArrowRight` / `ArrowLeft` call next / prev; pointer drag past 15 % of the width changes slide (`useScrollSnapCarousel.ts:48-74`)                           | stays            | `CaseStudyCard.vue:257-286`                                     |
  | ver diagrama completo ↗         | `<a class="cv-ampliar" target="_blank" rel="noopener">` on slide 1 only                                     | link · "ver diagrama completo ↗" (data `media.ampliar`, es.json:520)                                                                                                                                                                                                      | `external` (same origin, new tab) `/portafolio/casos/eurocantos-0-planeacion.jpg`                                                                                      | image in new tab | `CaseStudyCard.vue:276-283`                                     |
  | Foto anterior                   | `<button class="cv-btn">` (icon only)                                                                       | button · _literal_ "Foto anterior". Scope `#caso-eurocantos`                                                                                                                                                                                                              | `prev()`; `disabled` on slide 1                                                                                                                                        | stays            | `CaseStudyCard.vue:315-332`                                     |
  | Foto siguiente                  | `<button class="cv-btn">` (icon only)                                                                       | button · _literal_ "Foto siguiente". Scope `#caso-eurocantos`                                                                                                                                                                                                             | `next()`; `disabled` on the last slide (5 of 5)                                                                                                                        | stays            | `CaseStudyCard.vue:333-350`                                     |
  | Eurocantos dots (×5)            | `<i>` inside `div.cv-dots[aria-hidden="true"]`                                                              | No role, no name. `#caso-eurocantos .cv-dots i` (nth)                                                                                                                                                                                                                     | `goTo(i)` on click. Mouse only                                                                                                                                         | stays            | `CaseStudyCard.vue:352-362`                                     |
  | Production filter (×6, pattern) | `<button class="sc-filtro" :aria-pressed>` in `div[role="group"][aria-label="Filtrar por tipo de trabajo"]` | button · "Todo" (`casos.marketing.showcase.todo`, `exact: true`), "Retratos", "Empresarial", "Inmobiliaria", "Eventos deportivos", "Producto" (`showcase.tipos[].label`). Scope `getByRole('group', { name: 'Filtrar por tipo de trabajo' })`                             | `setFilter(key)`: sets `aria-pressed`, filters the frames, scrolls the row to the first frame (`ProduccionShowcase.vue:58-61`)                                         | stays            | `ProduccionShowcase.vue:83-107`                                 |
  | Production photo (×23, pattern) | `<a class="sc-foto" target="_blank" rel="noopener">`                                                        | link · _literal_ "Ver foto completa: {caption}", e.g. "Ver foto completa: Retratos · 01"                                                                                                                                                                                  | `external` (same origin, new tab) to `frame.src`, e.g. `/portafolio/produccion/renzu-retratos-01-chef-cuchillos.jpg`                                                   | image in new tab | `ProduccionShowcase.vue:126-154`                                |
  | Production row                  | `<div class="sc-row" tabindex="0" aria-label="Trabajos de producción">` (no role)                           | `#produccion .sc-row`                                                                                                                                                                                                                                                     | Focusable scroll-snap row; arrow keys and drag as in the Eurocantos track                                                                                              | stays            | `ProduccionShowcase.vue:120-125`                                |
  | Production dots                 | `<i>` inside `div.sc-dots[aria-hidden="true"]`, one per visible frame                                       | `#produccion .sc-dots i`                                                                                                                                                                                                                                                  | `goTo(i)` on click. Mouse only                                                                                                                                         | stays            | `ProduccionShowcase.vue:156-166`                                |

  Category index items (`n` · label · sublabel → target): 1 · "Estrategia e innovación" · "3 casos"
  → `#cat-estrategia`; 2 · "Marketing y contenido" · "9 disciplinas" → `#cat-marketing`; 3 · "IA y
  automatización" · "4 proyectos" → `#cat-ia`; 4 · "Software e integraciones" · "9 proyectos" →
  `#cat-desarrollo`. All four targets exist (`CasosEstudio.vue:200,249,286,320`).

  Production frames per filter: Retratos 5, Empresarial 4, Inmobiliaria 4, Eventos deportivos 4,
  Producto 6; "Todo" shows 23. Captions are "{Tipo} · NN" (es.json:640-838).

- **States and rules:**
  - Eurocantos counter `<span class="cv-cnt">` shows "01 / 05" and updates with the active slide
    (lines 311-314). Slides are `figure[aria-label="Foto {i} de 5: {label}"]` with labels
    "Planeación", "Inventario", "Catálogo", "Pedido", "Rutas".
  - Filter default is "Todo" (`aria-pressed="true"`); filters are single-select.
  - `TbdChip` placeholders exist in the card templates (`CaseStudyCard.vue:390-393`,
    `ProjectCard.vue:89-92`, `DisciplinaList.vue:21-24`) but **no current data triggers them**: no
    `resultadoPending` / `pending` key and every project has an image.
  - On screens ≤ 600 px the pill notes (`.senal-extra`) and slide labels are hidden
    (`SignalPill.vue:305-309`, `CaseStudyCard.vue:659-661`).
- **Source:** `app/components/organisms/CasosEstudio.vue:162-361`;
  `app/components/molecules/CaseStudyCard.vue:104-400`, `ProduccionShowcase.vue:73-168`,
  `ProjectCard.vue:51-133`, `DisciplinaList.vue:12-27`; `app/composables/useScrollSnapCarousel.ts:14-94`.

### `public.home#equipo` · Capacidades y colaboradores

- **Role(s):** `publico`.
- **Reached from:** header "nosotros".
- **Identifying content:** `<h2 id="t-equipo">` `equipo.headline` → "Un equipo chico con alcance
  completo"; pill `equipo.senal.label` → "Capacidades y colaboradores" (note "3 perfiles");
  `equipo.herramientas.label` → "Con qué trabajamos".
- **Sections:** three `PersonaCard`s (h3 + role label): "Ana Sofía Urrutia" / "Estrategia y
  marca"; "Daniel Colin" / "Desarrollo"; "Renzu Media" / "Producción". Each has a bio and
  service-line tags. The poster art (headline, sticker "Hola, soy Ana Sofía" etc., note, photo) is
  `aria-hidden="true"` (`PersonaCard.vue:73-77`). Tools line: `equipo.herramientas.value` → "Make ·
  WhatsApp Business · Contpaqi · CRMs y ERPs · Meta Ads · Google Ads · Supermetrics · Figma".
- **Controls:** none.
- **States and rules:** `TbdChip` for a missing photo or bio exists in the template
  (`PersonaCard.vue:118-121,131-134`) but no persona in es.json sets `photoPending` / `bioPending`.
- **Source:** `app/components/organisms/EquipoCapacidades.vue:48-105`; `PersonaCard.vue:71-144`.

### `public.home#servicios` · Servicios (tab folder)

- **Role(s):** `publico`.
- **Reached from:** header "servicios".
- **Identifying content:** `<h2 id="t-servicios">` `servicios.headline` → "Seis líneas, una ruta";
  pill `servicios.senal.label` → "Servicios".
- **Sections:** one tab folder: `div[role="tablist"][aria-label="Líneas de servicio"]` with six
  tabs and six panels. Each panel: label "0N · Línea de servicio", `<h3>` title, description, and a
  four-row menu "label … code".
- **Controls:**

  | Control                   | Element                                                            | Locator                                                                                                                                                                                                                                             | What it does (nav type)                                                                                                                                                                                      | Leads to | Source                                                    |
  | ------------------------- | ------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------- | --------------------------------------------------------- |
  | Service tab (×6, pattern) | `<button role="tab" id="ftab-{i}" aria-controls="fpanel-{i}">`     | tab · "{n} {shortLabel}" → "1 Estrategia", "2 Contenido", "3 IA", "4 Automatización", "5 Desarrollo", "6 Marca" (`servicios.tabs[].n` + `shortLabel`, es.json:251-336; the number is a `<b>` inside the button). Most stable: `#ftab-0` … `#ftab-5` | Opens its panel on **click, focus, and mouse hover** (hover only on `(hover: hover) and (pointer: fine)` devices). `ArrowRight` / `ArrowLeft` move focus to the next / previous tab, wrapping. No navigation | stays    | `ServiciosContacto.vue:86-105`; `useServiceTabs.ts:24-65` |
  | Service panel (×6)        | `<div role="tabpanel" id="fpanel-{i}" aria-labelledby="ftab-{i}">` | tabpanel · same name as its tab; or `#fpanel-{i}`                                                                                                                                                                                                   | Display only                                                                                                                                                                                                 | —        | `ServiciosContacto.vue:108-134`                           |

  Panels (index · h3 · description · menu rows):
  - 0 · "Estrategia" · "Diagnóstico de negocio, campañas y estrategia de publicidad física o en
    línea." · ES·01 "Diagnóstico de negocio", ES·02 "Estrategia de publicidad física y en línea",
    ES·03 "Campañas por perfil de cliente", ES·04 "Propuesta y ruta por etapas"
  - 1 · "Contenido" · "Redes sociales y video híbrido: producción humana con herramientas de IA." ·
    CO·01 to CO·04
  - 2 · "IA" · "Chatbots y agentes en WhatsApp que atienden, filtran y dan seguimiento a tus
    clientes." · IA·01 to IA·04
  - 3 · "Automatización" · "CRMs, flujos en Make e integración con tus sistemas, como Contpaqi." ·
    AU·01 to AU·04
  - 4 · "Desarrollo" · "Apps e integraciones a la medida para pedidos, catálogos y operación." ·
    DE·01 to DE·04
  - 5 · "Marca" · "Identidad de marca para negocios emergentes: nombre, voz y sistema visual." ·
    MA·01 "Naming", MA·02 "Identidad visual", MA·03 "Voz y tono", MA·04 "Manual de marca"

- **States and rules:**
  - Server HTML: tab 0 has `aria-selected="true"`, `tabindex="0"`, panel 0 has class `on` and
    `aria-hidden="false"`; the rest are `aria-selected="false"`, `tabindex="-1"`,
    `aria-hidden="true"` (`ServiciosContacto.vue:94-95,113,116`). Inactive panels are
    `visibility: hidden; opacity: 0` (CSS 249-252), so `toBeVisible()` is false for them.
  - The switching is DOM mutation by `useServiceTabs` in `onMounted`, not Vue state: before
    hydration a click does nothing.
  - Because hover opens a tab on desktop, moving the mouse across the tab row changes the selection.
- **Source:** `app/components/organisms/ServiciosContacto.vue:56-139`; `app/composables/useServiceTabs.ts:11-77`.

### `public.home#planes` · Planes (landing summary)

- **Role(s):** `publico`.
- **Reached from:** header "planes".
- **Identifying content:** `<h2 id="t-planes">` `planes.headline` → "Elige cómo trabajamos juntos";
  pill `planes.senal.label` → "Planes" with note "Precios 2026.1" (`TARIFAS.version` up to " · ");
  `planes.intro` → "Una membresía para acompañarte mes a mes, o un servicio puntual con alcance
  cerrado. Al contratar te llega una invitación a tu portal privado."
- **Sections:**
  - Memberships: label `planes.membresias.label` → "Acompañamiento mes a mes", `<h3>`
    `planes.membresias.title` → "Membresías". Comparison table inside
    `div[role="region"][aria-label="Comparativa de membresías"][tabindex="0"]`: columns MEM-01
    "Strategy & Growth Direction", MEM-02 "Marketing, Content & Positioning" (highlighted, `DEST = 1`),
    MEM-03 "Commercial Growth, CRM & Automation"; rows `planes.precio` → "Precio" ("$9,500",
    "$12,000", "$12,500" each followed by `planes.alMes` → "al mes · MXN más IVA"),
    `planes.enResumen` → "En resumen", `planes.incluye` → "Incluye" (first 4 lines of each, `VER = 4`,
    then the "+ N más…" link), and a last row of "contratar" links. Note below:
    `TARIFAS.notaMembresias` → "Las membresías tienen un alcance mensual definido. No equivalen a
    disponibilidad ilimitada ni incluyen la implementación de proyectos nuevos."
  - Services: label `planes.servicios.label` → "Un proyecto, un entregable", `<h3>`
    `planes.servicios.title` → "Servicios". Table columns `planes.servicios.servicio` → "Servicio",
    "Incluye", `planes.servicios.desde` → "Desde". Ten rows (`tarifas.ts:43-140`), price cell
    "{min}" + "hasta {max} · MXN más IVA" (`planes.hasta`), plus " · estimado" for SRV-09-1 and
    SRV-09-2. Notes: `TARIFAS.notaOIA` ("El OIA es obligatorio antes de contratar CRM (SRV-04),
    …"), then `notaServicios` + `anticipoServicios` ("… En servicios pagas un anticipo del 50% para
    arrancar y el resto contra entrega.").
- **Controls:**

  | Control                       | Element                                                             | Locator                                                                                                                                                                                                                                                              | What it does (nav type)                                                     | Leads to                           | Source                      |
  | ----------------------------- | ------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- | ---------------------------------- | --------------------------- |
  | Membership table scroller     | `div.pn-scroll[role="region"][tabindex="0"]`                        | region · `planes.membresias.ariaLabel` → "Comparativa de membresías"                                                                                                                                                                                                 | Focusable horizontal scroller (the table is `min-width: 760px` at ≤ 760 px) | stays                              | `PlanesSection.vue:62-67`   |
  | + N más y qué no incluye (×3) | `NuxtLink to="/planes#membresias"`                                  | link · "+ {n} " + `planes.masYNo` → "+ 3 más y qué no incluye" (MEM-01), "+ 4 más y qué no incluye" (MEM-02), "+ 3 más y qué no incluye" (MEM-03). **Two links share the name "+ 3 más y qué no incluye"**: use `.first()` / `.nth()` or the table column            | `NuxtLink`; target `section#membresias` exists (`planes.vue:95-99`)         | `planes.catalogo` at `#membresias` | `PlanesSection.vue:135-142` |
  | contratar (memberships ×3)    | `NuxtLink class="pill" :to="/planes#{cod}" :aria-label`             | link · `planes.contratar` + name → "contratar Strategy & Growth Direction" (`/planes#MEM-01`), "contratar Marketing, Content & Positioning" (`/planes#MEM-02`), "contratar Commercial Growth, CRM & Automation" (`/planes#MEM-03`). Visible text is just "contratar" | `NuxtLink`; `/planes` opens the checkout dialog for that code on mount      | `planes.checkout.datos`            | `PlanesSection.vue:155-161` |
  | contratar (services ×10)      | `NuxtLink class="pill pill--solid" :to="/planes#{cod}" :aria-label` | link · "contratar {nombre}" (list below)                                                                                                                                                                                                                             | `NuxtLink`; same deep link                                                  | `planes.checkout.datos`            | `PlanesSection.vue:215-220` |
  | ver planes completos          | `NuxtLink to="/planes"`                                             | link · `planes.verCompletos` → "ver planes completos"                                                                                                                                                                                                                | `NuxtLink`                                                                  | `planes.catalogo`                  | `PlanesSection.vue:230-234` |
  | condiciones y términos        | `NuxtLink to="/planes#terminos"`                                    | link · `planes.terminos` → "condiciones y términos"                                                                                                                                                                                                                  | `NuxtLink`; target `section#terminos` exists (`planes.vue:366-370`)         | `planes.terminos`                  | `PlanesSection.vue:235-239` |

  Service "contratar" links (accessible name → `href`; "Desde" → "hasta"):
  - "contratar Diagnóstico estratégico" → `/planes#SRV-01` ($7,500 → $9,500)
  - "contratar Estrategia de marca y posicionamiento" → `/planes#SRV-02` ($26,000 → $35,000)
  - "contratar Estrategia y producción de contenido" → `/planes#SRV-03` ($12,000 → $15,000)
  - "contratar CRM y seguimiento comercial" → `/planes#SRV-04` ($25,000 → $32,000)
  - "contratar Automatización e integración" → `/planes#SRV-05` ($15,000 → $25,000)
  - "contratar Growth strategy" → `/planes#SRV-06` ($9,000 → $12,000)
  - "contratar Agentes de IA y asistentes conversacionales" → `/planes#SRV-07` ($25,000 → $45,000)
  - "contratar Operational Intelligence Assessment (OIA)" → `/planes#SRV-08` ($6,500 → $10,500)
  - "contratar Plataforma web a la medida · nivel bajo" → `/planes#SRV-09-1` ($40,000 → $55,000, estimado)
  - "contratar Plataforma web a la medida · nivel medio" → `/planes#SRV-09-2` ($80,000 → $120,000, estimado)

- **States and rules:** `planes.membresias.desliza` → "Desliza para comparar las tres membresías →"
  is shown only at ≤ 760 px and is `aria-hidden` (`PlanesSection.vue:56-61`, CSS 498-513). At
  ≤ 760 px the services table header row is `display: none` and rows become cards (CSS 532-564).
  Prices are formatted by `mxn()` = "$" + `toLocaleString('es-MX')` (`tarifas.ts:275-277`).
- **Source:** `app/components/organisms/PlanesSection.vue:30-243`; `app/config/tarifas.ts:41-277`.

### `public.home#contacto` · Siguiente paso (final CTA)

- **Role(s):** `publico`.
- **Reached from:** header "contacto".
- **Identifying content:** `<h2 id="t-contacto">` `contacto.eyebrow` → "Siguiente paso";
  `contacto.nota` → "Un brief de 10 minutos y eliges el día de tu diagnóstico."
- **Controls:**

  | Control               | Element                                             | Locator                                                                                                           | What it does (nav type)                                                                                                            | Leads to      | Source                  |
  | --------------------- | --------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- | ------------- | ----------------------- |
  | agenda tu diagnóstico | `SignalPill tag="a" href="/brief" variant="salida"` | link · `contacto.cta` → "agenda tu diagnóstico". Scope `page.locator('#contacto')` (the header has the same name) | `navigateTo('/brief')` in `@click.prevent` after hydration (the listener falls through to the `<a>`); plain `href="/brief"` before | `brief.intro` | `ContactoCta.vue:25-34` |

- **States and rules:** static.
- **Source:** `app/components/organisms/ContactoCta.vue:11-39`.

---

### `public.about` · About (template leftover)

- **Role(s):** `publico`.
- **Reached from:** **nothing** (direct URL only; orphan).
- **Identifying content:** title "About - Orpheus Studio" (`about.vue:6-8`, `app.vue:7`); `<h1>`
  _literal_ "About This Template"; `<h2>` "Features", "Brand System", "Changing the Brand". All
  copy is hard-coded English boilerplate from the Nuxt template.
- **Sections:** a prose block describing the template; shared header and footer through the
  `default` layout.
- **Controls:**

  | Control         | Element           | Locator                                                                     | What it does (nav type) | Leads to      | Source                |
  | --------------- | ----------------- | --------------------------------------------------------------------------- | ----------------------- | ------------- | --------------------- |
  | ← Back to Home  | `NuxtLink to="/"` | link · _literal_ "← Back to Home"                                           | `NuxtLink`              | `public.home` | `about.vue:59-64`     |
  | header controls | see header table  | as on `/planes`: logo and nav are `/#…` hrefs                               |                         |               | `AppHeader.vue`       |
  | footer controls | see footer table  | "volver arriba" points at `#portada`, **which does not exist on this page** |                         |               | `AppFooter.vue:79-87` |

- **States and rules:** none.
- **Source:** `app/pages/about.vue:1-66`; `app/layouts/default.vue:1-15`.

### `public.error` · Error page

- **Role(s):** `publico`.
- **Reached from:** any unknown URL; `/brief/<slug>` where the slug is not one of the six step
  slugs (`[step].vue:7-10`).
- **Identifying content:** `<h1>` the status code ("404"); _literal_ "Page not found" and "The
  page you're looking for doesn't exist or has been moved." (for 404), otherwise "An error
  occurred" and the error message or "Something went wrong. Please try again."
- **Controls:**

  | Control | Element                   | Locator                      | What it does (nav type)         | Leads to      | Source              |
  | ------- | ------------------------- | ---------------------------- | ------------------------------- | ------------- | ------------------- |
  | Go Home | `BaseButton` (`<button>`) | button · _literal_ "Go Home" | `clearError({ redirect: '/' })` | `public.home` | `error.vue:8,28-34` |

- **Source:** `app/error.vue:1-37`.

---

### `planes.catalogo` · Plan catalog (`/planes`)

- **Role(s):** `publico`.
- **Reached from:** `public.home#planes` via "ver planes completos", "+ N más y qué no incluye",
  "contratar …", "condiciones y términos"; footer "planes" on every page with a footer.
- **Identifying content:** title "Planes · Orpheus Studio - Orpheus Studio" (`planes.vue:21` +
  `app.vue:7`); hero label "Planes · Precios 2026.1"; `<h1>` `planes.headline` → "Elige cómo
  trabajamos juntos"; `planes.pagina.intro` → "Una membresía para acompañarte mes a mes, o un
  servicio puntual con alcance cerrado. Al contratar te llega una invitación a tu portal privado,
  donde ves tu proyecto, tus pendientes y tus entregables."
- **Sections:**
  - Hero steps `div.pl-pasos[aria-label="Cómo funciona"]` (`planes.pagina.pasos`): "01 Eliges tu
    plan", "02 Nos dejas tus datos", "03 Pagas en la ventanilla", "04 Recibes tu invitación al
    portal".
  - `section#membresias` (`aria-labelledby="t-mem"`): label "Acompañamiento mes a mes", `<h2>`
    "Membresías". Table in `div[role="region"][aria-label="Comparativa de membresías"]`; column
    headers are `th#MEM-01`, `th#MEM-02`, `th#MEM-03`; rows "Precio" (price + "al mes · MXN más
    IVA"), "En resumen", "Incluye" (all lines, "✓"), `planes.noIncluye` → "No incluye" (all lines,
    "×", plus MEM-03's `nota`), and a footer row of buttons. Then `TARIFAS.notaMembresias`.
  - `section#servicios` (`aria-labelledby="t-srv"`): label "Un proyecto, un entregable", `<h2>`
    "Servicios". Table in `div[role="region"][aria-label="Servicios"]`; one `tr#<COD>` per service
    (`tr#SRV-01` … `tr#SRV-09-2`) with code, name, the "incluye" text split into a list, price
    range, and a "contratar" button; footer row `planes.pagina.noIncluyeServicios` → "No incluye en
    ningún servicio" with four lines ("Consumo de IA: lo que exceda el límite de 100 créditos o
    tokens se cotiza aparte.", "Herramientas externas: …", "Producción externa: …", "Cambios de
    alcance: …"; `planes.vue:31-41`). Then `notaOIA`, `notaServicios` + `anticipoServicios`.
  - Conditions (`aria-labelledby="t-cond"`, no id on the section): label
    `planes.pagina.antesDeContratar` → "Antes de contratar", `<h2>` `planes.pagina.condiciones` →
    "Condiciones"; a `<dl>` of nine entries (`tarifas.ts:234-271`): "Herramientas", "Consumo de
    IA", "Herramientas externas", "Producción externa", "Cambios de alcance", "Juntas de cambios",
    "Agentes de IA", "Plataformas web", "OIA obligatorio".
  - `section#terminos`: see `planes.terminos`.
- **Controls:**

  | Control                            | Element                                                   | Locator                                                                                                                                                                                                         | What it does (nav type)                                                            | Leads to                | Source                     |
  | ---------------------------------- | --------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- | ----------------------- | -------------------------- |
  | contratar MEM-01 / MEM-02 / MEM-03 | `<button class="pill" type="button">` in the table footer | button · `planes.contratar` + code → "contratar MEM-01", "contratar MEM-02", "contratar MEM-03"                                                                                                                 | `dialog`: `contratar(cod)` sets `seleccionado`, `PlanCheckout` calls `showModal()` | `planes.checkout.datos` | `planes.vue:53-56,219-226` |
  | contratar (services ×10)           | `<button class="pill pill--solid" type="button">`         | button · `planes.contratar` → "contratar". **Ten buttons share this exact name, and it is a substring of the three above.** Use the row: `page.locator('tr#SRV-01').getByRole('button', { name: 'contratar' })` | `dialog`, same as above                                                            | `planes.checkout.datos` | `planes.vue:307-313`       |
  | Membership table scroller          | `div.pl-tabla-wrap[role="region"][tabindex="0"]`          | region · "Comparativa de membresías"                                                                                                                                                                            | Focusable scroller                                                                 | stays                   | `planes.vue:109-114`       |
  | Services table scroller            | `div.pl-tabla-wrap[role="region"][tabindex="0"]`          | region · `planes.servicios.title` → "Servicios". **The enclosing `section#servicios` is also a region named "Servicios"**; use `#servicios .pl-tabla-wrap`                                                      | Focusable scroller                                                                 | stays                   | `planes.vue:249-254`       |
  | header controls                    | see header table                                          | logo and nav are `/#…` full-page-load hrefs here (`base = '/'`)                                                                                                                                                 |                                                                                    | `public.home#…`         | `AppHeader.vue:25-36`      |
  | footer controls                    | see footer table                                          | "volver arriba" → `#portada` = `<main id="portada">`                                                                                                                                                            |                                                                                    | top of `/planes`        | `planes.vue:71-74`         |

- **States and rules:**
  - **Deep link by hash** (`planes.vue:58-65`, runs in `onMounted`, so only after hydration): the
    hash is URL-decoded; if it equals a membership or service code, the page calls
    `scrollIntoView()` on `#membresias` (for `MEM-*`) or `#servicios` (for `SRV-*`) and opens the
    checkout for that code. Valid codes: `MEM-01`, `MEM-02`, `MEM-03`, `SRV-01` … `SRV-08`,
    `SRV-09-1`, `SRV-09-2`. Any other hash (`#membresias`, `#terminos`, `#servicios`, unknown) does
    nothing here and is left to the browser / router scroll.
  - Closing the dialog does not change the URL, so the hash stays (`/planes#MEM-02`) and a reload
    opens the dialog again.
  - `contratar()` sets `seleccionado` to `null` and then to the code on the next tick so that
    choosing the same plan twice reopens the dialog (lines 53-56).
  - ≤ 760 px: services table header row hidden, rows become cards (CSS 658-698).
  - `<BriefModal />` at `planes.vue:384` names a component that does not exist (Observations 2).
- **Source:** `app/pages/planes.vue:1-390`.

### `planes.terminos` · Términos y condiciones (`/planes#terminos`)

- **Role(s):** `publico`.
- **Reached from:** `public.home#planes` via "condiciones y términos"; scrolling `/planes`. The
  same text is embedded in `planes.checkout.cobro`.
- **Identifying content:** label `planes.pagina.version` → "Versión TyC 2026.11"
  (`TERMINOS_VERSION`, `terminos.ts:7`); `<h2 id="t-tyc">` `planes.terminosTitulo` → "Términos y
  condiciones"; twelve `<h3>` clause titles: "1. Condiciones de pago", "2. Alcance del servicio",
  "3. Servicios y costos adicionales", "4. Modificaciones y solicitudes adicionales",
  "5. Membresías y servicios recurrentes", "6. Retrasos en los pagos, suspensión de actividades y
  cancelación por falta de pago", "7. Client Offboarding y acceso al portal", "8. Comunicaciones y
  notificaciones", "9. Recuperación de cuenta y recontratación", "10. Aprobaciones y entregables",
  "11. Impuestos y comprobantes fiscales", "12. Vigencia y aceptación".
- **Controls:** none.
- **Source:** `app/pages/planes.vue:366-381`; `app/components/molecules/TerminosTexto.vue:10-33`;
  `app/config/terminos.ts:7-150`.

### `planes.checkout.datos` · Checkout step 1 "Tus datos" (`paso = 1`)

The checkout is one native `<dialog class="pl-dlg" aria-labelledby="dlg-t">` opened with
`showModal()` (`PlanCheckout.vue:134-143,250-256`). Its accessible name is the current step's
`<h2 id="dlg-t">`. Screen ids map to the component's `paso` ref: `datos` = 1, `cobro` = 2,
`invitacion` = 3.

- **Role(s):** `publico`.
- **Reached from:** `planes.catalogo` via "contratar MEM-0N" or a service row's "contratar";
  `public.home#planes` via "contratar {nombre}" (deep link `/planes#<COD>`); `planes.checkout.cobro`
  via "regresar".
- **Identifying content:** dialog named `planes.checkout.paso1` → "Tus datos"; caption
  `planes.checkout.datosNota` → "A este correo llega la invitación a tu portal."; the plan summary.
- **Sections (present on all three steps, `PlanCheckout.vue:261-304`):**
  - Step list `ol[aria-label="Pasos"]` (`planes.checkout.pasos`): "Tus datos", "Ventanilla de
    cobro", "Invitación" (`paso1`..`paso3`); the current `<li>` has class `on`, earlier ones `ok`.
  - Summary: "{cod} · membresía" or "{cod} · servicio" (`planes.checkout.membresia` / `servicio`),
    the plan name in `<b>`, and the price: memberships "{precio} al mes + IVA" (e.g. "$12,000 al
    mes + IVA"), services "desde {min} + IVA" (e.g. "desde $7,500 + IVA").
- **Controls:**

  | Control                                  | Element                                                         | Locator                                                                                       | What it does (nav type)                                                                                                                                           | Leads to                           | Source                             |
  | ---------------------------------------- | --------------------------------------------------------------- | --------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------- | ---------------------------------- |
  | Cerrar                                   | `<button class="pl-x">` showing "×"                             | button · `planes.checkout.cerrar` → "Cerrar" (`aria-label`)                                   | `dialogRef.close()` → `close` event → parent sets `seleccionado = null`. Also closed by **Esc** (native) and by a click on the backdrop (`@click.self`, line 255) | `planes.catalogo`                  | `PlanCheckout.vue:145-150,261-268` |
  | Empresa o marca                          | `<input>` in `<label class="campo">`                            | textbox · `planes.checkout.empresa` → "Empresa o marca"                                       | field                                                                                                                                                             | —                                  | 321-327                            |
  | Nombre de contacto                       | `<input>`                                                       | textbox · `planes.checkout.contacto` → "Nombre de contacto"                                   | field                                                                                                                                                             | —                                  | 328-334                            |
  | Correo                                   | `<input type="email">`                                          | textbox · `planes.checkout.correo` → "Correo"                                                 | field                                                                                                                                                             | —                                  | 335-342                            |
  | WhatsApp                                 | `<input type="tel">`                                            | textbox · _literal_ "WhatsApp"                                                                | field                                                                                                                                                             | —                                  | 343-351                            |
  | Giro del negocio                         | `<input>`                                                       | textbox · `planes.checkout.giro` → "Giro del negocio"                                         | field                                                                                                                                                             | —                                  | 352-357                            |
  | Ciudad                                   | `<input>`                                                       | textbox · `planes.checkout.ciudad` → "Ciudad"                                                 | field                                                                                                                                                             | —                                  | 358-363                            |
  | ¿Qué quieres lograr?                     | `<textarea rows="2">`                                           | textbox · "¿Qué quieres lograr? opcional" (`planes.checkout.objetivo` + `opcional`)           | field                                                                                                                                                             | —                                  | 364-372                            |
  | Necesito factura                         | `<input type="checkbox">`                                       | checkbox · `planes.checkout.factura` → "Necesito factura"                                     | Shows / hides the four fiscal fields (`v-if="datos.factura"`)                                                                                                     | —                                  | 373-379                            |
  | Razón social                             | `<input>` (only when factura)                                   | textbox · `planes.checkout.razon` → "Razón social"                                            | field                                                                                                                                                             | —                                  | 384-387                            |
  | RFC                                      | `<input maxlength="13">` (only when factura)                    | textbox · _literal_ "RFC"                                                                     | field                                                                                                                                                             | —                                  | 388-394                            |
  | Código postal fiscal                     | `<input maxlength="5" inputmode="numeric">` (only when factura) | textbox · `planes.checkout.cp` → "Código postal fiscal"                                       | field                                                                                                                                                             | —                                  | 395-401                            |
  | Uso de CFDI                              | `<select>` (only when factura)                                  | combobox · `planes.checkout.uso` → "Uso de CFDI"                                              | Options (_literal_): "G03 · Gastos en general" (default), "I04 · Equipo de cómputo", "S01 · Sin efectos fiscales"                                                 | —                                  | 402-409                            |
  | ¿Te atendió alguien de ventas?           | `<input>`                                                       | textbox · "¿Te atendió alguien de ventas? opcional" (`planes.checkout.vendedor` + `opcional`) | field                                                                                                                                                             | —                                  | 411-418                            |
  | Leí qué incluye y qué no incluye el plan | `<input type="checkbox" required>`                              | checkbox · `planes.checkout.leiAlcance` → "Leí qué incluye y qué no incluye el plan"          | field                                                                                                                                                             | —                                  | 419-426                            |
  | continuar a la ventanilla de cobro       | `<button type="submit" class="pill pill--solid">`               | button · `planes.checkout.continuar` → "continuar a la ventanilla de cobro"                   | Submits the form → `enviarDatos()`                                                                                                                                | `planes.checkout.cobro` when valid | 155-186,435-440                    |

- **Form (`<form novalidate @submit.prevent="enviarDatos">`, lines 307-442).** `novalidate` means
  the browser's own `required` / `type="email"` checks never run; only the rules below apply.

  | Field (`datos.*`) | Label key → value                                                            | Input                                                                     | Required          | Rule                                                 | Error key → text                                                                                                  |
  | ----------------- | ---------------------------------------------------------------------------- | ------------------------------------------------------------------------- | ----------------- | ---------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
  | `empresa`         | `planes.checkout.empresa` → "Empresa o marca"                                | text, `autocomplete="organization"`, `required` attr                      | Yes               | non-blank after trim                                 | `planes.checkout.errFaltan` → "Falta el nombre de la empresa o del contacto."                                     |
  | `contacto`        | `planes.checkout.contacto` → "Nombre de contacto"                            | text, `autocomplete="name"`, `required` attr                              | Yes               | non-blank after trim                                 | same `errFaltan`                                                                                                  |
  | `correo`          | `planes.checkout.correo` → "Correo"                                          | `type="email"`, `autocomplete="email"`, `required` attr                   | Yes               | trimmed value matches `/^[^\s@]+@[^\s@]+\.[^\s@]+$/` | `planes.checkout.errCorreo` → "Revisa el correo: ahí llega tu invitación."                                        |
  | `whatsapp`        | _literal_ "WhatsApp"                                                         | `type="tel"`, placeholder `planes.checkout.diezDigitos` → "10 dígitos"    | No                | if non-blank, must contain at least 10 digits        | `planes.checkout.errWhatsapp` → "El WhatsApp debe tener 10 dígitos."                                              |
  | `giro`            | `planes.checkout.giro` → "Giro del negocio"                                  | text, placeholder `giroEj` → "Ej. cafetería, inmobiliaria, distribuidora" | No                | none                                                 | —                                                                                                                 |
  | `ciudad`          | `planes.checkout.ciudad` → "Ciudad"                                          | text, `autocomplete="address-level2"`                                     | No                | none                                                 | —                                                                                                                 |
  | `objetivo`        | `planes.checkout.objetivo` → "¿Qué quieres lograr?" (+ "opcional")           | textarea                                                                  | No                | none                                                 | —                                                                                                                 |
  | `factura`         | `planes.checkout.factura` → "Necesito factura"                               | checkbox, default off                                                     | No                | —                                                    | —                                                                                                                 |
  | `razon`           | `planes.checkout.razon` → "Razón social"                                     | text                                                                      | Only if `factura` | non-blank                                            | `planes.checkout.errFactura` → "Para facturar necesitamos razón social, un RFC válido y el código postal fiscal." |
  | `rfc`             | _literal_ "RFC"                                                              | text, `maxlength="13"`                                                    | Only if `factura` | matches `/^[A-ZÑ&]{3,4}\d{6}[A-Z0-9]{3}$/i`          | same `errFactura`                                                                                                 |
  | `cp`              | `planes.checkout.cp` → "Código postal fiscal"                                | text, `maxlength="5"`                                                     | Only if `factura` | exactly 5 digits                                     | same `errFactura`                                                                                                 |
  | `uso`             | `planes.checkout.uso` → "Uso de CFDI"                                        | select, default "G03 · Gastos en general"                                 | —                 | none                                                 | —                                                                                                                 |
  | `vendedor`        | `planes.checkout.vendedor` → "¿Te atendió alguien de ventas?" (+ "opcional") | text, placeholder `vendedorEj` → "Nombre de tu ejecutivo o asesor"        | No                | none                                                 | —                                                                                                                 |
  | `acepto`          | `planes.checkout.leiAlcance` → "Leí qué incluye y qué no incluye el plan"    | checkbox, `required` attr                                                 | Yes               | must be checked                                      | `planes.checkout.errAcepto` → "Confirma que leíste las condiciones del plan."                                     |

  Submit, step by step (`enviarDatos`, lines 155-186). The checks run in this order and the first
  failure sets the single error line `<p class="pl-err" role="alert">` (lines 428-433) and stops:
  1. `empresa` or `contacto` blank → `errFaltan`.
  2. `correo` fails the pattern → `errCorreo`.
  3. `whatsapp` non-blank with fewer than 10 digits → `errWhatsapp`.
  4. `factura` on and (`razon` blank, or `rfc` fails, or `cp` not 5 digits) → `errFactura`.
  5. `acepto` off → `errAcepto`.
  6. Otherwise: clear the error; build `referencia` =
     `` `OS-${cod with its first "-" removed}-${last 5 digits of Date.now()}` `` (e.g.
     "OS-MEM02-48213", "OS-SRV09-1-48213"); set `vence` to today + 7 days; reset `aceptoTyc` to
     false; `paso = 2`. No network request.

- **States and rules:**
  - Opening (`watch` on `cod`, lines 134-143): `paso = 1`, error cleared, payment method =
    "en-linea" if `planesPagoUrl` is set, else "spei". **`datos` is not reset**: values typed
    earlier, including the `acepto` checkbox, persist while the page stays loaded and are lost on
    reload (no storage).
  - The error paragraph is always in the DOM (empty when there is no error).
- **Source:** `app/components/organisms/PlanCheckout.vue:93-186,249-442`.

### `planes.checkout.cobro` · Checkout step 2 "Ventanilla de cobro" (`paso = 2`)

- **Role(s):** `publico`.
- **Reached from:** `planes.checkout.datos` via "continuar a la ventanilla de cobro" (valid form).
- **Identifying content:** dialog named `planes.checkout.paso2` → "Ventanilla de cobro"; legend
  `planes.checkout.formaPago` → "Forma de pago"; `planes.checkout.totalHoy` → "Total a pagar hoy".
- **Sections:**
  - Breakdown (`div.pl-desglose`, lines 457-479):
    memberships: "{nombre} · primer mes" (`primerMes`) with note `renueva` → "Se renueva cada
    mes."; subtotal = monthly price. Services: "{nombre} · anticipo 50%" (`anticipo`) with note
    `precioBase` → "Precio base {min}. Si tu alcance requiere más, lo confirmamos contigo antes de
    empezar."; subtotal = 50 % of `min`. Then _literal_ "IVA 16%" and "Total a pagar hoy".
    Examples: MEM-02 → "$12,000", "$1,920", "$13,920"; SRV-01 → "$3,750", "$600", "$4,350".
  - Payment methods (`<fieldset class="pl-metodos">`).
  - SPEI block (only when SPEI is selected, lines 506-516): `planes.checkout.clabe` → "CLABE para
    transferir"; a `TbdChip` with `planes.checkout.clabePendiente` → **"POR DEFINIR: CLABE de
    Orpheus Studio"**; "Referencia: {referencia}"; `planes.checkout.fechaLimite` → "Fecha límite de
    pago: {fecha}. Después de esa fecha aplica el proceso de pagos vencidos de los términos." with
    `{fecha}` = today + 7 days formatted `es-MX` long (e.g. "3 de enero de 2027").
  - Scope `<details>` and the terms region (below).
- **Controls:**

  | Control                             | Element                                                               | Locator                                                                                                                                                                                                                               | What it does (nav type)                                                                                                                                                                                                                                                                                                                               | Leads to                              | Source                     |
  | ----------------------------------- | --------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------- | -------------------------- |
  | Cerrar                              | as in step 1                                                          | button · "Cerrar"                                                                                                                                                                                                                     | closes the dialog                                                                                                                                                                                                                                                                                                                                     | `planes.catalogo`                     | `PlanCheckout.vue:261-268` |
  | Pago en línea                       | `<input type="radio" value="en-linea">` in a `<label>`                | radio · name starts with `planes.checkout.enLinea` → "Pago en línea" (the label also contains the note). Use `getByRole('radio', { name: /Pago en línea/ })`                                                                          | Selects the method. **`disabled` when `planesPagoUrl` is empty** (the default); the label gets class `off` and the note is `enLineaPendiente` → "Muy pronto. Por ahora puedes pagar por transferencia." With a URL the note is `enLineaNota` → "Tarjeta de crédito o débito en la pasarela segura. Tus datos de tarjeta nunca pasan por esta página." | stays                                 | 482-494                    |
  | Transferencia SPEI                  | `<input type="radio" value="spei">`                                   | radio · name starts with `planes.checkout.spei` → "Transferencia SPEI" (+ note `speiNota` → "Te damos la CLABE y confirmamos tu pago en 1 día hábil.")                                                                                | Selects SPEI; shows the SPEI block                                                                                                                                                                                                                                                                                                                    | stays                                 | 495-504                    |
  | Qué incluye y qué no incluye {plan} | `<details class="pl-alcance"><summary>`                               | `getByText('Qué incluye y qué no incluye {nombre}')`, e.g. "Qué incluye y qué no incluye Marketing, Content & Positioning" (`planes.checkout.queIncluye`)                                                                             | Expands two lists headed "Incluye" and "No incluye"                                                                                                                                                                                                                                                                                                   | stays                                 | 517-551                    |
  | Terms scroller                      | `div.pl-tyc[role="region"][tabindex="0"]`                             | region · `planes.terminosTitulo` → "Términos y condiciones"                                                                                                                                                                           | Focusable scroll box with the twelve clauses                                                                                                                                                                                                                                                                                                          | stays                                 | 554-561                    |
  | Acepto los Términos y condiciones…  | `<input type="checkbox">`                                             | checkbox · "Acepto los Términos y condiciones (TyC 2026.11). Los avisos y documentos llegan a {correo}." (`planes.checkout.aceptoTyc` + the typed e-mail). Use `getByRole('checkbox', { name: /Acepto los Términos y condiciones/ })` | field                                                                                                                                                                                                                                                                                                                                                 | —                                     | 562-570                    |
  | regresar                            | `<button type="button" class="pill">`                                 | button · `planes.checkout.regresar` → "regresar"                                                                                                                                                                                      | `paso = 1` (the error text is not cleared)                                                                                                                                                                                                                                                                                                            | `planes.checkout.datos`               | 579-585                    |
  | ya transferí                        | `<button type="submit" class="pill pill--cta">` when SPEI is selected | button · `planes.checkout.yaTransferi` → "ya transferí"                                                                                                                                                                               | Submits → `cobrar()`                                                                                                                                                                                                                                                                                                                                  | `planes.checkout.invitacion`          | 586-595                    |
  | pagar {total}                       | same button when "Pago en línea" is selected                          | button · `planes.checkout.pagar` + total → e.g. "pagar $13,920"                                                                                                                                                                       | Submits → `cobrar()` → `window.location.href = planesPagoUrl`                                                                                                                                                                                                                                                                                         | `external` payment gateway (same tab) | 188-197,586-595            |

- **Form (`<form novalidate @submit.prevent="cobrar">`, lines 445-597).** One rule: the terms
  checkbox must be checked, else `planes.checkout.errTyc` → "Para continuar acepta los Términos y
  condiciones." in `<p class="pl-err" role="alert">` (572-577).

  Submit, step by step (`cobrar`, lines 188-246):
  1. Terms not accepted → `errTyc`, stop.
  2. Clear the error.
  3. If the method is "en-linea" and `planesPagoUrl` is non-empty → set `window.location.href` to
     it and stop. No webhook, no step 3.
  4. Otherwise build the `plan.contratado` record (section 4).
  5. If `planesWebhookUrl` is non-empty → `fetch(url, { method: 'POST', headers: { 'Content-Type':
'application/json' }, body })`; on resolve set `enviado = true`; on a thrown error set the
     error to `planes.checkout.errAviso` → "Tu solicitud quedó registrada, pero no pudimos avisar
     al equipo. Escríbenos a admin@orpheustudio.com." If the URL is empty nothing is sent.
  6. `paso = 3` in every case of 4 and 5.

- **States and rules:** with both runtime values empty (the defaults) SPEI is preselected and is
  the only usable method, the submit button reads "ya transferí", and step 3 is reached with no
  network request at all.
- **Source:** `app/components/organisms/PlanCheckout.vue:121-132,188-246,444-597`.

### `planes.checkout.invitacion` · Checkout step 3 "Invitación" (`paso = 3`)

- **Role(s):** `publico`.
- **Reached from:** `planes.checkout.cobro` via "ya transferí".
- **Identifying content:** dialog named `planes.checkout.recibimos` → "Recibimos tu solicitud"
  (the step list still labels this step "Invitación"); one of
  `planes.checkout.listoEnviado` → "En cuanto confirmemos tu pago te enviamos la invitación al
  portal a {correo}." (webhook call resolved) or `planes.checkout.listoSinEnvio` → "El equipo te
  contactará en {correo} para confirmar tu pago y enviarte la invitación al portal." (no webhook
  URL, or the call threw), followed by "Referencia: {referencia}."; the list `sig1` → "Abre la
  invitación y crea tu contraseña.", `sig2` → "En tu portal empieza por el brief del negocio: con
  eso preparamos tu diagnóstico.", `sig3` → "Agendamos contigo la primera sesión."
- **Controls:**

  | Control         | Element                                    | Locator                                             | What it does (nav type) | Leads to          | Source                     |
  | --------------- | ------------------------------------------ | --------------------------------------------------- | ----------------------- | ----------------- | -------------------------- |
  | Cerrar          | as in step 1                               | button · "Cerrar"                                   | closes the dialog       | `planes.catalogo` | `PlanCheckout.vue:261-268` |
  | volver al sitio | `NuxtLink class="pill pill--solid" to="/"` | link · `planes.checkout.volver` → "volver al sitio" | `NuxtLink`              | `public.home`     | 636-642                    |

- **States and rules:** `<p class="pl-err" role="alert">` with `errAviso` is rendered only if the
  webhook call threw (lines 624-630). `{correo}` is shown exactly as typed.
- **Source:** `app/components/organisms/PlanCheckout.vue:599-643`.

---

### Shared chrome · brief shell (`BriefShell`)

Wraps every `/brief/*` page. Full-height dark surface; sticky top bar. No site header or footer.

- **Top bar text:** `brandConfig.name` → "Orpheus Studio"; section label: `brief.title` → "Client
  Brief" on `/brief` and the six steps, _literal_ "Client Brief · Agenda" on `/brief/agenda`,
  "Client Brief · Listo" on `/brief/gracias` (`BriefShell.vue:27-33`).

| Control             | Element                                                                | Locator                                                | What it does (nav type)                                                                                                                                                                                                                                                                  | Leads to      | Source                                           |
| ------------------- | ---------------------------------------------------------------------- | ------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------- | ------------------------------------------------ |
| descartar borrador  | `<button class="brief-discard">`, rendered only while `store.hasDraft` | button · `brief.discard` → "descartar borrador"        | Opens the browser's `window.confirm(brief.discardConfirm)` → "¿Descartar lo que has escrito? No se puede deshacer." If accepted: `store.discardDraft()` (removes the saved draft, empties the answers, the appointment and the error) then `navigateTo('/brief')`. If dismissed: nothing | `brief.intro` | `BriefShell.vue:38-42,54-61`; `brief.ts:130-135` |
| volver al sitio (×) | `NuxtLink to="/" class="brief-cerrar"` (icon only)                     | link · `brief.exit` → "volver al sitio" (`aria-label`) | `NuxtLink`. Does not reset the store or the draft                                                                                                                                                                                                                                        | `public.home` | `BriefShell.vue:62-76`                           |

- **Draft restore:** there is no "restore" control. `onMounted(() => store.restoreDraft())`
  (`BriefShell.vue:36`) silently loads a saved draft once per page load (4b).
- **Source:** `app/components/organisms/BriefShell.vue:1-82`.

### `brief.intro` · Client Brief intro (`/brief`)

- **Role(s):** `publico`.
- **Reached from:** header "agenda tu diagnóstico" (any page with the header);
  `public.home#contacto` via "agenda tu diagnóstico"; `brief.step.contacto` via "volver al inicio";
  any brief screen via "descartar borrador".
- **Identifying content:** `<h1 class="b-h1">` _literal_ "Client" + `<span class="l2">` "Brief"
  (the span is `display: block`; DOM text is "ClientBrief", so match `/Client\s*Brief/`);
  `brief.intro` → "Este brief nos ayuda a entender tu negocio antes de la primera sesión.
  Respóndelo con calma y con tus propias palabras: entre más claro lo tengamos, mejor será la
  propuesta."; `brief.help` → "Son 6 secciones cortas y al final eliges el día de tu diagnóstico.
  Te toma unos 10 minutos."
- **Controls:**

  | Control            | Element                                     | Locator                                                                           | What it does (nav type)         | Leads to              | Source                     |
  | ------------------ | ------------------------------------------- | --------------------------------------------------------------------------------- | ------------------------------- | --------------------- | -------------------------- |
  | empezar el brief → | `<button type="button" class="b-btn prim">` | button · `brief.start` → "empezar el brief" (the name also carries the "→" glyph) | `navigateTo('/brief/contacto')` | `brief.step.contacto` | `BriefIntro.vue:7-9,18-24` |
  | shell controls     | see the shell table                         |                                                                                   |                                 |                       |                            |

- **States and rules:** none.
- **Source:** `app/pages/brief/index.vue:1-11`; `app/components/molecules/BriefIntro.vue:1-27`.

### `brief.step.<slug>` · Brief form steps (`/brief/<slug>`)

Six screens share `BriefStepForm`. The screen id uses the route param; the store's internal step id
is in parentheses (`briefRoute.ts:9-16`, order `briefFields.ts:128-135`).

| #   | Screen id                | URL                  | Internal id  | `<h2>` (number + `brief.steps.<id>.title`) | Help (`brief.steps.<id>.help`)                           |
| --- | ------------------------ | -------------------- | ------------ | ------------------------------------------ | -------------------------------------------------------- |
| 1   | `brief.step.contacto`    | `/brief/contacto`    | `contact`    | "01 Contacto"                              | "Para saber con quién hablamos y por dónde escribirte."  |
| 2   | `brief.step.negocio`     | `/brief/negocio`     | `business`   | "02 Tu negocio"                            | "Lo básico para entender qué haces y para quién."        |
| 3   | `brief.step.situacion`   | `/brief/situacion`   | `situation`  | "03 Situación actual"                      | "Cómo trabajas hoy y qué canales ya usas."               |
| 4   | `brief.step.necesidades` | `/brief/necesidades` | `needs`      | "04 Necesidades"                           | "Marca todo lo que te interese, aunque no estés seguro." |
| 5   | `brief.step.objetivos`   | `/brief/objetivos`   | `goals`      | "05 Objetivos"                             | "Dónde quieres estar y cómo lo vamos a medir."           |
| 6   | `brief.step.inversion`   | `/brief/inversion`   | `investment` | "06 Inversión y tiempos"                   | "Nos ayuda a proponerte algo que sí puedas arrancar."    |

- **Role(s):** `publico`.
- **Reached from:** the previous step via "siguiente"; the next step via "← anterior";
  `brief.intro` via "empezar el brief" (step 1); `brief.agenda` via "← revisar brief" (step 6).
  **Also by typing the URL: there is no guard** (`[step].vue:7-10` only rejects unknown slugs).
- **Identifying content:** progress line _literal_ "Paso {n} de 6" plus the step title
  (`BriefProgress.vue:39-44`); the `<h2>` and help text from the table.
- **Sections:** progress dots (`aria-hidden="true"`); heading; help; the form.
- **Controls (common to all six):**

  | Control                            | Element                                                                                                   | Locator                                                                                                                                                                                                                                    | What it does (nav type)                                                                                            | Leads to                | Source                                                   |
  | ---------------------------------- | --------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------ | ----------------------- | -------------------------------------------------------- |
  | volver al inicio (step 1)          | `<button type="button" class="b-btn link">`                                                               | button · `brief.back` → "volver al inicio"                                                                                                                                                                                                 | Clears `store.error`, `navigateTo('/brief')`. No validation                                                        | `brief.intro`           | `BriefStepForm.vue:25-28,117-123`; `briefRoute.ts:31-34` |
  | ← anterior (steps 2 to 6)          | same button                                                                                               | button · `brief.previous` → "← anterior"                                                                                                                                                                                                   | Clears `store.error`, `navigateTo` the previous step. No validation                                                | previous `brief.step.*` | same                                                     |
  | siguiente → (steps 1 to 5)         | `<button type="submit" class="b-btn prim">`                                                               | button · `brief.next` → "siguiente" (the name also carries "→")                                                                                                                                                                            | Submits the form → `onSubmit()`. Pressing Enter in a text field does the same                                      | next `brief.step.*`     | `BriefStepForm.vue:17-23,124-130`; `briefRoute.ts:37-42` |
  | enviar y elegir horario → (step 6) | same button                                                                                               | button · `brief.submit` → "enviar y elegir horario"                                                                                                                                                                                        | Submits → `onSubmit()` → `store.submit()` → navigate                                                               | `brief.agenda`          | same; `brief.ts:110-113`                                 |
  | Text field (pattern)               | `BaseInput`: `<label :for>` + `<input :id>` (ids from `useId()`, not stable)                              | textbox · the label text. Required fields render the label as "{label} _" (e.g. "Nombre completo _"), so use the default substring match, not `exact`                                                                                      | Writes `store.respuestas[id]` on `input`                                                                           | —                       | `BaseInput.vue:27-47`; `BriefStepForm.vue:70-85`         |
  | Textarea (pattern)                 | `BaseTextarea`: `<label :for>` + `<textarea :id>`                                                         | textbox · the label text                                                                                                                                                                                                                   | Writes `store.respuestas[id]` on `input`                                                                           | —                       | `BaseTextarea.vue:13-30`; `BriefStepForm.vue:86-95`      |
  | Pill (pattern)                     | `PillGroup`: `<fieldset class="b-grupo"><legend>` + `<button type="button" class="b-pill" :aria-pressed>` | group · the legend (multi-select legends end with _literal_ " · puedes elegir varias"); button · the option text. **Use `exact: true` for options** ("IA" is a substring of "estrategia"; "$10,000 a $20,000" overlaps "menos de $10,000") | Single-select: sets the value (clicking the pressed pill again keeps it pressed). Multi-select: toggles the option | —                       | `PillGroup.vue:15-49`; `BriefStepForm.vue:96-107`        |
  | shell controls                     | see the shell table                                                                                       |                                                                                                                                                                                                                                            |                                                                                                                    |                         |                                                          |

- **Fields per step** (`app/config/briefFields.ts:21-126`; label keys under `brief.steps.<id>.fields`):

  | Step        | Store field     | Label key → value                                                                                      | Input                                                                                                                                        | Placeholder                                                               | Required                 |
  | ----------- | --------------- | ------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- | ------------------------ |
  | contacto    | `nombre`        | `name` → "Nombre completo"                                                                             | text                                                                                                                                         | —                                                                         | **Yes** (asterisk)       |
  | contacto    | `puesto`        | `role` → "Puesto"                                                                                      | text                                                                                                                                         | —                                                                         | No                       |
  | contacto    | `empresa`       | `company` → "Empresa"                                                                                  | text                                                                                                                                         | —                                                                         | **Yes** (asterisk)       |
  | contacto    | `ciudad`        | `city` → "Ciudad"                                                                                      | text                                                                                                                                         | —                                                                         | No                       |
  | contacto    | `correo`        | `email` → "Correo"                                                                                     | `type="email"`, `autocomplete="email"`                                                                                                       | —                                                                         | One of correo / whatsapp |
  | contacto    | `whatsapp`      | `whatsapp` → "WhatsApp"                                                                                | `type="tel"`, `autocomplete="tel"`                                                                                                           | —                                                                         | One of correo / whatsapp |
  | contacto    | `web`           | `website` → "Sitio web o redes"                                                                        | text                                                                                                                                         | `websitePlaceholder` → "@tunegocio o tusitio.com"                         | No                       |
  | negocio     | `giro`          | `industry` → "Giro o industria"                                                                        | text                                                                                                                                         | —                                                                         | No                       |
  | negocio     | `anios`         | `yearsOperating` → "Años operando"                                                                     | text                                                                                                                                         | —                                                                         | No                       |
  | negocio     | `equipo`        | `teamSize` → "Tamaño del equipo"                                                                       | pills, single: `teamSizeOptions` → "solo yo", "2 a 5 personas", "6 a 20 personas", "más de 20"                                               | —                                                                         | No                       |
  | negocio     | `ticket`        | `averageTicket` → "Ticket promedio"                                                                    | text                                                                                                                                         | `averageTicketPlaceholder` → "Lo que gasta un cliente en una compra"      | No                       |
  | negocio     | `productos`     | `mainProducts` → "Productos o servicios principales"                                                   | textarea                                                                                                                                     | —                                                                         | No                       |
  | negocio     | `cliente_ideal` | `idealClient` → "¿Quién es tu cliente ideal?"                                                          | textarea                                                                                                                                     | —                                                                         | No                       |
  | situacion   | `motivo`        | `reason` → "¿Qué te trajo con nosotros?"                                                               | textarea                                                                                                                                     | —                                                                         | No                       |
  | situacion   | `canales`       | `channels` → "Canales que usas hoy" (legend "Canales que usas hoy · puedes elegir varias")             | pills, multi: `channelOptions` → "Instagram", "Facebook", "TikTok", "WhatsApp Business", "sitio web", "tienda física", "marketplace", "otro" | —                                                                         | No                       |
  | situacion   | `herramientas`  | `tools` → "Herramientas que ya usas"                                                                   | text                                                                                                                                         | `toolsPlaceholder` → "CRM, ERP, punto de venta, hojas de cálculo"         | No                       |
  | necesidades | `servicios`     | `services` → "¿En qué te podemos ayudar?" (legend "¿En qué te podemos ayudar? · puedes elegir varias") | pills, multi: `serviceOptions` → "estrategia", "contenido", "IA", "automatización", "desarrollo web", "marca"                                | —                                                                         | No                       |
  | necesidades | `problema`      | `problem` → "El problema principal que quieres resolver"                                               | textarea                                                                                                                                     | —                                                                         | No                       |
  | necesidades | `intentado`     | `attempted` → "¿Qué has intentado antes y cómo te fue?"                                                | textarea                                                                                                                                     | —                                                                         | No                       |
  | objetivos   | `obj_3m`        | `goal3m` → "Objetivo a 3 meses"                                                                        | text                                                                                                                                         | —                                                                         | No                       |
  | objetivos   | `obj_12m`       | `goal12m` → "Objetivo a 12 meses"                                                                      | text                                                                                                                                         | —                                                                         | No                       |
  | objetivos   | `exito`         | `successMetric` → "¿Cómo sabremos que funcionó?"                                                       | text                                                                                                                                         | `successMetricPlaceholder` → "Ventas, citas, seguidores, tiempo ahorrado" | No                       |
  | inversion   | `inversion`     | `investmentRange` → "Rango de inversión mensual (MXN)"                                                 | pills, single: `investmentOptions` → "menos de $10,000", "$10,000 a $20,000", "$20,000 a $40,000", "más de $40,000", "aún no lo defino"      | —                                                                         | No                       |
  | inversion   | `arranque`      | `startDate` → "Fecha ideal de arranque"                                                                | text (not a date input)                                                                                                                      | —                                                                         | No                       |
  | inversion   | `decision`      | `decisionMaker` → "¿Quién toma la decisión?"                                                           | text                                                                                                                                         | —                                                                         | No                       |

  The `required` flag only draws the " \*" in the label; the `<input>` gets no `required` attribute
  (`BaseInput.vue:29-45`) and the form is `novalidate`.

- **Validation (`store.validateStep`, `brief.ts:71-91`; `validarContacto`, `clientBrief.ts:176-190`).**
  Only step `contacto` validates. The error goes into the always-present
  `<p class="b-error" role="alert">` (`BriefStepForm.vue:110-115`).
  1. Collect the missing labels, in this order: "Nombre completo" (`nombre` blank), "Empresa"
     (`empresa` blank), `brief.correoOWhatsapp` → "Correo o WhatsApp" (both `correo` and `whatsapp`
     blank). If any: `brief.requiredError` → "Para continuar falta {fields}." with the labels
     joined by ", ". All empty gives **"Para continuar falta Nombre completo, Empresa, Correo o
     WhatsApp."**
  2. Else, if `correo` is non-blank and does not match `/^[^\s@]+@[^\s@]+\.[^\s@]+$/`:
     `brief.emailError` → **"Revisa el correo: parece incompleto."**
  3. `whatsapp` has no format rule.
     Steps 2 to 6 always pass and clear the error.
- **Submit, step by step (`onSubmit`, `BriefStepForm.vue:17-23`):**
  1. `store.validateStep(step)`; stop if false.
  2. On step `inversion` only: `store.submit()` = POST the `brief_enviado` event to the brief
     webhook (not awaited, errors swallowed) and delete the saved draft (`brief.ts:94-113`).
  3. `await navigateTo(next)`: the next step, or `/brief/agenda` after `inversion`.
- **States and rules:**
  - Answers live in the Pinia store, so they survive moving between steps and back; they are
    debounce-saved to `localStorage` (4b).
  - No step checks that earlier steps were completed. Opening `/brief/negocio` … `/brief/inversion`
    directly skips the contact validation entirely; "enviar y elegir horario" then sends
    `brief_enviado` with empty contact fields (Observations 5).
  - The error text stays in the store until the next validation or a "back" click.
- **Source:** `app/pages/brief/[step].vue:1-20`; `app/components/molecules/BriefStepForm.vue:1-134`,
  `BriefProgress.vue:10-46`, `PillGroup.vue:1-49`; `app/components/atoms/BaseInput.vue:10-47`,
  `BaseTextarea.vue:7-30`; `app/config/briefFields.ts:21-135`; `app/utils/briefRoute.ts:9-42`.

### `brief.agenda` · Agenda tu diagnóstico (`/brief/agenda`)

- **Role(s):** `publico`.
- **Reached from:** `brief.step.inversion` via "enviar y elegir horario". Also by URL (no guard).
- **Identifying content:** top bar "Client Brief · Agenda"; `<h2>` _literal_ "07" +
  `brief.schedule.title` → "07 Agenda tu diagnóstico"; `brief.schedule.help` → "Elige día y hora
  para tu sesión de 60 minutos por videollamada. Horario de Querétaro." (`{duration}` =
  `BRIEF_DURACION_MIN` = 60). No progress bar on this screen.
- **Sections:** day pills; hour pills; the chosen slot summary; actions; optional agenda link.
- **Controls:**

  | Control                          | Element                                                                                                                                     | Locator                                                                                                                                                                                                                                           | What it does (nav type)                                                                                                                                                                                                                                         | Leads to                             | Source                                     |
  | -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------ | ------------------------------------------ |
  | Day pill (×10)                   | `PillGroup` single-select; `<button class="b-pill" :aria-pressed>`                                                                          | group · `brief.schedule.diaLabel` → "Día"; buttons named with the short date (see rules). Prefer `getByRole('group', { name: 'Día' }).getByRole('button').nth(i)`                                                                                 | `store.pickDia(date)`                                                                                                                                                                                                                                           | stays                                | `BriefSchedule.vue:15-24,58-63`            |
  | Hour pill (×6)                   | `PillGroup` single-select                                                                                                                   | group · `brief.schedule.horaLabel` → "Hora"; buttons "10:00", "11:00", "12:00", "13:00", "16:00", "17:00" (`BRIEF_HORARIOS`, `clientBrief.ts:10`)                                                                                                 | `store.pickHora(hora)`                                                                                                                                                                                                                                          | stays                                | `BriefSchedule.vue:26-29,64-69`            |
  | ← revisar brief                  | `<button type="button" class="b-btn link">`                                                                                                 | button · `brief.schedule.backToReview` → "← revisar brief"                                                                                                                                                                                        | `navigateTo('/brief/inversion')`, no validation                                                                                                                                                                                                                 | `brief.step.inversion`               | `BriefSchedule.vue:11-13,80-86`            |
  | agendar en Google Calendar →     | `<a class="b-btn prim" target="_blank" rel="noopener" :aria-disabled>`; `href` is **absent** until a day and an hour are chosen             | While disabled it has no `href`, so it has **no link role**: use `page.getByText('agendar en Google Calendar')` or `a.b-btn.prim` and assert `aria-disabled="true"`. Once enabled: link · `brief.schedule.gcalCta` → "agendar en Google Calendar" | Disabled: `preventDefault()`, nothing happens. Enabled: (1) the browser opens the Google Calendar URL in a new tab; (2) `store.confirmarCita()` POSTs `cita_agendada` to the brief webhook; (3) after 300 ms `navigateTo('/brief/gracias')` in the original tab | `brief.gracias` + `external` new tab | `BriefSchedule.vue:36-45,87-96`            |
  | abre la agenda de Orpheus Studio | `<a class="b-link" target="_blank" rel="noopener">`, rendered only when `briefAgendaUrl` is non-empty (default: empty, so **not rendered**) | link · `brief.schedule.agendaLinkText` → "abre la agenda de Orpheus Studio"; preceded by `agendaPrompt` → "¿Prefieres ver mis horarios libres?"                                                                                                   | `external` to `runtimeConfig.public.briefAgendaUrl`, new tab                                                                                                                                                                                                    | external                             | `BriefSchedule.vue:98-110`; `brief.ts:154` |
  | shell controls                   | see the shell table                                                                                                                         |                                                                                                                                                                                                                                                   |                                                                                                                                                                                                                                                                 |                                      |                                            |

- **States and rules:**
  - Days: the next 10 weekdays (Monday to Friday; no holiday handling) after today's date in
    `America/Mexico_City` (`diasHabiles`, `clientBrief.ts:17-43`). Labels come from
    `Intl.DateTimeFormat('es-MX', { weekday: 'short', day: 'numeric', month: 'short', timeZone })`
    with every "." removed (`fmtCorto`, lines 65-74), e.g. "lun, 28 dic" (example shape inferred
    from `Intl`; the exact string depends on the runtime's locale data, so compute it in the test
    or select by index).
  - Nothing is preselected. When both are chosen, `<div class="b-cita" aria-live="polite">` shows
    "{long date} · {hora}", e.g. "lunes, 28 de diciembre · 10:00" (`fmtLargo`, lines 77-84).
  - Calendar URL (`linkCalendario`, `clientBrief.ts:140-159`):
    `https://calendar.google.com/calendar/render?action=TEMPLATE&text=…&dates=YYYYMMDDTHHMM00/YYYYMMDDTHHMM00&ctz=America/Mexico_City&details=…&location=Videollamada&add=<briefCorreoOrpheus>`.
    `text` is "Diagnóstico · Orpheus Studio" plus " × {empresa}" when the company is filled; the end
    time is start + 60 min; `details` is a fixed sentence plus a summary of the answers; `add` is
    omitted when `briefCorreoOrpheus` is empty.
  - The appointment (`cita`) is kept in memory only; it is never written to `localStorage`
    (`brief.ts:34-37`).
- **Source:** `app/pages/brief/agenda.vue:1-9`; `app/components/molecules/BriefSchedule.vue:1-112`;
  `app/utils/clientBrief.ts:10-84,140-159`.

### `brief.gracias` · Gracias (`/brief/gracias`)

- **Role(s):** `publico`.
- **Reached from:** `brief.agenda` via "agendar en Google Calendar" (after 300 ms). Also by URL.
- **Identifying content:** top bar "Client Brief · Listo"; `brief.thanks.eyebrow` → "Diagnóstico en
  camino"; `<h1>` _literal_ "Gracias," + `<span class="l2">` first name (first word of `nombre`),
  or `brief.thanks.defaultName` → "de verdad" when the name is empty (DOM text "Gracias,Ana" /
  "Gracias,de verdad"; match `/Gracias,\s*de verdad/`); `brief.thanks.body` → "Guarda el evento en
  tu Google Calendar para confirmar la cita{dateClause}. Con tu brief preparamos el diagnóstico."
  where `{dateClause}` is `brief.thanks.dateClause` → " del {date} a las {time}" (e.g. " del lunes,
  28 de diciembre a las 10:00") or empty when no slot is in memory; _literal_ "Build today, to
  inspire tomorrow."
- **Controls:**

  | Control                        | Element                                                                                         | Locator                                                                                                                      | What it does (nav type)                                                                                                                           | Leads to      | Source                                            |
  | ------------------------------ | ----------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- | ------------- | ------------------------------------------------- |
  | abrir Google Calendar otra vez | `<a class="b-btn" target="_blank" rel="noopener">`; `href` **absent** when no slot is in memory | With a slot: link · `brief.schedule.gcalCtaAgain` → "abrir Google Calendar otra vez". Without: no link role, use `getByText` | `external`: same Google Calendar URL, new tab. No click handler, so no webhook                                                                    | external      | `BriefThanks.vue:34-41`                           |
  | volver al portafolio →         | `<button type="button" class="b-btn prim">`                                                     | button · `brief.thanks.closeCta` → "volver al portafolio"                                                                    | "Finish": `store.finish()` empties answers, appointment and error in memory (the saved draft was already removed on submit) and `navigateTo('/')` | `public.home` | `BriefThanks.vue:20-23,42-48`; `brief.ts:142-146` |
  | shell controls                 | see the shell table                                                                             | the × link also leaves to `/` but does not call `finish()`                                                                   |                                                                                                                                                   |               |                                                   |

- **States and rules:** opened directly or after a reload the store is empty: the heading reads
  "Gracias," + "de verdad", the body has no date clause, and "abrir Google Calendar otra vez" has
  no `href` (dead control, Observations 7).
- **Source:** `app/pages/brief/gracias.vue:1-9`; `app/components/molecules/BriefThanks.vue:1-53`.

## 3. Navigation edges

`role: publico` on every line. "hdr" / "ftr" mark the shared header / footer; the header and footer
exist on `public.home`, `planes.catalogo` and `public.about`.

```
public.home -> public.home#portada | via: "Orpheus Studio, inicio" (hdr logo) | role: publico | when: always
public.home -> public.home#equipo | via: "nosotros" (hdr) | role: publico | when: viewport > 860px
public.home -> public.home#servicios | via: "servicios" (hdr) | role: publico | when: viewport > 860px
public.home -> public.home#casos | via: "portafolio" (hdr) | role: publico | when: viewport > 860px
public.home -> public.home#planes | via: "planes" (hdr) | role: publico | when: viewport > 860px
public.home -> public.home#enfoque | via: "metodología" (hdr) | role: publico | when: viewport > 860px
public.home -> public.home#contacto | via: "contacto" (hdr) | role: publico | when: viewport > 860px
public.home -> acceso.login | via: "acceso clientes" (hdr, href /portal) | role: publico | when: no session (redirect by Supabase middleware)
public.home -> brief.intro | via: "agenda tu diagnóstico" (hdr) | role: publico | when: always
planes.catalogo -> public.home#portada | via: "Orpheus Studio, inicio" (hdr logo, /#portada) | role: publico | when: always
planes.catalogo -> public.home#equipo | via: "nosotros" (hdr, /#equipo) | role: publico | when: viewport > 860px
planes.catalogo -> public.home#servicios | via: "servicios" (hdr, /#servicios) | role: publico | when: viewport > 860px
planes.catalogo -> public.home#casos | via: "portafolio" (hdr, /#casos) | role: publico | when: viewport > 860px
planes.catalogo -> public.home#planes | via: "planes" (hdr, /#planes) | role: publico | when: viewport > 860px
planes.catalogo -> public.home#enfoque | via: "metodología" (hdr, /#enfoque) | role: publico | when: viewport > 860px
planes.catalogo -> public.home#contacto | via: "contacto" (hdr, /#contacto) | role: publico | when: viewport > 860px
planes.catalogo -> acceso.login | via: "acceso clientes" (hdr) | role: publico | when: no session
planes.catalogo -> brief.intro | via: "agenda tu diagnóstico" (hdr) | role: publico | when: always
public.about -> public.home#portada | via: "Orpheus Studio, inicio" (hdr logo, /#portada) | role: publico | when: always
public.about -> public.home#equipo | via: "nosotros" (hdr, /#equipo) | role: publico | when: viewport > 860px
public.about -> public.home#servicios | via: "servicios" (hdr, /#servicios) | role: publico | when: viewport > 860px
public.about -> public.home#casos | via: "portafolio" (hdr, /#casos) | role: publico | when: viewport > 860px
public.about -> public.home#planes | via: "planes" (hdr, /#planes) | role: publico | when: viewport > 860px
public.about -> public.home#enfoque | via: "metodología" (hdr, /#enfoque) | role: publico | when: viewport > 860px
public.about -> public.home#contacto | via: "contacto" (hdr, /#contacto) | role: publico | when: viewport > 860px
public.about -> acceso.login | via: "acceso clientes" (hdr) | role: publico | when: no session
public.about -> brief.intro | via: "agenda tu diagnóstico" (hdr) | role: publico | when: always
public.about -> public.home | via: "← Back to Home" | role: publico | when: always
public.home -> planes.catalogo | via: "planes" (ftr) | role: publico | when: always
planes.catalogo -> planes.catalogo | via: "planes" (ftr) | role: publico | when: always
public.about -> planes.catalogo | via: "planes" (ftr) | role: publico | when: always
public.home -> acceso.login | via: "acceso clientes" (ftr) | role: publico | when: no session
planes.catalogo -> acceso.login | via: "acceso clientes" (ftr) | role: publico | when: no session
public.about -> acceso.login | via: "acceso clientes" (ftr) | role: publico | when: no session
public.home -> public.home#portada | via: "volver arriba" (ftr) | role: publico | when: always
planes.catalogo -> planes.catalogo | via: "volver arriba" (ftr, #portada = main) | role: publico | when: always
public.about -> (broken: #portada missing) | via: "volver arriba" (ftr) | role: publico | when: always
public.home -> external:mailto:admin@orpheustudio.com | via: "admin@orpheustudio.com" (ftr) | role: publico | when: always
public.home -> external:https://wa.me/524422820766 | via: "442 282 0766" (ftr, new tab) | role: publico | when: always
public.home#portada -> public.home#caso-hergom | via: deck card 01 "Hergom Chimenea" | role: publico | when: always
public.home#portada -> public.home#caso-lazona | via: deck card 02 "La Zona" | role: publico | when: card scrolled into the deck's visible range
public.home#portada -> public.home#caso-eurocantos | via: deck card 03 "Eurocantos" | role: publico | when: card scrolled into the deck's visible range
public.home#portada -> public.home#produccion | via: deck card 04 "Producción" | role: publico | when: card scrolled into the deck's visible range
public.home#portada -> public.home#proy-dopme | via: deck card 05 "DopMe" | role: publico | when: card scrolled into the deck's visible range
public.home#portada -> public.home#proy-ticketsaver | via: deck card 06 "TicketSaver" | role: publico | when: card scrolled into the deck's visible range
public.home#portada -> public.home#proy-candylabs | via: deck card 07 "CandyLabs" | role: publico | when: card scrolled into the deck's visible range
public.home#portada -> public.home#proy-trainon | via: deck card 08 "TrainOn" | role: publico | when: card scrolled into the deck's visible range
public.home#portada -> public.home#enfoque | via: "Enfoque y metodología" | role: publico | when: always
public.home#casos -> public.home#cat-estrategia | via: "Estrategia e innovación" | role: publico | when: always
public.home#casos -> public.home#cat-marketing | via: "Marketing y contenido" | role: publico | when: always
public.home#casos -> public.home#cat-ia | via: "IA y automatización" | role: publico | when: always
public.home#casos -> public.home#cat-desarrollo | via: "Software e integraciones" | role: publico | when: always
public.home#casos -> external:/portafolio/casos/hergom-*.jpg | via: "Ver captura completa: {label}" (new tab) | role: publico | when: always
public.home#casos -> external:/portafolio/casos/eurocantos-0-planeacion.jpg | via: "ver diagrama completo ↗" (new tab) | role: publico | when: slide 1 showing
public.home#casos -> external:/portafolio/produccion/*.jpg | via: "Ver foto completa: {caption}" (new tab) | role: publico | when: frame passes the active filter
public.home#planes -> planes.catalogo | via: "ver planes completos" | role: publico | when: always
public.home#planes -> planes.catalogo | via: "+ 3 más y qué no incluye" / "+ 4 más y qué no incluye" (/planes#membresias) | role: publico | when: always
public.home#planes -> planes.checkout.datos | via: "contratar {nombre}" (/planes#<COD>) | role: publico | when: after /planes hydrates
public.home#planes -> planes.terminos | via: "condiciones y términos" | role: publico | when: always
public.home#contacto -> brief.intro | via: "agenda tu diagnóstico" | role: publico | when: always
planes.catalogo -> planes.checkout.datos | via: "contratar MEM-01" / "contratar MEM-02" / "contratar MEM-03" | role: publico | when: after hydration
planes.catalogo -> planes.checkout.datos | via: "contratar" (in tr#SRV-…) | role: publico | when: after hydration
planes.checkout.datos -> planes.checkout.cobro | via: "continuar a la ventanilla de cobro" | role: publico | when: empresa, contacto, valid correo, acepto checked (and valid fiscal data if "Necesito factura")
planes.checkout.cobro -> planes.checkout.datos | via: "regresar" | role: publico | when: always
planes.checkout.cobro -> planes.checkout.invitacion | via: "ya transferí" | role: publico | when: terms accepted and method SPEI
planes.checkout.cobro -> external:<planesPagoUrl> | via: "pagar {total}" | role: publico | when: terms accepted, method "Pago en línea", planesPagoUrl non-empty
planes.checkout.datos -> planes.catalogo | via: "Cerrar" / Esc / backdrop click | role: publico | when: always
planes.checkout.cobro -> planes.catalogo | via: "Cerrar" / Esc / backdrop click | role: publico | when: always
planes.checkout.invitacion -> planes.catalogo | via: "Cerrar" / Esc / backdrop click | role: publico | when: always
planes.checkout.invitacion -> public.home | via: "volver al sitio" | role: publico | when: always
brief.intro -> brief.step.contacto | via: "empezar el brief" | role: publico | when: always
brief.step.contacto -> brief.intro | via: "volver al inicio" | role: publico | when: always
brief.step.contacto -> brief.step.negocio | via: "siguiente" | role: publico | when: Nombre completo, Empresa and (Correo or WhatsApp) filled; Correo, if filled, looks like an e-mail
brief.step.negocio -> brief.step.contacto | via: "← anterior" | role: publico | when: always
brief.step.negocio -> brief.step.situacion | via: "siguiente" | role: publico | when: always
brief.step.situacion -> brief.step.negocio | via: "← anterior" | role: publico | when: always
brief.step.situacion -> brief.step.necesidades | via: "siguiente" | role: publico | when: always
brief.step.necesidades -> brief.step.situacion | via: "← anterior" | role: publico | when: always
brief.step.necesidades -> brief.step.objetivos | via: "siguiente" | role: publico | when: always
brief.step.objetivos -> brief.step.necesidades | via: "← anterior" | role: publico | when: always
brief.step.objetivos -> brief.step.inversion | via: "siguiente" | role: publico | when: always
brief.step.inversion -> brief.step.objetivos | via: "← anterior" | role: publico | when: always
brief.step.inversion -> brief.agenda | via: "enviar y elegir horario" | role: publico | when: always (sends brief_enviado, deletes the draft)
brief.agenda -> brief.step.inversion | via: "← revisar brief" | role: publico | when: always
brief.agenda -> brief.gracias | via: "agendar en Google Calendar" | role: publico | when: a day and an hour are selected (also opens Google Calendar in a new tab and sends cita_agendada)
brief.agenda -> external:<briefAgendaUrl> | via: "abre la agenda de Orpheus Studio" (new tab) | role: publico | when: briefAgendaUrl non-empty
brief.gracias -> external:https://calendar.google.com/calendar/render?… | via: "abrir Google Calendar otra vez" (new tab) | role: publico | when: a slot is still in memory
brief.gracias -> public.home | via: "volver al portafolio" | role: publico | when: always
brief.intro -> public.home | via: "volver al sitio" (×) | role: publico | when: always
brief.step.* -> public.home | via: "volver al sitio" (×) | role: publico | when: always
brief.agenda -> public.home | via: "volver al sitio" (×) | role: publico | when: always
brief.gracias -> public.home | via: "volver al sitio" (×) | role: publico | when: always
brief.* -> brief.intro | via: "descartar borrador" | role: publico | when: a draft is saved and the confirm() is accepted
public.error -> public.home | via: "Go Home" | role: publico | when: always
```

Checkpoints for "from the main page, can a user reach X" (shortest click paths from `/`):

- `planes.catalogo`: footer "planes" (1 click), or `#planes` "ver planes completos".
- `planes.terminos`: `#planes` "condiciones y términos".
- `planes.checkout.datos`: `#planes` "contratar {nombre}" (1 click + auto-open), or via `/planes`.
- `planes.checkout.cobro` / `.invitacion`: from `.datos` with a valid form / "ya transferí".
- `brief.intro`: header "agenda tu diagnóstico" or `#contacto` "agenda tu diagnóstico".
- `brief.step.*` → `brief.agenda` → `brief.gracias`: linear from `brief.intro`.
- `acceso.login`: header or footer "acceso clientes".
- `public.about`: **unreachable** by clicks.

## 4. Data touched

- **Static content:** `locales/es.json` (keys `nav`, `footer`, `contacto`, `services`, `hero`,
  `enfoque`, `equipo`, `servicios`, `casos`, `brief`, `planes`); `heroDeckProjects`
  (`app/config/portfolio.ts`); `TARIFAS` (`servicios[]`: `cod`, `nombre`, `incluye`, `min`, `max`,
  `linea`, `obligatorio?`, `modalidades?`, `estimado?`; `membresias[]`: `cod`, `nombre`, `precio`,
  `resumen`, `linea`, `incluye[]`, `no[]`, `nota?`; `version`, `notaOIA`, `notaServicios`,
  `anticipoServicios`, `notaMembresias`, `condiciones[]`) (`app/config/tarifas.ts`); `TERMINOS`,
  `TERMINOS_VERSION` (`app/config/terminos.ts`); `BRIEF_STEP_FIELDS`, `BRIEF_STEP_ORDER`
  (`app/config/briefFields.ts`); static media under `public/portafolio/**` (all 55 files referenced
  from es.json exist).
- **Pinia store `brief`** (`app/stores/brief.ts`): `respuestas` (`BriefState`, 25 fields: `nombre`,
  `puesto`, `empresa`, `ciudad`, `correo`, `whatsapp`, `web`, `giro`, `anios`, `equipo`, `ticket`,
  `productos`, `cliente_ideal`, `motivo`, `canales[]`, `herramientas`, `servicios[]`, `problema`,
  `intentado`, `obj_3m`, `obj_12m`, `exito`, `inversion`, `arranque`, `decision`); `cita`
  (`{ dia: Date | null, hora: string | null }`); `error`; `hasDraft`; derived `calendarLink`,
  `agendaUrl`.
- **Browser storage:** `localStorage["orpheus:brief-draft:v1"]` = JSON of `respuestas`
  (`brief.ts:10,38-45`). Nothing else is stored; the checkout stores nothing.
- **`PlanCheckout` local state:** `datos` (`empresa`, `contacto`, `correo`, `whatsapp`, `giro`,
  `ciudad`, `objetivo`, `factura`, `razon`, `rfc`, `cp`, `uso`, `vendedor`, `acepto`), `metodo`
  (`'en-linea' | 'spei'`), `aceptoTyc`, `referencia`, `vence`, `enviado`, `paso`, `error`.
- **Outbound payload, brief** (`BriefSubmissionPayload`, `app/types/brief.ts:92-131`;
  `toSubmissionPayload`, `clientBrief.ts:197-248`), sent as `application/x-www-form-urlencoded`:
  `formulario=client_brief`, `evento` (`brief_enviado` or `cita_agendada`), `enviado` (ISO time),
  `zona=America/Mexico_City`, `invitado_orpheus`, the 25 answers (`canales` and `servicios`
  comma-joined), `resumen`, and, when a slot is chosen, `cita` ("YYYYMMDD HH:MM"), `cita_inicio`,
  `cita_fin` ("YYYY-MM-DDTHH:MM:00"), `duracion_min=60`.
- **Outbound payload, plan** (`PlanCheckout.vue:199-231`), sent as JSON: `evento:
'plan.contratado'`, `fecha`, `plan { cod, tipo, nombre, precio }`, `cliente { empresa, contacto,
correo (lower-cased), whatsapp, giro, ciudad, objetivo, vendedor | null, factura { razon, rfc
(upper-cased), cp, uso } | null }`, `terminos { version, aceptado }`, `pago { metodo, referencia,
vence (YYYY-MM-DD), subtotal, iva, total, estado: 'en revisión' }`.
- **Runtime config read** (`nuxt.config.ts:66-90`): `public.briefWebhookUrl`,
  `public.briefAgendaUrl`, `public.briefCorreoOrpheus`, `public.planesPagoUrl`,
  `public.planesWebhookUrl`. (`public.stripePublishableKey` and `public.appName` are not read by
  any public page.)
- **Server API:** none. No public page or component calls `/api/*` (`server/api/brief/*` is used
  by the portal's `ClientBriefForm`, out of scope).

## 4a. External side effects (stub or avoid in tests)

| #   | Effect                                | Exact trigger                                                                                                                                  | Request                                                                                                                                               | Config value (env var)                                                              | Default                                                                                                                      | When empty                                                                                                                                 |
| --- | ------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| 1   | Make webhook, event `brief_enviado`   | Submitting the form on `/brief/inversion` ("enviar y elegir horario" or Enter in a field). Fires on every submit, also after "← revisar brief" | `fetch(url, { method: 'POST', mode: 'no-cors', body: URLSearchParams })`, not awaited, errors swallowed (`clientBrief.ts:253-267`; `brief.ts:94-113`) | `runtimeConfig.public.briefWebhookUrl` (`NUXT_PUBLIC_BRIEF_WEBHOOK_URL`)            | **The live hook** `https://hook.us2.make.com/<redacted>` (`nuxt.config.ts:75-77`, `??` so only an unset variable falls back) | No request (`clientBrief.ts:257`). The config comment says to set the variable to an empty string to stop sending (`nuxt.config.ts:73-74`) |
| 2   | Make webhook, event `cita_agendada`   | Clicking "agendar en Google Calendar" on `/brief/agenda` with a day and an hour selected                                                       | same call, same URL (`BriefSchedule.vue:42`; `brief.ts:125-127`)                                                                                      | same                                                                                | same                                                                                                                         | No request                                                                                                                                 |
| 3   | Google Calendar opens in a new tab    | The same click as 2; and "abrir Google Calendar otra vez" on `/brief/gracias` when a slot is in memory                                         | Navigation to `https://calendar.google.com/calendar/render?action=TEMPLATE&…` (`target="_blank"`)                                                     | guest address from `public.briefCorreoOrpheus` (`NUXT_PUBLIC_BRIEF_CORREO_ORPHEUS`) | `admin@orpheustudio.com`                                                                                                     | The `add` parameter is omitted; the link still opens                                                                                       |
| 4   | Orpheus agenda link                   | Clicking "abre la agenda de Orpheus Studio" on `/brief/agenda`                                                                                 | Navigation, new tab                                                                                                                                   | `public.briefAgendaUrl` (`NUXT_PUBLIC_BRIEF_AGENDA_URL`)                            | `''`                                                                                                                         | The paragraph and link are not rendered                                                                                                    |
| 5   | Payment gateway redirect              | Checkout step 2, method "Pago en línea", terms accepted, submit ("pagar {total}")                                                              | `window.location.href = url` (same tab, leaves the site; nothing is appended to the URL) (`PlanCheckout.vue:194-197`)                                 | `public.planesPagoUrl` (`NUXT_PUBLIC_PLANES_PAGO_URL`)                              | `''`                                                                                                                         | The "Pago en línea" radio is disabled; SPEI is the only method                                                                             |
| 6   | Make webhook, event `plan.contratado` | Checkout step 2, method SPEI, terms accepted, submit ("ya transferí")                                                                          | `fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON })`, awaited (`PlanCheckout.vue:233-244`)                   | `public.planesWebhookUrl` (`NUXT_PUBLIC_PLANES_WEBHOOK_URL`)                        | `''`                                                                                                                         | No request; step 3 shows `listoSinEnvio`                                                                                                   |
| 7   | Mail client                           | Footer "admin@orpheustudio.com"                                                                                                                | `mailto:admin@orpheustudio.com`                                                                                                                       | es.json `footer.correoValue`                                                        | —                                                                                                                            | —                                                                                                                                          |
| 8   | WhatsApp                              | Footer "442 282 0766"                                                                                                                          | `https://wa.me/524422820766`, new tab                                                                                                                 | es.json `footer.whatsappValue`                                                      | —                                                                                                                            | —                                                                                                                                          |
| 9   | New tabs to same-origin media         | "Ver captura completa: …", "ver diagrama completo ↗", "Ver foto completa: …" in `#casos`                                                       | `target="_blank"` to `/portafolio/**`                                                                                                                 | —                                                                                   | —                                                                                                                            | —                                                                                                                                          |

Notes for stubbing:

- **Effect 1 and 2 hit a production Make scenario unless the variable is overridden or the
  request is intercepted.** In Playwright: `page.route('https://hook.us2.make.com/**', r =>
r.fulfill({ status: 200, body: 'Accepted' }))` and assert on `request.postData()` containing
  `evento=brief_enviado` / `evento=cita_agendada`.
- Effect 3 produces a popup page: wait for it with `context.waitForEvent('page')` and close it, or
  block `https://calendar.google.com/**`.
- There is no `$fetch` / `useFetch` to `/api/*` anywhere in the public pages. `nuxt-i18n-micro`
  loads translations from its own same-origin endpoint `/_locales/<page>/<locale>/data.json`
  (inferred from the module, v4.1.0); do not block it.
- The Supabase module builds a client on every route with the placeholder host
  `https://placeholder.supabase.co` when no env is set (`nuxt.config.ts:112-113`). No public page
  calls it (inferred: no request without a session cookie).

## 4b. Client-only behaviour that affects test timing

- **Hydration gate.** Every page is server-rendered; handlers attach on hydration. Plain links
  (`<a href>`, `NuxtLink`) work before hydration; everything else does not: tabs, filters,
  carousel buttons, the sound toggle, `/planes` "contratar" buttons and the hash deep link, every
  brief button and field, "descartar borrador". Typing into a brief field before hydration does
  not reach the store, and submitting a form before hydration performs a native GET (both
  inferred from how SSR forms behave, not from a handler). Wait for
  hydration first: `await page.waitForFunction(() => window.useNuxtApp?.().isHydrating === false)`
  (Nuxt sets `window.useNuxtApp`, `node_modules/nuxt/dist/app/nuxt.js:121`; `@nuxt/test-utils`,
  already a dev dependency, uses the same check).
- **Reduced motion.** `useHeroDeck`, `useIsotypeTransition` and `useMagnetic` all stop when
  `(prefers-reduced-motion: reduce)` matches (`useHeroDeck.ts:52-56`,
  `useIsotypeTransition.ts:32-33`, `useMagnetic.ts:27-28`). Running Playwright with
  `reducedMotion: 'reduce'` removes both scroll pins and makes anchor scrolling deterministic.
- **Hero deck (GSAP ScrollTrigger).** Without reduced motion: a 1.3 s entrance (0.15 s delay)
  fans the cards out (`useHeroDeck.ts:80`); then the deck is **pinned** while the user scrolls an
  extra `(8 - 1) × 32 % = 224 %` of the viewport height, rotating through the cards and rewriting
  the "Proyecto" client name and the "01" counter (lines 71-76, 82-97). The pin inserts a spacer,
  so everything below the hero sits about 2.24 viewport heights lower than in the server HTML.
- **Isotype transition.** Pinned for a further `160 %` of scroll (`useIsotypeTransition.ts:36-47`);
  the "Enfoque y metodología" title inside it is `opacity: 0` until the end of the scrub. It is
  `aria-hidden`, so do not assert on it. The WebGL canvas runs only while intersecting.
- **Anchor scrolling.** No `scroll-behavior: smooth` is set anywhere, and the router's hash scroll
  is `auto` (instant). After an in-page hash click assert `toHaveURL(/#equipo$/)` and
  `expect(page.locator('#equipo')).toBeInViewport()`. The sticky header overlaps the top of the
  target. Arriving at `/#section` from another page (header links on `/planes`, `/about`) is a full
  load whose final scroll position depends on when the two pins are created (unclear from the code;
  verify in the browser, Observations 12).
- **Magnetic hover.** `useMagnetic` moves the header CTA, the hero "Enfoque y metodología" pill,
  the `#casos` index pills, the `#contacto` CTA and the footer "volver arriba" pill toward the
  pointer with GSAP, only on `(hover: hover) and (pointer: fine)` devices (`useMagnetic.ts:26-28`).
  The inner wrapper has `pointer-events: none`, so clicks still land on the `<a>`.
- **Service tabs.** Enhanced in `onMounted` by direct DOM mutation; hover opens a tab on desktop
  (`useServiceTabs.ts:44-58`). Re-measured on `resize` and `document.fonts.ready`.
- **Carousels (`useScrollSnapCarousel`).** `goTo()` scrolls with `behavior: 'smooth'` and sets
  the index at once; scroll events then recompute it from `scrollLeft` (`lines 17-27, 44-47`), so
  the "01 / 05" counter can briefly show the old value. Use auto-retrying assertions.
- **Autoplay video.** The three La Zona `<video>` elements start muted playback when more than
  60 % visible and pause otherwise (`IntersectionObserver`, thresholds `[0, 0.6, 1]`,
  `CaseStudyCard.vue:84-101`). Under reduced motion they only play after "Activar sonido". They use
  `preload="metadata"`, so the page requests `/portafolio/video/lazona-*.mp4` and the `.jpg`
  posters; block `**/*.mp4` if the downloads slow the suite.
- **Lazy images.** Portfolio images use `loading="lazy"`.
- **Checkout dialog.** Opened with `showModal()` on the tick after the plan code is set
  (`PlanCheckout.vue:134-143`); on a `/planes#<COD>` deep link this happens in `onMounted`
  (`planes.vue:58-65`). `ClientOnly` is not used anywhere in the public pages.
- **Brief draft persistence (`useDraftPersistence`, `brief.ts:38-58`).**
  - Storage: `window.localStorage`, key **`orpheus:brief-draft:v1`**, value = JSON of the 25
    answers. Only `respuestas` is saved, never the appointment.
  - Write: a deep watcher on the answers schedules a write **400 ms** after the last change
    (`useDraftPersistence.ts:63-67,109-111`). An all-empty state removes the key instead.
  - `hasDraft` (which shows "descartar borrador") is false in the server HTML and becomes true
    after the first debounced write or after a successful restore. Expect the button about 400 ms
    after the first keystroke, not immediately.
  - Restore: `BriefShell`'s `onMounted` calls `store.restoreDraft()`, which reads the key **once
    per page load** (guard `hydrated`, `brief.ts:47-58`). The server HTML always has empty fields;
    restored values appear after hydration. To seed a draft use `page.addInitScript` before
    navigation. A partial object is accepted (it is merged over an empty state); corrupt JSON is
    deleted.
  - Cleared when: (1) the last step is submitted (`store.submit`, `brief.ts:110-113`); (2)
    "descartar borrador" is confirmed (`discardDraft`, 130-135); (3) any debounced write finds the
    state empty, which also happens ~400 ms after "volver al portafolio" (`finish`, 142-146).
  - Not cleared by the × "volver al sitio" link or by leaving the site.
  - The store itself (answers, slot, error) lives in memory for the tab's SPA session and is lost
    on reload; only the draft survives a reload.
- **`window.confirm`.** "descartar borrador" uses a native confirm dialog (`BriefShell.vue:39`).
  Playwright dismisses dialogs by default, which cancels the discard; register
  `page.once('dialog', d => d.accept())` first.
- **Thanks redirect delay.** `/brief/gracias` is reached 300 ms after the calendar click
  (`BriefSchedule.vue:44`).
- **Dates.** The agenda days are computed from the current date in `America/Mexico_City`, once on
  the server and again on the client (`BriefSchedule.vue:15-16`). Tests should freeze the clock
  (`page.clock`) or read labels from the page rather than hard-code them.

## 5. Observations

Routes with no inbound link

1. `/about` is an orphan and is unbranded English template boilerplate ("About This Template",
   `app/pages/about.vue:13-57`). Its only own control is "← Back to Home" (59-64). On this page the
   footer's "volver arriba" (`AppFooter.vue:79-87`, `href="#portada"`) points at an id that does
   not exist.

Dead, leftover or placeholder controls

2. `app/pages/planes.vue:384` renders `<BriefModal />`, but no `BriefModal` component exists in
   `app/components/` (`BriefShell.vue:7` says it was replaced). Vue will warn "Failed to resolve
   component" and emit an empty unknown element (inferred). Dead leftover.

3. "POR DEFINIR" in the live UI: checkout step 2 shows the chip "POR DEFINIR: CLABE de Orpheus
   Studio" in place of the bank account (`PlanCheckout.vue:511`, es.json:1807), so the only enabled
   payment method (SPEI) cannot actually be paid. "Pago en línea" is permanently disabled while
   `planesPagoUrl` is empty (`PlanCheckout.vue:482-494`, `nuxt.config.ts:84`).

4. With `planesWebhookUrl` empty (the default, `nuxt.config.ts:85`) "ya transferí" sends nothing
   and stores nothing (`PlanCheckout.vue:232-245`), yet step 3 tells the visitor "El equipo te
   contactará en {correo}…". The contracting request is silently lost.

5. **No order guards in the brief.** `app/pages/brief/[step].vue:7-10` validates only the slug;
   `agenda.vue` and `gracias.vue` have no guard; `app/middleware/` does not exist. Opening
   `/brief/inversion` directly and pressing "enviar y elegir horario" passes validation
   (`brief.ts:71-75`) and POSTs `brief_enviado` with empty name, company and contact.
   `/brief/agenda` and `/brief/gracias` render with an empty store.

6. **The brief webhook defaults to the live Make hook** (`nuxt.config.ts:75-77`), while the doc
   comment in `app/utils/clientBrief.ts:250-252` still says no webhook "is the current default".
   Any test or local run that completes the brief posts to production unless stubbed.

7. `/brief/gracias`: "abrir Google Calendar otra vez" is an `<a>` with no `href` and no
   `aria-disabled` whenever no slot is in memory (direct visit, reload)
   (`BriefThanks.vue:34-41`). On `/brief/agenda` the disabled "agendar en Google Calendar" is also
   an `<a>` without `href` (87-96), so it has no link role until a slot is chosen.

8. Carousel dots are `<i>` elements with `@click` inside `aria-hidden="true"` containers
   (`CaseStudyCard.vue:352-362`, `ProduccionShowcase.vue:156-166`): mouse-only, no role or name.

9. `TARIFAS.servicios` SRV-08 defines `obligatorio: true` and two `modalidades` (OIA remoto $6,500,
   OIA presencial $10,500, `tarifas.ts:109-118`), but nothing renders or enforces them: the
   checkout always charges 50 % of `min` and never asks for the modality
   (`PlanCheckout.vue:79-91,121-123`). `docs/portal-master-plan.md:42-44` lists this as a known gap.

10. The error page is English template copy ("Page not found", "Go Home", `app/error.vue:17-33`).

Checked and found clean in the in-scope files: no `href="#"` (the only two are in
`WorkspaceShell.vue:96,121`, portal scope); no `TODO` / `FIXME` comment; no `<button>` without a
handler or an enclosing form; every in-page anchor resolves to an existing id except the footer's
`#portada` on `/about` (item 1); all 55 media paths referenced from `locales/es.json` exist under
`public/portafolio/`; no `TbdChip` is rendered on the landing with the current data (the templates
at `CaseStudyCard.vue:390-393`, `ProjectCard.vue:89-92`, `DisciplinaList.vue:21-24`,
`PersonaCard.vue:118-121,131-134` only fire for data that is not present).

Navigation and reachability

11. Below 861 px the header `<nav>` is hidden with no replacement (`AppHeader.vue:133-137`). On a
    phone the six section links do not exist; sections are reachable only by scrolling, and
    `/planes` only through the `#planes` section links or the footer.

12. Hero deck cards 05 to 08 (`#proy-dopme`, `#proy-ticketsaver`, `#proy-candylabs`,
    `#proy-trainon`) start at `opacity: 0` (`HeroPortada.vue:621-642`, `--ad` = index from lines
    63-72) and are revealed only by the scroll-pinned rotation. Under `prefers-reduced-motion:
reduce` there is no rotation (`useHeroDeck.ts:52-56`), so these four links stay invisible
    (inferred from the CSS; verify in a browser). Related: cross-page links to `/#section` land on
    a page whose layout grows by about 3.8 viewport heights once the two pins mount
    (`useHeroDeck.ts:92`, `useIsotypeTransition.ts:41`); whether the target is still in view is
    unclear from the code.

13. The header nav item "planes" goes to the landing section, never to `/planes`
    (`AppHeader.vue:32`); from `/planes` it navigates away to `/#planes`.

Suspected bugs and inconsistencies

14. Checkout data survives across plans: reopening the dialog for another plan keeps every field
    and the "Leí qué incluye y qué no incluye el plan" checkbox checked, because the `watch` resets
    only `paso`, `error` and `metodo` (`PlanCheckout.vue:99-114,134-143`).

15. Checkout "regresar" sets `paso = 1` without clearing `error` (`PlanCheckout.vue:582`), so a
    step-2 error ("Para continuar acepta los Términos y condiciones.") shows under the step-1 form.

16. Checkout treats any HTTP response from the plan webhook as success (`enviado = true` after
    `await fetch`, no `res.ok` check, `PlanCheckout.vue:234-240`). The online-payment branch
    redirects without sending `plan.contratado` and without passing plan, amount or reference to
    the gateway (194-197).

17. `/planes` document title is "Planes · Orpheus Studio - Orpheus Studio": the page sets
    `` `${t('planes.senal.label')} · ${brandConfig.name}` `` (`planes.vue:21`) and `app.vue:7`
    appends the brand again.

18. `brief_enviado` is re-sent every time the last step is submitted (`BriefStepForm.vue:21`), so
    "← revisar brief" followed by "enviar y elegir horario" produces a duplicate event.

19. `toSubmissionPayload` builds `cita` with UTC getters (`iso()`, `clientBrief.ts:55-57`) but
    `cita_inicio` / `cita_fin` with local-time getters (204-206). The dates are noon UTC, so the
    two disagree only in browsers at UTC+12 or beyond.

20. The checkout reference removes only the first hyphen of the code
    (`plan.cod.replace('-', '')`, `PlanCheckout.vue:180`): "OS-MEM02-…" but "OS-SRV09-1-…".

21. `brief.respuestas.whatsapp` has no format validation while the checkout's WhatsApp requires 10
    digits (`clientBrief.ts:183-188` vs `PlanCheckout.vue:164-167`).

22. Unused copy keys: `brief.eyebrow`, `brief.schedule.thanks`, `footer.placeholder`, `common.*`
    (no reference in `app/` outside comments).

Locator hazards (not bugs)

23. Same accessible name twice on one page: "agenda tu diagnóstico" (header and `#contacto`),
    "acceso clientes" (header and footer), "planes" (header nav and footer), "+ 3 más y qué no
    incluye" (MEM-01 and MEM-03), "contratar" (ten service rows on `/planes`), region "Servicios"
    (section and its scroller on `/planes`), "volver al sitio" (brief × and checkout step 3, on
    different pages).

24. Brief and checkout input ids come from `useId()` / implicit labels; there are no `data-testid`
    attributes anywhere in the public pages. Locate by label, role and the section ids listed above.
