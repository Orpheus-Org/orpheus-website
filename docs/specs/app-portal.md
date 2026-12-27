# App portal · access, client workspace, team console and client preview (as implemented)

> Source: `app/pages/portal/login.vue:1-57`, `app/pages/portal/activar.vue:1-69`,
> `app/pages/portal/index.vue:1-134`, `app/pages/preview/[clienteId].vue:1-120`,
> `app/layouts/portal.vue:1-8`, `app/components/organisms/WorkspaceShell.vue:1-312`,
> `ClientWorkspace.vue:1-1170`, `AdminConsole.vue:1-742`, `DeskScene.vue:1-946`,
> `app/composables/useEscritorio.ts:1-462`, molecules `AccesoForm`, `AccesoArte`, `ClientBriefForm`,
> `ActivityFeed`, `KpiTile`, `PageHeader`, `PillGroup`, atoms `BaseInput`, `BaseTextarea`, `BaseCard`,
> `StatusChip`, `ProgressBar`, `BaseIcon`, `app/config/workspaceNav.ts:1-30`,
> `app/config/briefFields.ts:1-135`, `app/config/demoClient.ts:1-7`, `app/utils/acceso.ts:1-20`,
> `nuxt.config.ts:98-127`, every file under `server/api/`, `server/utils/auth.ts:1-43`,
> `server/lib/supabaseAdmin.ts:1-52`, `server/database/schema.ts:1-347`, `locales/es.json:1392-1714`
> · app commit `c81228f` (branch `e2e/site-map-and-flows`, same tree as `main`, 27 Dec 2026).
> Section 6 reads `origin/portal-cliente-rediseno` (`e6a5355`, open PR #1) with read-only git.
>
> Nothing here was run. Statements marked **(inferred)** come from reasoning about the code or
> from library code under `node_modules`, not from a line in this repo that says so directly.

## 1. Overview

The signed-in portal is four Nuxt pages that share one blank layout (`app/layouts/portal.vue`) and
one sidebar shell (`WorkspaceShell.vue`). `/portal/login` and `/portal/activar` are the access
screens. `/portal` renders one of two things depending on the `profiles.role` of the session:
`ClientWorkspace` for a `cliente` (six sections) or `AdminConsole` for `equipo` (three sections).
`/preview/<clienteId>` is the team's view of one client's workspace: the same `ClientWorkspace`
with extra team-only forms and a banner.

There are two roles in the app today, `cliente` and `equipo` (`server/database/schema.ts:30`).
The mock's team functions (`direccion`, `desarrollo`, `produccion`, `ventas`) all map to `equipo`;
the app does not tell them apart. `publico` means no session.

Sections inside `/portal` and `/preview/<id>` are client-side state, not routes. `/portal`
mirrors the active section into a `?tab=<id>` query parameter; `/preview/<id>` does not.

Auth is Supabase Auth through `@nuxtjs/supabase` (cookies, PKCE browser client). All data goes
through `/api/*` handlers that resolve the session to a `profiles` row
(`server/utils/auth.ts:23-32`). There is no `app/middleware` directory: the only route guard is
the module's own global middleware configured in `nuxt.config.ts:115-120`.

Copy is quoted as it is in the DOM. CSS upper-cases some of it on screen (KPI labels, table
headers, form labels, the access eyebrow and `h1`, brief step titles), so match by role and name or
case-insensitively. All i18n values below are from `locales/es.json`.

## 1a. Routes

| Path                             | Page file                           | Layout           | Who may open it, and what enforces it                                                                                                                                                                                                                                                                                                   | Unauthenticated visitor gets                                                                                                                                                                                         | Wrong role gets                                                                                                                                                                                                                                                                                                                                                                                                                | Ways to arrive                                                                                                                                                                                                                                                                                                                       |
| -------------------------------- | ----------------------------------- | ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `/portal/login`                  | `app/pages/portal/login.vue`        | `portal` (blank) | Everyone. Listed in `redirectOptions.login` and `exclude` (`nuxt.config.ts:116,119`), so the guard skips it.                                                                                                                                                                                                                            | The login form.                                                                                                                                                                                                      | A signed-in user also gets the login form: there is no "already signed in" redirect (`login.vue:1-30`).                                                                                                                                                                                                                                                                                                                        | Redirect from any guarded route without a session; `acceso.activar` via "ya tengo cuenta" (`AccesoForm.vue:158-163`); logout (`index.vue:99`, `[clienteId].vue:46`). No public page links to it directly: the public "acceso clientes" links point at `/portal` (`AppHeader.vue:67-72`, `AppFooter.vue:76`) and the guard redirects. |
| `/portal/activar`                | `app/pages/portal/activar.vue`      | `portal`         | Everyone. It is `redirectOptions.callback` and in `exclude` (`nuxt.config.ts:117,119`).                                                                                                                                                                                                                                                 | The "create your password" form, with or without a token in the URL.                                                                                                                                                 | Same form for any signed-in user (submitting it changes that user's password).                                                                                                                                                                                                                                                                                                                                                 | The invitation email link (external entry, legitimate: `…/portal/activar?token_hash=…&type=invite`, see 1b); `acceso.login` via "recibí una invitación" (`AccesoForm.vue:109-114`).                                                                                                                                                  |
| `/portal` (optional `?tab=<id>`) | `app/pages/portal/index.vue`        | `portal`         | Any session. Guard: the module's global route middleware `global-auth` runs on paths matching `include` `['/portal','/portal/**','/preview','/preview/**']` (`nuxt.config.ts:118`; `node_modules/@nuxtjs/supabase/dist/runtime/plugins/auth-redirect.js`). Role split: `GET /api/me` (`index.vue:39-49`, `server/api/me.get.ts:12-22`). | Redirect to `/portal/login` (HTTP 302 on a server request **(inferred: Nuxt `navigateTo` default)**, router redirect on client navigation). The original URL is not remembered (`cookieRedirect` is off by default). | Each role gets its own content. A `?tab=` id of the other role is ignored (a `cliente` on `/portal?tab=invitar` stays on `inicio`), and the team endpoints answer 403 `Team members only` to a `cliente`. A session with no `profiles` row gets a blank page (`/api/me` answers 403, `me` is null, `index.vue:105`). A `cliente` profile with `clienteId` null gets the sidebar with an empty main area (`index.vue:124-127`). | Public header and footer link "acceso clientes" (`nav.accesoClientes`); after login (`login.vue:28`); after activation (`activar.vue:40`); `equipo.preview` via "volver al panel" (`[clienteId].vue:68-73,85`); a `cliente` bounced from `/preview/<id>` (`[clienteId].vue:32-34`).                                                  |
| `/preview/<clienteId>`           | `app/pages/preview/[clienteId].vue` | `portal`         | `equipo` only. Guard for the session: same middleware. Role: page-level check on `GET /api/me` (`[clienteId].vue:31-34`). Data: every endpoint it calls checks `requireClienteAccess` on the server.                                                                                                                                    | Redirect to `/portal/login`.                                                                                                                                                                                         | A `cliente` is sent to `/portal` (`navigateTo('/portal')`, `[clienteId].vue:33`). If they call the APIs directly with another client's id they get 403 `Not allowed to access this client` (`server/utils/auth.ts:35-38`).                                                                                                                                                                                                     | `equipo.clientes` via "ver portal" (`AdminConsole.vue:476-481`); `equipo.espacio.escritorio` object "Cliente demo" via "ver cliente demo" (`AdminConsole.vue:253-260`). No entry for `cliente`.                                                                                                                                      |

Not routes: `/preview` without an id and any other `/portal/<x>` have no page file, so they end in
Nuxt's error page (`app/error.vue`, English copy "Page not found" / "Go Home").

No route in this scope is an orphan. `/portal/activar` is the only one whose main entry is an
email link.

API errors use one envelope: `{ success: false, timestamp, error: { status, code, message } }`
(`server/lib/handler.ts:100-127`). 401 = no session (`Not authenticated`), 403 = no profile row
(`No profile for this account`), wrong client (`Not allowed to access this client`) or not team
(`Team members only`) (`server/utils/auth.ts:23-43`).

## 1b. Auth flows

### Login with email and password (`acceso.login`)

1. Open `/portal/login`. Server-rendered, no session needed.
2. Fill **Correo** (`type="email"`, `autocomplete="email"`, placeholder `acceso.login.correoPlaceholder`
   → "tu@empresa.com") and **Contraseña** (`type="password"`, `autocomplete="current-password"`)
   (`AccesoForm.vue:82-94`).
3. Submit with the button `acceso.login.submit` → "entrar" (`type="submit"`) or Enter. The form is
   `novalidate` (`AccesoForm.vue:78-81`); validation is in `onSubmit` (`AccesoForm.vue:42-51`):
   the trimmed email must match `/^[^\s@]+@[^\s@]+\.[^\s@]+$/` (`app/utils/acceso.ts:8-12`). On
   failure nothing is sent and the alert shows `acceso.errors.emailInvalid` → "Escribe un correo
   válido.". The password is not validated on the client (an empty one is sent).
4. The page calls `supabase.auth.signInWithPassword({ email, password })` from the browser
   (`login.vue:16-22`). While it runs the submit button is `disabled` (`AccesoForm.vue:105`).
5. Any error from that call, whatever the cause (wrong password, unknown user, network), shows
   `acceso.login.invalidCredentials` → "Correo o contraseña incorrectos." (`login.vue:24-27`).
6. On success the Supabase client writes the session cookies and the page runs
   `navigateTo('/portal')` (`login.vue:28`), a client-side navigation. `/portal` then fetches
   `GET /api/me` and renders the workspace for that role. Shortly after hydration the URL becomes
   `/portal?tab=inicio` (`cliente`) or `/portal?tab=espacio` (`equipo`) (`index.vue:81-84`).

The alert element `<p class="err" role="alert">` is always in the DOM, empty when there is no
error (`AccesoForm.vue:95-100`), so assert on its text, not on its presence.

Error message keys:

| Key                               | Value                                           | When                                                                     |
| --------------------------------- | ----------------------------------------------- | ------------------------------------------------------------------------ |
| `acceso.errors.emailInvalid`      | "Escribe un correo válido."                     | Login: email fails the regex (client-side).                              |
| `acceso.login.invalidCredentials` | "Correo o contraseña incorrectos."              | Login: `signInWithPassword` returned any error.                          |
| `acceso.errors.passwordTooShort`  | "La contraseña necesita al menos 8 caracteres." | Activation: password shorter than 8 (`acceso.ts:17`).                    |
| `acceso.errors.passwordMismatch`  | "Las contraseñas no coinciden."                 | Activation: the two fields differ (`acceso.ts:18`).                      |
| (none, raw text)                  | Whatever message Supabase returns, in English   | Activation: `verifyOtp` or `updateUser` failed (`activar.vue:28,36-39`). |

### Invitation and activation (`acceso.activar`)

1. A team member submits `equipo.invitar`. The server creates the `clientes` row, then calls
   `inviteClientContact(correo, redirectTo)` with
   `redirectTo = <request origin>/portal/activar` (`server/api/clientes/index.post.ts:71-79`),
   which is `admin.auth.admin.inviteUserByEmail(email, { redirectTo })`
   (`server/lib/supabaseAdmin.ts:40-52`). Supabase creates the `auth.users` row and sends the
   email. If that returned a user id, the server inserts `profiles { id, role: 'cliente',
clienteId }` (`index.post.ts:81-87`). If `SUPABASE_URL` or `SUPABASE_SECRET_KEY` is unset the
   invite is skipped; if the call throws, the error is swallowed. In both cases the client row
   stays and the response has `inviteSent: false`.
2. The email's link. Per the comment in `activar.vue:5-10` the invite template
   (`supabase/templates/invite.html`) links to
   `/portal/activar?token_hash=<hash>&type=invite`. **Unclear:** that template is not in this
   repo (there is no `supabase/` directory), so the exact link is configuration of the Supabase
   project, not something this code guarantees.
3. `/portal/activar`, on mount in the browser only (`activar.vue:22-29`): reads
   `route.query.token_hash` and `route.query.type`. If both are strings and `type` is `invite`,
   `recovery` or `email`, it calls `supabase.auth.verifyOtp({ token_hash, type })`. Success
   creates the session silently (no message, the query string stays in the URL). Failure puts
   the raw Supabase message in the alert.
4. PKCE and tokens: the browser client is `@supabase/ssr`'s `createBrowserClient`, which forces
   `flowType: 'pkce'` **(inferred from `node_modules/@supabase/ssr/dist/main/createBrowserClient.js`)**.
   App code never calls `exchangeCodeForSession` and never reads a `?code=` parameter or an
   `#access_token=` hash. `token_hash` + `verifyOtp` is the only supported link shape.
5. The visitor fills **Contraseña** (`acceso.activar.password1Label`, placeholder
   `acceso.activar.password1Placeholder` → "Mínimo 8 caracteres") and **Confirma tu contraseña**
   (`acceso.activar.password2Label`), both `type="password"`, `autocomplete="new-password"`
   (`AccesoForm.vue:131-143`). Validation: `validarActivacion` (`acceso.ts:16-20`), messages above.
6. Submit `acceso.activar.submit` → "crear contraseña y entrar" calls
   `supabase.auth.updateUser({ password })` (`activar.vue:31-41`). Failure: raw message in the
   alert (with no session it is "Auth session missing!", quoted in `supabaseAdmin.ts:38`).
   Success: `navigateTo('/portal')`.

Nothing ties the submit button to the token verification: a visitor can submit before step 3 has
finished. A test should wait for the verify request to settle before submitting.

### Session persistence

- Cookies written by `@supabase/ssr`. The repo sets only `sameSite: 'lax'` and
  `secure: process.env.NODE_ENV === 'production'` (`nuxt.config.ts:121-126`). No cookie name or
  prefix is configured.
- **(inferred from `node_modules`)** The name is the library default
  `sb-<first label of the SUPABASE_URL hostname>-auth-token`, possibly split into `.0`, `.1`
  chunks; `path=/`, not `httpOnly`; `maxAge` 8 hours from the module default
  (`node_modules/@nuxtjs/supabase/dist/module.mjs:32-36`).
- The server reads the same cookies: the SSR plugin fills `useSupabaseSession`/`useSupabaseUser`
  before rendering, and every API handler calls `serverSupabaseUser(event)`
  (`server/utils/auth.ts:24`). A session therefore survives reloads and direct URL loads.
- `tests/clientes.test.ts:28-43` shows how to obtain the cookie header without a browser
  (`createBrowserClient` with an in-memory cookie jar, then `signInWithPassword`).

### Logout (`acceso.logout`)

- Control: the icon-only link at the bottom of the sidebar, `aria-label`
  `workspace.shell.closeSession` → "Cerrar sesión" (`WorkspaceShell.vue:120-129`). Present on
  `/portal` and `/preview/<id>`. Below 900px it is inside the drawer (open "Abrir menú" first).
- `/portal`: removes every `localStorage` key starting with `orpheus:portal-draft:`, then
  `supabase.auth.signOut()`, then `navigateTo('/portal/login')` (`index.vue:86-100`).
- `/preview/<id>`: `signOut()` and `navigateTo('/portal/login')` only; drafts are not cleared
  (`[clienteId].vue:44-47`).
- There is no confirmation step and no logout page; the user lands on `acceso.login`.

### Password recovery

There is no "forgot password" control anywhere, and no call to `resetPasswordForEmail` in `app/`
or `server/`. `/portal/activar` would accept a link with `type=recovery` (`activar.vue:26`), but
nothing in the app can produce one.

## 1c. Sidebar sections

The shell renders one `<a href="#" class="item">` per item, label `t('workspace.nav.<id>')`,
`aria-current="page"` on the active one (`WorkspaceShell.vue:92-113`). The item lists are in
`app/config/workspaceNav.ts:17-30`. The shell supports a numeric `badge` (`.cuenta`,
`WorkspaceShell.vue:107-111`) but neither list sets one, so **no badge or counter ever shows**.

Client (`CLIENT_TABS`), rendered by `ClientWorkspace.vue` from `activeTab`
(`ClientWorkspace.vue:71-72`, template branches `413-873`):

| id             | Label key → value                                       | Icon    | Renders                                                   | Heading that proves it                                                                                                                                 |
| -------------- | ------------------------------------------------------- | ------- | --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `inicio`       | `workspace.nav.inicio` → "Inicio"                       | `ojo`   | 3 KPI tiles + `DeskScene` (`ClientWorkspace.vue:413-439`) | No `h1`. Use the label `workspace.desk.title` → "Tu escritorio" and the KPI label `workspace.client.inicio.kpiTareasPendientes` → "Tareas pendientes". |
| `tareas`       | `workspace.nav.tareas` → "Mis tareas"                   | `sello` | `441-545`                                                 | `h1` `workspace.client.tareas.title` → "Mis tareas"                                                                                                    |
| `documentos`   | `workspace.nav.documentos` → "Documentos"               | `doc`   | `547-662`                                                 | `h1` `workspace.client.documentos.title` → "Documentos"                                                                                                |
| `aprobaciones` | `workspace.nav.aprobaciones` → "Aprobaciones"           | `sello` | `664-778`                                                 | `h1` `workspace.client.aprobaciones.title` → "Aprobaciones"                                                                                            |
| `brief`        | `workspace.nav.brief` → "Brief"                         | `form`  | `ClientBriefForm` in a card (`780-787`)                   | No `h1`. Use the hard-coded text "Estado: pendiente" or "Estado: enviado" (`ClientBriefForm.vue:77`) and the button "Guardar progreso".                |
| `facturacion`  | `workspace.nav.facturacion` → "Membresía y facturación" | `libro` | `789-873`                                                 | `h1` `workspace.client.facturacion.title` → "Membresía y facturación"                                                                                  |

Team (`ADMIN_SECTIONS`), rendered by `AdminConsole.vue` from `activeSection`
(`AdminConsole.vue:65-66`, template branches `381-606`). No icons.

| id         | Label key → value                                 | Renders                                   | Heading that proves it                                         |
| ---------- | ------------------------------------------------- | ----------------------------------------- | -------------------------------------------------------------- |
| `espacio`  | `workspace.nav.espacio` → "Mi espacio"            | 4 KPI tiles + `DeskScene` (`381-418`)     | `h1` `workspace.admin.espacio.title` → "Mi espacio"            |
| `clientes` | `workspace.nav.clientes` → "Clientes y proyectos" | Clients table + activity feed (`420-502`) | `h1` `workspace.admin.clientes.title` → "Clientes y proyectos" |
| `invitar`  | `workspace.nav.invitar` → "Invitar cliente"       | Invite form (`504-606`)                   | `h1` `workspace.admin.invitar.title` → "Invitar cliente"       |

A uniform proof for any section: `aside.riel a[aria-current="page"]` has the section's label.
That attribute is absent in the server-rendered HTML (the child ref is null until hydration,
`index.vue:50-54`), so it also proves the page has hydrated.

URL and reload:

- `/portal`: the active id is mirrored to `?tab=<id>` with `replace` (`index.vue:81-84`), and
  on mount a valid `?tab=<id>` for the current role is applied (`index.vue:67-79`). Ids of the
  other role and unknown ids are ignored. So `/portal?tab=invitar` opens "Invitar cliente" for
  `equipo`, and a reload keeps the section. See the URL desync in section 5, item 1.
- `/preview/<id>`: no query parameter is read or written (`[clienteId].vue:51-63`). A reload
  always returns to `inicio`.
- No hash is used anywhere. Section changes do not add history entries.

## 1d. Client-only behaviour that affects test timing

Nothing in this scope is wrapped in `ClientOnly`.

| What                                                                 | When it loads                                                                                                                                                                                                                                                                                                                | Loading state                                                                                                                                                                                                                                               | What to wait for                                                                                                                                                                                                                                                                                           |
| -------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /api/me` in `/portal`, `/preview/<id>` and `ClientWorkspace`    | During SSR with `useFetch` (`index.vue:39`, `[clienteId].vue:31`, `ClientWorkspace.vue:80`)                                                                                                                                                                                                                                  | None                                                                                                                                                                                                                                                        | The sidebar is in the first HTML.                                                                                                                                                                                                                                                                          |
| `GET /api/clientes/<id>` in `/preview/<id>`                          | During SSR with `useFetch`, only when the role is `equipo` (`[clienteId].vue:36-39`)                                                                                                                                                                                                                                         | None                                                                                                                                                                                                                                                        | Banner text.                                                                                                                                                                                                                                                                                               |
| Client section data                                                  | In the browser: `onMounted(() => loadTab('inicio'))` with `$fetch` (`ClientWorkspace.vue:106-139`). `inicio` fires five requests in parallel: `/api/tasks`, `/api/documents`, `/api/approvals`, `/api/billing/invoices`, `/api/brief`, all with `?clienteId=<id>`. Each other tab refetches only its own list when selected. | The whole workspace body is replaced by `workspace.common.loading` → "Cargando…" (`ClientWorkspace.vue:406-411`)                                                                                                                                            | The server HTML already shows `inicio` with zeros and an interactive-looking desk. After hydration it is replaced by "Cargando…" and then rendered again with data. Wait for the five responses (or for "Cargando…" to be gone after the page has hydrated) before touching the desk or asserting numbers. |
| `brief` tab                                                          | `ClientBriefForm` has a top-level `await` on `GET /api/brief?clienteId=<id>` (`ClientBriefForm.vue:21-28`). The card stays empty until it answers. `loadTab('brief')` itself fetches nothing, so "Cargando…" does not show.                                                                                                  | Empty card                                                                                                                                                                                                                                                  | The text "Estado:".                                                                                                                                                                                                                                                                                        |
| Client actions (mark done, approve, request changes, create, upload) | `$fetch`, then `loadTab(<same tab>)` again                                                                                                                                                                                                                                                                                   | "Cargando…" flashes                                                                                                                                                                                                                                         | The list after the reload.                                                                                                                                                                                                                                                                                 |
| Team data                                                            | In the browser: `onMounted` fires `GET /api/clientes`, `GET /api/tasks/mine`, `GET /api/activity` in parallel (`AdminConsole.vue:80-100`). They are not refetched when the section changes; only a successful invite reloads the clients list.                                                                               | Only the clients card has one: "Cargando…" while `loadingClientes` (`AdminConsole.vue:426-431`). KPI tiles show `0` / `0%` until the responses arrive; nothing marks them as loading. The activity card shows its empty text until `/api/activity` answers. | The three responses.                                                                                                                                                                                                                                                                                       |
| Desk "hide" preference                                               | `localStorage['orpheus-escritorio-oculto']` read in `onMounted` (`DeskScene.vue:29-37`)                                                                                                                                                                                                                                      | The desk is always visible in the server HTML                                                                                                                                                                                                               | The toggle's `aria-expanded`.                                                                                                                                                                                                                                                                              |
| Drafts                                                               | `localStorage` keys `orpheus:portal-draft:invite:<id>` (`AdminConsole.vue:310-311`) and `orpheus:portal-draft:brief:<clienteId>` (`ClientBriefForm.vue:36-42`), written 400 ms after each change (`app/composables/useDraftPersistence.ts:39,63-67`), restored on mount                                                      | None                                                                                                                                                                                                                                                        | A test that types and leaves without submitting leaves a draft behind in that browser context.                                                                                                                                                                                                             |
| Desk animations                                                      | Web Animations API: camera 1150 ms (900 ms when moving from one object to another), then the window 760 ms (520 ms under 700px) (`useEscritorio.ts:327-357`)                                                                                                                                                                 | The window is `hidden` until the camera has finished                                                                                                                                                                                                        | Run with `reducedMotion: 'reduce'`: every animation resolves at once (`useEscritorio.ts:109-122`).                                                                                                                                                                                                         |

Failures: no client section and no client action shows an error. A failed `$fetch` leaves the
previous (or empty) data on screen and an unhandled rejection in the console
(`ClientWorkspace.vue:106-137,145-167`). The only actions with error UI are login, activation
and "invitar cliente".

## 2. Screens

### Shared frame · `WorkspaceShell` (not a screen; part of every `cliente.*`, `equipo.*` screen)

- **Source:** `WorkspaceShell.vue:59-137`; props filled in `index.vue:103-123` and
  `[clienteId].vue:51-63`.
- **Sections:**
  - Logo image, `alt` `workspace.shell.homeAlt` → "Orpheus Studio, inicio". It is an `img`, not a
    link (`WorkspaceShell.vue:81-87`).
  - Workspace card (`.riel-cliente`): a name and a description.
    - `cliente` on `/portal`: the user's email, and `workspace.shell.clientWorkspace` → "Tu espacio
      de trabajo".
    - `equipo` on `/portal`: `workspace.shell.agencyAdmin` → "Agency Admin", and
      `team_members.rol` if the user has a `team_members` row, else `workspace.shell.teamPanel` →
      "Panel de equipo".
    - `/preview/<id>`: `clientes.empresa`, and `workspace.preview.descriptionPrefix` → "Vista
      previa · {contacto}".
  - Navigation (`aside.riel nav`, no `aria-label`): see 1c.
  - Footer (`.riel-pie`): avatar with two upper-case characters (first two of
    `team_members.corto`, else of the email; "EQ" on preview), the email (on preview
    `workspace.preview.userLabel` → "Vista de equipo"), `team_members.corto` as small text for
    `equipo` on `/portal`, and the logout link.
- **Controls:**

  | Control                                          | Element                                                                                                          | Locator                                                                          | What it does                                                                                        | Leads to       | Source                                         |
  | ------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- | -------------- | ---------------------------------------------- |
  | Sidebar item, label from 1c                      | `a.item[href="#"]` with `@click.prevent`                                                                         | `page.locator('aside.riel').getByRole('link', { name: '<label>', exact: true })` | Emits `select`. `cliente`: `loadTab(id)`; `equipo`: `activeSection = id`. Closes the mobile drawer. | The section    | `WorkspaceShell.vue:93-112`, `index.vue:55-59` |
  | "Cerrar sesión" (`workspace.shell.closeSession`) | Icon-only `a[href="#"]` with `aria-label`                                                                        | `getByRole('link', { name: 'Cerrar sesión' })`                                   | See 1b Logout                                                                                       | `acceso.login` | `WorkspaceShell.vue:120-129`                   |
  | "Abrir menú" (`workspace.shell.openMenu`)        | `button.menu-movil`, icon-only, `aria-label`. `display: none` above 900px (`WorkspaceShell.vue:157-171,286-306`) | `getByRole('button', { name: 'Abrir menú' })`                                    | Opens the drawer (`aside.riel.abierto`)                                                             | Same screen    | `WorkspaceShell.vue:64-71`                     |
  | Drawer backdrop                                  | `div.backdrop`, only in the DOM while the drawer is open. No accessible name.                                    | `page.locator('.backdrop')`                                                      | Closes the drawer                                                                                   | Same screen    | `WorkspaceShell.vue:72-76`                     |

- **States and rules:** at 900px and below the sidebar is a fixed drawer moved off-screen with a
  CSS transform until "Abrir menú" is pressed; its links are in the DOM but cannot be clicked
  before that. The drawer closes on backdrop click or when an item is chosen. There is no close
  button and no Escape handling. The shell is not rendered at all when `me` is null
  (`index.vue:105`) or, on preview, when the client could not be loaded (`[clienteId].vue:52`).

### `acceso.login` · Acceso clientes

- **Role(s):** `publico`. Also shown as-is to signed-in users.
- **Reached from:** any guarded route without a session (redirect); `acceso.activar` via "ya
  tengo cuenta"; `acceso.logout`; `public.home` via "acceso clientes" (through `/portal`).
- **Identifying content:** `h2` `acceso.login.title` → "Entra a tu espacio"; eyebrow
  `acceso.login.eyebrow` → "Acceso clientes"; `h1` (left panel) `acceso.arte.headlineLine1` →
  "Tu proyecto," + line break + `acceso.arte.headlineLine2` → "en una sola línea."; paragraph
  `acceso.arte.body` → "Tu espacio privado para ver en qué estación va tu proyecto, qué sigue y
  qué necesitamos de ti."
- **Sections:** left art panel (`AccesoArte.vue:18-94`, decorative SVG `aria-hidden`); right form
  panel (`AccesoForm.vue:70-117`).
- **Controls:**

  | Control                                                 | Element                                                              | Locator                                                        | What it does                                             | Leads to                             | Source                                        |
  | ------------------------------------------------------- | -------------------------------------------------------------------- | -------------------------------------------------------------- | -------------------------------------------------------- | ------------------------------------ | --------------------------------------------- |
  | "Correo" (`acceso.login.correoLabel`)                   | `input[type=email]` with `<label for>`; placeholder "tu@empresa.com" | `getByLabel('Correo')` (role `textbox`, name "Correo")         | Email                                                    | —                                    | `AccesoForm.vue:82-88`, `BaseInput.vue:28-46` |
  | "Contraseña" (`acceso.login.passwordLabel`)             | `input[type=password]` with `<label for>`                            | `getByLabel('Contraseña')`. A password input has no ARIA role. | Password                                                 | —                                    | `AccesoForm.vue:89-94`                        |
  | Error line                                              | `p.err[role=alert]`, always present                                  | `getByRole('alert')`                                           | Shows the message                                        | —                                    | `AccesoForm.vue:95-100`                       |
  | "entrar" (`acceso.login.submit`)                        | `button[type=submit].btn.prim`, `disabled` while pending             | `getByRole('button', { name: 'entrar', exact: true })`         | 1b Login. Browser call to Supabase Auth; no `/api` call. | `cliente.inicio` or `equipo.espacio` | `AccesoForm.vue:102-108`, `login.vue:16-29`   |
  | "recibí una invitación" (`acceso.login.invitationLink`) | `NuxtLink` to `/portal/activar`                                      | `getByRole('link', { name: 'recibí una invitación' })`         | Navigates                                                | `acceso.activar`                     | `AccesoForm.vue:109-114`                      |

- **States and rules:** see 1b. Input ids come from `useId()` and are not stable; do not use them.
  Below 820px the two panels stack (`login.vue:52-56`).
- **Source:** `login.vue:1-57`, `AccesoForm.vue:42-117`, `AccesoArte.vue:1-94`.

### `acceso.activar` · Invitación

- **Role(s):** `publico` holding an invitation link; reachable by anyone.
- **Reached from:** invitation email link; `acceso.login` via "recibí una invitación".
- **Identifying content:** `h2` `acceso.activar.title` → "Te invitamos a tu espacio en Orpheus
  Studio"; eyebrow `acceso.activar.eyebrow` → "Invitación"; note `acceso.activar.body` → "Crea tu
  contraseña para entrar."; the same left art panel as login.
- **Sections:** art panel; form panel (`AccesoForm.vue:118-166`).
- **Controls:**

  | Control                                                    | Element                                                   | Locator                                                                                         | What it does                                                         | Leads to                                                          | Source                                        |
  | ---------------------------------------------------------- | --------------------------------------------------------- | ----------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- | ----------------------------------------------------------------- | --------------------------------------------- |
  | "Contraseña" (`acceso.activar.password1Label`)             | `input[type=password]`, placeholder "Mínimo 8 caracteres" | `getByLabel('Contraseña', { exact: true })` (without `exact` it also matches the confirm field) | New password                                                         | —                                                                 | `AccesoForm.vue:131-137`                      |
  | "Confirma tu contraseña" (`acceso.activar.password2Label`) | `input[type=password]`                                    | `getByLabel('Confirma tu contraseña')`                                                          | Confirmation                                                         | —                                                                 | `AccesoForm.vue:138-143`                      |
  | Error line                                                 | `p.err[role=alert]`, always present                       | `getByRole('alert')`                                                                            | Shows the message                                                    | —                                                                 | `AccesoForm.vue:144-149`                      |
  | "crear contraseña y entrar" (`acceso.activar.submit`)      | `button[type=submit]`, `disabled` while pending           | `getByRole('button', { name: 'crear contraseña y entrar' })`                                    | 1b Activation step 6. Browser call to Supabase Auth; no `/api` call. | `cliente.inicio` (or whatever `/portal` renders for that session) | `AccesoForm.vue:151-157`, `activar.vue:31-41` |
  | "ya tengo cuenta" (`acceso.activar.haveAccountLink`)       | `NuxtLink` to `/portal/login`                             | `getByRole('link', { name: 'ya tengo cuenta' })`                                                | Navigates                                                            | `acceso.login`                                                    | `AccesoForm.vue:158-163`                      |

- **States and rules:** see 1b. The form renders the same with or without a token. No success
  message exists; success is the navigation to `/portal`.
- **Source:** `activar.vue:1-69`, `AccesoForm.vue:42-62,118-166`.

### `acceso.logout` · Cerrar sesión

An action, not a screen. See 1b Logout and the shared frame's "Cerrar sesión" control.
Ends on `acceso.login`. **Source:** `index.vue:86-100`, `[clienteId].vue:44-47`.

### `cliente.inicio` · Inicio

- **Role(s):** `cliente` on `/portal`; `equipo` sees the same on `/preview/<id>` (`equipo.preview`).
- **Reached from:** `acceso.login` via "entrar"; `acceso.activar` via "crear contraseña y
  entrar"; any `cliente.*` via sidebar "Inicio"; `/portal` or `/portal?tab=inicio`.
- **Identifying content:** no heading. "Tu escritorio" (`workspace.desk.title`); KPI labels
  "Tareas pendientes", "Aprobaciones", "Avance"; desk subtitle
  `workspace.client.inicio.deskSubtitle` → "Toca un objeto para acercarte y ver esa parte de tu
  proyecto."
- **Sections:**
  - KPI tiles (`ClientWorkspace.vue:417-432`, `KpiTile.vue:14-28`), plain text, not interactive: - `kpiTareasPendientes` → "Tareas pendientes": number of tasks whose status is not `done`
    (both owners) (`ClientWorkspace.vue:302`). - `kpiAprobaciones` → "Aprobaciones", detail `kpiAprobacionesDetail` → "en espera": approvals
    with status `pending`. - `kpiAvance` → "Avance", detail `kpiAvanceDetail` → "de tus tareas": `round(done / total ×
100)` + "%" over all tasks, `0%` with no tasks (`ClientWorkspace.vue:298-301`).
  - The desk: `cliente.inicio.escritorio`.
- **Controls:** none of its own; see the desk.
- **States and rules:** brand-new client: `0`, `0`, `0%`.
- **Source:** `ClientWorkspace.vue:298-325,413-439`.

### `cliente.inicio.escritorio` and `equipo.espacio.escritorio` · Tu escritorio (desk scene)

- **Role(s):** `cliente` (inside `cliente.inicio`), `equipo` (inside `equipo.espacio`, and the
  client version inside `equipo.preview`).
- **Reached from:** part of the home section of each role.
- **Identifying content:** "Tu escritorio"; toggle "ocultar escritorio"; group "Ir directo a".
- **Sections** (`DeskScene.vue:227-313`):
  - Header: label `workspace.desk.title` → "Tu escritorio", the subtitle passed by the parent, and
    the show/hide toggle.
  - Stage (`.desk-stage`): an SVG injected with `v-html`, root
    `svg[role=group]` with `aria-label` `workspace.desk.sceneLabel` → "Escritorio de {quien}":
    "Escritorio de tu proyecto" for the client (`workspace.client.quien`), "Escritorio de equipo"
    for the team (literal `'equipo'`, `AdminConsole.vue:179`). Eight objects, each a
    `g.obj[data-o=<id>][role=button][tabindex=0]` with `aria-label`
    `workspace.desk.approach` → "{nombre}. Acércate para verlo" (`DeskScene.vue:177-188`). The
    name tag next to an object is only visible on hover or keyboard focus.
  - Window (`.desk-pantalla[role=dialog][aria-modal=false]`, no accessible name, `hidden` while
    closed). Its content is built as an HTML string (`useEscritorio.ts:214-243`): a fake browser
    bar (three dots, a tab with the object's number and name, decorative ← → ⟳ glyphs with
    `aria-hidden`, a fake address `orpheus.studio/portal/<object id>` typed out letter by letter),
    a visually hidden `h2` with the object's name, the body, and the action buttons.
  - Dock (`nav.dk-dock`, `aria-label` `workspace.desk.windowsNav` → "Ventanas del escritorio"):
    one square button per object plus a close button. Slides into view only while a window is open
    (`DeskScene.vue:801-820`); `display: none` at 700px and below (`DeskScene.vue:878-884`).
  - Text shortcuts (`.desk-atajos[role=group]`, `aria-label` `workspace.desk.goTo` → "Ir directo
    a"): one pill button per object, always visible while the desk is shown. This is the
    keyboard and no-pointer fallback and the most stable way to drive the desk in tests.
- **Objects, client** (`ClientWorkspace.vue:327-401`; shortcut and dock order is this order):

  | `data-o` / `data-atajo` / `data-app` | n   | Name (`workspace.client.deskObjects.<id>.nombre`) | Window body                                                                                                                                           | Action button → target                                             |
  | ------------------------------------ | --- | ------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
  | `laptop`                             | 1   | "Mi proyecto"                                     | Label "Mi proyecto"; `h3` "{pct}%"; "{done} de {total} tareas completadas." Dark window.                                                              | `laptop.action` → "ver mis tareas" → `cliente.tareas`              |
  | `corcho`                             | 6   | "Aprobaciones"                                    | Label "Por aprobar"; `h3` "{n} pendientes" and one note per pending approval (label "Aprobación" + title), or `h3` `corcho.allDone` → "Todo aprobado" | `corcho.action` → "ir a aprobaciones" → `cliente.aprobaciones`     |
  | `cuaderno`                           | 1   | "Mis pendientes"                                  | Label "Lo que te toca"; `h3` "{n} pendientes" and up to 5 task titles, or `h3` `cuaderno.allDone` → "Estás al día"                                    | `cuaderno.action` → "ver mis tareas" → `cliente.tareas`            |
  | `carpeta`                            | 4   | "Documentos"                                      | With requested documents: label "Por enviar", `h3` "{n} documentos". Otherwise label "Documentos", `h3` `carpeta.allSent` → "Todo enviado"            | `carpeta.action` → "ir a documentos" → `cliente.documentos`        |
  | `repisa`                             | 3   | "Brief"                                           | Label "Brief del negocio"; `h3` "Enviado" or "Pendiente"                                                                                              | `repisa.action` → "ir al brief" → `cliente.brief`                  |
  | `taza`                               | 3   | "Mi membresía"                                    | Label "Tu plan"; with an unpaid invoice `h3` its concept and the total; otherwise `h3` `taza.current` → "Al corriente"                                | `taza.action` → "ver membresía y facturas" → `cliente.facturacion` |
  | `telefono`                           | 5   | "Facturación"                                     | With an unpaid invoice: label "Pago pendiente", `h3` its concept. Otherwise label "Facturación", `h3` `telefono.noPending` → "Sin pendientes"         | `telefono.action` → "ver facturación" → `cliente.facturacion`      |
  | `camara`                             | 2   | "Documentos recientes"                            | With documents: label "Lo último", `h3` "{n} documentos". Otherwise label "Documentos", `h3` `camara.none` → "Nada todavía"                           | `camara.action` → "ir a documentos" → `cliente.documentos`         |

- **Objects, team** (`AdminConsole.vue:199-262`; shortcut and dock order is this order):

  | `data-o` / `data-atajo` / `data-app` | n   | Name (`workspace.admin.deskObjects.<id>.nombre`) | Window body                                                                                                             | Action button → target                                                                                                                         |
  | ------------------------------------ | --- | ------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
  | `laptop`                             | 1   | "Avance general"                                 | Label "Todo el equipo"; `h3` "{avg}%"; "avance promedio de {n} proyectos". Dark window.                                 | `laptop.action` → "ver clientes" → `equipo.clientes`                                                                                           |
  | `corcho`                             | 6   | "Esperando al cliente"                           | Label "Acciones y aprobaciones"; `h3` "{n} en espera"                                                                   | `corcho.action` → "ver clientes" → `equipo.clientes`                                                                                           |
  | `cuaderno`                           | 1   | "Mis tareas"                                     | Label "A tu nombre"; `h3` "{n} abiertas" and up to 5 titles, or `cuaderno.none` → "No tienes tareas abiertas"           | None (`actions: []`, `AdminConsole.vue:225`)                                                                                                   |
  | `telefono`                           | 5   | "Invitar cliente"                                | Label "Cliente nuevo"; `h3` "Invita a un cliente"; "{n} clientes activos"                                               | `telefono.action` → "invitar cliente" → `equipo.invitar`                                                                                       |
  | `taza`                               | 3   | "Mi semana"                                      | Label "Próximos 7 días"; `h3` "{n} entregas" or `taza.none` → "Nada con fecha esta semana"                              | None (`actions: []`, `AdminConsole.vue:239`)                                                                                                   |
  | `carpeta`                            | 4   | "Clientes"                                       | Label "Cuenta activos"; `h3` "{n} clientes"                                                                             | `carpeta.action` → "ver clientes y proyectos" → `equipo.clientes`                                                                              |
  | `repisa`                             | 2   | "Proyectos activos"                              | Label "Líneas de servicio"; `h3` "{n} proyectos"                                                                        | `repisa.action` → "ver clientes y proyectos" → `equipo.clientes`                                                                               |
  | `camara`                             | 2   | "Cliente demo"                                   | Label "Sandbox de pruebas"; `h3` "Cliente Demo"; "Prueba el formulario y la subida de archivos sin tocar datos reales." | `camara.action` → "ver cliente demo" → route `/preview/00000000-0000-0000-0000-000000000001` (`app/config/demoClient.ts:7`) → `equipo.preview` |

- **Controls:**

  | Control                                                                                     | Element                                                                       | Locator                                                                                                                               | What it does                                                                                                                                                                                                               | Leads to                    | Source                                              |
  | ------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------- | --------------------------------------------------- |
  | "ocultar escritorio" / "mostrar escritorio" (`workspace.desk.hide` / `workspace.desk.show`) | `button.btn-chico` with `aria-expanded` (true while shown)                    | `getByRole('button', { name: 'ocultar escritorio' })` / `'mostrar escritorio'`                                                        | Hides or shows the stage and the shortcuts (CSS `display: none`); closes an open window; stores `'1'` or `'0'` in `localStorage['orpheus-escritorio-oculto']`                                                              | Same screen                 | `DeskScene.vue:29-46,238-245,338-341`               |
  | Desk object, name "{nombre}. Acércate para verlo"                                           | SVG `g.obj[role=button]`                                                      | `page.locator('.obj[data-o="<id>"]')` (the role and name also work: `getByRole('button', { name: '<nombre>. Acércate para verlo' })`) | Click, Enter or Space opens the object's window (`useEscritorio.ts:426-436`)                                                                                                                                               | Window open                 | `DeskScene.vue:177-188`                             |
  | Shortcut "{n} {nombre}" (for example "1 Mi proyecto")                                       | `button[data-atajo=<id>]` in `.desk-atajos`                                   | `page.locator('[data-atajo="<id>"]')`. By name it collides with the dock button of the same object.                                   | Opens the window                                                                                                                                                                                                           | Window open                 | `DeskScene.vue:291-311`                             |
  | Dock button, `aria-label` "{nombre}"                                                        | `button.dk-app[data-app=<id>]`; gets class `on` for the open object           | `page.locator('.dk-app[data-app="<id>"]')`                                                                                            | Switches to that object's window (closes the current one first)                                                                                                                                                            | Window open                 | `DeskScene.vue:268-279`, `useEscritorio.ts:440-442` |
  | "Volver al escritorio" (`workspace.desk.backToDesk`), shown as "×"                          | `button.dk-dock-cerrar[data-desk-cerrar-dock]`                                | `getByRole('button', { name: 'Volver al escritorio' })`                                                                               | Closes the window                                                                                                                                                                                                          | Desk                        | `DeskScene.vue:280-287`, `useEscritorio.ts:443-444` |
  | "← escritorio" (`workspace.desk.backButton` → "escritorio")                                 | `button[data-desk-cerrar]` inside the window                                  | `page.locator('[data-desk-cerrar]')`                                                                                                  | Closes the window                                                                                                                                                                                                          | Desk                        | `useEscritorio.ts:223,231`                          |
  | Action "{label} →" (labels in the two tables above)                                         | `button.btn-chico.prim[data-desk-ir=<target>]` inside the window              | `page.locator('[data-desk-ir="<target>"]')` or `page.getByRole('dialog').getByRole('button', { name: '<label>' })`                    | Closes the window at once, then emits `navigate`. Client: `loadTab(target)` (`ClientWorkspace.vue:141-143`). Team: `navigateTo(target)` if it starts with `/`, else `activeSection = target` (`AdminConsole.vue:163-166`). | The target section or route | `useEscritorio.ts:225-238`                          |
  | Escape                                                                                      | Key, handled on the desk section (`section.desk`), so focus must be inside it | `page.keyboard.press('Escape')` after focusing something in the desk                                                                  | Closes the window                                                                                                                                                                                                          | Desk                        | `useEscritorio.ts:422-424,454`                      |

- **States and rules:**
  - Opening: nothing happens if the desk is hidden, if an animation is running, or if that
    object is already open (`useEscritorio.ts:310-313`). The stage gets class `zoom`, the object
    class `activo`, the camera moves, then the window is un-hidden and focus goes to the first
    action button, or to "← escritorio" when the object has no action
    (`useEscritorio.ts:350-358`).
  - Closing: the window is hidden, `zoom` removed, focus returns to the object
    (`useEscritorio.ts:362-397`).
  - 700px and below (`useEscritorio.ts:110`, `DeskScene.vue:878-895`): the window is a fixed
    bottom sheet (8px from the left, right and bottom edges, at most 76vh tall), the dock is not
    displayed, and the stage is scrolled into view when a window opens. The only ways to close
    are "← escritorio" and Escape.
  - Reduced motion (`prefers-reduced-motion: reduce`): no animation; the window opens and closes
    at once; the fake address appears whole; the pointer parallax is off
    (`useEscritorio.ts:109-122,251-254,377-383,450`; `DeskScene.vue:926-945`).
  - The window bodies are a snapshot taken when the desk component mounts
    (`DeskScene.vue:212-220`, `useEscritorio.ts:9-11`). On the client side the desk is remounted
    after the data has loaded, so it is current. On the team side it is not; see section 5,
    item 2.
- **Source:** `DeskScene.vue:1-313`, `useEscritorio.ts:93-462`, `ClientWorkspace.vue:307-401`,
  `AdminConsole.vue:163-262`.

### `cliente.tareas` · Mis tareas

- **Role(s):** `cliente`; `equipo` on preview with one extra form (`equipo.preview.tareas`).
- **Reached from:** sidebar "Mis tareas"; `cliente.inicio.escritorio` via "ver mis tareas" (objects
  "Mi proyecto" and "Mis pendientes"); `/portal?tab=tareas`.
- **Identifying content:** `h1` "Mis tareas"; description `workspace.client.tareas.description` →
  "Lo que necesitamos de ti y lo que estamos haciendo nosotros."; `h2`
  `workspace.client.tareas.yourTurn` → "Te toca a ti"; `h2` `workspace.client.tareas.orpheusTurn` →
  "Le toca a Orpheus".
- **Sections:**
  - Card "Te toca a ti": tasks with `owner = 'cliente'`. Each row: an icon chosen from keywords in
    the title, the title in bold, the detail if any, and either the chip
    `workspace.client.tareas.done` → "hecho" (status `done`) or the button "marcar hecho".
  - Card "Le toca a Orpheus": tasks with `owner = 'equipo'`. Each row ends in a chip:
    `workspace.client.tareas.delivered` → "entregado" when done, otherwise the raw status value
    (`todo`, `in_progress`, `in_review`, `blocked`, `waiting_on_client`).
- **Controls:**

  | Control                                             | Element                                                       | Locator                                                                                              | What it does                                                                                                                                                    | Leads to                           | Source                                                                        |
  | --------------------------------------------------- | ------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------- | ----------------------------------------------------------------------------- |
  | "marcar hecho" (`workspace.client.tareas.markDone`) | `button.btn-mini`, one per client-owned task that is not done | `page.locator('.accion', { hasText: '<task title>' }).getByRole('button', { name: 'marcar hecho' })` | `PATCH /api/tasks/<id>` body `{ status: 'done' }`, then reloads the tab. The server also writes an `activity_log` row `task.completed`. Failure: nothing shown. | Same screen, row now shows "hecho" | `ClientWorkspace.vue:145-151,477-484`; `server/api/tasks/[id].patch.ts:17-45` |

- **States and rules:** empty: `workspace.client.tareas.noneYours` → "Sin tareas por ahora." and
  `workspace.client.tareas.noneOrpheus` → "Nada de Orpheus por ahora.". A done task has no control,
  so the UI cannot reopen it. Tasks with `internal_only = true` never reach a `cliente` session
  (`server/api/tasks/index.get.ts:21-22`); the team sees them on preview.
- **Source:** `ClientWorkspace.vue:91-100,145-151,441-545`.

### `cliente.documentos` · Documentos

- **Role(s):** `cliente`; `equipo` on preview with one extra form (`equipo.preview.documentos`).
- **Reached from:** sidebar "Documentos"; `cliente.inicio.escritorio` via "ir a documentos"
  (objects "Documentos" and "Documentos recientes"); `/portal?tab=documentos`.
- **Identifying content:** `h1` "Documentos"; description
  `workspace.client.documentos.description` → "Formularios y archivos que te pedimos."; drop zone
  title `workspace.client.documentos.dropTitle` → "Arrastra tus archivos aquí"; `h2`
  `workspace.client.documentos.yourDocs` → "Tus documentos".
- **Sections:**
  - Drop zone: "Arrastra tus archivos aquí", `workspace.client.documentos.dropHelp` → "o haz clic
    para elegirlos", and seven format chips "PDF", "AI", "PNG", "JPG", "DOCX", "XLSX", "MP4"
    (plain `span`s, `ClientWorkspace.vue:573-576`).
  - Category field, label `workspace.client.documentos.categoryLabel` → "Categoría", default
    value `general`.
  - Card "Tus documentos": table with columns `colFile` → "Archivo" and `colStatus` → "Estado".
    The name is `file_name`, or for a row without a file `requestedPrefix` + category, for example
    "(solicitado) logo". The status chip shows the raw value: `requested`, `uploaded`,
    `approved`, `changes_requested`.
- **Controls:**

  | Control                 | Element                                                                                                                                                                                        | Locator                                                    | What it does                                                                                                                                                                                                                                                                                                                                                                                                                                | Leads to                                    | Source                                                                             |
  | ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------- | ---------------------------------------------------------------------------------- |
  | Drop zone / file picker | `label.drop[for="archivos"]` wrapping a visually hidden `input#archivos[type=file]` (no `multiple`, no `accept`; `disabled` while uploading). The label's text is the input's accessible name. | `page.locator('#archivos')` with `setInputFiles(...)`      | Uploads **one** file (the first one when several are dropped): (1) browser → Supabase Storage, bucket `client-files`, path `<clienteId>/client_upload/<category>/<Date.now()>-<file name>`; (2) `POST /api/documents` body `{ clienteId, direction: 'client_upload', category, bucketPath, fileName, mimeType, sizeBytes }`; (3) reloads the tab. The server writes `activity_log` `document.uploaded`. Failure at any step: nothing shown. | Same screen, new row with status `uploaded` | `ClientWorkspace.vue:227-268,556-584`; `server/api/documents/index.post.ts:34-105` |
  | Drag and drop           | Same `label.drop`; gets class `sobre` while a file is dragged over it                                                                                                                          | `page.locator('label.drop')`                               | Same upload, for `dataTransfer.files[0]`                                                                                                                                                                                                                                                                                                                                                                                                    | Same                                        | `ClientWorkspace.vue:264-268,559-563`                                              |
  | "Categoría"             | `input#cat-upload[type=text]` with `<label for>`                                                                                                                                               | `getByLabel('Categoría')` or `page.locator('#cat-upload')` | Free-text category used in the path and the row; blank falls back to `general`                                                                                                                                                                                                                                                                                                                                                              | —                                           | `ClientWorkspace.vue:227,234,586-594`                                              |

- **States and rules:** empty: `workspace.client.documentos.noneYet` → "No hay documentos
  todavía." in place of the table. No file size or type check on the client.
- **Source:** `ClientWorkspace.vue:225-275,547-662`.

### `cliente.aprobaciones` · Aprobaciones

- **Role(s):** `cliente`; `equipo` on preview with one extra form (`equipo.preview.aprobaciones`).
- **Reached from:** sidebar "Aprobaciones"; `cliente.inicio.escritorio` via "ir a aprobaciones";
  `/portal?tab=aprobaciones`.
- **Identifying content:** `h1` "Aprobaciones"; description
  `workspace.client.aprobaciones.description` → "Revisa y aprueba, o pide cambios. Tu respuesta
  mueve el proyecto a la siguiente estación."
- **Sections:** one card per approval (all statuses): a decorative cover with the word
  `workspace.client.aprobaciones.cover` → "revisión"; `h2` with the approval's title; a status
  chip (`statusPending` → "pendiente", `statusApproved` → "aprobado", `statusChanges` →
  "cambios"); the detail if any; for a pending one the three controls below; for a resolved one
  with a comment, `commentLabel` → "Comentario:" followed by the comment.
- **Controls** (per pending approval; scope with
  `page.locator('section.card', { hasText: '<approval title>' })`):

  | Control                                                                           | Element                                 | Locator                                                 | What it does                                                                                                                                                                                                 | Leads to                                        | Source                                                                            |
  | --------------------------------------------------------------------------------- | --------------------------------------- | ------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------- | --------------------------------------------------------------------------------- |
  | "aprobar" (`workspace.client.aprobaciones.approve`)                               | `button.btn-mini`                       | `getByRole('button', { name: 'aprobar', exact: true })` | `PATCH /api/approvals/<id>` body `{ status: 'approved' }`, reloads the tab. Server writes `activity_log` `approval.resolved`. 409 `Approval already resolved` if it was not pending. Failure: nothing shown. | Same screen, chip "aprobado"                    | `ClientWorkspace.vue:153-156,723-729`; `server/api/approvals/[id].patch.ts:20-47` |
  | Comment field, placeholder `changeCommentPlaceholder` → "Comentario para cambios" | `input.input-mini[type=text]`, no label | `getByPlaceholder('Comentario para cambios')`           | Text for the next button                                                                                                                                                                                     | —                                               | `ClientWorkspace.vue:730-735`                                                     |
  | "pedir cambios" (`workspace.client.aprobaciones.requestChanges`)                  | `button.btn-mini`                       | `getByRole('button', { name: 'pedir cambios' })`        | Does nothing when the comment is blank (no message). Otherwise `PATCH /api/approvals/<id>` body `{ status: 'changes_requested', comment }`, reloads the tab.                                                 | Same screen, chip "cambios" and "Comentario: …" | `ClientWorkspace.vue:158-167,736-742`                                             |

- **States and rules:** empty: `workspace.client.aprobaciones.noneYet` → "No hay aprobaciones
  pendientes." (shown only when there are no approvals at all, resolved ones included).
- **Source:** `ClientWorkspace.vue:153-179,664-778`.

### `cliente.brief` · Brief

- **Role(s):** `cliente`; `equipo` on preview (same form, same endpoints).
- **Reached from:** sidebar "Brief"; `cliente.inicio.escritorio` via "ir al brief";
  `/portal?tab=brief`.
- **Identifying content:** no `h1`. "Estado: pendiente" or "Estado: enviado" (hard-coded,
  `ClientBriefForm.vue:77`); six `h3` step titles `brief.steps.<step>.title` → "Contacto", "Tu
  negocio", "Situación actual", "Necesidades", "Objetivos", "Inversión y tiempos"; buttons
  "Guardar progreso" and "Enviar brief".
- **Sections:** one flat form, six groups, 25 fields from `app/config/briefFields.ts:21-135`.
  Labels are `brief.steps.<step>.fields.*`:
  - Contacto: "Nombre completo _", "Puesto", "Empresa _", "Ciudad", "Correo" (`type=email`),
    "WhatsApp" (`type=tel`), "Sitio web o redes". The asterisk is visual only.
  - Tu negocio: "Giro o industria", "Años operando", pills "Tamaño del equipo" (single choice:
    "solo yo", "2 a 5 personas", "6 a 20 personas", "más de 20"), "Ticket promedio", textareas
    "Productos o servicios principales" and "¿Quién es tu cliente ideal?".
  - Situación actual: textarea "¿Qué te trajo con nosotros?", pills "Canales que usas hoy"
    (multiple: "Instagram", "Facebook", "TikTok", "WhatsApp Business", "sitio web", "tienda
    física", "marketplace", "otro"), "Herramientas que ya usas".
  - Necesidades: pills "¿En qué te podemos ayudar?" (multiple: "estrategia", "contenido", "IA",
    "automatización", "desarrollo web", "marca"), textareas "El problema principal que quieres
    resolver" and "¿Qué has intentado antes y cómo te fue?".
  - Objetivos: "Objetivo a 3 meses", "Objetivo a 12 meses", "¿Cómo sabremos que funcionó?".
  - Inversión y tiempos: pills "Rango de inversión mensual (MXN)" (single: "menos de $10,000",
    "$10,000 a $20,000", "$20,000 a $40,000", "más de $40,000", "aún no lo defino"), "Fecha ideal
    de arranque", "¿Quién toma la decisión?".
- **Controls:**

  | Control                         | Element                                                                                                                                                               | Locator                                                                                              | What it does                                                                                                                                                                             | Leads to    | Source                                                                     |
  | ------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------- | -------------------------------------------------------------------------- |
  | Text, email and tel fields      | `input` with `<label for>` (`BaseInput`)                                                                                                                              | `page.locator('.client-brief').getByLabel('<label>')`. Every label is unique inside `.client-brief`. | Edits local state; a draft is written to `localStorage` after 400 ms                                                                                                                     | —           | `ClientBriefForm.vue:90-97`, `BaseInput.vue:28-46`                         |
  | Textareas                       | `textarea` with `<label for>` (`BaseTextarea`)                                                                                                                        | `getByLabel('<label>')`                                                                              | Same                                                                                                                                                                                     | —           | `ClientBriefForm.vue:98-103`                                               |
  | Pill groups                     | `fieldset` with `legend` (multi-choice legends end in " · puedes elegir varias", hard-coded in `PillGroup.vue:34`); each option a `button.b-pill` with `aria-pressed` | `getByRole('group', { name: /Canales que usas hoy/ }).getByRole('button', { name: 'Instagram' })`    | Single: selects that option (it cannot be cleared). Multiple: toggles.                                                                                                                   | —           | `ClientBriefForm.vue:104-111`, `PillGroup.vue:15-48`                       |
  | "Guardar progreso" (hard-coded) | `button.btn-mini`, `disabled` while saving                                                                                                                            | `getByRole('button', { name: 'Guardar progreso' })`                                                  | `PUT /api/brief` body `{ clienteId, answers, submit: false }`. Success: the text "Progreso guardado." appears, status becomes "pendiente", the draft is cleared. Failure: nothing shown. | Same screen | `ClientBriefForm.vue:57-72,117-124`; `server/api/brief/index.put.ts:16-43` |
  | "Enviar brief" (hard-coded)     | `button.btn-mini.btn-mini--prim`, `disabled` while saving                                                                                                             | `getByRole('button', { name: 'Enviar brief' })`                                                      | `PUT /api/brief` body `{ clienteId, answers, submit: true }`. Success: "Brief enviado.", status "enviado". No required-field check on either side.                                       | Same screen | `ClientBriefForm.vue:125-132`                                              |

- **States and rules:** brand-new client: `GET /api/brief` answers a synthetic
  `{ status: 'pending', answers: {} }` (`server/api/brief/index.get.ts:26-28`), so "Estado:
  pendiente" and empty fields. The form stays editable after sending. A stored draft is layered
  over the server answers on mount (`ClientBriefForm.vue:36-42`).
- **Source:** `ClientBriefForm.vue:1-140`, `ClientWorkspace.vue:780-787`.

### `cliente.facturacion` · Membresía y facturación

- **Role(s):** `cliente`; `equipo` on preview (identical, read-only for both).
- **Reached from:** sidebar "Membresía y facturación"; `cliente.inicio.escritorio` via "ver
  membresía y facturas" (object "Mi membresía") and "ver facturación" (object "Facturación");
  `/portal?tab=facturacion`.
- **Identifying content:** `h1` "Membresía y facturación"; description
  `workspace.client.facturacion.description` → "Tu plan con Orpheus Studio, lo que incluye, tus
  pagos y tus facturas."; `h2` `invoices` → "Facturas"; `h2` `fiscalTitle` → "Datos de
  facturación".
- **Sections:**
  - Dark card, only when there is at least one invoice: label `nextPayment` → "Próximo pago", the
    total of the **most recently created** invoice, its concept, and a breakdown `subtotal` →
    "Subtotal", `iva` → "IVA 16%", `total` → "Total". Amounts are `invoices.subtotal` in cents
    shown as `(cents / 100).toFixed(2) + ' ' + CURRENCY`, for example subtotal `10000`, currency
    `mxn` → "100.00 MXN", IVA "16.00 MXN", total "116.00 MXN" (`ClientWorkspace.vue:280-287`).
  - Card "Facturas": table with columns `colFolio` → "Folio" (or "—"), `colConcept` → "Concepto",
    `colTotal` → "Total", `colStatus` → "Estado" (raw value: `draft`, `open`, `paid`,
    `uncollectible`, `void`).
  - Card "Datos de facturación": always the text `fiscalNone` → "Aún no se han registrado tus
    datos fiscales.".
- **Controls:** none. There is no pay button, no invoice download (no PDF or XML chip exists in
  this code), no plan card and no way to enter fiscal data.
- **States and rules:** empty: `noneYet` → "Sin facturas todavía." in place of the dark card; the
  "Facturas" card shows only its heading.
- **Source:** `ClientWorkspace.vue:277-292,789-873`; `server/api/billing/invoices.get.ts:12-28`.

### `equipo.espacio` · Mi espacio

- **Role(s):** `equipo`.
- **Reached from:** `acceso.login` via "entrar"; any `equipo.*` via sidebar "Mi espacio";
  `equipo.preview` via "volver al panel"; `/portal` or `/portal?tab=espacio`.
- **Identifying content:** `h1` "Mi espacio"; description
  `workspace.admin.espacio.description` → "Toca un objeto para acercarte a esa parte del
  trabajo."; KPI labels below; desk subtitle `workspace.admin.espacio.deskSubtitle` → "Hola,
  equipo. Toca un objeto para acercarte a esa parte del trabajo."
- **Sections:** KPI tiles (`AdminConsole.vue:389-411`), not interactive:
  - `kpiMisTareas` → "Mis tareas abiertas", detail "asignadas a ti": rows of `GET /api/tasks/mine`
    (tasks with `assigned_to` = the user and status not `done`).
  - `kpiAtrasadas` → "Atrasadas", detail "de tus tareas abiertas": those with a past `due_date`;
    the number is red when above zero.
  - `kpiEsperando` → "Esperando al cliente", detail "acciones y aprobaciones": sum of
    `pendientes` over all clients (open tasks of any owner + pending approvals,
    `server/api/clientes/index.get.ts:26-35`).
  - `kpiAvance` → "Avance promedio", detail `kpiAvanceDetail` → "de {n} proyectos": mean of each
    client's `progreso`.
  - The desk: `equipo.espacio.escritorio` (above).
- **Controls:** none of its own; see the desk.
- **States and rules:** zero clients: `0`, `0`, `0`, `0%` and "de 0 proyectos".
- **Source:** `AdminConsole.vue:80-100,153-197,381-418`.

### `equipo.clientes` · Clientes y proyectos

- **Role(s):** `equipo`.
- **Reached from:** sidebar "Clientes y proyectos"; `equipo.espacio.escritorio` via "ver clientes"
  (objects "Avance general", "Esperando al cliente") and "ver clientes y proyectos" (objects
  "Clientes", "Proyectos activos"); `/portal?tab=clientes`.
- **Identifying content:** `h1` "Clientes y proyectos"; column headers "Cliente", "Proyecto",
  "Avance", "Pendientes"; `h2` `workspace.admin.clientes.activityTitle` → "Actividad de clientes".
- **Sections:**
  - Clients table, newest first: company in bold with the chip `demoBadge` → "Demo" on the row
    whose id is the demo id; the contact name; `tipo`; a progress bar and "{n}%"; the pending
    count; the link "ver portal".
  - Activity card: the 20 most recent `activity_log` rows across clients
    (`server/api/activity/index.get.ts:10-30`), each rendered as HTML with a relative time
    ("hace 5 minutos", built with `Intl.RelativeTimeFormat('es')`). Text patterns
    (`workspace.admin.clientes.activity.*`): "**{empresa}** completó la tarea **{title}**",
    "**{empresa}** aprobó **{title}**", "**{empresa}** pidió cambios en **{title}**",
    "**{empresa}** subió **{fileName}**".
- **Controls:**

  | Control                                              | Element                                                   | Locator                                                                                  | What it does     | Leads to         | Source                     |
  | ---------------------------------------------------- | --------------------------------------------------------- | ---------------------------------------------------------------------------------------- | ---------------- | ---------------- | -------------------------- |
  | "ver portal" (`workspace.admin.clientes.viewPortal`) | `NuxtLink.btn-chico`, one per row, `href="/preview/<id>"` | `page.getByRole('row', { name: /<empresa>/ }).getByRole('link', { name: 'ver portal' })` | Route navigation | `equipo.preview` | `AdminConsole.vue:476-481` |

- **States and rules:** loading: "Cargando…". Zero clients: `noneYet` → "Sin clientes todavía.".
  No activity: `noActivity` → "Sin actividad reciente todavía.". No search, sort, edit or delete.
- **Source:** `AdminConsole.vue:102-151,420-502`.

### `equipo.invitar` · Invitar cliente

- **Role(s):** `equipo`.
- **Reached from:** sidebar "Invitar cliente"; `equipo.espacio.escritorio` object "Invitar
  cliente" via "invitar cliente"; `/portal?tab=invitar`.
- **Identifying content:** `h1` "Invitar cliente"; `h2`
  `workspace.admin.invitar.briefSectionTitle` → "Brief del cliente (opcional)"; hint
  `briefSectionHint` → "Si ya tienes sus respuestas — por ejemplo, de un lead del Client Brief
  público — captúralas aquí para que el cliente las vea ya completas en su portal."
- **Sections:** six client fields (`div.campos-cliente`), then the same 25 brief fields as
  `cliente.brief` under the six `h3` step titles (`div.brief-admin`, no asterisks here), then the
  submit button and the result message.
- **Controls** (client fields: scope with `page.locator('.campos-cliente')`, because the brief
  below repeats the labels "Empresa" and "Correo"):

  | Control                                                                 | Element                                                                                                                     | Locator                                                         | What it does                                                                                                                                | Leads to    | Source                                                                        |
  | ----------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- | ----------- | ----------------------------------------------------------------------------- |
  | "Empresa \*" (`workspace.admin.invitar.empresaPlaceholder` → "Empresa") | `input[type=text]` with `<label for>`                                                                                       | `page.locator('.campos-cliente').getByLabel('Empresa')`         | `empresa`                                                                                                                                   | —           | `AdminConsole.vue:515-519`                                                    |
  | "Contacto \*" (`contactoPlaceholder` → "Contacto")                      | `input[type=text]`                                                                                                          | `page.locator('.campos-cliente').getByLabel('Contacto')`        | `contacto`                                                                                                                                  | —           | `AdminConsole.vue:520-524`                                                    |
  | "Correo de acceso \*" (`correoPlaceholder`)                             | `input[type=email]`; its wrapper has `title` `correoHint` → "El correo con el que el cliente iniciará sesión en su portal." | `getByLabel('Correo de acceso')`                                | `correo`                                                                                                                                    | —           | `AdminConsole.vue:525-531`                                                    |
  | "Iniciales \*" (`inicialesPlaceholder`)                                 | `input[type=text]`                                                                                                          | `getByLabel('Iniciales')`                                       | `iniciales` (server: 1 to 3 characters)                                                                                                     | —           | `AdminConsole.vue:532-536`                                                    |
  | "Tipo \*" (`tipoPlaceholder`)                                           | `input[type=text]`                                                                                                          | `page.locator('.campos-cliente').getByLabel('Tipo')`            | `tipo`                                                                                                                                      | —           | `AdminConsole.vue:537-541`                                                    |
  | "Línea \*" (`lineaPlaceholder`)                                         | `input[type=number]`, starts at `1`                                                                                         | `getByLabel('Línea')`                                           | `linea` (server: positive integer)                                                                                                          | —           | `AdminConsole.vue:542-548`                                                    |
  | Brief fields                                                            | As in `cliente.brief`                                                                                                       | `page.locator('.brief-admin').getByLabel('<label>')`            | Optional answers                                                                                                                            | —           | `AdminConsole.vue:550-588`                                                    |
  | "invitar cliente" (`submitButton`)                                      | `button[type=submit].btn-chico.btn-prim`, `disabled` while creating                                                         | `getByRole('button', { name: 'invitar cliente', exact: true })` | `POST /api/clientes` body `{ empresa, contacto, correo, iniciales, tipo, linea, answers }`. **External: Supabase invite email.** See below. | Same screen | `AdminConsole.vue:333-376,590-596`; `server/api/clientes/index.post.ts:39-90` |
  | Result message                                                          | `p.mensaje` (class `mensaje--error` on failure), no role                                                                    | `page.locator('p.mensaje')`                                     | —                                                                                                                                           | —           | `AdminConsole.vue:597-603`                                                    |

- **States and rules:**
  - The asterisks are visual: `BaseInput` does not put `required` on the `input`
    (`BaseInput.vue:28-46`). The asterisk is inside the `label`, so the accessible name is the
    label plus " _" (for example "Empresa _") **(inferred from the template)**; the locators
    above match by substring. The form is not `novalidate`, so the browser still blocks a
    malformed, non-empty email. Everything else is validated by the server.
  - Success with invite: `createdWithInvite` → "Cliente creado. Invitación enviada a {correo}."
  - Success without invite (`inviteSent: false`): `createdNoInvite` → "Cliente creado. Falta
    configurar la invitación automática — invita manualmente."
  - In both success cases the form is emptied, the draft is cleared and the clients list is
    reloaded. The user stays on this section.
  - Failure: `createFailed` → "No se pudo crear el cliente: {reason}". The reason is the server's
    message: for a repeated email, 409 "Ya existe un cliente con el correo {correo}"; for invalid
    fields, 422 with the validator's messages in English joined by commas; otherwise the error's
    own message or "Error desconocido".
  - Server effects on success: one `clientes` row; one `client_briefs` row with `status:
'submitted'`, `source: 'admin'` when any brief answer is non-empty; an `auth.users` row and
    an email through Supabase; one `profiles` row for the invited user.
  - The whole form is saved as a draft in `localStorage` and restored on mount.
- **Source:** `AdminConsole.vue:264-376,504-606`.

### `equipo.preview` · Vista previa del portal de un cliente

- **Role(s):** `equipo`.
- **Reached from:** `equipo.clientes` via "ver portal"; `equipo.espacio.escritorio` object
  "Cliente demo" via "ver cliente demo"; direct URL `/preview/<clienteId>`.
- **Identifying content:** banner `workspace.preview.banner` → "Vista previa del portal de
  {empresa}. Así lo ve {contacto}."; link "volver al panel"; sidebar card with the company name
  and "Vista previa · {contacto}"; sidebar footer "Vista de equipo" with avatar "EQ".
- **Sections:** the banner, then `ClientWorkspace` for that client. The sidebar lists the six
  client sections (same labels and locators as 1c). Each section is the `cliente.<tab>` screen
  with the differences listed under `equipo.preview.<tab>`.
- **Controls:**

  | Control                                          | Element                        | Locator                                          | What it does                | Leads to               | Source                     |
  | ------------------------------------------------ | ------------------------------ | ------------------------------------------------ | --------------------------- | ---------------------- | -------------------------- |
  | "volver al panel" (`workspace.preview.backLink`) | `NuxtLink.volver` to `/portal` | `getByRole('link', { name: 'volver al panel' })` | Route navigation            | `equipo.espacio`       | `[clienteId].vue:68-73`    |
  | Sidebar items                                    | As in the shared frame         | As in the shared frame                           | `loadTab(id)`               | `equipo.preview.<tab>` | `[clienteId].vue:61`       |
  | "Cerrar sesión"                                  | As in the shared frame         | As in the shared frame                           | Logout (drafts not cleared) | `acceso.login`         | `[clienteId].vue:44-47,62` |

- **States and rules:**
  - Unknown id, or an id that is not a UUID: the shell is not rendered; the page shows
    `workspace.preview.notFound` → "Cliente no encontrado." and a link "volver al panel"
    (`[clienteId].vue:80-86`). `GET /api/clientes/<id>` answers 404 `Client not found` for an
    unknown UUID (`server/api/clientes/[id].get.ts:16-17`).
  - The active section is not in the URL and does not survive a reload.
  - Everything the team does here acts on real data of that client: marking a task done,
    approving, uploading and saving the brief use the same endpoints as the client.
- **Source:** `[clienteId].vue:1-120`.

### `equipo.preview.tareas` · extra form

- Everything in `cliente.tareas` (including "marcar hecho"), plus a card with one form
  (`v-if="isEquipo"`, `ClientWorkspace.vue:519-544`):

  | Control                                                                      | Element                                     | Locator                                    | What it does                                                                                                                        | Leads to             | Source                                                                        |
  | ---------------------------------------------------------------------------- | ------------------------------------------- | ------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------- | -------------------- | ----------------------------------------------------------------------------- |
  | Placeholder `newTaskPlaceholder` → "Nueva tarea"                             | `input.input-mini[type=text]`, no label     | `getByPlaceholder('Nueva tarea')`          | Title                                                                                                                               | —                    | `ClientWorkspace.vue:524-529`                                                 |
  | Owner select, options `optionCliente` → "cliente", `optionEquipo` → "equipo" | `select.input-mini`, **no accessible name** | `page.locator('form.mini-form select')`    | Owner, default `cliente`                                                                                                            | —                    | `ClientWorkspace.vue:530-536`                                                 |
  | "+ tarea" (`addTask`)                                                        | `button[type=submit].btn-mini`              | `getByRole('button', { name: '+ tarea' })` | Nothing when the title is blank. Otherwise `POST /api/tasks` body `{ clienteId, owner, title }`, clears the title, reloads the tab. | Same screen, new row | `ClientWorkspace.vue:183-192,537-542`; `server/api/tasks/index.post.ts:22-29` |

### `equipo.preview.documentos` · extra form

- Everything in `cliente.documentos` (the team can upload too; the row is still recorded with
  `direction: 'client_upload'`), plus (`ClientWorkspace.vue:643-661`):

  | Control                                                              | Element                                 | Locator                                                   | What it does                                                                                                                                                        | Leads to                                                               | Source                                |
  | -------------------------------------------------------------------- | --------------------------------------- | --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- | ------------------------------------- |
  | Placeholder `requestPlaceholder` → "Solicitar documento (categoría)" | `input.input-mini[type=text]`, no label | `getByPlaceholder('Solicitar documento (categoría)')`     | Category to request                                                                                                                                                 | —                                                                      | `ClientWorkspace.vue:648-653`         |
  | "solicitar" (`requestButton`)                                        | `button[type=submit].btn-mini`          | `getByRole('button', { name: 'solicitar', exact: true })` | Nothing when blank. Otherwise `POST /api/documents` body `{ clienteId, direction: 'client_upload', category }` (no file: team only on the server), reloads the tab. | Same screen, new row "(solicitado) {category}" with status `requested` | `ClientWorkspace.vue:210-223,654-659` |

### `equipo.preview.aprobaciones` · extra form

- Everything in `cliente.aprobaciones` (the team can press "aprobar" and "pedir cambios"), plus
  (`ClientWorkspace.vue:753-777`):

  | Control                                                   | Element                                 | Locator                                         | What it does                                                                                                                         | Leads to                      | Source                                                                            |
  | --------------------------------------------------------- | --------------------------------------- | ----------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------- | --------------------------------------------------------------------------------- |
  | Placeholder `newTitlePlaceholder` → "Nueva aprobación"    | `input.input-mini[type=text]`, no label | `getByPlaceholder('Nueva aprobación')`          | Title                                                                                                                                | —                             | `ClientWorkspace.vue:758-763`                                                     |
  | Placeholder `newDetailPlaceholder` → "Detalle (opcional)" | `input.input-mini[type=text]`, no label | `getByPlaceholder('Detalle (opcional)')`        | Detail                                                                                                                               | —                             | `ClientWorkspace.vue:764-769`                                                     |
  | "+ aprobación" (`addButton`)                              | `button[type=submit].btn-mini`          | `getByRole('button', { name: '+ aprobación' })` | Nothing when the title is blank. Otherwise `POST /api/approvals` body `{ clienteId, title, detail? }`, clears both, reloads the tab. | Same screen, new pending card | `ClientWorkspace.vue:194-208,770-775`; `server/api/approvals/index.post.ts:16-23` |

`equipo.preview.inicio`, `equipo.preview.brief` and `equipo.preview.facturacion` have no extra
controls.

## 3. Navigation edges

```
public.home -> acceso.login | via: "acceso clientes" (link to /portal, then redirect) | role: publico | when: no session
public.home -> cliente.inicio | via: "acceso clientes" | role: cliente | when: session
public.home -> equipo.espacio | via: "acceso clientes" | role: equipo | when: session
(any guarded route) -> acceso.login | via: redirect by the auth middleware | role: publico | when: no session
acceso.login -> cliente.inicio | via: "entrar" | role: cliente | when: credentials accepted
acceso.login -> equipo.espacio | via: "entrar" | role: equipo | when: credentials accepted
acceso.login -> acceso.activar | via: "recibí una invitación" | role: publico | when: always
(invitation email) -> acceso.activar | via: link with ?token_hash=&type=invite | role: publico | when: invited
acceso.activar -> acceso.login | via: "ya tengo cuenta" | role: publico | when: always
acceso.activar -> cliente.inicio | via: "crear contraseña y entrar" | role: cliente | when: token verified and passwords valid
cliente.* -> cliente.inicio | via: "Inicio" | role: cliente | when: always
cliente.* -> cliente.tareas | via: "Mis tareas" | role: cliente | when: always
cliente.* -> cliente.documentos | via: "Documentos" | role: cliente | when: always
cliente.* -> cliente.aprobaciones | via: "Aprobaciones" | role: cliente | when: always
cliente.* -> cliente.brief | via: "Brief" | role: cliente | when: always
cliente.* -> cliente.facturacion | via: "Membresía y facturación" | role: cliente | when: always
cliente.inicio -> cliente.inicio.escritorio | via: desk object, shortcut or dock button | role: cliente | when: desk not hidden
cliente.inicio.escritorio -> cliente.tareas | via: "ver mis tareas" | role: cliente | when: window "Mi proyecto" or "Mis pendientes" open
cliente.inicio.escritorio -> cliente.aprobaciones | via: "ir a aprobaciones" | role: cliente | when: window "Aprobaciones" open
cliente.inicio.escritorio -> cliente.documentos | via: "ir a documentos" | role: cliente | when: window "Documentos" or "Documentos recientes" open
cliente.inicio.escritorio -> cliente.brief | via: "ir al brief" | role: cliente | when: window "Brief" open
cliente.inicio.escritorio -> cliente.facturacion | via: "ver membresía y facturas" | role: cliente | when: window "Mi membresía" open
cliente.inicio.escritorio -> cliente.facturacion | via: "ver facturación" | role: cliente | when: window "Facturación" open
cliente.inicio.escritorio -> cliente.inicio | via: "← escritorio", "Volver al escritorio" or Escape | role: cliente | when: a window is open
cliente.* -> acceso.login | via: "Cerrar sesión" | role: cliente | when: always
equipo.* -> equipo.espacio | via: "Mi espacio" | role: equipo | when: always
equipo.* -> equipo.clientes | via: "Clientes y proyectos" | role: equipo | when: always
equipo.* -> equipo.invitar | via: "Invitar cliente" | role: equipo | when: always
equipo.espacio -> equipo.espacio.escritorio | via: desk object, shortcut or dock button | role: equipo | when: desk not hidden
equipo.espacio.escritorio -> equipo.clientes | via: "ver clientes" | role: equipo | when: window "Avance general" or "Esperando al cliente" open
equipo.espacio.escritorio -> equipo.clientes | via: "ver clientes y proyectos" | role: equipo | when: window "Clientes" or "Proyectos activos" open
equipo.espacio.escritorio -> equipo.invitar | via: "invitar cliente" | role: equipo | when: window "Invitar cliente" open
equipo.espacio.escritorio -> equipo.preview | via: "ver cliente demo" | role: equipo | when: window "Cliente demo" open
equipo.espacio.escritorio -> equipo.espacio | via: "← escritorio", "Volver al escritorio" or Escape | role: equipo | when: a window is open
equipo.clientes -> equipo.preview | via: "ver portal" | role: equipo | when: at least one client
equipo.invitar -> equipo.invitar | via: "invitar cliente" (submit) | role: equipo | when: always (result message, no navigation)
equipo.preview -> equipo.espacio | via: "volver al panel" | role: equipo | when: always
equipo.preview -> equipo.preview.<tab> | via: the six client sidebar labels | role: equipo | when: client found
equipo.preview -> cliente.inicio | via: redirect | role: cliente | when: a cliente opens /preview/<id>
equipo.* -> acceso.login | via: "Cerrar sesión" | role: equipo | when: always
equipo.preview -> acceso.login | via: "Cerrar sesión" | role: equipo | when: client found
```

Dead ends: from `equipo.preview` when the client is not found the only control is "volver al
panel". There is no link from any portal screen back to the public site.

## 4. Data touched

### 4a. Endpoints

`P` = `requireProfile` (401 without a session, 403 without a `profiles` row); `C` =
`requireClienteAccess` (`equipo`, or the `cliente` whose `clienteId` matches, else 403); `E` =
`requireEquipo` (else 403). `?clienteId=` is optional for a `cliente` (defaults to their own) and
required for `equipo` (400 `clienteId is required`).

| Method and path              | Guard                                                                  | Body or query                                                                                              | Called from the UI                                                       |
| ---------------------------- | ---------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| `GET /api/health`            | none                                                                   | —                                                                                                          | No                                                                       |
| `GET /api/me`                | P                                                                      | —                                                                                                          | `index.vue:39`, `[clienteId].vue:31`, `ClientWorkspace.vue:80`           |
| `GET /api/clientes`          | P + E                                                                  | —                                                                                                          | `AdminConsole.vue:83`                                                    |
| `POST /api/clientes`         | P + E                                                                  | `{ empresa, contacto, correo, iniciales (1–3), tipo, linea (int > 0), answers? }`                          | `AdminConsole.vue:341-346`                                               |
| `GET /api/clientes/:id`      | P + C                                                                  | —                                                                                                          | `[clienteId].vue:36-39`                                                  |
| `GET /api/tasks`             | P + C; a `cliente` never receives `internal_only` rows                 | `?clienteId=`                                                                                              | `ClientWorkspace.vue:111,122`                                            |
| `POST /api/tasks`            | P + E                                                                  | `{ clienteId, owner, title, detail?, points?, dueDate?, linea?, assignedTo?, priority?, internalOnly? }`   | `ClientWorkspace.vue:186-189` (sends only `clienteId`, `owner`, `title`) |
| `GET /api/tasks/mine`        | P + E                                                                  | —                                                                                                          | `AdminConsole.vue:89`                                                    |
| `PATCH /api/tasks/:id`       | P + C on the task's client; a `cliente` may only send `todo` or `done` | `{ status }`                                                                                               | `ClientWorkspace.vue:146-149` (sends `done`)                             |
| `GET /api/documents`         | P + C                                                                  | `?clienteId=`                                                                                              | `ClientWorkspace.vue:113,123`                                            |
| `POST /api/documents`        | P + C; without `bucketPath` also E                                     | `{ clienteId, direction, category, bucketPath?, fileName?, mimeType?, sizeBytes?, version?, documentId? }` | `ClientWorkspace.vue:213-220` (request), `238-249` (upload)              |
| `PATCH /api/documents/:id`   | P + E                                                                  | `{ status: 'approved' or 'changes_requested' }`                                                            | **No**                                                                   |
| `GET /api/approvals`         | P + C                                                                  | `?clienteId=`                                                                                              | `ClientWorkspace.vue:115,124`                                            |
| `POST /api/approvals`        | P + E                                                                  | `{ clienteId, title, detail?, taskId? }`                                                                   | `ClientWorkspace.vue:197-204`                                            |
| `PATCH /api/approvals/:id`   | P + C; 409 unless `pending`                                            | `{ status: 'approved' or 'changes_requested', comment? }` (comment required for changes)                   | `ClientWorkspace.vue:154,161-164`                                        |
| `GET /api/brief`             | P + C                                                                  | `?clienteId=`                                                                                              | `ClientWorkspace.vue:126`, `ClientBriefForm.vue:22-24`                   |
| `PUT /api/brief`             | P + C                                                                  | `{ clienteId, answers, submit? }`                                                                          | `ClientBriefForm.vue:61-64`                                              |
| `GET /api/billing/invoices`  | P + C                                                                  | `?clienteId=`                                                                                              | `ClientWorkspace.vue:118,125`                                            |
| `POST /api/billing/checkout` | P + E                                                                  | `{ clienteId, type: 'membership' or 'project', name, detail?, priceId?, amount?, currency }`               | **No**                                                                   |
| `POST /api/billing/webhook`  | none; Stripe signature only when `STRIPE_WEBHOOK_SECRET` is set        | Stripe event                                                                                               | No (Stripe calls it)                                                     |
| `GET /api/activity`          | P + E                                                                  | —                                                                                                          | `AdminConsole.vue:92`                                                    |

No UI calls an endpoint that does not exist.

### 4b. Entities (`server/database/schema.ts`)

- `auth.users` (Supabase): created by the invite; read through the session.
- `profiles` (`id`, `role`, `cliente_id`): read on every request; written by `POST /api/clientes`.
- `team_members` (`id`, `corto`, `rol`, `color`): read by `GET /api/me`; no endpoint writes it.
- `clientes` (`id`, `empresa`, `contacto`, `correo` unique, `iniciales`, `tipo`, `linea`,
  `stripe_customer_id`, `created_at`): list, detail, create.
- `tasks` (`cliente_id`, `owner`, `title`, `detail`, `due_date`, `assigned_to`, `status`,
  `priority`, `internal_only`, …): read, create (team), status change.
- `documents` (`cliente_id`, `direction`, `category`, `status`, `bucket_path`, `file_name`,
  `mime_type`, `size_bytes`, `version`, `visible_to_client`, `uploaded_by`): read, create.
- `approvals` (`cliente_id`, `title`, `detail`, `task_id`, `status`, `comment`): read, create
  (team), resolve.
- `client_briefs` (`cliente_id`, `status`, `source`, `answers` JSON, `submitted_at`): read,
  upsert.
- `invoices` (`cliente_id`, `stripe_invoice_id` unique, `folio`, `concept`, `subtotal` in cents,
  `currency`, `status`, `due_date`): read only from the UI; status changed by the webhook. No
  endpoint creates an invoice.
- `activity_log` (`cliente_id`, `event_type`, `payload` JSON, `actor_id`, `created_at`): written
  as a side effect of task done, approval resolved and file upload; read by the team feed.
- `client_plans`, `stripe_events`: written only by `POST /api/billing/checkout` and the webhook.
- `client_fiscal_profiles`, `client_billing_status`, `change_requests`: defined, with no endpoint
  and no UI.
- Supabase Storage bucket `client-files` (policies in `server/database/storage-setup.sql`).
- Browser `localStorage`: `orpheus-escritorio-oculto`, `orpheus:portal-draft:invite:<id>`,
  `orpheus:portal-draft:brief:<clienteId>`.

### 4c. External side effects (stub or avoid in tests)

| Effect                                                                                | Trigger                                                                                        | Where                                                                          | Notes                                                                                                                                                                                                                                                             |
| ------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Supabase Auth from the browser: sign in, verify token, set password, sign out         | "entrar"; opening `/portal/activar?token_hash=…`; "crear contraseña y entrar"; "Cerrar sesión" | `login.vue:19`, `activar.vue:27,34`, `index.vue:98`, `[clienteId].vue:45`      | The Nuxt server also validates the session against Supabase on every SSR request and API call, so signed-in flows need a real (local) Supabase stack; browser-side request stubbing alone is not enough.                                                          |
| **Supabase invitation email** and creation of an `auth.users` row                     | "invitar cliente" submit on `equipo.invitar`                                                   | `server/api/clientes/index.post.ts:71-79`, `server/lib/supabaseAdmin.ts:40-52` | Runs only when the server has `SUPABASE_URL` and `SUPABASE_SECRET_KEY`. Each run needs a fresh email (`clientes.correo` is unique) and leaves a `clientes` row, a `profiles` row and an auth user to clean up (`tests/clientes.test.ts:70-78` shows the cleanup). |
| **File upload to Supabase Storage**, bucket `client-files`, straight from the browser | Choosing or dropping a file on `cliente.documentos` / `equipo.preview.documentos`              | `ClientWorkspace.vue:231-254`                                                  | Needs the bucket and policies from `storage-setup.sql`. A failed upload shows nothing.                                                                                                                                                                            |
| **Stripe** customer, subscription or payment intent                                   | `POST /api/billing/checkout`                                                                   | `server/api/billing/checkout.post.ts:27-86`                                    | **No UI triggers it.** Without `STRIPE_SECRET_KEY` a built-in mock client is used (`server/lib/stripe.ts:47-114`). No Stripe Checkout session is created anywhere.                                                                                                |
| Stripe webhook (inbound)                                                              | Stripe                                                                                         | `server/api/billing/webhook.post.ts`                                           | Not a UI action.                                                                                                                                                                                                                                                  |

The public pages' webhooks (`/brief`, `/planes`) are outside this spec.

### 4d. What to seed, and what an empty account shows

Accounts (how the existing tests do it, `tests/clientes.test.ts:48-68,111-120`): create the auth
user with the Supabase admin API (`admin.auth.admin.createUser({ email, password, email_confirm:
true })`), then insert a `profiles` row with the same id. The test passwords are literals in
`tests/clientes.test.ts:54` and `:112`; the Supabase URL and keys come from the environment
(`SUPABASE_URL`, `SUPABASE_KEY`, `SUPABASE_SECRET_KEY`, `DATABASE_URL`).

- A `cliente` login needs: a `clientes` row (`empresa`, `contacto`, `correo`, `iniciales`,
  `tipo`, `linea`), an auth user, and `profiles { id, role: 'cliente', cliente_id }`.
- An `equipo` login needs: an auth user and `profiles { id, role: 'equipo', cliente_id: null }`.
  Optional `team_members { id, corto, rol, color }` changes the sidebar texts.
- The demo client (`server/database/seed-demo-client.sql`: id
  `00000000-0000-0000-0000-000000000001`, "Cliente Demo (Preview)", "Contacto Demo") is needed
  for the desk's "ver cliente demo" and the "Demo" chip.
- To test activation without an email, a test can mint the link itself with the Supabase admin
  API (`generateLink`, which returns a `hashed_token`) **(inferred from
  `node_modules/@supabase/auth-js`, not used in this repo)**.

| Section                | Brand-new client (no rows)                                                                                                                                                                | Rows that make it non-empty                                                                                                                                                     |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `cliente.inicio`       | KPIs `0`, `0`, `0%`. Desk windows: "0%" and "0 de 0 tareas completadas."; "Todo aprobado"; "Estás al día"; "Todo enviado"; "Pendiente"; "Al corriente"; "Sin pendientes"; "Nada todavía". | Any of the rows below.                                                                                                                                                          |
| `cliente.tareas`       | "Sin tareas por ahora." and "Nada de Orpheus por ahora."                                                                                                                                  | `tasks` with `cliente_id`, `owner` (`cliente` for the first card, `equipo` for the second), `title`, optional `detail`, `status`. Keep `internal_only = false`.                 |
| `cliente.documentos`   | "No hay documentos todavía."                                                                                                                                                              | `documents` with `cliente_id`, `direction`, `category`, `status`; `file_name` for an uploaded one, or `status = 'requested'` with no `file_name` for "(solicitado) {category}". |
| `cliente.aprobaciones` | "No hay aprobaciones pendientes."                                                                                                                                                         | `approvals` with `cliente_id`, `title`, optional `detail`, `status` (`pending` to get the buttons).                                                                             |
| `cliente.brief`        | "Estado: pendiente", empty fields                                                                                                                                                         | `client_briefs` with `cliente_id`, `status`, `answers` keyed by the field ids in `briefFields.ts`.                                                                              |
| `cliente.facturacion`  | "Sin facturas todavía."; "Facturas" heading alone; "Aún no se han registrado tus datos fiscales."                                                                                         | `invoices` with `cliente_id`, `stripe_invoice_id` (unique), `concept`, `subtotal` (cents), `status`, optional `folio`, `currency`. The fiscal card never changes.               |

| Section           | Team with zero clients                                                                                                                                                                                                            | Rows that make it non-empty                                                                                                                                                                                                                                                                                       |
| ----------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `equipo.espacio`  | KPIs `0`, `0`, `0`, `0%`, "de 0 proyectos". Desk windows: "0%" and "avance promedio de 0 proyectos"; "0 en espera"; "No tienes tareas abiertas"; "0 clientes activos"; "Nada con fecha esta semana"; "0 clientes"; "0 proyectos". | `clientes`; `tasks` with `assigned_to` = the team user's id and `status` not `done` (with `due_date` in the past for "Atrasadas", within 7 days for "Mi semana"); pending `approvals` and open `tasks` for "Esperando al cliente". `assigned_to` can only be set by seeding: the UI's task form does not send it. |
| `equipo.clientes` | "Sin clientes todavía." and "Sin actividad reciente todavía."                                                                                                                                                                     | `clientes`; `activity_log` with `cliente_id`, `event_type` (`task.completed`, `document.uploaded`, `approval.resolved`) and `payload` (`{ title }`, `{ fileName }`, `{ title, status }`), or produce them through the UI actions.                                                                                 |
| `equipo.invitar`  | The empty form (always available)                                                                                                                                                                                                 | —                                                                                                                                                                                                                                                                                                                 |

## 5. Observations

Probable bugs (all **inferred** from the code; confirm in a browser):

1. **`?tab=` deep link leaves the URL out of sync.** On mount the watcher first sees the default
   section and replaces the URL with `?tab=inicio` (or `espacio`); the requested tab is then
   applied, but the second watcher run compares against the not-yet-updated route and skips the
   URL update. Result: the requested section shows while the URL says the default one, so a
   second reload loses the section. `app/pages/portal/index.vue:69-84`.
2. **Team desk shows stale windows and its SVG objects stop responding after the data loads.**
   `DeskScene` passes `props.objects` once to `useEscritorio` and binds the object click and
   key handlers once on mount (`DeskScene.vue:212-220`, `useEscritorio.ts:98-102,426-448`).
   `AdminConsole` mounts the desk before its three requests answer and never remounts it
   (`AdminConsole.vue:95-100,412-417`). When the data arrives and changes anything the scene
   draws (one client row is enough, so the seeded demo client triggers it), the SVG is
   re-injected by `v-html` (`DeskScene.vue:255`), which drops the handlers on the objects, and
   the windows keep the zero-data text until the user leaves "Mi espacio" and comes back. The
   shortcuts and dock keep working. The client desk is not affected because "Cargando…"
   remounts it. For navigation tests use the shortcuts (`[data-atajo]`); keep one test that
   clicks an SVG object on first load to pin this down.
3. **Invite draft key is never per user.** The key uses `user.value?.id`, but
   `useSupabaseUser()` holds JWT claims (`sub`, no `id`), so it is always
   `orpheus:portal-draft:invite:anon`. `AdminConsole.vue:309-311`.
4. **"Guardar progreso" after "Enviar brief" sets the brief back to pending.** `PUT /api/brief`
   derives the status from `submit` alone. `server/api/brief/index.put.ts:21-22`,
   `ClientBriefForm.vue:117-124`.
5. **"Próximo pago" is the newest invoice even when it is paid.** `ClientWorkspace.vue:799-807`
   uses `invoices[0]`; the desk uses the first unpaid one (`ClientWorkspace.vue:305`).
6. **A requested document is never fulfilled.** Uploads never send `documentId`, so the
   "(solicitado) …" row stays and a second row is added. `ClientWorkspace.vue:238-249` versus
   `server/api/documents/index.post.ts:43-76`.
7. **Unescaped data rendered as HTML.** Task titles, approval titles and invoice concepts go into
   the desk window HTML unescaped (`ClientWorkspace.vue:345,357,380,388`;
   `AdminConsole.vue:222`), and the team's activity feed renders company names, task titles and
   uploaded file names with `v-html` (`ActivityFeed.vue:17`, `AdminConsole.vue:114-134`).
8. **Failed invite is reported as "not configured" and cannot be retried.** The UI ignores
   `inviteError` and shows `createdNoInvite` (`AdminConsole.vue:347-351`); the client row
   already exists, so sending the form again answers 409
   (`server/api/clientes/index.post.ts:49-54,74-79`). No control re-sends an invitation, and the
   message's "invita manualmente" has no counterpart in the UI.
9. **A session without a profile gets a blank `/portal`** with no sidebar and so no logout
   control. `index.vue:39-40,105`.
10. **No error feedback in the client workspace.** Loads and actions fail silently.
    `ClientWorkspace.vue:106-137,145-167,183-254`.

Controls with `href="#"`, no handler, or inert:

11. Sidebar items and the logout control are `<a href="#">` with a click handler
    (`WorkspaceShell.vue:93-99,120-123`). They work, but they are links to `#`.
12. The sidebar logo's alt text says "…, inicio" but it is not a link
    (`WorkspaceShell.vue:81-87`).
13. Format chips "PDF AI PNG JPG DOCX XLSX MP4" are plain text; no type is enforced, and the
    input takes one file although the copy says "tus archivos" (`ClientWorkspace.vue:573-583`).
14. Team desk objects "Mis tareas" and "Mi semana" open a window with no action
    (`AdminConsole.vue:225,239`).
15. In the desk window, the ← → ⟳ glyphs and the address `orpheus.studio/portal/<object id>` are
    decoration; those paths are not routes (`useEscritorio.ts:217-224`).
16. "Datos de facturación" is a fixed sentence; nothing reads `client_fiscal_profiles`
    (`ClientWorkspace.vue:866-871`). The description promises "Tu plan … lo que incluye", but no
    plan is shown.
17. Sidebar badge support exists and is never used (`WorkspaceShell.vue:107-111`,
    `workspaceNav.ts:17-30`).
18. The mobile drawer has no close button and ignores Escape (`WorkspaceShell.vue:72-76`).

Server features with no UI, and gaps:

19. `PATCH /api/documents/:id` (team approves a file or asks for changes), `POST
/api/billing/checkout`, and the tables `client_fiscal_profiles`, `client_billing_status`,
    `change_requests`, `client_plans` have no screen. No invoice can be created or paid from the
    app. No screen creates a team account or edits or deletes a client.
20. The team's task form sends only `owner` and `title`, so tasks never get `assignedTo`,
    `dueDate` or `detail` from the UI; "Mis tareas abiertas", "Atrasadas" and "Mi semana" can
    only be non-zero through seeded data (`ClientWorkspace.vue:186-189`).
21. No password recovery (1b). A signed-in user is not redirected away from `/portal/login`.
    `/portal/activar` works as an unannounced "change my password" form for any session, and
    shows raw English Supabase errors (`activar.vue:28,37`).

Role checks present on only one side:

22. UI only: "marcar hecho" is offered just for client-owned tasks, but the server lets a
    `cliente` set `todo` or `done` on any task of their client, team-owned ones included
    (`ClientWorkspace.vue:477-484` versus `server/api/tasks/[id].patch.ts:26-30`).
23. UI only: the team-only role check of `/preview/<id>` is in the page
    (`[clienteId].vue:31-34`); the data it loads is protected by the server.
24. Server allows, UI exposes: on preview the team can approve or request changes for the client
    and mark the client's tasks done; the feed then says the client did it
    (`AdminConsole.vue:114-134`).
25. Not enforced anywhere: `documents.visible_to_client` is ignored by `GET /api/documents`
    (`server/api/documents/index.get.ts:20`); a `cliente` may post any `direction`. PR #1 fixes
    the first.
26. `POST /api/billing/webhook` accepts unsigned events when `STRIPE_WEBHOOK_SECRET` is unset
    (`server/lib/stripe.ts:121-131`).
27. The preview page's logout does not clear drafts (`[clienteId].vue:44-47`).

Placeholder or inconsistent copy:

28. Raw enum values shown to users: task status in "Le toca a Orpheus"
    (`ClientWorkspace.vue:511-513`), document status (`:635`), invoice status (`:855-857`).
29. Hard-coded strings outside `locales/es.json`: "Estado: pendiente/enviado", "Guardar
    progreso", "Enviar brief", "Progreso guardado.", "Brief enviado."
    (`ClientBriefForm.vue:66,77,123,131`); " · puedes elegir varias" (`PillGroup.vue:34`);
    "Error desconocido" (`AdminConsole.vue:371`); the Nuxt error page is in English
    (`app/error.vue`).
30. "Hola, equipo." and "Escritorio de equipo" are fixed, although `/api/me` returns the
    member's short name (`AdminConsole.vue:179`, `server/api/me.get.ts:8-11`).
31. The client's sidebar card shows the user's email as the workspace name, not the company
    (`index.vue:108-110`).
32. "Tareas pendientes", "Mis pendientes / Lo que te toca" and "Esperando al cliente" count
    team-owned tasks too (`ClientWorkspace.vue:302`, `server/api/clientes/index.get.ts:27-34`).
33. The asterisks on "Nombre completo", "Empresa" (brief) and on the six invite fields are not
    enforced in the browser (`BaseInput.vue:28-46`).
34. `inicio` and `brief` have no `h1`, unlike every other section.
35. Stale comment: `nuxt.config.ts:31-32` mentions `app/router.options.ts`, which does not
    exist. `app/composables/useApi.ts` and `app/types/api.ts` are not used by any portal code.

## 6. After PR #1 (`origin/portal-cliente-rediseno`, commit `e6a5355`)

Changed files: `ClientWorkspace.vue` (rewritten, 2,102 lines), `workspaceNav.ts`, `locales/es.json`,
`AdminConsole.vue` (escapes the activity feed), `server/api/tasks/index.get.ts`,
`server/api/tasks/[id].patch.ts`, `server/api/documents/index.get.ts`,
`server/api/documents/index.post.ts`, `server/utils/activity.ts`, new
`server/api/activity/cliente.get.ts`, new `tests/activity-visibility.test.ts`. The pages, the
shell, the desk engine, the access screens and the team sections are untouched. The branch
starts from an older `main`: its own copy of `app/pages/portal/index.vue` has no `?tab=` bridge,
but the PR does not touch that file, so the merged result keeps `main`'s.

New client sidebar (`CLIENT_TABS`), five items:

| id            | Label                                                      | Icon    | Proving heading                                                                        |
| ------------- | ---------------------------------------------------------- | ------- | -------------------------------------------------------------------------------------- |
| `inicio`      | "Inicio"                                                   | `ojo`   | `h1` `workspace.client.inicio.title` → "Tu proyecto" (new: `inicio` now has a heading) |
| `entregables` | `workspace.nav.entregables` → "Entregables"                | `doc`   | `h1` "Entregables"                                                                     |
| `solicitudes` | `workspace.nav.solicitudes` → "Solicitudes y aprobaciones" | `sello` | `h1` "Solicitudes y aprobaciones"                                                      |
| `brief`       | "Brief"                                                    | `form`  | unchanged (no `h1`)                                                                    |
| `facturacion` | "Membresía y facturación"                                  | `libro` | unchanged                                                                              |

Removed or redirected:

- `tareas`, `documentos` and `aprobaciones` are no longer sidebar items. Inside the component
  `loadTab` maps all three to `solicitudes` (`TAB_ALIAS`), which covers the desk and other
  internal callers.
- `app/pages/portal/index.vue` is unchanged, and it only accepts `?tab=` ids present in
  `CLIENT_TABS`. So `/portal?tab=tareas`, `?tab=documentos` and `?tab=aprobaciones` will be
  ignored and land on `inicio` **(inferred from the unchanged file)**.
- The "Le toca a Orpheus" list is gone: for a `cliente`, `GET /api/tasks` now returns team tasks
  with an empty title and only `done` or `in_progress` as status.
- Desk targets change: "Mi proyecto", "Aprobaciones", "Mis pendientes" and "Documentos" lead to
  `solicitudes`; "Documentos recientes" leads to `entregables`; "Brief" and the two billing
  objects are unchanged.

New or changed content, at heading level:

- `cliente.inicio`: `h1` "Tu proyecto" with a summary line ("Tu proyecto va en {pct}%. Hay {n}
  cosas que necesitamos de ti." or "… No tienes pendientes: nosotros seguimos trabajando."); a
  status card ("Estado del proyecto", "{pct}% de avance", "Lo siguiente de tu lado",
  "Entregables … {n} compartidos contigo"); `h2` "Lo que necesitamos de ti" with a chip "{n} por
  hacer" or "al día", per-request buttons "marcar como hecho" or a jump button ("subir
  archivos", "responder", "revisar"), and the button "ver todas las solicitudes"; `h2`
  "Entregables" with "ver todos ({n})" and per-item "abrir" or "revisar y aprobar"; `h2`
  "Actividad reciente" (client-visible events from the new `GET /api/activity/cliente`); then
  the desk. The three KPI tiles are gone.
- `cliente.entregables` (new): files with `direction = 'team_upload'`, grouped by category
  (`h2` per category), filter buttons with `aria-pressed` in a group labelled "Filtrar
  entregables por estado" ("Todos", "En preparación", "En revisión", "Pendiente de aprobación",
  "Aprobado", "Entregado"), per-item "abrir" (creates a 5-minute signed Storage URL and opens it
  in a new tab: **external**) or "revisar y aprobar". Empty: "Aquí aparecerán tus entregables
  en cuanto los compartamos contigo.". Team only: card "Compartir un entregable (equipo)" with a
  category field (`#cat-entregable`) and a file button "subir entregable" (**Storage upload**,
  `direction: 'team_upload'`).
- `cliente.solicitudes` (new, replaces three sections): `h1` "Solicitudes y aprobaciones";
  card `h2` "Lo que necesitamos de ti" with filter buttons in a group labelled "Filtrar
  solicitudes" ("Por hacer", "Vencidas", "Completadas", "Todas", each with a count); card
  `#sol-aprobaciones` `h2` "Aprobaciones" with "aprobar", the comment field (now with an
  `aria-label` "Comentario para cambios") and "pedir cambios", plus `h3` "Decisiones tomadas";
  card `#sol-archivos` `h2` "Archivos" with the same drop zone (`#archivos`, `#cat-upload`) and
  `h3` "Lo que te pedimos y nos compartiste"; team-only forms moved here ("+ aprobación",
  "solicitar", and a card "Nueva solicitud o tarea (equipo)" with "+ tarea"). Document statuses
  are now translated ("por enviar", "recibido", "revisado", "falta algo").
- Server: `GET /api/documents` hides `visible_to_client = false` rows from clients; activity
  rows carry `visibleToClient`.
- Still absent after PR #1: invoice PDF or XML chips, a pay control, password recovery.
