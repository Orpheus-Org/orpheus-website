# Master plan: port the 21-dic-2026 portal prototype into orpheus-website

## Context

Phase 4 (visual parity with the old `portal.html` mock) is **done and on `main`** — `WorkspaceShell`,
`DeskScene`/`useEscritorio`, `BaseCard`/`StatusChip`/`KpiTile`/`ActivityFeed`, `AdminConsole`,
`ClientWorkspace` all exist. That phase deliberately deferred every section with no schema behind
it (milestones, reportes, soporte, campañas, tablero, cobranza, ventas, comisiones).

Sofía's PR #3 (`prototipo/portal-orpheus/`, 3,757-line `portal.html` + 16 doc templates +
`js/tarifas.js`) now designs all of those, plus two new team workspaces (Ventas, Producción), a
document library, and a new service (SRV-08 OIA). This plan turns that prototype into a sequence
of PRs. Each block is one PR, independently shippable, in dependency order.

## What was there when this plan was written (main @ `ab86079`)

| Area                                 | State                                                                                                                                                                                                                                                                                                                                                                                    |
| ------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Roles                                | `user_role` enum = `cliente \| equipo` only. `team_members.rol` is free text, unused for authz. `server/utils/auth.ts`: `requireProfile` / `requireClienteAccess` / `requireEquipo`.                                                                                                                                                                                                     |
| Client nav                           | Fixed 6 tabs in `app/config/workspaceNav.ts`: inicio, tareas, documentos, aprobaciones, brief, facturacion.                                                                                                                                                                                                                                                                              |
| Admin nav                            | Fixed 3: espacio, clientes, invitar.                                                                                                                                                                                                                                                                                                                                                     |
| Schema (`server/database/schema.ts`) | clientes, team_members, profiles, documents, tasks (6-state status, `points`, `internalOnly`, `assignedTo`), approvals, client_briefs (keyed by cliente), activity_log, client_fiscal_profiles, client_plans, **client_billing_status** (notices, `accessUntil`, offboarding checklist — already modeled, no UI), invoices, **change_requests** (already modeled, no UI), stripe_events. |
| API                                  | activity, approvals, billing (checkout/invoices/webhook), brief, clientes, documents, tasks (+`mine`), me.                                                                                                                                                                                                                                                                               |
| Pricing                              | **Nothing** — no `tarifas.ts` on main.                                                                                                                                                                                                                                                                                                                                                   |
| Missing entirely                     | phases/milestones, KPIs/reports, support messages, campaigns, flows/tests/tech-docs, leads/appointments/commissions, scripts/shoots, document-template state, per-client module toggles, team sub-roles.                                                                                                                                                                                 |

Open PRs, all branched from `818cf44` (main is 9 commits ahead):

- **#1** `portal-cliente-rediseno` — client nav → Inicio/Entregables/Solicitudes/Brief/Membresía + real server-side visibility fixes (`visibleToClient` filter, anonymized team tasks, `GET /api/activity/cliente`, v-html escaping). Trial merge into main: **clean**.
- **#2** `portafolio-final` — public site + `/planes` + `app/config/tarifas.ts` (SRV-01…07, MEM-01…03; **no SRV-08**). Trial merge: **2 conflicts** (`AppHeader.vue`, `app/stores/brief.ts`).
- **#3** prototype, reference only, wrong repo.

## The blocks

### PR 0 — Clear the backlog (prerequisite, no new features)

**Status 2026-12-27:** #2 merged (conflicts resolved). #3 closed unmerged. The catalog update
(SRV-07 package, SRV-08 OIA, SRV-09, MEM-03 at $12,500) merged as #4. Known gaps left by #4: the
`/planes` checkout does not let you pick the OIA modality and does not enforce the OIA prerequisite.

**#1 is verified but still open.** On top of current main it passes lint, type-check, build and
tests, and its browser check passed against the local Supabase stack: client session (every tab,
task completion, approval, upload, opening a deliverable through a signed URL), the team console,
and `/preview/[id]` with each team control. No team-only string reached the client's DOM or any
`/api` response. Branch `portal-impl` is stacked on it.

**Database access closed on `portal-impl` and on the hosted project (2026-12-27).** The `public`
tables had row-level security off, so PostgREST served them to the browser roles; the hosted
project also had no `client-files` bucket or storage policies. The branch enables RLS on all tables
(migration `20261227072207_enable_rls`), rewrites the bucket policies (this is the storage-policy
fix #1 flagged, plus upload/replace/delete rules) and tightens `POST /api/documents`. On the hosted
project the migration is applied and recorded and `server/database/storage-setup.sql` has been run;
both were checked from outside with the publishable key. The non-empty tables were first copied to
the schema `backup_20261227` in the same database (not API-exposed; drop it once nobody needs it).
Re-run `storage-setup.sql` on the hosted project whenever that file changes:
`tests/data-access.test.ts` only checks the local stack.

**Local setup that makes the gate runnable:** a worktree-local `.env` pointing at the local stack
(`supabase status` gives `DATABASE_URL`, `SUPABASE_URL`, `SUPABASE_KEY`, `SUPABASE_SECRET_KEY`).
`yarn test:run` loads it by itself now. Don't run the tests while `yarn dev` is up in the same
checkout: they rebuild `.nuxt` and the dev server starts returning 500s.

Still to do in this block: get `portal-impl` (which carries #1) into main, the vault catalog
mirror (the vault still marks every price `POR DEFINIR`, so this is all published prices, not only
the new ones), and turning on leaked-password protection in the hosted project's Auth settings.

**Design reference:** `orpheus-mocks`, branch `mocks/catalogo-srv-07-08-09` (its PR #3, still
open), folder `mocks/pagina-web-actualizada-3` (23 Dec 2026). It supersedes the 21 Dec prototype
this plan was written from; `portal.html` there is about six lines longer, so the line references
below are close but not exact.

- Merge #1 after re-running lint/type-check/tests on top of current main, plus the browser check its own description says is still pending (client session + `/preview/[id]`). It is the base every client-side block builds on, and it closes a real data leak.
- Rebase #2, resolve the two conflicts (keep main's brief-routing/draft-persistence from `713e91d` in `stores/brief.ts`; keep both nav changes in `AppHeader.vue`), merge.
- Move `prototipo/portal-orpheus/` into the mocks repo (`orpheus-mocks`, new branch `mocks/portal-2026-12-21`, same layout as `pagina-web-actualizada-2`), close #3 unmerged.
- Follow-up commit: add **SRV-08 OIA** ($6,500 remoto / $10,500 presencial, prerequisite note for SRV-04/05/07) and the new **MEM-03** price ($12,500, OIA incluido) to `app/config/tarifas.ts` from the prototype's `js/tarifas.js`; mirror into `orpheus-vault` service catalog.
- Apply the storage-policy fix #1 flags (`client_files_select` must also check `documents.visible_to_client`) in `server/database/storage-setup.sql`. **Done on `portal-impl`**, see status above.

### PR 1 — Foundation: team sub-roles, per-client modules, metro sidebar

Everything after this depends on it.

**Status 2026-12-27: built on branch `portal-pr1-foundation`, stacked on `portal-impl`.** Where it
differs from the bullets below:

- The team role lives on `profiles.team_role` (with a check that it is set exactly for `equipo`),
  not in `team_members.rol`. Permissions then read one row, and the hosted project's team accounts
  have no `team_members` row at all. `team_members.rol` stays as the title shown under a name.
  The migration makes every existing team account `direccion`.
- `clientes.tipo` is free text in the real app, so there is no `PLANTILLAS[tipo]` lookup: a client
  has exactly the modules in `clientes.modulos`, chosen when it is created or in Módulos por
  proyecto.
- An optional module only reaches the client's sidebar once its view exists
  (`SHIPPED_OPTIONAL_MODULES` in `app/config/workspaceNav.ts`, empty for now). The panel says so
  next to each module. Each later block adds its module there.
- Team sidebar today: `direccion`/`desarrollo` get Mi espacio, Clientes y proyectos, Módulos por
  proyecto, Invitar; `produccion`/`ventas` get only Mi espacio until their workspaces ship (blocks
  6 and 7). The API matches: creating a client and choosing modules need
  `direccion`/`desarrollo`; inviting a team member, listing the team and changing a role
  (`/api/team`) need `direccion`.
- Not in the plan but needed to make roles usable: `GET /api/team` and `PATCH /api/team/[id]`
  (nobody can change their own role).

- **Schema**: `team_role` enum (`direccion`, `desarrollo`, `produccion`, `ventas` — the prototype's ana/socio/prod/ventas, named by function not person) replacing free-text `team_members.rol`; `clientes.modulos text[]` (optional modules: `campanas`, `flujos`, `pruebas`, `documentacion`).
- **Auth**: `AuthedProfile` gains `teamRole`; new `requireTeamRole(profile, ...roles)` next to `requireEquipo`. `GET /api/me` returns it.
- **Nav**: `workspaceNav.ts` becomes functions — `clientNav(cliente)` (base modules + `PLANTILLAS[tipo]` defaults ∪ `modulos`) and `teamNav(teamRole)` (per-role lists from the prototype's `riel()` / line ~3126). Only items whose block has shipped are listed; the rest are added by their own PR.
- **UI**: `WorkspaceShell.vue` restyled to the numbered metro-line rail with the two collapsible groups ("Tu proyecto a detalle", "Resultados y cuenta"). New admin panel **Módulos por proyecto** (`PATCH /api/clientes/[id]` for `modulos`).
- Invite form gains a team-member path with role selection.

### PR 2 — Client project route: phases, milestones, levels

**Status: built on branch `portal-pr2-route` (stacked on PR 1).** What shipped, and where it
departs from the list below:

- Schema as listed (migration `20261227172318_project_route`, additive, already applied to the
  hosted project on 2026-12-27). `approvals.document_id` is used
  when present; approvals created before it existed still match their file by title.
- API: `GET /api/phases?clienteId=`, `POST /api/phases` (one or several phases, so adopting the
  suggested route is one request), `PATCH`/`DELETE /api/phases/[id]`,
  `POST /api/phases/[id]/milestones`, `PATCH`/`DELETE /api/milestones/[id]`. Every change answers
  with the whole route. Reading needs access to the client; changing needs
  `direccion`/`desarrollo`. The server keeps the route consistent (finished phases, then at most
  one current, then the ones ahead) whatever is edited: `server/utils/phases.ts`.
- One definition of progress, `app/utils/projectRoute.ts`, used by the client pages and by
  `GET /api/clientes`: milestones done over milestones in total, where a finished phase counts
  all of its milestones. A client whose route has no milestones yet keeps the old measure
  (tasks done), so no existing client drops to 0%.
- A phase becoming current and a milestone being ticked are written to the activity log and
  shown to the client ("Tu proyecto llegó a la estación …").
- UI: client section **Progreso del proyecto** (second in the rail, as in the prototype); Inicio
  shows "Etapa actual / Siguiente hito" and the stations strip once a route exists. Team members
  who manage projects edit the route in `/preview/[id]` → Progreso; a new client starts with no
  route and the team can adopt the prototype's default phases with one button.
- `tasks.reason` is the prototype's "Para qué" line under a request.
- Levels, as far as the 23 Dec prototype still shows them: the **Nivel** column of the team's
  client table. `app/utils/clientLevel.ts` holds the thresholds; a client's points are those of
  its own completed tasks (`tasks.points`), computed in `GET /api/clientes`, nothing stored.
- **Not built: the client's level card and badges.** The prototype still defines `INSIGNIAS` and
  `tarjetaJuego()`, but no screen calls it any more, so there is nothing to mirror. To confirm
  with Sofía before building it (see open items).

- **Schema**: `project_phases` (cliente, nombre, orden, estado) + `project_milestones` (phase, nombre, done, fecha); `tasks.reason`; `approvals.document_id` (replaces #1's match-by-filename).
- **API**: `GET/POST/PATCH /api/phases`, milestones nested.
- **UI**: new client tab **Progreso del proyecto** (metro-line route of phases/stations); Inicio card gets real "Etapa actual / Siguiente hito"; progress % switches from tasks-done to milestones-done. Team edits phases from `/preview/[id]`.
- **Gamification**: `NIVELES` + `INSIGNIAS` as pure config/computed functions over existing data (`tasks.points`, brief status, approvals, documents) — no new tables.

### PR 3 — Reportes, Soporte, and automation modules

- **Schema**: `client_kpis` (nombre, valor, delta, serie jsonb), `client_recommendations`, `support_messages` (cliente, author, body), `module_items` (cliente, modulo `flujos|pruebas|documentacion`, title, estado, payload jsonb — one table, three list views).
- **API**: `/api/reports`, `/api/support` (GET/POST), `/api/modules/[modulo]`.
- **UI**: client tabs Reportes (KPI tiles + sparkline + weekly bar chart + recomendaciones), Soporte (thread), Flujos / Pruebas / Documentación técnica (gated by `modulos`). Team writes all of it from preview mode. Support messages emit `activity_log` + Make notice.

**Status: built on branch `portal-pr3-reports` (stacked on PR 4, which was built first).** What
shipped, and where it differs from the lines above:

- **Schema** (one migration, `20261227183658_reports_support_modules`, additive, RLS on with no
  policies like every other table): the four tables above plus `client_weekly_series`, one row
  per client, for the week-by-week bar chart, which the prototype keeps apart from the
  indicators. `support_messages` also carries what a client's message is (`duda`, `cambio`,
  `acuerdo`); a team reply has none.
- **API**: `/api/reports` (read) with `/api/reports/kpis`, `/api/reports/weekly` and
  `/api/reports/recommendations` (write; each answers with the whole report);
  `/api/support` (GET/POST); `/api/modules/[modulo]` (GET/POST) and `/api/module-items/[id]`
  (PATCH/DELETE). A module row is validated whole for its module on every write, so the jsonb
  payload cannot end up half-formed.
- **Who writes**: results and Soporte replies are for Dirección, Desarrollo and Producción
  (`CLIENT_RESULTS_ROLES`); the automation modules are for the roles that manage projects,
  Dirección and Desarrollo. Ventas reads everything and writes nothing. A client reads only its
  own, and a module that is not turned on for it answers 404.
- **Notices**: a team reply records a notice to the client ("Tienes una respuesta del equipo en
  Soporte") and shows in its activity feed; a client's message pings the team's Make scenario
  with the client's id and company only, never the message, and does not echo in the client's
  own feed. With `MAKE_WEBHOOK_URL` unset both are recorded and nothing is sent.
- **Desk**: the phone now opens Soporte and the camera Reportes, as in the prototype (they
  pointed at billing and deliverables until those sections existed).
- **Not built**: Campañas stays out of the sidebar (no view yet). The prototype's support
  thread has no read receipts or attachments, and neither does this one. `/preview/[id]` has no
  `?tab=` deep link, as before.
- Demo rows for every new section are in `server/database/seed-demo-client.sql`.

### PR 4 — Team operations: Tablero, Aprobaciones, Cobranza y cierres

**Status: built on branch `portal-pr4-team-ops` (stacked on PR 2). No schema change.** What
shipped, and where it departs from the list below:

- **Tablero de tareas** and **Aprobaciones** for `direccion`, `desarrollo` and `produccion`
  (`TASK_BOARD_ROLES`): `GET /api/tasks/all`, `GET /api/approvals/all`. `PATCH /api/tasks/[id]`
  takes the board's fields (owner, state, due day, priority, client visibility). A client can
  only mark its own tasks done or not done; before, it could change a team task's state.
- **Cobranza y cierres** for `direccion` (`BILLING_ROLES`). The rules are pure functions in
  `app/utils/collections.ts`; the state changes are in `server/utils/collections.ts`.
  - `GET /api/billing/status`: the whole panel (overdue invoices with each client's step,
    requests to answer, closures, last notices).
  - `POST /api/billing/status/[clienteId]/notice` `{kind: first|second}`. A notice is accepted
    only at its own step (more than 30 days overdue; 21 days after the first notice), so it
    cannot go out early or twice. The second one cancels the service.
  - `POST /api/billing/invoices/[id]/paid`: a payment received outside Stripe. When it clears a
    suspended client's last overdue invoice, the work resumes. `invoices` mirrors Stripe, so the
    payment must also be recorded there, or the next Stripe event reopens the invoice.
  - `PATCH /api/billing/status/[clienteId]`: the closing checklist, delivering it, and
    reactivating an account whose access has closed.
  - `GET /api/billing/standing`: one client's standing, for the notice at the top of its portal.
  - `GET`/`POST /api/change-requests` (a client reads and sends its own; a cancellation needs an
    active membership and its reason), `PATCH /api/change-requests/[id]` (`direccion` answers
    once; approving a cancellation ends the service).
- **Client side**: the notice above every section (overdue, suspended, ended), "Solicitudes de
  cambio" and "Términos y condiciones" in Membresía y facturación, and the account events in
  the activity feed. The team's client list and task board mark a suspended or canceled client.
- **Access lifecycle**: `requireProfile` answers 403 `ACCESS_EXPIRED` to a client once the month
  after a cancellation is over, on every endpoint; `/portal` then shows the expired-access
  screen. Only `direccion` reopens the account.
- **Make**: `server/lib/make.ts`, env `MAKE_WEBHOOK_URL` (server only). Every notice is written
  to the activity log as `notice.sent` with whether Make accepted it; that log is
  "Comunicaciones enviadas". **Until `MAKE_WEBHOOK_URL` is set in the deployment, notices are
  recorded but not emailed**, and the panel says so.
- Departures from the prototype: every button that emails a client or ends something asks for
  a second click (the prototype does that only for reactivating); the closure has no "abrir
  plantilla" link and the client's notice has no link to the Offboarding document, because the
  document library is PR 5; a suspension shows a notice and a chip but blocks nothing, as in
  the prototype.

Mostly UI over tables that already exist.

- **Tablero de tareas**: cross-client board; filters persona/estado/atrasadas/buscar (prototype `tablero(cs)` ~line 3545). New `GET /api/tasks/all` (equipo), reuses `tasks/[id].patch`.
- **Aprobaciones**: cross-client pending list.
- **Cobranza y cierres** (`direccion` only): overdue invoices → aviso 1 / aviso 2 actions, pending `change_requests`, cancellations + offboarding checklist — all backed by `client_billing_status` / `change_requests` / `invoices`. New endpoints `/api/billing/status`, `/api/change-requests`.
- **Access lifecycle**: enforce `accessUntil` in `requireProfile` (403 + "acceso vencido" page); reactivation is a manual `direccion` action, never automatic.
- **Make**: one server util `server/lib/make.ts` posting `{evento, ...}` to the central webhook (new env `MAKE_WEBHOOK_URL`, server-side only — the prototype's URL must not ship in client code).

### PR 5 — Document library (Biblioteca)

- **Config**: `app/config/docCatalog.ts` — `DOCCAT` (~28 kinds), `DOC_GRUPOS` (6), owner role, `externo|interno`, `MATRIZ` (which docs each service requires).
- **Templates**: the 16 HTML files ported as Vue pages under `app/pages/portal/docs/[kind].vue` sharing one form shell (not served as raw static HTML).
- **Schema**: `client_doc_forms` (cliente or lead, kind, estado `pendiente|borrador|revision|listo`, answers jsonb, assignedTo). Replaces the templates' empty `API_URL` + browser-only save.
- **UI**: team **Documentos** panel (library by group, per-client status); client sees `externo` docs marked `listo` inside Entregables.

**Status: the tracking half is built on branch `portal-pr5-doc-library` (stacked on PR 3). The
templates are not ported, and how to bring them in is an open decision (below).**

What shipped (PR 5a):

- **Config** `app/config/docCatalog.ts`: the 40 document kinds in 6 groups (the prototype's
  `DOCCAT` has 40, not ~28), each with its owner role and `externo|interno`; the matrix of 13
  contract codes; commercial base and its secondary option; cross-project and results lists.
  Owners are roles, not people (`ana` → Dirección, `socio` → Desarrollo, `prod` → Producción).
- **Schema** (migration `20261227190142_doc_library`, additive): `client_doc_forms` as planned
  (plus `version`, `author_id`, `state_at`; unique per client and kind), and two columns on
  `clientes`: `contratado` (what the client contracted) and `docs_extra` (documents added by
  hand). A document nobody has touched has no row: the list a client's project calls for is
  computed from those two columns, so changing the contract never needs a sync.
- **API** `/api/doc-forms` (one client's documents), `/api/doc-forms/summary` (library front
  page and "Mis documentos"), `PATCH /api/doc-forms/[clienteId]/[kind]` (assign, change state),
  `PUT …/contract`, `POST …/extra`. Team only. A role may change a document only if it can be
  given that document: Ventas on the commercial ones, Producción on the rest, Dirección and
  Desarrollo on all. Only the roles that manage projects edit the contract.
- **UI**: section **Documentos** for Dirección, Desarrollo and Producción: the library (clients
  with their ready count, the matrix, cross-project and results lists) and, per client, the
  prototype's layout (contract card, commercial documents with the brief's status, one section
  per contracted service, optional documents to include, additions, "agregar otro documento").
- Two small additions to the prototype's card: "ya lo empecé" (marks a draft, since templates do
  not save into the portal yet) and "reabrir" on a ready document.

Not built, and why:

- **The 16 templates.** They are not forms sharing one shell: each file is its own application
  (1.48 MB in total) with an editor, a slide-deck view for the client, a PDF export, version
  numbers, and data inherited from other documents (the SOW reads the diagnosis and the
  proposal). Porting them as planned is roughly one block of work per template. Options:
  1. Port them to Vue one by one, as this plan says, commercial chain first.
  2. Serve the prototype's files unchanged behind the team login and point their storage hook
     (`API_URL`, which they already support) at `client_doc_forms`. Days instead of weeks, and
     `orpheus-mocks` stays the one place the templates are edited; but it is prototype code with
     its own styles, and the plan ruled out serving raw HTML.
  3. Option 2 now for the team, and port only the client-facing views.
- **The client's side.** A document marked `listo` is not shown to the client yet: there is
  nothing to open until its template exists in the portal. Until then the team exports the PDF
  from the template and uploads it to the client's Entregables, as today.
- "abrir plantilla" on the cards, and the per-document delivery date, wait for the same thing.

### PR 6 — Ventas workspace

- **Schema**: `leads` (empresa, contacto, origen, interes `caliente|tibio|frio`, etapa — the 7 `ETAPAS_V`, items `text[]` of SRV/MEM codes, next action + date, notas, owner), `appointments` (lead or cliente, tipo, inicio/fin, calendar event id), `commission_scheme` (mensual %, anual %), `commissions` (lead/cliente, invoice, pct, amount). `client_briefs` gains nullable `lead_id` so a prospect's brief exists before they're a client.
- **API**: `/api/leads`, `/api/appointments`, `/api/commissions`; `POST /api/leads/[id]/convert` creates the `clientes` row, carries the brief, and reuses the existing invite flow (`inviteClientContact` in `server/lib/supabaseAdmin.ts`).
- **UI** (`VentasConsole.vue`, role `ventas`; `direccion` sees pipeline + comisiones): Mi espacio with `deskVentas()` object mapping on the existing `DeskScene`, Tablero de interés (stage columns + close rate), Seguimientos, Client briefs, Agenda (calendar event via Make), Tarifas (read-only from `tarifas.ts`), Mis comisiones.
- Public `/brief` flow writes a `leads` row instead of only firing the webhook.

**Status: built on branch `portal-pr6-ventas` (stacked on PR 5a).**

What shipped:

- **Config** `app/config/sales.ts`: stages, interest, origins, appointment kinds, and the
  arithmetic the prototype does inline (a prospect's value from the price list, the commission
  on what was collected, the Google Calendar link). Server and screens use the same functions.
- **Schema** (migration `20261227193837_sales_workspace`, additive): `leads`, `appointments`,
  `commission_scheme` (one row).
- **API**: `GET/POST /api/leads`, `PATCH /api/leads/[id]`, `POST /api/leads/[id]/convert`,
  `POST /api/appointments`, `PATCH /api/appointments/[id]`, `PUT /api/commissions/scheme`, and
  the public `POST /api/brief/lead`. Ventas and Dirección work the board; only Dirección sets
  the percentages and turns a won prospect into a client.
- **UI** `VentasConsole.vue` with one screen per section: Mi espacio (sales desk on
  `DeskScene`, follow-ups, next appointments), Tablero de interés (drag between stages, close
  rate, amount collected on won cards), Client briefs, Agenda, Tarifas, Comisiones. Ventas has
  all six; Dirección gets the board and commissions next to its own sections.
- **Public brief**: sending the brief creates a prospect with its answers; picking a slot books
  the diagnosis and moves it to "Diagnóstico agendado". The Make webhook still fires as before.

Where it departs from the plan, and why:

- **A prospect's brief lives on the prospect** (`leads.brief_answers`), not in `client_briefs`
  with a nullable `lead_id`: that table's primary key is the client, and it holds the only real
  data in the database. Converting copies the answers to `client_briefs` (source `sitio`).
- **No `commissions` ledger.** As in the prototype, the commission is worked out from the
  amount recorded on the won prospect. A ledger per invoice needs the answers listed under
  "Puntos por definir" on the Comisiones screen (how long a monthly commission runs, when it is
  paid, what happens on cancellation); those are business decisions, not built on guesses.
- **Appointments open in Google Calendar by link**, as the prototype does, instead of a Make
  scenario creating the event: no such scenario exists. Booking saves the appointment and
  shows the link; it does not open a new tab on its own (browsers block that after a request).
- **Conversion is Dirección's**, not sales': it creates a portal account and sends an invite.
  The new client starts with what was sold as its contracted services (`clientes.contratado`),
  so its document list (PR 5) is already the right one.
- **Dirección's "ver brief" opens under the board**: it has no Client briefs section. In the
  prototype that button sends Dirección back to its desk.
- **A card can change what the prospect is interested in**: prospects from the site arrive with
  nothing chosen, and the prototype only asks at creation.
- **Tarifas has no "Documentos comerciales" list**: those are the templates PR 5 has not ported.
- **No demo rows in the seed**: the board is one for the whole team and has no preview mode, so
  example prospects would sit among real ones.

To know before it goes live:

- `POST /api/brief/lead` takes anonymous writes. It only stores the brief's own questions, with
  length caps; the same contact sending again within a day updates its prospect instead of
  adding one; and it stops creating prospects after 40 in an hour (site-wide). There is no
  CAPTCHA.
- A prospect is not told apart by seller: every seller sees the whole board (`owner_id` is
  recorded for later).

### PR 7 — Contenido y Producción workspace

- **Schema**: `campaigns` (cliente, nombre, canal, estado, inicio, resultado), `content_pieces` (cliente, formato, canal, etapa Idea→Publicado, fecha), `scripts` (cliente, título, estado Borrador→Grabado, body), `shoots` (cliente, tipo, inicio, duración, calendar event id).
- **UI**: client tab **Campañas** (gated by `modulos`); `ProduccionConsole.vue` for role `produccion` — Mi espacio (`deskProd`), Carpeta, Guiones, Rodajes (calendar + Make invite), Material (uploads into the existing `documents` table using the `crudos/editados/cliente/externo` categories — no new storage).

**Status: built on branch `portal-pr7-produccion` (stacked on PR 6).**

What shipped:

- **Config** `app/config/production.ts`: content formats, channels and stages, a script's
  states and who may move it between them (`canMoveScript`), the kinds of shooting date, the
  material folders and which of them stay inside the team, the Google Calendar link.
- **Schema** (migration `20261227201203_production_workspace`, additive): `campaigns`,
  `content_pieces`, `scripts` (scenes as JSON), `shoots`, `shoot_scripts`, and a nullable
  `documents.script_id`.
- **API**: `GET /api/production` (everything, for Producción and Dirección),
  `POST/PATCH /api/content-pieces`, `POST/PATCH /api/scripts`, `POST/PATCH /api/shoots`,
  `GET/POST/PATCH /api/campaigns`, `POST /api/documents/[id]/send`. `POST /api/documents`
  now takes `visibleToClient` and `scriptId` from the team.
- **UI** `ProduccionConsole.vue` with one screen per section: Mi estudio (production desk on
  `DeskScene`, the week, scripts waiting), Grabación y entrega (month, what is coming, booking
  form), Guiones (list, new script, hook and scenes, shot list to print), Material de clientes
  (upload, three team-only folders and what the client has), Calendario de contenido (month by
  stage, the open publication, add form, the client's campaigns). Producción has all of it
  ahead of its board, approvals and documents; Dirección reaches the four screens from a
  "Contenido y producción" group in its sidebar.
- **Client**: the Campañas tab, read-only, for clients with the module turned on.
- **How the pieces move each other**: a script started from a publication moves it to
  "Guion"; a script sent to approval leaves a task on the team board; a recording marked as
  done turns its approved scripts into recorded ones and their publications into "Grabado"; an
  edit sent to approval becomes a deliverable and asks the client for its approval.

Where it departs from the plan, and why:

- **No "Carpeta" section.** In the prototype production opens a client's folder with five
  tabs. Its file tabs are Material de clientes here, its calendar tab is Calendario de
  contenido, and its record, documents and tasks already have their own sections.
- **Dates open in Google Calendar by link**, with the client invited, as in PR 6. The
  prototype also posts to a Make webhook that creates the event in the studio's calendar; its
  address is written in the prototype's source, and no deployment has it configured. The
  `shoots` table therefore has no calendar event id.
- **Only Dirección approves a script.** The prototype has the state but no control that
  sets it. Production sends a draft and marks an approved script as recorded; Dirección
  approves it or sends it back.
- **Files inside the team are decided by the server**: a team upload into `cliente`, `crudos`
  or `editados` is registered as not visible to the client unless the team says otherwise. Any
  other folder keeps sharing with the client, as before this change.
- **No thumbnails.** A file shows what it is (video, photo, PDF) and opens through a signed
  link. The prototype draws thumbnails from files that never leave the browser.
- **A piece's owner is a role** (Producción or Dirección), not a person, like everything else
  in the portal.
- **A campaign's start is a date or nothing**, where the prototype has free text ("dic").
- **A delivery marked as done writes nothing to the client's activity.** The client hears of a
  delivery when the file is sent to approval.

Known limits:

- Upload size is whatever the Supabase project allows per file. Raw video will often be larger
  than that; this change does not raise it and does not upload in parts.
- Scripts, publications, dates and campaigns cannot be deleted from the screens.

## Dependency order

`0 → 1 → {2, 3, 4, 5}` in any order `→ 6` (needs 5 for commercial docs, 4 for Make util) `→ 7`.
Suggested: 0, 1, 2, 4, 3, 5, 6, 7 — client-visible value first, then team ops.

## Open items the prototype itself leaves undefined (need Sofía, don't block PR 0–4)

- Whether clients should see their level and badges: the prototype has the code
  (`tarjetaJuego`) but stopped showing it, and its points also count messages and a per-client
  starting balance that have no equivalent yet.
- Commission rules: 5 unanswered questions in `ESQUEMA_COM.pendientes` (duration, base, annual-cancel clawback, payout date, founder self-close).
- Renzu Media's calendar email (`PROD_CAL.RENZU_CORREO`).
- Gmail connection in Make for client notices; CLABE and payment gateway for `/planes`.
- Whether a suspension should lock anything in the client's portal (uploads, requests). The
  prototype only shows the notice.
- Who a client writes to once its access has closed: the prototype names a sales address that
  is not on the site; the expired-access screen uses the site's contact address.

## Per-PR gate

- `yarn lint && yarn type-check && yarn test:run && yarn build` before every commit; one commit per feature within the PR.
- Each new endpoint: zod-validated `defineApiHandler`, a role/visibility test in `tests/` modeled on `tests/activity-visibility.test.ts` (cliente cannot read another cliente; `ventas` cannot reach cobranza; client never receives `internalOnly`/`interno` rows).
- Each schema change: one drizzle migration, applied to the test stack, seed rows added to `server/database/seed-demo-client.sql`.
- Browser walkthrough per PR against the local dev server, side by side with the prototype served from the mocks repo, as cliente, and as each team role the PR touches.
