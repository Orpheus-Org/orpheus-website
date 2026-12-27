# User flows

This document maps what each kind of user does on the Orpheus Studio site and portal, screen by
screen. It is the middle of three layers. The **specs** describe screens: `mock-*.md` is what the
mock of 23 Dec 2026 specifies, `app-*.md` is what the app does today. The **flows** in this file
join those screens into the paths a user walks to get something done. The **tests**, generated
from `tests/e2e/site-map.ts`, walk the flows. They are in two folders. `tests/e2e/` holds the ones
that need no backend and run in CI: `contract/` and `public/`. `tests/e2e-live/` holds the ones
that sign in and use a real database, run by hand with `yarn test:e2e:live`: `acceso/`, `auth/`,
`cliente/`, `equipo/` and `sesion/`. Test files are cited below by folder and name only.

How to read a flow. **Goal** is what the user wants. **Path** is a chain of screen ids joined by
the exact label of the control that leads on, for example `public.home` → "agenda tu diagnóstico" →
`brief.intro`; labels are quoted as the specs give them, never translated. **Mock** and **App
today** say what each one does. **Side effects** lists what leaves the screen (webhook, e-mail, new
tab, database write); a flow without that line has none. **Covered by** names the test. **Source**
cites the spec file (without `.md`) and its section or observation number ("obs").

Status words: **live** (a feature of `site-map.ts` that a test walks); **planned: PR n** (in the
mock, absent from the app: a skipped test names the block of `docs/portal-master-plan.md` that
brings it, and the feature id given is the one to mark live, see `tests/e2e/README.md`);
**expected failure** (a test that records a known gap and turns red once it is fixed); **not
covered** (no test, with the reason); **unclear** and **(inferred)** (the spec does not settle it).

## 1. Roles

| Role         | Who                           | What the mock lets them open                                                                                                                                                                                                                                          | In the app today                                                                                                   |
| ------------ | ----------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| `publico`    | signed-out visitor            | landing, price list and checkout, Client Brief, login, activation                                                                                                                                                                                                     | same screens, as routes                                                                                            |
| `cliente`    | contact of one client company | seven base modules ("Inicio", "Progreso del proyecto", "Entregables", "Solicitudes y aprobaciones", "Reportes", "Soporte", "Membresía y facturación") and up to four optional ones switched on per project ("Campañas", "Flujos", "Pruebas", "Documentación técnica") | `cliente`: six sections ("Inicio", "Mis tareas", "Documentos", "Aprobaciones", "Brief", "Membresía y facturación") |
| `direccion`  | founder (mock profile `ana`)  | "Mi espacio", "Tablero de tareas", "Clientes y proyectos", "Módulos por proyecto", "Aprobaciones", "Invitar cliente", "Documentos", "Cobranza y cierres", "Ventas", "Comisiones"; client folder; client preview                                                       | `equipo`                                                                                                           |
| `desarrollo` | co-founder (`socio`)          | the first seven panels of `direccion`; client folder; client preview                                                                                                                                                                                                  | `equipo`                                                                                                           |
| `produccion` | production partner (`prod`)   | "Mi estudio", "Grabación y entrega", "Guiones", "Material de clientes", "Tablero de tareas", "Aprobaciones", "Documentos"; client folder; client preview                                                                                                              | `equipo`                                                                                                           |
| `ventas`     | sales (`ventas`)              | "Mi escritorio", "Tablero de interés", "Client briefs", "Agenda", "Tarifas", "Comisiones"; no client folder, no preview                                                                                                                                               | `equipo`                                                                                                           |

The app today only distinguishes `cliente` and `equipo`. The four team roles arrive with master-plan
PR 1 (`team_role`), so today every team account sees the same three sections: "Mi espacio",
"Clientes y proyectos" and "Invitar cliente". `site-map.ts` has the same three roles (`publico`,
`cliente`, `equipo`), and every planned team feature hangs from the single `equipo` checkpoint.

Source: mock-portal-shell §2 `equipo.shell` ("Tabs by role"), `cliente.shell`; app-portal §1c.

## 2. Checkpoints

| Checkpoint | Screen id         | URL                                          | How a user gets there from the home page                                                       |
| ---------- | ----------------- | -------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| `home`     | `public.home`     | `/`                                          | entry point                                                                                    |
| `planes`   | `planes.catalogo` | `/planes`                                    | footer "planes"                                                                                |
| `brief`    | `brief.intro`     | `/brief`                                     | header "agenda tu diagnóstico"                                                                 |
| `login`    | `acceso.login`    | `/portal/login`                              | header "acceso clientes" without a session (the link points at `/portal`, the guard redirects) |
| `cliente`  | `cliente.inicio`  | `/portal` (arrives as `/portal?tab=inicio`)  | header "acceso clientes" with a client session                                                 |
| `equipo`   | `equipo.espacio`  | `/portal` (arrives as `/portal?tab=espacio`) | header "acceso clientes" with a team session                                                   |
| `preview`  | `equipo.preview`  | `/preview/<client id>`                       | from `equipo`: sidebar "Clientes y proyectos", then "ver portal" in the client's row           |

A checkpoint is a screen many flows start from. The walk from the home page to each checkpoint is
tested once; every other test opens its checkpoint by URL and starts there. The two halves together
prove a feature can be reached from the home page, and no test repeats the same clicks.

## 3. Public visitor

### P1 · Explore the landing

- **Goal:** I want to see who the studio is, what it offers and the work it has done.
- **Path (app):** `public.home` → a link of the header nav "Secciones" (first table) → a section
  of `public.home`, then the links inside the sections (second table). Back up: logo "Orpheus
  Studio, inicio" or footer "volver arriba" → `public.home#portada`.

| Header link (app) | Lands on                | Link in the mock's `public.menu`        | Feature from `/`       | Feature from `/planes`   |
| ----------------- | ----------------------- | --------------------------------------- | ---------------------- | ------------------------ |
| "nosotros"        | `public.home#equipo`    | "Nosotros"                              | `home.nav.nosotros`    | `planes.nav.nosotros`    |
| "servicios"       | `public.home#servicios` | "Servicios"                             | `home.nav.servicios`   | `planes.nav.servicios`   |
| "portafolio"      | `public.home#casos`     | "Portafolio"                            | `home.nav.portafolio`  | `planes.nav.portafolio`  |
| "planes"          | `public.home#planes`    | "Planes", which opens `planes.catalogo` | `home.nav.planes`      | `planes.nav.planes`      |
| "metodología"     | `public.home#enfoque`   | "Metodología"                           | `home.nav.metodologia` | `planes.nav.metodologia` |
| "contacto"        | `public.home#contacto`  | "Contacto"                              | `home.nav.contacto`    | `planes.nav.contacto`    |

- **Mock:** the landing header has no inline nav (obs 12). "menú" (accessible name "Abrir menú")
  opens the overlay `public.menu`, which adds "Agenda tu diagnóstico", "Acceso clientes", "Planes y
  membresías", "Términos y condiciones" and five case links, and closes with "Cerrar menú", the
  veil or Escape. No link leads to `public.home#planes` (obs 9). On `planes.html` the nav has no
  "metodología" and its "planes" reloads the page.
- **App today:** no overlay. The header is the same on `/`, `/planes` and `/about`; away from the
  landing each link is a full page load to `/#<anchor>`. "planes" never opens `/planes` (obs 13).
  At 860px and below the nav is hidden and nothing replaces it (obs 11).

| Branch          | Path                                                                                                                                                                                                              | Mock and app                                                                                                          | Covered by                                                                                                                                 |
| --------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| Portfolio index | `public.home#casos` → "Estrategia e innovación", "Marketing y contenido", "IA y automatización" or "Software e integraciones" → `#cat-estrategia`, `#cat-marketing`, `#cat-ia`, `#cat-desarrollo`                 | same                                                                                                                  | `home.casos.cat-estrategia`, `home.casos.cat-marketing`, `home.casos.cat-ia`, `home.casos.cat-desarrollo` (live)                           |
| Service tabs    | `public.home#servicios` → tab "1 Estrategia", "2 Contenido", "3 IA", "4 Automatización", "5 Desarrollo" or "6 Marca" (tablist "Líneas de servicio") → its panel                                                   | same: a tab opens on click, focus and hover                                                                           | control audit of `public.home` in `public/audit.e2e.ts`; no feature                                                                        |
| Hero deck       | `public.home#portada` → one of eight cards → `#caso-hergom`, `#caso-lazona`, `#caso-eurocantos`, `#produccion`, `#proy-dopme`, `#proy-ticketsaver`, `#proy-candylabs`, `#proy-trainon` inside `public.home#casos` | same targets; in both, the back cards are covered or transparent until the deck is scrolled (mock obs 27, app obs 12) | link audit of `public.home` (each anchor must exist); no click test, because the app spec says cards 02 to 08 must not be clicked directly |
| Hero link       | `public.home#portada` → "Enfoque y metodología" → `public.home#enfoque`                                                                                                                                           | same                                                                                                                  | `home.hero.enfoque` (live)                                                                                                                 |

- **Covered by:** the features in both tables, `planes.logo`, `home.footer.arriba` (live,
  `public/reach.e2e.ts`); "every section the header links to is a named region" in the same file.
  Phone width: expected failure (section 8).
- **Source:** mock-public-site §2 `public.home` and its sections, `public.menu`, obs 9 to 12, 27;
  app-public-site §2 "Shared chrome · header" and the same sections, obs 11 to 13.

### P2 · See the plans and contract one

- **Goal:** I want to know what each plan costs and includes, then hire one and pay for it.
- **Path, to the price list:** `public.home#planes` → "ver planes completos" → `planes.catalogo`;
  or "+ 3 más y qué no incluye" ("+ 4 más y qué no incluye" on MEM-02) → `planes.catalogo` at
  `#membresias`; or "condiciones y términos" → `planes.terminos`. Footer "planes" →
  `planes.catalogo`.
- **Path, checkout:** `planes.catalogo` → "contratar MEM-01" ("contratar MEM-02", "contratar
  MEM-03"; for a service, "contratar" in the row of SRV-01 to SRV-07, SRV-08, SRV-09-1 or SRV-09-2)
  → `planes.checkout.datos` → "continuar a la ventanilla de cobro" → `planes.checkout.cobro` → pay
  (table) → step 3 → "volver al sitio" → `public.home`. Shortcut: `public.home#planes` →
  "contratar {nombre}" (mock: "contratar", aria-label "Contratar {nombre}") → the dialog already
  open on that plan. Back: "regresar" (step 2 to step 1). In the app, "Cerrar", Escape or a click
  outside closes the dialog.

| Step 2 choice        | Mock                                                                                                                                       | App today                                                                                                                                                                                                                      |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| "Pago en línea"      | default and simulated: "pagar $<total>" → `planes.checkout.listo`, heading "Pago aprobado" (obs 2)                                         | disabled while no gateway URL is configured ("Muy pronto. Por ahora puedes pagar por transferencia."); with a URL, "pagar {total}" sends the browser to the gateway in the same tab, with no webhook and no step 3 (obs 3, 16) |
| "Transferencia SPEI" | "ya transferí" → `planes.checkout.listo`, heading "Recibimos tu solicitud"; the CLABE reads "POR DEFINIR: CLABE de Orpheus Studio" (obs 3) | preselected; "ya transferí" → `planes.checkout.invitacion`, heading "Recibimos tu solicitud"; same "POR DEFINIR" chip (obs 3)                                                                                                  |

- **Mock:** step 3 is `planes.checkout.listo` and adds "abrir mi invitación" → `acceso.activar`, a
  prototype shortcut (obs 4). The SRV-08 row has two buttons, "remoto" and "presencial".
- **App today:** step 3 is `planes.checkout.invitacion`, with only "volver al sitio" and "Cerrar".
  Step 1 also needs the checkbox "Leí qué incluye y qué no incluye el plan". SRV-08 has one
  "contratar" and no modality (obs 9; a known gap in the master plan, PR 0).
- **Side effects:** mock: writes `localStorage["orpheus-contrataciones"]`, which adds a row to
  `equipo.clientes`, and POSTs `plan.contratado` to a live Make webhook (obs 1). App: POSTs
  `plan.contratado` only when a webhook URL is configured; by default none is, and the request is
  lost (obs 4). The app stores nothing and sends no invitation.
- **Covered by:** checkpoint `planes`; `home.planes.completos`, `home.planes.comparativa`,
  `home.planes.terminos`, `home.planes.contratar` and `planes.contratar.<COD>` for the 13 codes
  (live); flow `planes.checkout` in `public/checkout.e2e.ts` (SPEI end to end, close and reopen on
  another plan, gateway on or off). Paying through a real gateway: not covered (external redirect).
- **Source:** mock-public-site §2 `public.home#planes`, `planes.catalogo`, `planes.checkout.*`, obs
  1 to 4, 13, 14; app-public-site §2 same screens, obs 3, 4, 9, 14 to 16; mock-portal-team §3.

### P3 · Send the Client Brief and book the diagnosis

- **Goal:** I want to tell the studio about my business and book a first call.
- **Path (app):** `public.home` → "agenda tu diagnóstico" (header, or the link in
  `public.home#contacto`) → `brief.intro` → "empezar el brief" → `brief.step.contacto` →
  "siguiente" through `brief.step.negocio`, `brief.step.situacion`, `brief.step.necesidades` and
  `brief.step.objetivos` → `brief.step.inversion` → "enviar y elegir horario" → `brief.agenda` (pick
  "Día" and "Hora") → "agendar en Google Calendar" → `brief.gracias` → "volver al portafolio" →
  `public.home`. Back: "← anterior" (one step), "volver al inicio" (step 1 to `brief.intro`), "←
  revisar brief" (`brief.agenda` to `brief.step.inversion`). Leave: × "volver al sitio" →
  `public.home`.
- **Draft (app only):** answers are saved in `localStorage["orpheus:brief-draft:v1"]` 400 ms after
  a change and restored silently on the next visit; there is no restore control. "descartar
  borrador", shown while a draft exists, asks "¿Descartar lo que has escrito? No se puede
  deshacer." and returns to `brief.intro`. Sending the last step also clears the draft.
- **Mock:** an overlay on the landing with no routes; the same chain with "empezar el brief →",
  "siguiente →", "enviar y elegir horario →", "agendar en Google Calendar →", "volver al portafolio
  →". It closes with "Cerrar el brief" or Escape, lives in memory only (a reload empties it) and
  reopens where it was left, even after the thank-you (obs 20). Only step 1 is validated (obs 22).
- **App today:** routed pages `/brief`, `/brief/<slug>`, `/brief/agenda`, `/brief/gracias`. Step 1
  needs "Nombre completo", "Empresa" and a mail or WhatsApp, and checks the mail format. No step
  checks the ones before it (obs 5). After a reload of `brief.gracias`, "abrir Google Calendar otra
  vez" leads nowhere (obs 7).
- **Side effects:** POST `brief_enviado` to the Make webhook on the last step, again on every
  resubmit (mock obs 21, app obs 18). "agendar en Google Calendar" opens Google Calendar in a new
  tab, POSTs `cita_agendada` and shows `brief.gracias` 300 ms later. The app's webhook defaults to
  the live hook (obs 6). No database write until PR 6 makes the brief create a `leads` row.
- **Covered by:** checkpoint `brief`; `brief.empezar`, `brief.salir`, `home.contacto.cta` (live);
  flow `brief.wizard` in `public/brief.e2e.ts`: "a visitor fills the brief, books a slot and is
  thanked", "a half-written brief survives a reload and can be discarded", the "← anterior" test
  and "an unknown step is a 404, not a blank form". Order guard: expected failure (section 8).
- **Source:** mock-public-site §2 `brief.intro` to `brief.gracias`, obs 5, 6, 20 to 22;
  app-public-site §2 brief shell and `brief.intro` to `brief.gracias`, §4b, obs 5 to 7, 18.

### P4 · Get into the portal: sign in, accept an invitation, sign out

- **Goal:** I want to open my portal, the first time from an invitation, and leave it when done.
- **Path, sign in:** `public.home` → "acceso clientes" (header or footer) → `acceso.login` → fill
  "Correo" and "Contraseña" → "entrar" → `cliente.inicio` (client) or `equipo.espacio` (team). With
  a session, "acceso clientes" goes straight in.
- **Path, invitation (app):** link in the invitation e-mail → `acceso.activar`
  (`/portal/activar?token_hash=…&type=invite`) → fill "Contraseña" and "Confirma tu contraseña" →
  "crear contraseña y entrar" → `cliente.inicio`. Also `acceso.login` → "recibí una invitación" →
  `acceso.activar` → "ya tengo cuenta" → `acceso.login`.
- **Path, sign out:** any portal screen → "Cerrar sesión" (sidebar) → `acceso.login`.
- **Mock:** the password is never read: the mail picks the profile, and a prototype bar
  (`acceso.demo`) signs in as anybody. Activation has no token and no e-mail: it is reached by
  "recibí una invitación" or by "abrir mi invitación" at the end of the checkout (P2), serves the
  last pending purchase, and never addresses clients invited from `equipo.invitar`. A client
  cancelled more than a month ago stays on the login (`acceso.login.deshabilitado`, C5).
- **App today:** Supabase Auth. "acceso clientes" points at `/portal` and the guard sends a visitor
  to `/portal/login`. Wrong credentials answer "Correo o contraseña incorrectos.". The invitation
  link carries a one-time token; the form renders the same without one and asks for eight characters
  or more, typed twice. No password recovery (obs 21). A session without a profile gets a blank
  `/portal` (obs 9). No portal screen links back to the public site.
- **Side effects:** Supabase Auth calls; signing out ends every session of that user. The
  invitation e-mail is sent from `equipo.invitar` (T2).
- **Covered by:** checkpoints `login`, `cliente`, `equipo`; `home.footer.acceso`, `acceso.activar`,
  `acceso.activar.volver` (live); flow `acceso.entrar` in `auth/session.setup.ts` ("entrar" once
  per role); `public/acceso.e2e.ts` (the guard on `/portal`, `/portal?tab=facturacion` and
  `/preview/<id>`, an invalid mail, the two password rules); `acceso/login.e2e.ts` (wrong
  credentials);
  `sesion/sign-out.e2e.ts` ("Cerrar sesión" for a client and for a team account). Finishing an
  activation with a real token: not covered (needs a one-time link from a real invitation e-mail).
- **Source:** mock-portal-shell §2 `acceso.*`, §5 "Demo-only scaffolding", "Routing behaviour worth
  a test"; app-portal §1b, §2 `acceso.login`, `acceso.activar`, §3 "Dead ends", obs 9, 21.

## 4. Client

The mock has one module per sidebar item, in three groups: base items, "Tu proyecto a detalle"
(optional modules) and "Resultados y cuenta". The app has six sections; the mock folds four of them
(`cliente.tareas`, `cliente.documentos`, `cliente.aprobaciones`, `cliente.brief`) into
`cliente.solicitudes` (C3). PR 0 (GitHub #1) moves the app's sidebar to "Inicio", "Entregables",
"Solicitudes y aprobaciones", "Brief", "Membresía y facturación" (app-portal §6).

### C1 · Inicio and its desk

- **Goal:** I want to see where my project stands and what the studio needs from me.
- **Path (mock):** `acceso.login` → "entrar" → `cliente.inicio`. From its cards: "ver todas las
  solicitudes" → `cliente.solicitudes`; "ver cuáles" or "subir archivos" →
  `cliente.solicitudes#sol-archivos`; "responder" → `cliente.solicitudes#form-{id}`; "revisar" or
  "revisar y aprobar" → `cliente.solicitudes#ap-{id}`; "ver el detalle" or "ver historial" →
  `cliente.progreso`; "ver todos ({n})" → `cliente.entregables`. From the desk
  (`cliente.inicio.escritorio`): object or shortcut → window → action (table).

| Object     | Mock: window → action → target                                                                           | App today: window → action → target                                 | Feature (live)                |
| ---------- | -------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- | ----------------------------- |
| `laptop`   | "Mi proyecto" → "ver el progreso completo →" → `cliente.progreso`; "ver reportes →" → `cliente.reportes` | "Mi proyecto" → "ver mis tareas" → `cliente.tareas`                 | `cliente.escritorio.laptop`   |
| `corcho`   | "Aprobaciones" → "ir a aprobaciones →" → `cliente.solicitudes`                                           | "Aprobaciones" → "ir a aprobaciones" → `cliente.aprobaciones`       | `cliente.escritorio.corcho`   |
| `cuaderno` | "Mis pendientes" → "ver mis solicitudes →" → `cliente.solicitudes`                                       | "Mis pendientes" → "ver mis tareas" → `cliente.tareas`              | `cliente.escritorio.cuaderno` |
| `carpeta`  | "Documentos" → "subir archivos y formularios →" → `cliente.solicitudes`                                  | "Documentos" → "ir a documentos" → `cliente.documentos`             | `cliente.escritorio.carpeta`  |
| `repisa`   | "Entregables" → "ver entregables →" → `cliente.entregables`                                              | "Brief" → "ir al brief" → `cliente.brief`                           | `cliente.escritorio.repisa`   |
| `taza`     | "Mi membresía" → "ver membresía y facturas →" → `cliente.membresia`                                      | "Mi membresía" → "ver membresía y facturas" → `cliente.facturacion` | `cliente.escritorio.taza`     |
| `telefono` | "Soporte" → "escribir al equipo →" → `cliente.soporte`                                                   | "Facturación" → "ver facturación" → `cliente.facturacion`           | `cliente.escritorio.telefono` |
| `camara`   | "Reportes" → "ver reportes →" → `cliente.reportes`                                                       | "Documentos recientes" → "ir a documentos" → `cliente.documentos`   | `cliente.escritorio.camara`   |

- **Mock:** three desk windows land at the top of `cliente.solicitudes`, with no anchor.
- **App today:** `cliente.inicio` is three KPI tiles and the desk, with no cards and no `h1` (obs
  34). The desk controls match the mock: "ocultar escritorio" / "mostrar escritorio", the shortcuts
  "Ir directo a", "← escritorio", "Volver al escritorio", Escape. PR 0 (GitHub #1) brings the cards
  and changes five desk targets.
- **Covered by:** `cliente.inicio` and the eight desk features (live, `cliente/reach.e2e.ts`), with
  the app targets above. The cards: planned: PR 0 (GitHub #1), no feature id of their own.
- **Source:** mock-portal-client §2 `cliente.inicio`, §3; mock-portal-shell §2
  `cliente.inicio.escritorio`, §5 "Desk scene"; app-portal §2 same two screens, §6, obs 34.

### C2 · Modules the app does not have yet

- **Goal:** I want the detail of one part of my project, or to write to the team about it.

| Module                | Path (mock)                                                                                                                                                                                                                                       | What the client does there                                                                                                                                     | Covered by                                       |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------ |
| Progreso del proyecto | "Progreso del proyecto" (sidebar) → `cliente.progreso`; also "ver el detalle" and "ver historial" in `cliente.inicio`                                                                                                                             | reads; `#ruta` is an alias                                                                                                                                     | planned: PR 2, `cliente.progreso`                |
| Entregables           | "Entregables" (sidebar) → `cliente.entregables` → filter ("Todos {n}", "Pendiente de aprobación {n}", "En revisión {n}", "En preparación {n}", "Aprobado {n}", "Entregado {n}") → "revisar y aprobar" → `cliente.solicitudes#ap-{id}`, or "abrir" | "abrir" only shows a toast (obs 1)                                                                                                                             | planned: PR 0 (GitHub #1), `cliente.entregables` |
| Reportes              | "Reportes" (sidebar group "Resultados y cuenta") → `cliente.reportes`                                                                                                                                                                             | reads KPI tiles and a chart; `#metricas` is an alias, and the screen `cliente.metricas` cannot be reached (obs 11)                                             | planned: PR 3, `cliente.reportes`                |
| Soporte               | "Soporte" (same group) → `cliente.soporte` → "duda", "solicitud de cambio" or "acuerdo" → write → "enviar"                                                                                                                                        | sends one way: nothing answers and no team screen reads the messages (obs 6)                                                                                   | planned: PR 3, `cliente.soporte`                 |
| Campañas              | "Campañas" (sidebar group "Tu proyecto a detalle") → `cliente.campanas`                                                                                                                                                                           | reads                                                                                                                                                          | planned: PR 7, `cliente.campanas`                |
| Flujos                | "Flujos" (same group) → `cliente.flujos`                                                                                                                                                                                                          | reads                                                                                                                                                          | planned: PR 3, `cliente.flujos`                  |
| Pruebas               | "Pruebas" (same group) → `cliente.pruebas`                                                                                                                                                                                                        | reads                                                                                                                                                          | planned: PR 3, `cliente.pruebas`                 |
| Documentación técnica | "Documentación técnica" (same group) → `cliente.documentacion` → "abrir" → `docs.automatizacion.{tab}` in a new tab                                                                                                                               | "abrir" on documents marked "listo"; it opens the shared template, with no data of this client, and what it should open in the real portal is unclear (obs 28) | planned: PR 3, `cliente.documentacion`           |

- **Mock:** the last four are optional. Each shows only when its id is in the client's `modulos`,
  which the team switches in `equipo.modulos` (T2). The hash of a module the client lacks renders
  `cliente.inicio` and leaves the hash as typed.
- **App today:** all eight are absent. After PR 0 (GitHub #1), "Entregables" has the same filters
  and "abrir" opens a signed file URL in a new tab (app-portal §6). `clientes.modulos` arrives with
  PR 1. PR 3 plans a `support_messages` table with an activity entry and a Make notice.
- **Source:** mock-portal-client §2 (one section per module, `cliente.progreso` to
  `cliente.documentacion`), §3, obs 1, 6, 11, 28; mock-portal-shell §3.2; master plan PR 0 to 3, 7.

### C3 · Solicitudes y aprobaciones

- **Goal:** I want to do what the studio asked of me: upload files, answer forms, approve work.
- **Path (mock):** "Solicitudes y aprobaciones" (sidebar) → `cliente.solicitudes` → filter ("Por
  hacer {n}", "Vencidas {n}", "Completadas {n}", "Todas {n}") → one branch of the table.

| Branch          | Mock                                                                                               | App today                                                                    | Covered by                                                                                                                                                                          |
| --------------- | -------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Upload files    | "subir archivos" → `cliente.solicitudes#sol-archivos` → drop zone "Arrastra tus archivos aquí"     | `cliente.documentos`: the same drop zone and the field "Categoría"           | `cliente.documentos` (live); "documentos: what was asked for and what was delivered are listed" in `cliente/portal.e2e.ts`. The upload itself: not covered (needs Supabase Storage) |
| Approve         | "revisar" → `cliente.solicitudes#ap-{id}` → "aprobar"                                              | `cliente.aprobaciones` → "aprobar"                                           | `cliente.aprobaciones` (live); "aprobaciones: a pending approval can be approved"                                                                                                   |
| Ask for changes | "pedir cambios" → `cliente.solicitudes.cambios` → "enviar comentarios"                             | `cliente.aprobaciones` → type in "Comentario para cambios" → "pedir cambios" | not covered: no test types a comment and sends it; the audit only clicks the button                                                                                                 |
| Client Brief    | "responder" on the row "Client Brief" → `cliente.solicitudes.brief` → "enviar brief" or "cancelar" | `cliente.brief` → "Guardar progreso" or "Enviar brief"                       | `cliente.brief` (live); "brief: progress can be saved". "Enviar brief": audit only                                                                                                  |
| Other form      | "responder" → `cliente.solicitudes.formulario` → "enviar" or "cancelar"                            | absent                                                                       | not covered: a placeholder in the mock (obs 5), and no block of the master plan names it                                                                                            |
| Confirm a task  | "marcar como hecho" on a row of type "Confirmar"                                                   | `cliente.tareas` → "marcar hecho"                                            | `cliente.tareas` (live); "tareas: an open task of mine can be marked done"                                                                                                          |

- **Mock:** one module for everything asked of the client; the hashes `#tareas`, `#documentos`,
  `#aprobaciones` and `#formularios` are aliases of it. Uploads are simulated (obs 4), "enviar
  comentarios" completes the request (obs 17), and a sent brief cannot be reopened (obs 22).
- **App today:** four sections: "Mis tareas", "Documentos", "Aprobaciones", "Brief". PR 0 (GitHub
  #1) merges the first three into `cliente.solicitudes`; `?tab=tareas`, `?tab=documentos` and
  `?tab=aprobaciones` will then open `inicio` (inferred in app-portal §6).
- **Side effects (app):** `PATCH /api/tasks/<id>`, a Storage upload plus `POST /api/documents`,
  `PATCH /api/approvals/<id>`, `PUT /api/brief`. A requested document is never marked fulfilled (obs
  6), and "Guardar progreso" after "Enviar brief" sets the brief back to pending (obs 4).
- **Covered by:** per branch above. `cliente.solicitudes` itself: planned: PR 0 (GitHub #1).
- **Source:** mock-portal-client §2 `cliente.solicitudes` and its three inline forms, §3, obs 4, 5,
  17, 22; app-portal §2 `cliente.tareas` to `cliente.brief`, §6, obs 4, 6.

### C4 · Membresía y facturación

- **Goal:** I want to see my plan and invoices, say that I paid, or ask to change or cancel.
- **Path (mock):** "Membresía y facturación" (sidebar) → `cliente.membresia` → on an open invoice
  "ya pagué · subir comprobante"; "PDF" or "XML" on an invoice; "leer términos" (new tab,
  `planes.terminos`); "solicitar cambio" → `cliente.soporte`; the form of
  `cliente.membresia.cambios` ("Tipo", "Qué necesitas", "Detalle") → "enviar solicitud". With
  "Tipo" = "Cancelar membresía" the form becomes `cliente.membresia.cancelar` and needs a reason of
  10 or more characters.
- **Mock:** "ya pagué · subir comprobante" uploads nothing (obs 3); "PDF" and "XML" show a toast
  (obs 2); "solicitar cambio" prefills nothing (obs 7); a cancellation is a request that the team
  confirms in `equipo.cobranza` (obs 21).
- **App today:** the section is `cliente.facturacion`, with the same label. It is read-only: a list
  of invoices, no pay control, no "PDF" or "XML", no plan card, and a fixed "Datos de facturación"
  sentence (obs 16).
- **Side effects:** mock: the Change Request POSTs `cambio.recibido` to a live Make webhook (obs 8).
- **Covered by:** `cliente.facturacion`, `cliente.escritorio.taza`, `cliente.escritorio.telefono`
  (live); "facturación: the open invoice is listed" in `cliente/portal.e2e.ts`. Payment proof,
  change request and cancellation: not covered (absent from the app, and no client feature id).
- **Source:** mock-portal-client §2 `cliente.membresia`, `cliente.membresia.cambios`,
  `cliente.membresia.cancelar`, obs 2, 3, 7, 8, 21; app-portal §2 `cliente.facturacion`, obs 16.

### C5 · Account states: overdue, suspended, cancelled, access ended

- **Goal:** I want to know why my account shows a warning and what I can still do.

| State                  | Mock screen                  | What the client sees                                                                                                   | Way on                                                                                        |
| ---------------------- | ---------------------------- | ---------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| Overdue                | `cliente.aviso.vencido`      | yellow banner above every module, starting "Tienes un pago vencido:"                                                   | "ver pagos" → `cliente.membresia`                                                             |
| Suspended              | `cliente.aviso.suspendido`   | red banner starting "Actividades suspendidas desde el"; every control keeps working (obs 20)                           | "ver pagos" → `cliente.membresia`                                                             |
| Cancelled, grace month | `cliente.aviso.cancelado`    | red banner starting "Tu servicio terminó el"; the portal stays open for one month                                      | "abrir Client Offboarding" (new tab) → `docs.gestion.offboarding`, once the team delivered it |
| Access ended           | `acceso.login.deshabilitado` | the login answers "Tu acceso se deshabilitó el <fecha>…"; an open session is closed on its next render with no message | "planes" → `planes.catalogo`                                                                  |

- **Mock:** the team sets these states in `equipo.cobranza` (T2). Reactivation is manual and only
  `direccion` has it. The shell spec gives the banner no id of its own (section 7).
- **App today:** no such states. PR 4 enforces `accessUntil` with an "acceso vencido" page.
- **Covered by:** not covered: no feature id; arrives with PR 4 and needs a controlled clock.
- **Source:** mock-portal-client §2 `cliente.aviso`, obs 19 to 21; mock-portal-shell §2
  `acceso.login.deshabilitado`, §4.3, §5 "Things a test harness must control"; master plan PR 4.

## 5. Team

In the mock every team panel lives at `#admin` and the tab is not in the URL, so a reload opens the
home tab (mock-portal-team obs 15). In the app the section is mirrored in `/portal?tab=<id>`.

### T1 · Shared shell and the "Mi espacio" desk

- **Goal:** I want to see my work for today and jump to the panel I need.
- **Path (mock):** `acceso.login` → "entrar" → `equipo.espacio` (sidebar label "Mi espacio"; "Mi
  estudio" for `produccion`, "Mi escritorio" for `ventas`) → a sidebar item → its panel. Or a desk
  object → window → action (table: the desk of `direccion` and `desarrollo`). Or a task card's
  button "{línea} {empresa}" → `equipo.carpeta.ficha`, or "abrir" in "Mis documentos" →
  `equipo.carpeta.documentos` (T4).

| Object     | Mock: window → action → target                                                                                 | App today: window → action → target                                       | Feature (live)               |
| ---------- | -------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- | ---------------------------- |
| `laptop`   | "Tablero de tareas" → "abrir tablero →" → `equipo.tablero`                                                     | "Avance general" → "ver clientes" → `equipo.clientes`                     | `equipo.escritorio.laptop`   |
| `corcho`   | "Aprobaciones" → "ver aprobaciones →" → `equipo.aprobaciones`                                                  | "Esperando al cliente" → "ver clientes" → `equipo.clientes`               | `equipo.escritorio.corcho`   |
| `cuaderno` | "Mis tareas" → "ver por prioridad →" → `equipo.espacio#mis-tareas`                                             | "Mis tareas", no action                                                   | none                         |
| `telefono` | "Invitar cliente" → "invitar cliente →" → `equipo.invitar`                                                     | "Invitar cliente" → "invitar cliente" → `equipo.invitar`                  | `equipo.escritorio.telefono` |
| `taza`     | "Mi semana" → "ver mis tareas →" → `equipo.espacio#mis-tareas`                                                 | "Mi semana", no action                                                    | none                         |
| `carpeta`  | "Mis clientes" → "{línea} {empresa}" → `equipo.carpeta.ficha`, or "clientes y proyectos →" → `equipo.clientes` | "Clientes" → "ver clientes y proyectos" → `equipo.clientes`               | `equipo.escritorio.carpeta`  |
| `repisa`   | "Módulos por proyecto" → "ver módulos →" → `equipo.modulos`                                                    | "Proyectos activos" → "ver clientes y proyectos" → `equipo.clientes`      | `equipo.escritorio.repisa`   |
| `camara`   | "Calendario de contenido" → "abrir calendario de {empresa} →" → `equipo.carpeta.calendario`                    | "Cliente demo" → "ver cliente demo" → `equipo.preview` of the demo client | `equipo.escritorio.camara`   |

- **Mock:** `h1` "Hola, {short name}". The sidebar depends on the role (section 1). The window
  "Calendario de contenido" has no action when no client has an upcoming post.
- **App today:** `h1` "Mi espacio", four KPI tiles and the desk; three sidebar items for every team
  account. Once the data loads, the SVG objects of the team desk stop answering clicks while the
  shortcuts and the dock keep working (obs 2, inferred there). Two windows have no action (obs 14).
- **Covered by:** `equipo.espacio`, `equipo.clientes`, `equipo.invitar` and the six desk features
  (live, `equipo/reach.e2e.ts`); "the sidebar says this is the team console and who is in it" in
  `equipo/console.e2e.ts`. A click on an SVG desk object: not covered (features use the shortcuts).
- **Source:** mock-portal-shell §2 `equipo.shell`, `equipo.espacio.escritorio`, §5 "Desk scene";
  mock-portal-team §2 `equipo.espacio`, §3; app-portal §2 same two screens, obs 2, 14.

### T2 · Dirección and desarrollo panels

- **Goal:** I want to run the studio's side of every client, from tasks to payments.
- **Path (mock):** `equipo.espacio` → the sidebar item named in the first column → its panel.

| Sidebar item (mock roles)                                     | Path (mock)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | Mock notes                                                                                                                           | App today                                                                                                                                                                                                                                                                    | Covered by                                                                                                                                                                                                                                       |
| ------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| "Tablero de tareas" (`direccion`, `desarrollo`, `produccion`) | `equipo.tablero` → filter by owner ("Todo el equipo", "Mis tareas", one button per team member, "Ventas", "Clientes"), "Buscar", "Estado", "solo atrasadas"; "Ver portal de {empresa}" → client preview (T5); the form's "agregar" adds a task                                                                                                                                                                                                                                                                         | a task cannot be deleted or edited (obs 11); "Ventas" can own a task and never sees it (obs 18)                                      | absent; tasks are added one client at a time inside the preview ("Nueva tarea", "+ tarea")                                                                                                                                                                                   | planned: PR 4, `equipo.tablero`                                                                                                                                                                                                                  |
| "Clientes y proyectos" (`direccion`, `desarrollo`)            | `equipo.clientes` → "ver portal" in a row → client preview (T5)                                                                                                                                                                                                                                                                                                                                                                                                                                                        | one control per row and no link to the client folder (obs 5); a plan contracted on `planes.html` shows up as a new row               | same path; "ver portal" is a link to `/preview/<id>`                                                                                                                                                                                                                         | `equipo.clientes` (live); "clientes: every client has a row with a way into its portal" in `equipo/console.e2e.ts`                                                                                                                               |
| "Módulos por proyecto" (`direccion`, `desarrollo`)            | `equipo.modulos` → choose "Proyecto" → toggle "Campañas", "Flujos", "Pruebas", "Documentación técnica"; set "Fase actual"; fill "Pedir una acción al cliente" → "agregar a sus pendientes"; "ver como {nombre}" → client preview                                                                                                                                                                                                                                                                                       | every change applies at once, with no confirmation or undo (obs 23)                                                                  | absent                                                                                                                                                                                                                                                                       | planned: PR 1, `equipo.modulos`                                                                                                                                                                                                                  |
| "Aprobaciones" (`direccion`, `desarrollo`, `produccion`)      | `equipo.aprobaciones`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | a table with no controls (obs 3); no panel creates an approval request (obs 4)                                                       | no panel; inside a preview, `equipo.preview.aprobaciones` has the form "+ aprobación"                                                                                                                                                                                        | planned: PR 4, `equipo.aprobaciones`                                                                                                                                                                                                             |
| "Invitar cliente" (`direccion`, `desarrollo`)                 | `equipo.invitar` → fill "Empresa", "Contacto", "Correo", "Tipo de proyecto", "Nombre del proyecto", "Servicios o membresías que contrata" → "crear workspace y enviar invitación" → `equipo.clientes`                                                                                                                                                                                                                                                                                                                  | sends nothing and gives the new client no activation path (obs 2)                                                                    | `equipo.invitar` → fill "Empresa \*", "Contacto \*", "Correo de acceso \*", "Iniciales \*", "Tipo \*", "Línea \*" → "invitar cliente" → stays on the section with "Cliente creado. Invitación enviada a {correo}."; a failed invitation cannot be retried (app-portal obs 8) | `equipo.invitar`, `equipo.escritorio.telefono` (live); "invitar: the form sends the new client to the server and reports back" in `equipo/console.e2e.ts` (the test answers the request; the server side is in Vitest, `tests/clientes.test.ts`) |
| "Documentos" (`direccion`, `desarrollo`, `produccion`)        | `equipo.documentos` → a document title or "abrir" → the template in a new tab (section 6); or "abrir documentos" → `equipo.carpeta.documentos` → "abrir plantilla", "mandar a revisión", "marcar listo", "quitar", "incluir en este cliente", "incluir", "ver", "ver plantilla", "editar servicios", "Asignado a"                                                                                                                                                                                                      | state changes are simulated (obs 6); the inline form never renders (obs 8); two catalog entries cannot be reached (obs 10)           | absent                                                                                                                                                                                                                                                                       | planned: PR 5, `equipo.documentos`                                                                                                                                                                                                               |
| "Cobranza y cierres" (`direccion` only)                       | `equipo.cobranza` → on an overdue invoice "enviar primer aviso" (suspends the client), then at least 21 days later "enviar aviso de cancelación" (cancels); "registrar pago"; on a change request "aprobar" or "rechazar"; on a cancellation request "confirmar cancelación" or "contactar antes"; on a cancelled client "abrir plantilla" → `docs.gestion.offboarding`, the offboarding checklist and "entregar al cliente"; once access has ended, "reactivar acceso" → "confirmar: ya se acordaron las condiciones" | each action changes what the client sees (C5); several states cannot be reached in one session without moving the clock (obs 13, 14) | absent                                                                                                                                                                                                                                                                       | planned: PR 4, `equipo.cobranza`                                                                                                                                                                                                                 |

- **Side effects:** mock: browser state only, except `equipo.cobranza`, where every action POSTs to
  a live Make webhook (obs 1). App: "invitar cliente" calls `POST /api/clientes` and sends a
  Supabase invitation e-mail whose link opens `acceso.activar` (P4).
- **Source:** mock-portal-team §2 (one section per panel, `equipo.tablero` to `equipo.cobranza`),
  §3, obs 1 to 6, 8, 10, 11, 13, 14, 18, 23; mock-portal-shell §4.3; app-portal §2
  `equipo.clientes`, `equipo.invitar`, `equipo.preview.aprobaciones`, obs 8.

### T3 · Ventas workspace

- **Goal:** I want to follow my leads from first contact to a closed sale.
- **Path (mock):** `acceso.login` → "entrar" → `ventas.espacio` ("Mi escritorio") → the rail
  ("Tablero de interés", "Client briefs", "Agenda", "Tarifas", "Comisiones") or a desk window.
  `direccion` reaches the pipeline as "Ventas" and the commissions as "Comisiones".

| Part               | Path (mock)                                                                                                                                                                                                                                                                                                                                                                                                                  | Mock notes                                                                                                                                                                   | Covered by                                          |
| ------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------- |
| Desk               | `ventas.espacio` → window → action: "Tablero de interés" → "abrir tablero →" → `ventas.pipeline`; "Seguimientos" → "ver tablero →" → `ventas.pipeline`; "Client briefs" → "ver briefs →" → `ventas.briefs`; "Agenda" → "agendar cita →" → `ventas.agenda`; "Tarifas" → "ver tarifas y cotizador →" → `ventas.tarifas`; "Mis comisiones" → "ver comisiones →" → `ventas.comisiones`. Card link "ver agenda" → `ventas.agenda` | "ver tarifas y cotizador →" promises a quoting tool that does not exist (obs 6)                                                                                              | not covered: no feature id; arrives with PR 6       |
| Tablero de interés | `ventas.pipeline` → filter "Todos", "Caliente", "Tibio", "Frío" → "nuevo prospecto" → `ventas.pipeline.nuevo` → "agregar al tablero" or "cerrar"; drag a card, or use "Etapa de {empresa}", across "Nuevo", "Contactado", "Diagnóstico agendado", "Propuesta enviada", "Negociación", "Ganado", "Perdido"; "ver brief" → `ventas.briefs.detalle`; "agendar" → `ventas.agenda`                                                | a lead in "Ganado" never becomes a client (obs 2); for `direccion`, "ver brief" and "agendar" fall back to `equipo.espacio` (obs 1)                                          | planned: PR 6, `equipo.pipeline`                    |
| Seguimientos       | card "Seguimientos" in `ventas.espacio`, and the desk window of the same name → "ver tablero →" → `ventas.pipeline`                                                                                                                                                                                                                                                                                                          | a card and a window, with no tab or screen id of its own; the master plan lists it among the PR 6 screens                                                                    | not covered: no feature id (it has no sidebar item) |
| Client briefs      | `ventas.briefs` → "ver respuestas" → `ventas.briefs.detalle` → "agendar diagnóstico" → `ventas.agenda`, or "cerrar"                                                                                                                                                                                                                                                                                                          | only seeded leads carry a brief; the public brief (P3) is never imported (obs 3)                                                                                             | planned: PR 6, `equipo.briefs`                      |
| Agenda             | `ventas.agenda` → "Mes anterior" or "Mes siguiente" → fill the form → "agendar y abrir Google Calendar" (new tab); "marcar realizada"                                                                                                                                                                                                                                                                                        | Google Calendar only gets a prefilled event template; nothing is created and no webhook fires (obs 8)                                                                        | planned: PR 6, `equipo.agenda`                      |
| Tarifas            | `ventas.tarifas` → "Incluye y no incluye" → "abrir" on one of seven commercial templates or on "Catálogo y hoja de precios" → new tab (section 6)                                                                                                                                                                                                                                                                            | prices are static (obs 9); `ventas` cannot open the client folder (obs 7)                                                                                                    | planned: PR 6, `equipo.tarifas`                     |
| Comisiones         | `ventas.comisiones`                                                                                                                                                                                                                                                                                                                                                                                                          | read-only for `ventas`; `direccion` edits "Comisión mensual (membresías y servicios)" and "Comisión por pago anual adelantado"; five rules are open questions (obs 13 to 17) | planned: PR 6, `equipo.comisiones`                  |

- **App today:** absent. **Side effects:** mock: browser state and new tabs only.
- **Source:** mock-portal-ventas §2, §3, obs 1 to 3, 6 to 9, 13 to 17; master plan PR 6.

### T4 · Producción workspace and the client folder

- **Goal:** I want to plan shoots, write scripts and deliver material for each client.
- **Path (mock):** `acceso.login` → "entrar" → `produccion.espacio` ("Mi estudio") → the rail
  ("Grabación y entrega", "Guiones", "Material de clientes", plus the shared "Tablero de tareas",
  "Aprobaciones" and "Documentos" of T2) or a desk window.

| Part                 | Path (mock)                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | Mock notes                                                                                                                                                                                                          | Covered by                                                                                                               |
| -------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| Desk                 | `produccion.espacio` → window → action: "Edición en curso" → "abrir material de clientes →" → `produccion.material`; "Aprobaciones" → "ver aprobaciones →" → `equipo.aprobaciones`; "Guiones" → "ver guiones →" → `produccion.guiones`; "Mi semana" → "ver calendario →" → `produccion.rodajes`; "Material de clientes" → "{línea} {empresa}" or "abrir material de clientes →" → `produccion.material`; "Grabación y entrega" → "abrir calendario →" → `produccion.rodajes` | the window "Subir archivos" has no action, by design                                                                                                                                                                | not covered: no feature id; arrives with PR 7                                                                            |
| Grabación y entrega  | `produccion.rodajes` → fill the form → "agendar en el calendario de Orpheus"; on an item "enviar al calendario de Orpheus", "marcar hecho" or "marcar entregado"; "subir entrega" → `produccion.material`                                                                                                                                                                                                                                                                    | POSTs `rodaje_agendado` to a live Make webhook (obs 10); done items vanish (obs 7); no list on narrow screens (obs 8)                                                                                               | planned: PR 7, `equipo.rodajes`                                                                                          |
| Guiones              | `produccion.guiones` → a script row "{título}" or "crear guion" → `produccion.guiones.detalle` → "guardar", "mandar a aprobación", "marcar como grabado", "agendar grabación" → `produccion.rodajes`, "ver lista de tomas" → `produccion.guiones.tomas` (new window)                                                                                                                                                                                                         | nobody can approve a script (obs 3)                                                                                                                                                                                 | planned: PR 7, `equipo.guiones`                                                                                          |
| Material de clientes | `produccion.material` → client tab "{línea} {empresa}" → choose the destination in "¿Qué es?" → drop the files → "mandar a aprobación"; "ver su portal" → client preview (T5)                                                                                                                                                                                                                                                                                                | uploads are not stored (obs 11); a file sent straight to the client skips approval (obs 16)                                                                                                                         | planned: PR 7, `equipo.material`                                                                                         |
| Client folder        | a task card's "{línea} {empresa}" → `equipo.carpeta.ficha` → tabs "Ficha del cliente", "Archivos", "Calendario de contenido", "Documentos por llenar", "Tareas"; "guardar notas", "enviar a aprobación", "agregar al calendario", "recordar al cliente"; "ver su portal" → client preview; "← mi espacio" → the home tab                                                                                                                                                     | no rail entry and no `h1` (obs 6); open to `direccion`, `desarrollo` and `produccion`, closed to `ventas`; "enviar a aprobación" here and "mandar a aprobación" in Material are one action with two labels (obs 15) | not covered: no feature id in `site-map.ts` (there is no sidebar item to assert); the master plan puts "Carpeta" in PR 7 |

- **App today:** absent. **Side effects:** mock: browser state, plus the Make call above.
- **Source:** mock-portal-produccion §2, §3, obs 3, 6 to 8, 10, 11, 15, 16; master plan PR 7.

### T5 · Preview a client's portal ("ver portal" / "volver al panel")

- **Goal:** I want to see the portal as this client sees it, then come back to my panel.
- **Path (app):** `equipo.espacio` → "Clientes y proyectos" → `equipo.clientes` → "ver portal" →
  `equipo.preview` → a sidebar item → `equipo.preview.<tab>` → "volver al panel" →
  `equipo.espacio`. Also the desk action "ver cliente demo".
- **Path (mock):** `equipo.clientes` → "ver portal"; or `equipo.modulos` → "ver como {nombre}"; or
  `equipo.tablero` → "Ver portal de {empresa}"; or the client folder or `produccion.material` →
  "ver su portal" → the client's `cliente.inicio` under the banner "Vista previa del portal de
  <empresa>. Así lo ve <contacto>: solo su empresa." → "volver al panel" → the tab the preview was
  started from.
- **Mock:** for `direccion`, `desarrollo` and `produccion`; `ventas` has no way in. "Cerrar sesión"
  inside the preview does the same as "volver al panel". The preview is not read-only
  (mock-portal-team obs 16, mock-portal-client obs 29).
- **App today:** a route of its own, `/preview/<clienteId>`, for any `equipo` account. The URL does
  not change between sections and a reload returns to `inicio`. "volver al panel" always lands on
  `equipo.espacio`. The team gets three extra forms: `equipo.preview.tareas` ("Nueva tarea", "+
  tarea"), `equipo.preview.documentos` ("solicitar"), `equipo.preview.aprobaciones` ("+
  aprobación"). An unknown id shows "Cliente no encontrado." with "volver al panel".
- **Side effects (app):** the forms write real data of that client, such as `POST /api/tasks`.
- **Covered by:** checkpoint `preview`; `preview.<tab>` for the six sections, `preview.volver`,
  `equipo.escritorio.camara` (live); the two "preview:" tests of `equipo/console.e2e.ts`;
  `equipo/reach.e2e.ts` (a missing client); `cliente/reach.e2e.ts` ("a client cannot open the team
  preview of a portal").
- **Source:** mock-portal-shell §2 `cliente.shell.preview`, §3.1; mock-portal-team §2
  `equipo.clientes.preview`; app-portal §2 `equipo.preview`, obs 23, 24.

## 6. Document templates

- **Goal:** I want to fill the studio's document for this client and hand it over.
- **Path (mock), from the portal to a template.** A template always opens in a new tab
  (`docs/<file>?doc=<key>`) and asks for no sign-in.

| From                        | Via                                       | Opens                                         |
| --------------------------- | ----------------------------------------- | --------------------------------------------- |
| `equipo.documentos`         | "abrir", or the document's title          | `docs.{kind}`, `docs.precios`                 |
| `ventas.tarifas`            | "abrir"                                   | seven commercial templates and `docs.precios` |
| `equipo.carpeta.documentos` | "abrir plantilla", "ver", "ver plantilla" | `docs.{kind}`                                 |
| `equipo.carpeta.archivos`   | "abrir" on a team document tile           | `docs.{kind}`                                 |
| `equipo.cobranza`           | "abrir plantilla"                         | `docs.gestion.offboarding`                    |
| `cliente.documentacion`     | "abrir"                                   | `docs.automatizacion.{tab}`                   |
| `cliente.aviso.cancelado`   | "abrir Client Offboarding"                | `docs.gestion.offboarding`                    |

- **Path (mock), inside the template (`docs.shell`):** choose the client pill (the list comes from
  saved diagnósticos; the built-in example is "[Ejemplo] Panadería La Espiga") → choose the
  document tab → "editar" or "ver documento" ("ver propuesta", "ver kit", "ver estrategia" in three
  templates) → "guardar PDF" (the print dialog) → set the state ("borrador", "revisión", then a
  third such as "listo para el cliente") → "subir como {estado}" → "sí, enviar" or "cancelar".
  `docs.propuesta` and `docs.oia` use "enviar al portal" with no confirmation, `docs.precios` uses
  "publicar en el sitio", and `docs.diagnostico` cannot be sent (obs 5). Between templates:
  `docs.estimador` → "Ver la selección" or "selección de servicios" → `docs.seleccion` → "ir al
  estimador" → `docs.estimador`; `docs.estimador` → "catálogo de precios" → `docs.precios`.
- **Nothing comes back to the portal.** No template links to the portal, and the portal reads
  nothing a template saved (obs 1, 6). The states the portal shows for a document are flipped by
  hand in `equipo.carpeta.documentos` (T2).
- **App today:** no templates. PR 5 ports them to `app/pages/portal/docs/[kind].vue` with one form
  shell and a `client_doc_forms` table; the client sees `externo` documents marked `listo` inside
  "Entregables".
- **Side effects:** mock: the send is a POST `documento.subir` to a hard-coded live Make webhook
  (obs 2); the example client can be sent too (obs 3). Answers stay in the browser.
- **Covered by:** not covered: the templates are not in the app, and `site-map.ts` has no feature
  for them. The panel that opens them is `equipo.documentos` (planned: PR 5).
- **Source:** mock-document-templates §2 `docs.shell`, "`DOCCAT` kind → template", §3, obs 1 to 6.

## 7. Screen ids that differ between specs

One screen, several names. The first column is the id this document uses.

| Canonical id                                                                                         | Also written as                                                     | Who uses which                                                                                                                                                                                                  |
| ---------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `acceso.login`                                                                                       | `acceso.acceso`                                                     | `acceso.acceso`: `mock-public-site.md`, `mock-portal-team.md`. `acceso.login`: shell, ventas and producción mock specs, `app-portal.md`, `site-map.ts`                                                          |
| `planes.checkout.invitacion`                                                                         | `planes.checkout.listo`                                             | `listo`: `mock-public-site.md`, `mock-portal-shell.md`. `invitacion`: `app-public-site.md`. The mock step also has "abrir mi invitación"                                                                        |
| `equipo.preview`, `equipo.preview.<tab>`                                                             | `cliente.shell.preview`; `equipo.clientes.preview`                  | `cliente.shell.preview`: shell and producción specs. `equipo.clientes.preview`: team spec. `equipo.preview`: `app-portal.md`, `site-map.ts`                                                                     |
| `ventas.pipeline`, `ventas.comisiones`                                                               | `equipo.pipeline`, `equipo.comisiones`                              | `equipo.*`: shell spec (the panels are shared with `direccion`). `ventas.*`: ventas and team specs. `site-map.ts`: feature ids `equipo.pipeline` and `equipo.comisiones`, with `spec` set to the `ventas.*` ids |
| `ventas.briefs`, `ventas.agenda`, `ventas.tarifas`                                                   | feature ids `equipo.briefs`, `equipo.agenda`, `equipo.tarifas`      | every spec uses `ventas.*`; `site-map.ts` builds feature ids as `<role>.<navId>` and keeps the spec id in `spec`                                                                                                |
| `produccion.rodajes`, `produccion.guiones`, `produccion.material`                                    | feature ids `equipo.rodajes`, `equipo.guiones`, `equipo.material`   | same rule as the row above                                                                                                                                                                                      |
| `equipo.carpeta`, `equipo.carpeta.<tab>` (`ficha`, `archivos`, `calendario`, `documentos`, `tareas`) | `produccion.carpeta`, `produccion.carpeta.<tab>`                    | `equipo.carpeta`: shell, team and templates specs. `produccion.carpeta`: producción spec, which describes the screen                                                                                            |
| `equipo.espacio`                                                                                     | `ventas.espacio`, `produccion.espacio`                              | shell and team specs use one id for the home tab of all four roles; the ventas and producción specs name their own home                                                                                         |
| `ventas.espacio.<objeto>`, `produccion.espacio.<objeto>`                                             | `ventas.espacio.escritorio`, `produccion.espacio.escritorio`        | `.escritorio` (the whole scene): shell spec. `.<objeto>` (one id per window): ventas and producción specs                                                                                                       |
| `cliente.shell`                                                                                      | "`cliente.*` common frame"                                          | `cliente.shell`: shell spec. The client spec describes the frame without an id                                                                                                                                  |
| `cliente.aviso`, `.vencido`, `.suspendido`, `.cancelado`                                             | the account notice inside `cliente.shell`                           | `cliente.aviso`: client and templates specs. The shell spec gives it no id                                                                                                                                      |
| `cliente.facturacion`                                                                                | `cliente.membresia`                                                 | `cliente.membresia`: client and shell mock specs (hash `#membresia`). `cliente.facturacion`: `app-portal.md`, `site-map.ts`. Same label, "Membresía y facturación"                                              |
| `cliente.solicitudes`                                                                                | `cliente.tareas`, `cliente.documentos`, `cliente.aprobaciones`      | one mock module; three app sections today (`app-portal.md`, `site-map.ts`) until PR 0 (GitHub #1). The mock keeps `#tareas`, `#documentos`, `#aprobaciones`, `#formularios` as aliases                          |
| `cliente.solicitudes.brief`                                                                          | `cliente.brief`                                                     | an inline form in the mock; a section in the app, before and after PR 0                                                                                                                                         |
| `docs.estimador`                                                                                     | `docs.estimacion`                                                   | `docs.estimacion`: ventas spec. `docs.estimador`: templates spec                                                                                                                                                |
| `docs.seleccion`                                                                                     | `docs.seleccion-servicios`                                          | `docs.seleccion-servicios`: ventas spec. `docs.seleccion`: templates spec                                                                                                                                       |
| `docs.gestion.offboarding`                                                                           | `docs.offboarding`                                                  | `docs.offboarding`: shell, client and team specs. `docs.gestion.offboarding`: templates spec                                                                                                                    |
| `docs.<file>.<tab>`                                                                                  | `docs.<catalog id>`                                                 | portal specs name a template by its catalog key; the templates spec maps all 40 keys in "`DOCCAT` kind → template"                                                                                              |
| `public.home#casos` plus the anchor                                                                  | `public.home#caso-hergom`, `public.home#cat-estrategia` and similar | `mock-public-site.md` writes `public.home#casos (#caso-hergom)`; `app-public-site.md` §3 writes the anchor as the id; `site-map.ts` uses `public.home#casos`                                                    |
| `acceso.logout`                                                                                      | none                                                                | an action id that only `app-portal.md` has; the mock specs describe "Cerrar sesión" as a control                                                                                                                |

## 8. Known gaps

| Where                                        | What                                                                                                                                                                                                                                                                                                                                                                                                                                           | Source                                                                         | How the suite treats it                                                                                                                                                                                                                                                                                      |
| -------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `public.about`                               | nothing links to `/about` (an English leftover of the template)                                                                                                                                                                                                                                                                                                                                                                                | `app-public-site.md` obs 1                                                     | listed with `reach: 'orphan'` in `ROUTES`; `public/orphans.e2e.ts` fails if a new orphan appears, or if this one is fixed without updating the list                                                                                                                                                          |
| `public.about`                               | the footer's "volver arriba" points at `#portada`, which the page lacks                                                                                                                                                                                                                                                                                                                                                                        | `app-public-site.md` obs 1                                                     | `knownBroken` entry in `public/audit.e2e.ts`                                                                                                                                                                                                                                                                 |
| `public.home` header                         | no menu at 860px and below: the six section links disappear (the mock has `public.menu`)                                                                                                                                                                                                                                                                                                                                                       | `app-public-site.md` obs 11                                                    | expected failure in `public/reach.e2e.ts`: "at phone width the header still offers a way to the sections"                                                                                                                                                                                                    |
| `brief.step.<slug>`                          | no order guard: `/brief/inversion` can be sent cold, with no contact data                                                                                                                                                                                                                                                                                                                                                                      | `app-public-site.md` obs 5                                                     | expected failure in `public/brief.e2e.ts`: "the last step cannot be sent by someone who skipped the contact step"                                                                                                                                                                                            |
| `brief.gracias`                              | "abrir Google Calendar otra vez" has no `href` after a reload                                                                                                                                                                                                                                                                                                                                                                                  | `app-public-site.md` obs 7                                                     | `knownDead` entry in `public/audit.e2e.ts`                                                                                                                                                                                                                                                                   |
| `/portal?tab=<id>`                           | a deep link opens the requested section, then the address is rewritten to the default tab (`?tab=inicio` for a client, `?tab=espacio` for the team), so a reload or a shared link loses the section. Confirmed in CI on 27 Dec 2026 for both roles                                                                                                                                                                                             | `app-portal.md` obs 1; CI run of 27 Dec 2026                                   | expected failure in `cliente/reach.e2e.ts` and `equipo/reach.e2e.ts`: "a link to a section opens that section and keeps its address"                                                                                                                                                                         |
| `public.home#<anchor>` from `/planes`        | a header section link followed from `/planes` loads the landing with the section about 3,450px below the top of the window (seen in CI on 27 Dec 2026, the same distance for five sections). The address is right, the view is not. Likely cause: the browser jumps to the anchor on load, then the landing's scroll animations add their pinned length above it                                                                               | CI run of 27 Dec 2026; `app-public-site.md` obs 12, 13                         | expected failure: the six `planes.nav.*` features carry `knownGap` in `site-map.ts` and fail for real once the link lands on its section                                                                                                                                                                     |
| `brief.*`                                    | the brief webhook defaults to the live Make hook                                                                                                                                                                                                                                                                                                                                                                                               | `app-public-site.md` obs 6                                                     | the suite points the URL at a host that cannot resolve and answers the request itself                                                                                                                                                                                                                        |
| `planes.checkout.cobro`                      | SPEI shows "POR DEFINIR: CLABE de Orpheus Studio"; "Pago en línea" stays disabled without a gateway                                                                                                                                                                                                                                                                                                                                            | `app-public-site.md` obs 3                                                     | the gateway state is checked both ways in `public/checkout.e2e.ts`; the missing CLABE is not covered (needs a product decision)                                                                                                                                                                              |
| `planes.checkout.invitacion`                 | with no webhook URL, "ya transferí" sends and stores nothing while the screen promises contact                                                                                                                                                                                                                                                                                                                                                 | `app-public-site.md` obs 4                                                     | not covered as a defect: the checkout test passes with or without the URL (needs a product decision on where the request is kept)                                                                                                                                                                            |
| `planes.catalogo` (SRV-08)                   | no choice of OIA modality, prerequisite not enforced                                                                                                                                                                                                                                                                                                                                                                                           | `app-public-site.md` obs 9; `mock-public-site.md` obs 13, 14; master plan PR 0 | not covered: needs a product decision                                                                                                                                                                                                                                                                        |
| `public.home#casos`                          | carousel dots work with the mouse only and have no role or name                                                                                                                                                                                                                                                                                                                                                                                | `app-public-site.md` obs 8                                                     | not covered: the audit clicks buttons, tabs, summaries and anchors (inferred from `tests/e2e/README.md`)                                                                                                                                                                                                     |
| `public.error`                               | English template copy ("Page not found", "Go Home")                                                                                                                                                                                                                                                                                                                                                                                            | `app-public-site.md` obs 10                                                    | not covered: copy only                                                                                                                                                                                                                                                                                       |
| `equipo.espacio.escritorio`                  | on arrival, the team's scene is drawn again each time one of its three lists comes in, while the click handlers of its objects and the contents of their windows are set once per mount. The objects stop opening their windows and the windows keep the figures of an empty console, until "Mi espacio" is left and opened again. The shortcuts under the scene keep working. The client's desk is not affected: it is mounted after its data | `app-portal.md` obs 2; CI runs of 27 Dec 2026                                  | `equipo/console.e2e.ts`, "escritorio: an object drawn in the scene": four tests, two of them expected failures ("still opens it once the lists are in", "shows the loaded figures in its window"); `knownDead` for the scene's objects in `equipo/audit.e2e.ts`, which audits the screen as it is on arrival |
| `cliente.inicio`, `equipo.espacio` desk dock | the dock button of the window that is already open does nothing, and is marked as the current one with a class only (no `aria-current` or `aria-pressed`)                                                                                                                                                                                                                                                                                      | CI run of 27 Dec 2026                                                          | skipped in the two dock audits with that reason; every other dock button is clicked                                                                                                                                                                                                                          |
| `equipo.espacio.escritorio`                  | "Mis tareas" and "Mi semana" open a window with no action                                                                                                                                                                                                                                                                                                                                                                                      | `app-portal.md` obs 14                                                         | recorded in `TEAM_DESK` with `target: null`; no feature                                                                                                                                                                                                                                                      |
| `cliente.brief`                              | "Guardar progreso" after "Enviar brief" sets the brief back to pending                                                                                                                                                                                                                                                                                                                                                                         | `app-portal.md` obs 4                                                          | not covered: needs a product decision on the brief's states                                                                                                                                                                                                                                                  |
| `cliente.documentos`                         | a requested document is never marked fulfilled by an upload                                                                                                                                                                                                                                                                                                                                                                                    | `app-portal.md` obs 6                                                          | not covered: the upload needs Supabase Storage                                                                                                                                                                                                                                                               |
| `acceso.login`                               | no password recovery; a signed-in user still sees the login                                                                                                                                                                                                                                                                                                                                                                                    | `app-portal.md` obs 21                                                         | not covered: the feature does not exist                                                                                                                                                                                                                                                                      |
| `/portal`                                    | a session without a profile gets a blank page with no way to sign out                                                                                                                                                                                                                                                                                                                                                                          | `app-portal.md` obs 9                                                          | not covered: the seed has no such account                                                                                                                                                                                                                                                                    |
| `cliente.shell` on a phone                   | the drawer has no close button and ignores Escape                                                                                                                                                                                                                                                                                                                                                                                              | `app-portal.md` obs 18                                                         | not covered: the portal projects run at desktop width                                                                                                                                                                                                                                                        |
| `equipo.invitar`                             | a failed invitation is reported as "not configured" and cannot be retried                                                                                                                                                                                                                                                                                                                                                                      | `app-portal.md` obs 8                                                          | not covered: the test answers the request with a success                                                                                                                                                                                                                                                     |
| mock only                                    | `acceso.demo` bar, password never read, live Make webhook in the mock pages                                                                                                                                                                                                                                                                                                                                                                    | `mock-portal-shell.md` §5 "Demo-only scaffolding"; `mock-public-site.md` obs 1 | not covered: mock-only scaffolding that the app must not copy                                                                                                                                                                                                                                                |

## 9. Index of checkpoints, flows and routes

The list below is generated from `tests/e2e/site-map.ts` and checked by `yarn test:e2e:contract`,
which fails when the two differ. Regenerate it with `E2E_UPDATE_DOCS=1 yarn test:e2e:contract`.

<!-- e2e:index:start (generated from tests/e2e/site-map.ts; do not edit by hand) -->

**Checkpoints**

- `home` · publico · `/` · entry point · Landing (`public.home`)
- `planes` · publico · `/planes` · from `home` · Planes y precios (`planes.catalogo`)
- `brief` · publico · `/brief` · from `home` · Client Brief (`brief.intro`)
- `login` · publico · `/portal/login` · from `home` · Acceso clientes (`acceso.login`)
- `cliente` · cliente · `/portal` · from `home` · Portal del cliente (`cliente.inicio`)
- `equipo` · equipo · `/portal` · from `home` · Panel del equipo (`equipo.espacio`)
- `preview` · equipo · `/preview/e2e00000-0000-4000-8000-000000000001` · from `equipo` · Vista previa del portal de un cliente (`equipo.preview`)

**Flows**

- `home.nav.nosotros` · publico · from `home` · live · Header "nosotros" scrolls to #equipo
- `home.nav.servicios` · publico · from `home` · live · Header "servicios" scrolls to #servicios
- `home.nav.portafolio` · publico · from `home` · live · Header "portafolio" scrolls to #casos
- `home.nav.planes` · publico · from `home` · live · Header "planes" scrolls to #planes
- `home.nav.metodologia` · publico · from `home` · live · Header "metodología" scrolls to #enfoque
- `home.nav.contacto` · publico · from `home` · live · Header "contacto" scrolls to #contacto
- `home.hero.enfoque` · publico · from `home` · live · Hero "Enfoque y metodología" scrolls to #enfoque
- `home.casos.cat-estrategia` · publico · from `home` · live · Portfolio index "Estrategia e innovación" scrolls to #cat-estrategia
- `home.casos.cat-marketing` · publico · from `home` · live · Portfolio index "Marketing y contenido" scrolls to #cat-marketing
- `home.casos.cat-ia` · publico · from `home` · live · Portfolio index "IA y automatización" scrolls to #cat-ia
- `home.casos.cat-desarrollo` · publico · from `home` · live · Portfolio index "Software e integraciones" scrolls to #cat-desarrollo
- `home.planes.completos` · publico · from `home` · live · Landing price summary → full price list
- `home.planes.comparativa` · publico · from `home` · live · Landing "+ N más y qué no incluye" → membership comparison
- `home.planes.contratar` · publico · from `home` · live · Landing "contratar Strategy & Growth Direction" → checkout already open
- `home.planes.terminos` · publico · from `home` · live · Landing "condiciones y términos" → terms on the price list
- `home.contacto.cta` · publico · from `home` · live · Closing call to action → Client Brief
- `home.footer.arriba` · publico · from `home` · live · Footer "volver arriba" scrolls to the top
- `home.footer.acceso` · publico · from `home` · live · Footer "acceso clientes" → login
- `planes.contratar.MEM-01` · publico · from `planes` · live · "contratar" MEM-01 (Strategy & Growth Direction) opens its checkout
- `planes.contratar.MEM-02` · publico · from `planes` · live · "contratar" MEM-02 (Marketing, Content & Positioning) opens its checkout
- `planes.contratar.MEM-03` · publico · from `planes` · live · "contratar" MEM-03 (Commercial Growth, CRM & Automation) opens its checkout
- `planes.contratar.SRV-01` · publico · from `planes` · live · "contratar" SRV-01 (Diagnóstico estratégico) opens its checkout
- `planes.contratar.SRV-02` · publico · from `planes` · live · "contratar" SRV-02 (Estrategia de marca y posicionamiento) opens its checkout
- `planes.contratar.SRV-03` · publico · from `planes` · live · "contratar" SRV-03 (Estrategia y producción de contenido) opens its checkout
- `planes.contratar.SRV-04` · publico · from `planes` · live · "contratar" SRV-04 (CRM y seguimiento comercial) opens its checkout
- `planes.contratar.SRV-05` · publico · from `planes` · live · "contratar" SRV-05 (Automatización e integración) opens its checkout
- `planes.contratar.SRV-06` · publico · from `planes` · live · "contratar" SRV-06 (Growth strategy) opens its checkout
- `planes.contratar.SRV-07` · publico · from `planes` · live · "contratar" SRV-07 (Agentes de IA y asistentes conversacionales) opens its checkout
- `planes.contratar.SRV-08` · publico · from `planes` · live · "contratar" SRV-08 (Operational Intelligence Assessment (OIA)) opens its checkout
- `planes.contratar.SRV-09-1` · publico · from `planes` · live · "contratar" SRV-09-1 (Plataforma web a la medida · nivel bajo) opens its checkout
- `planes.contratar.SRV-09-2` · publico · from `planes` · live · "contratar" SRV-09-2 (Plataforma web a la medida · nivel medio) opens its checkout
- `planes.nav.nosotros` · publico · from `planes` · live, known gap · Header "nosotros" from the price list lands on the landing's #equipo
- `planes.nav.servicios` · publico · from `planes` · live, known gap · Header "servicios" from the price list lands on the landing's #servicios
- `planes.nav.portafolio` · publico · from `planes` · live, known gap · Header "portafolio" from the price list lands on the landing's #casos
- `planes.nav.planes` · publico · from `planes` · live, known gap · Header "planes" from the price list lands on the landing's #planes
- `planes.nav.metodologia` · publico · from `planes` · live, known gap · Header "metodología" from the price list lands on the landing's #enfoque
- `planes.nav.contacto` · publico · from `planes` · live, known gap · Header "contacto" from the price list lands on the landing's #contacto
- `planes.logo` · publico · from `planes` · live · Header logo from the price list → landing
- `brief.empezar` · publico · from `brief` · live · "empezar el brief" opens the first step
- `brief.salir` · publico · from `brief` · live · The × leaves the brief for the landing
- `acceso.activar` · publico · from `login` · live · "recibí una invitación" → create your password
- `acceso.activar.volver` · publico · from `login` · live · "ya tengo cuenta" → back to the login
- `cliente.inicio` · cliente · from `cliente` · live · Client sidebar "Inicio"
- `cliente.tareas` · cliente · from `cliente` · live · Client sidebar "Mis tareas"
- `cliente.documentos` · cliente · from `cliente` · live · Client sidebar "Documentos"
- `cliente.aprobaciones` · cliente · from `cliente` · live · Client sidebar "Aprobaciones"
- `cliente.brief` · cliente · from `cliente` · live · Client sidebar "Brief"
- `cliente.facturacion` · cliente · from `cliente` · live · Client sidebar "Membresía y facturación"
- `cliente.escritorio.laptop` · cliente · from `cliente` · live · Desk object "laptop" → "ver mis tareas" opens Mis tareas
- `cliente.escritorio.corcho` · cliente · from `cliente` · live · Desk object "corcho" → "ir a aprobaciones" opens Aprobaciones
- `cliente.escritorio.cuaderno` · cliente · from `cliente` · live · Desk object "cuaderno" → "ver mis tareas" opens Mis tareas
- `cliente.escritorio.carpeta` · cliente · from `cliente` · live · Desk object "carpeta" → "ir a documentos" opens Documentos
- `cliente.escritorio.repisa` · cliente · from `cliente` · live · Desk object "repisa" → "ir al brief" opens Brief
- `cliente.escritorio.taza` · cliente · from `cliente` · live · Desk object "taza" → "ver membresía y facturas" opens Membresía y facturación
- `cliente.escritorio.telefono` · cliente · from `cliente` · live · Desk object "telefono" → "ver facturación" opens Membresía y facturación
- `cliente.escritorio.camara` · cliente · from `cliente` · live · Desk object "camara" → "ir a documentos" opens Documentos
- `equipo.espacio` · equipo · from `equipo` · live · Team sidebar "Mi espacio"
- `equipo.clientes` · equipo · from `equipo` · live · Team sidebar "Clientes y proyectos"
- `equipo.invitar` · equipo · from `equipo` · live · Team sidebar "Invitar cliente"
- `equipo.escritorio.laptop` · equipo · from `equipo` · live · Desk object "laptop" → "ver clientes" opens Clientes y proyectos
- `equipo.escritorio.corcho` · equipo · from `equipo` · live · Desk object "corcho" → "ver clientes" opens Clientes y proyectos
- `equipo.escritorio.telefono` · equipo · from `equipo` · live · Desk object "telefono" → "invitar cliente" opens Invitar cliente
- `equipo.escritorio.carpeta` · equipo · from `equipo` · live · Desk object "carpeta" → "ver clientes y proyectos" opens Clientes y proyectos
- `equipo.escritorio.repisa` · equipo · from `equipo` · live · Desk object "repisa" → "ver clientes y proyectos" opens Clientes y proyectos
- `equipo.escritorio.camara` · equipo · from `equipo` · live · Desk object "camara" → "ver cliente demo" opens the demo client's portal
- `preview.inicio` · equipo · from `preview` · live · Preview sidebar "Inicio"
- `preview.tareas` · equipo · from `preview` · live · Preview sidebar "Mis tareas"
- `preview.documentos` · equipo · from `preview` · live · Preview sidebar "Documentos"
- `preview.aprobaciones` · equipo · from `preview` · live · Preview sidebar "Aprobaciones"
- `preview.brief` · equipo · from `preview` · live · Preview sidebar "Brief"
- `preview.facturacion` · equipo · from `preview` · live · Preview sidebar "Membresía y facturación"
- `preview.volver` · equipo · from `preview` · live · "volver al panel" leaves the preview for the team console
- `cliente.entregables` · cliente · from `cliente` · planned, PR 0 (GitHub #1) · Client sidebar "Entregables"
- `cliente.solicitudes` · cliente · from `cliente` · planned, PR 0 (GitHub #1) · Client sidebar "Solicitudes y aprobaciones"
- `cliente.progreso` · cliente · from `cliente` · planned, PR 2 · Client sidebar "Progreso del proyecto"
- `cliente.reportes` · cliente · from `cliente` · planned, PR 3 · Client sidebar "Reportes"
- `cliente.soporte` · cliente · from `cliente` · planned, PR 3 · Client sidebar "Soporte"
- `cliente.flujos` · cliente · from `cliente` · planned, PR 3 · Client sidebar "Flujos"
- `cliente.pruebas` · cliente · from `cliente` · planned, PR 3 · Client sidebar "Pruebas"
- `cliente.documentacion` · cliente · from `cliente` · planned, PR 3 · Client sidebar "Documentación técnica"
- `cliente.campanas` · cliente · from `cliente` · planned, PR 7 · Client sidebar "Campañas"
- `equipo.modulos` · equipo · from `equipo` · planned, PR 1 · Team sidebar "Módulos por proyecto"
- `equipo.tablero` · equipo · from `equipo` · planned, PR 4 · Team sidebar "Tablero de tareas"
- `equipo.aprobaciones` · equipo · from `equipo` · planned, PR 4 · Team sidebar "Aprobaciones"
- `equipo.cobranza` · equipo · from `equipo` · planned, PR 4 · Team sidebar "Cobranza y cierres"
- `equipo.documentos` · equipo · from `equipo` · planned, PR 5 · Team sidebar "Documentos"
- `equipo.pipeline` · equipo · from `equipo` · planned, PR 6 · Team sidebar "Tablero de interés"
- `equipo.briefs` · equipo · from `equipo` · planned, PR 6 · Team sidebar "Client briefs"
- `equipo.agenda` · equipo · from `equipo` · planned, PR 6 · Team sidebar "Agenda"
- `equipo.tarifas` · equipo · from `equipo` · planned, PR 6 · Team sidebar "Tarifas"
- `equipo.comisiones` · equipo · from `equipo` · planned, PR 6 · Team sidebar "Comisiones"
- `equipo.rodajes` · equipo · from `equipo` · planned, PR 7 · Team sidebar "Grabación y entrega"
- `equipo.guiones` · equipo · from `equipo` · planned, PR 7 · Team sidebar "Guiones"
- `equipo.material` · equipo · from `equipo` · planned, PR 7 · Team sidebar "Material de clientes"

**Routes**

- `/` · entry · via `home`
- `/planes` · link · via `planes`
- `/brief` · link · via `brief`
- `/brief/:step` · flow · via `brief.wizard`
- `/brief/agenda` · flow · via `brief.wizard`
- `/brief/gracias` · flow · via `brief.wizard`
- `/portal` · flow · via `acceso.entrar` · Linked from the header and footer, but it needs a session: signed out it redirects to /portal/login.
- `/portal/login` · link · via `login`
- `/portal/activar` · link · via `acceso.activar` · Also the landing page of the invitation e-mail (?token_hash=…&type=invite).
- `/preview/:clienteId` · flow · via `preview`
- `/about` · orphan · Leftover page of the Nuxt template, in English. Nothing links to it; delete it or link it.

<!-- e2e:index:end -->
