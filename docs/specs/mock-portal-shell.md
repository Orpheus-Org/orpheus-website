# Mock portal · access, session, navigation shell and desk scene

> Source: `portal.html` of the mock (`mocks/pagina-web-actualizada-3`, 23 Dec 2026), lines 784–892
> (page shell, `MODULOS`, `PLANTILLAS`, `EQUIPO`, `NIVELES`, `INSIGNIAS`), 892–1060 (seed data,
> skimmed), 1061–1192 (state, calculations, access lifecycle), 1253–1440 (router, access screen,
> client shell), 1441–1832 (desk scene), 3117–3165 (`renderAdmin`), 3547–3764 (`PANELES`,
> `PANEL_ACC`, init), plus the CSS rules that change behaviour (`portal.html:43-50`, `107-113`,
> `149-154`, `524-636`). Read for context only, owned by other specs: `portal.html:1193-1252`
> (reactivation), `2149-2177` (`deskVentas`), `3519-3545` (`deskProd`), `index.html:770,780,1564`
> and `planes.html:214,399,404` (links into the portal).

## 1. Overview

`portal.html` is a single-page app in plain JavaScript. One file renders three things into
`<div id="app">`: the access screen, the client workspace (one company per client) and the team
panel. This spec covers the frame around them: how a visitor gets in, how the session decides what
is rendered, the hash router, the two sidebars, the preview a team member gets of a client's
portal, and the illustrated "desk" home scene that both clients and team members get as a visual
menu.

There is no server. The whole state, session included, is one JSON object in `localStorage`.
The contents of client modules and team panels are specified elsewhere; here they appear only as
destinations (`cliente.<module id>`, `equipo.<tab id>`, `ventas.<tab id>`, `produccion.<tab id>`).

Team roles, by function, with the mock's own id (the key in `EQUIPO`, `portal.html:854-859`):
`direccion` (`ana`, "Ana Sofía Urrutia", "Fundadora · diseño y estrategia"), `desarrollo` (`socio`,
"Daniel Colin", "Cofundador · programación, desarrollo y estrategia"), `produccion` (`prod`,
"Renzu Media", "Edición y contenido"), `ventas` (`ventas`, "Equipo de ventas",
"Ventas · prospectos, citas y cierres").

Copy below is quoted as it is in the DOM. CSS upper-cases several of these strings on screen
(`.label`, the sidebar items and group titles, the access `h1`, the `h3` inside desk windows), so
match text case-insensitively or by role and name.

## 2. Screens

### `acceso.demo` · Barra de prototipo (demo scaffolding, not part of the real app)

- **Role(s):** everyone. It is a sticky bar above `#app`, present on every screen of `portal.html`.
- **Reached from:** always visible.
- **Identifying content:** region with `aria-label="Controles del prototipo"`; "Prototipo";
  "Datos de ejemplo. Simula quién entra:"; group captions "Cliente:" and "Equipo:".
- **Sections:** profile switcher (`#demo-sel`), then three controls on the right.
- **Controls:**

  | Control (exact label or aria-label)                                                                                          | Element                | What it does                                                                                                                                                                                                                                                                       | Leads to                                                                    |
  | ---------------------------------------------------------------------------------------------------------------------------- | ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
  | "`<first name of contacto>` · `<empresa>`", one per client record. Seed: "Laura · Café Norte", "Jorge · Distribuidora Andén" | button, `aria-pressed` | `S.sesion = {rol:"cliente", cliente:<id>}`, saves, goes to `#inicio`. No password and no access check here; the router still applies the access check                                                                                                                              | `cliente.inicio`                                                            |
  | "Ana Sofía", "Daniel", "Renzu Media", "Ventas" (`EQUIPO[*].corto`)                                                           | button, `aria-pressed` | `S.sesion = {rol:"equipo", persona:<id>}` (any preview is dropped), saves, goes to `#admin`                                                                                                                                                                                        | `equipo.espacio`, or the tab already held in `tabAdmin` if that role has it |
  | "sin sesión"                                                                                                                 | button, `aria-pressed` | `S.sesion = null`, saves, goes to `#acceso`                                                                                                                                                                                                                                        | `acceso.login`                                                              |
  | "simular atraso" (`title="Prototipo: pone un pago de Café Norte con 40 días de atraso"`)                                     | button `#demo-atraso`  | On client `cafe`: takes the first invoice "por pagar" (or the last invoice), sets `estado:"por pagar"` and `vence` to today minus 40 days, sets `cobranza = {}`, deletes `cancelacion` and `suspension`, saves, re-renders. Toast "Café Norte tiene un pago con 40 días de atraso" | stays on the current screen                                                 |
  | "reiniciar"                                                                                                                  | button `#demo-reset`   | Replaces the state with fresh seed data, saves, goes to `#acceso`. Toast "Prototipo reiniciado"                                                                                                                                                                                    | `acceso.login`                                                              |
  | "← sitio público"                                                                                                            | link, `href="./"`      | Leaves the portal                                                                                                                                                                                                                                                                  | `public.home`                                                               |

- **States and rules:** `aria-pressed="true"` marks the current profile (`c:<client id>`,
  `e:<persona>` or `x` for no session); during a preview the team member's button stays pressed.
  Clients created later (team invitation or purchase in `planes.html`) get a button too. "reiniciar"
  does not clear `orpheus-escritorio-oculto` or `orpheus-contrataciones`, nor the in-memory
  variables (`tabAdmin`, filters).
- **Source:** markup `portal.html:785-789`; `PERFILES`, `perfilActual`, `pintarDemo` and the two
  button handlers `portal.html:1277-1295`; CSS `portal.html:43-50`.

### `acceso.login` · Acceso clientes

- **Role(s):** `publico`. Also rendered for a signed-in user who opens `#acceso` (the session is
  not cleared by visiting the hash).
- **Reached from:** `public.home` via "acceso clientes" (top bar), "Acceso clientes" (menu,
  "Accesos rápidos") and "acceso clientes" (footer), all `href="portal.html"`; `planes.catalogo` via
  "acceso clientes" (top bar and footer); `acceso.activar` via "ya tengo cuenta"; `cliente.shell` and
  `equipo.shell` via "Cerrar sesión"; `acceso.demo` via "sin sesión" and "reiniciar"; any hash
  without a session (redirect).
- **Identifying content:** `document.title` "Acceso clientes · Orpheus Portal"; `h1`
  "Tu proyecto,`<br>`en una sola línea."; label "Acceso clientes"; `h2` "Entra a tu espacio";
  button "entrar".
- **Sections:**
  - Art panel (left): Orpheus logo (`img`, `alt="Orpheus Studio"`), the `h1`, and "Tu espacio
    privado para ver en qué estación va tu proyecto, qué sigue y qué necesitamos de ti."
  - Form panel (right): label, `h2`, form `#f-log`, and the demo note "En el prototipo la
    contraseña no se valida. Clientes: laura@cafenorte.mx o jorge@anden.mx. Equipo:
    ana@orpheus.studio, dev@orpheus.studio, produccion@orpheus.studio o ventas@orpheus.studio."
- **Controls:**

  | Control (exact label or aria-label) | Element                                                                              | What it does                                        | Leads to                                        |
  | ----------------------------------- | ------------------------------------------------------------------------------------ | --------------------------------------------------- | ----------------------------------------------- |
  | "Correo"                            | `input#mail`, `type="email"`, `placeholder="tu@empresa.com"`, `autocomplete="email"` | Receives focus 30 ms after render                   | —                                               |
  | "Contraseña"                        | `input#pw`, `type="password"`, `autocomplete="current-password"`                     | Never read: any value, including empty, is accepted | —                                               |
  | "entrar"                            | submit button of `#f-log` (`novalidate`)                                             | See the rules below                                 | `equipo.espacio`, `cliente.inicio`, or an error |
  | "recibí una invitación"             | link, `href="#activar"`                                                              | Switches to activation mode                         | `acceso.activar`                                |

- **States and rules:** on submit the email is trimmed and lower-cased, then, in this order:
  1. It must match `/^[^\s@]+@[^\s@]+\.[^\s@]+$/`, otherwise "Escribe un correo válido."
  2. If it equals a team address (`EQUIPO[*].correo`: ana@orpheus.studio → `direccion`,
     dev@orpheus.studio → `desarrollo`, produccion@orpheus.studio → `produccion`,
     ventas@orpheus.studio → `ventas`): `S.sesion = {rol:"equipo", persona:<id>}`, go to `#admin`.
  3. Otherwise it is looked up in `S.clientes[*].correo`. No match: "No encontramos una cuenta con
     ese correo. Revisa que sea el correo donde recibiste tu invitación."
  4. Match, but the client's access has expired: see `acceso.login.deshabilitado`.
  5. Match with access in force: `S.sesion = {rol:"cliente", cliente:<id>}`, go to `#inicio`.

  Errors are written into `p#err` (`role="alert"`) and the form stays. So the email alone decides
  between client workspace and team panel. There is no "forgot password" control, no sign-up and
  no profile picker on this screen (the only profile picker is `acceso.demo`).

- **Source:** `renderAcceso`, `portal.html:1305-1356` (login branch 1326-1334, submit 1345-1352);
  `mapaArte` `portal.html:1298-1304`.

### `acceso.login.deshabilitado` · Acceso deshabilitado (sub-state of the login form)

- **Role(s):** `cliente` whose service was cancelled more than one month ago.
- **Reached from:** `acceso.login` via "entrar", when `accesoVigente(c)` is false
  (`c.cancelacion` exists and today is after `c.cancelacion.accesoHasta`).
- **Identifying content:** inside `p#err`: "Tu acceso se deshabilitó el `<fecha>`, un mes después
  de la cancelación del servicio. Para retomarlo, escribe a tu ejecutivo de ventas
  (ventas@orpheus.studio) o empieza de nuevo en planes. Recuperar la cuenta requiere validar tu
  identidad y la reactivación no es automática." `<fecha>` is `accesoHasta` as "d mmm aaaa" in
  es-MX (for example "27 ene 2027").
- **Sections:** the login form, unchanged, with the message above.
- **Controls:**

  | Control (exact label or aria-label) | Element                    | What it does                            | Leads to          |
  | ----------------------------------- | -------------------------- | --------------------------------------- | ----------------- |
  | "planes"                            | link, `href="planes.html"` | Opens the plans catalog in the same tab | `planes.catalogo` |

- **States and rules:** no session is created. The team address in the message is
  `EQUIPO.ventas.correo`.
- **Source:** `portal.html:1351`; `accesoVigente` `portal.html:1139`.

### `acceso.activar` · Invitación (crear contraseña)

- **Role(s):** `publico` (an invited client). Also rendered for a signed-in user who opens
  `#activar`.
- **Reached from:** `acceso.login` via "recibí una invitación"; `planes.checkout.listo` (step 3 of
  the contracting dialog) via "abrir mi invitación" (`href="portal.html#activar"`,
  `planes.html:399`).
- **Identifying content:** label "Invitación"; `h2` "Hola, `<first name>`. Orpheus Studio te invitó
  al espacio de `<empresa>`." (with no pending invitation: "Hola, Laura. Orpheus Studio te invitó al
  espacio de Café Norte."); "Crea tu contraseña para entrar. La invitación llegó a `<correo>`.";
  button "crear contraseña y entrar". `document.title` is the same as login.
- **Sections:** the same art panel as `acceso.login`; form `#f-act`.
- **Controls:**

  | Control (exact label or aria-label) | Element                                                                                            | What it does                                                                                                                                                                                     | Leads to         |
  | ----------------------------------- | -------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------- |
  | "Contraseña"                        | `input#pw1`, `type="password"`, `placeholder="Mínimo 8 caracteres"`, `autocomplete="new-password"` | Receives focus 30 ms after render                                                                                                                                                                | —                |
  | "Confirma tu contraseña"            | `input#pw2`, `type="password"`, `autocomplete="new-password"`                                      | —                                                                                                                                                                                                | —                |
  | "crear contraseña y entrar"         | submit button of `#f-act` (`novalidate`)                                                           | Validates; then `S.sesion = {rol:"cliente", cliente:<invited id>}`, removes that id from `S.invitaciones`, saves, goes to `#inicio`. Toast "Te damos la bienvenida a tu espacio, `<first name>`" | `cliente.inicio` |
  | "ya tengo cuenta"                   | link, `href="#acceso"`                                                                             | Back to login mode                                                                                                                                                                               | `acceso.login`   |

- **States and rules:**
  - Which invitation: the last id in `S.invitaciones`. If the list is empty, or that id has no
    client record, the screen falls back to client `cafe` (demo behaviour). There is no token in
    the URL.
  - Validation, in order: password shorter than 8 characters → "La contraseña necesita al menos 8
    caracteres."; the two values differ → "Las contraseñas no coinciden.". The password is not
    stored anywhere.
  - Activation does not check the access lifecycle itself; the router does on the next render.
  - `S.invitaciones` is only filled by purchases made in `planes.html` (`ingresarContrataciones`,
    `portal.html:3749`). The team's "Invitar cliente" form does not add to it (see section 5).
- **Source:** `renderAcceso`, `portal.html:1305-1356` (activation branch 1316-1325, submit
  1339-1343).

### `cliente.shell` · Workspace del cliente

- **Role(s):** `cliente`. Team roles see the same frame in preview (`cliente.shell.preview`).
- **Reached from:** `acceso.login` via "entrar"; `acceso.activar` via "crear contraseña y entrar";
  `acceso.demo` via a client button; any client hash while a client session exists.
- **Identifying content:** `aside#riel` with `aria-label="Navegación del portal"`; label
  "Tu espacio" followed by the company name and the project name (seed: "Café Norte" /
  "Estrategia digital y contenido", "Distribuidora Andén" / "Chatbot de WhatsApp conectado al ERP");
  `document.title` "`<module name>` · `<empresa>` · Orpheus Portal" (for example
  "Inicio · Café Norte · Orpheus Portal").
- **Sections:**
  - Sidebar head: close button (mobile only) and the Orpheus logo (`img`, `alt="Orpheus Studio"`).
  - "Tu espacio": `c.empresa` and `c.proyecto`.
  - Navigation: four numbered items, then one or two collapsible groups (table below).
  - Sidebar foot: avatar with `c.iniciales`, `c.contacto` (bold), `c.empresa` (small), logout icon.
    No level, points or badge is shown here.
  - Main area (`main#main`), in this order: the preview banner (preview only), the account notice
    (`avisoCliente`, see rules), then the module view. Each module view starts with a header that
    holds the mobile "menú" button, an `h1` and a subtitle.

  Sidebar items, in order:

  | No.                                         | Label                                   | Module id = hash | Kind                | Visible when                                                         | Badge                                                                                  |
  | ------------------------------------------- | --------------------------------------- | ---------------- | ------------------- | -------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
  | 01                                          | "Inicio"                                | `inicio`         | item                | always                                                               | —                                                                                      |
  | 02                                          | "Progreso del proyecto"                 | `progreso`       | item                | always                                                               | —                                                                                      |
  | 03                                          | "Entregables"                           | `entregables`    | item                | always                                                               | —                                                                                      |
  | 04                                          | "Solicitudes y aprobaciones"            | `solicitudes`    | item                | always                                                               | red pill with the number of open actions, `aria-label="<n> pendientes"`; absent when 0 |
  | 05                                          | "Tu proyecto a detalle"                 | —                | group (`<details>`) | only when the client has at least one non-base module in `c.modulos` | —                                                                                      |
  | ·                                           | "Campañas" (line bullet 2)              | `campanas`       | sub-link            | `c.modulos` includes `campanas`                                      | —                                                                                      |
  | ·                                           | "Flujos" (line bullet 4)                | `flujos`         | sub-link            | `c.modulos` includes `flujos`                                        | —                                                                                      |
  | ·                                           | "Pruebas" (line bullet 3)               | `pruebas`        | sub-link            | `c.modulos` includes `pruebas`                                       | —                                                                                      |
  | ·                                           | "Documentación técnica" (line bullet 5) | `documentacion`  | sub-link            | `c.modulos` includes `documentacion`                                 | —                                                                                      |
  | 06, or 05 when the previous group is absent | "Resultados y cuenta"                   | —                | group (`<details>`) | always                                                               | —                                                                                      |
  | ·                                           | "Reportes"                              | `reportes`       | sub-link            | always                                                               | —                                                                                      |
  | ·                                           | "Soporte"                               | `soporte`        | sub-link            | always                                                               | —                                                                                      |
  | ·                                           | "Membresía y facturación"               | `membresia`      | sub-link            | always                                                               | —                                                                                      |

- **Controls:**

  | Control (exact label or aria-label)                                            | Element                                                                                                                                                                     | What it does                                                                        | Leads to                                                                           |
  | ------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
  | "Inicio", "Progreso del proyecto", "Entregables", "Solicitudes y aprobaciones" | `a.item`, `href="#<id>"`; the current one has `aria-current="page"`                                                                                                         | Changes the hash; closes the mobile drawer                                          | `cliente.inicio`, `cliente.progreso`, `cliente.entregables`, `cliente.solicitudes` |
  | "Tu proyecto a detalle"                                                        | `<summary>` of a `<details>`                                                                                                                                                | Opens or closes the group. Open on render only when the current module is inside it | —                                                                                  |
  | "Campañas", "Flujos", "Pruebas", "Documentación técnica"                       | `.sub a`, `href="#<id>"`; each is preceded by a line bullet whose text is the line number (`title="Línea 2 · Contenido"` etc.), so the link text is for example "2Campañas" | Changes the hash; closes the mobile drawer                                          | `cliente.campanas`, `cliente.flujos`, `cliente.pruebas`, `cliente.documentacion`   |
  | "Resultados y cuenta"                                                          | `<summary>` of a `<details>`                                                                                                                                                | Opens or closes the group. Open on render only when the current module is inside it | —                                                                                  |
  | "Reportes", "Soporte", "Membresía y facturación"                               | `.sub a`, `href="#<id>"`                                                                                                                                                    | Changes the hash; closes the mobile drawer                                          | `cliente.reportes`, `cliente.soporte`, `cliente.membresia`                         |
  | "Cerrar sesión" (`aria-label` and `title`; icon only)                          | `a#salir`, `href="#acceso"`                                                                                                                                                 | Client session: `S.sesion = null`, saves, goes to `#acceso`                         | `acceso.login`                                                                     |
  | "Abrir menú" (visible text "menú")                                             | `button.menu-movil` in the header of every module; displayed only at 900 px wide or less                                                                                    | Toggles class `abierto` on the sidebar (off-canvas drawer)                          | —                                                                                  |
  | "Cerrar menú"                                                                  | `button.rl-cerrar` in the sidebar head; displayed only at 900 px or less                                                                                                    | Closes the drawer and returns focus to "Abrir menú"                                 | —                                                                                  |
  | "ver pagos"                                                                    | link in the account notice, `href="#membresia"`                                                                                                                             | —                                                                                   | `cliente.membresia`                                                                |
  | "abrir Client Offboarding"                                                     | link in the account notice, `href="docs/gestion-orpheus-sitio.html?doc=offboarding"`, `target="_blank"`                                                                     | Opens the closing document in a new tab                                             | `docs.offboarding`                                                                 |

- **States and rules:**
  - **Which modules a client has.** `modsDe(c)` = every entry of `MODULOS` with `base:true`, plus
    the non-base ones whose id is in `c.modulos` (`portal.html:1088`). Base, always on: `inicio`,
    `progreso`, `entregables`, `solicitudes` (group `principal`), `reportes`, `soporte`,
    `membresia` (group `mas`). Optional: `campanas` (line 2), `flujos` (line 4), `pruebas`
    (line 3), `documentacion` (line 5). The client type only seeds `c.modulos` when the workspace
    is created, from `PLANTILLAS[tipo].modulos`: `marketing` ("Marketing y contenido") →
    `["campanas"]`; `automatizacion` ("Automatización e IA") → `["flujos","pruebas","documentacion"]`;
    `marca` ("Identidad de marca") → `[]`. After that, visibility depends only on `c.modulos`,
    which the team edits with the checkboxes in `equipo.modulos` (any optional module, any client
    type). Seed: Café Norte has `["campanas"]`, Distribuidora Andén has
    `["flujos","pruebas","documentacion"]`.
  - **Badge on "Solicitudes y aprobaciones".** Count of `accionesCliente(c)` entries not done:
    client tasks not marked done, plus approvals with no linked task that are still `pendiente`,
    plus forms not `completo` (the `brief` form is skipped when a client task with
    `ir:"formularios"` exists) (`portal.html:1360`, `2399-2410`). Computed from the seed, not read
    in a browser: 3 for Café Norte and 3 for Distribuidora Andén.
  - **Account notice** (`div.aviso-tyc`, `role="status"`, above every module):
    - Cancelled, access still in force: "Tu servicio terminó el `<fecha>` (`<motivo>`). Tu acceso
      al portal sigue activo hasta el `<fecha>`." then either "Ya está tu entrega de cierre: abrir
      Client Offboarding." or "Estamos preparando tu entrega de cierre (Client Offboarding) con lo
      necesario para continuar por tu cuenta.", then "Para retomar el servicio, escribe a tu
      ejecutivo de ventas."
    - Suspended (`c.suspension` set, not cancelled): "Actividades suspendidas desde el `<fecha>`
      por pago vencido: `<concepto>` (`<folio>`), vencido desde el `<vence>`. Pausamos trabajos,
      desarrollos y entregas hasta que se regularice el pago. Si sigue pendiente, el `<fecha>` se
      cancela el servicio por falta de pago. La suspensión no elimina el saldo pendiente. ver pagos"
    - Overdue invoice, not yet suspended: "Tienes un pago vencido: `<concepto>` (`<folio>`),
      venció el `<vence>`. ver pagos"
    - Otherwise nothing.
  - **Access cut-off.** On every render of a client session the router checks, in order: the
    client record still exists (if not: sign out, `#acceso`); the hash is not `admin` (if it is:
    `#inicio`); `accesoVigente(c)` (if false: `S.sesion = null`, `#acceso`, with no message).
  - **Mobile drawer.** At 900 px or less the sidebar is fixed off-canvas and opens with
    "Abrir menú". It closes on "Cerrar menú" or on a click on any item or sub-link. There is no
    backdrop click handler and no Escape handler.
  - The page scrolls to the top on every module render. Toasts appear in `div#toast`
    (`role="status"`, `aria-live="polite"`) for 2.6 s.
- **Source:** `riel` `portal.html:1359-1374`; `renderWs` `portal.html:1375-1388`; `cabeza`
  `portal.html:1389`; `MODULOS`, `PLANTILLAS` `portal.html:834-851`; `modsDe` `portal.html:1088`;
  `avisoCliente` `portal.html:1145-1158`; router `portal.html:1258-1275`; drawer CSS
  `portal.html:107-113`, `149-154`.

### `cliente.shell.preview` · Vista previa del portal de un cliente

- **Role(s):** `direccion`, `desarrollo`, `produccion`. `ventas` has no control that starts a
  preview.
- **Reached from:** `equipo.clientes` via "ver portal"; `equipo.modulos` via
  "ver como `<first name>`" (for example "ver como Laura"); `equipo.tablero` via the company name
  button with `aria-label="Ver portal de <empresa>"`; `equipo.carpeta` via "ver su portal";
  `produccion.material` via "ver su portal". All call `verPortal(id)`: `S.sesion.preview = id`,
  save, go to `#inicio`.
- **Identifying content:** the whole `cliente.shell` for that client, plus a banner
  (`div.preview`) at the top of the main area: "Vista previa del portal de `<empresa>`. Así lo ve
  `<contacto>`: solo su empresa." and the button "volver al panel".
- **Sections:** as `cliente.shell`. The sidebar foot shows the client's contact, not the team
  member.
- **Controls:** every control of `cliente.shell`, with these differences:

  | Control (exact label or aria-label) | Element             | What it does                                                                    | Leads to                                                |
  | ----------------------------------- | ------------------- | ------------------------------------------------------------------------------- | ------------------------------------------------------- |
  | "volver al panel"                   | `button#salir-prev` | Deletes `S.sesion.preview`, saves, goes to `#admin`                             | `equipo.shell`, on the tab the preview was started from |
  | "Cerrar sesión"                     | `a#salir`           | In a team session this does not sign out: it does the same as "volver al panel" | `equipo.shell`                                          |

- **States and rules:** the access check is not applied in preview, so the team can open the
  portal of a cancelled client. While `preview` is set, every hash except `admin` renders the
  previewed client's workspace. Opening `#admin` by another route (browser back, typed hash)
  renders the team panel but leaves `preview` in the session.
- **Source:** `renderWs` `portal.html:1378-1381`; `verPortal` `portal.html:3754`; router
  `portal.html:1268-1270`; entry points `portal.html:3577`, `3602`, `3616`, `3009`, `3467`.

### `cliente.inicio.escritorio` · Escritorio interactivo del cliente

- **Role(s):** `cliente` (and team roles in preview).
- **Reached from:** `cliente.inicio`: it is the last section of that module, after all its cards.
- **Identifying content:** `section[data-desk]`; label "Tu escritorio"; hidden `h2`
  "Escritorio interactivo"; "Toca un objeto para acercarte y ver esa parte de tu proyecto."; the
  scene `svg` has `aria-label="Escritorio de <empresa>"`; text drawn on the laptop screen:
  "MI PROYECTO".
- **Sections:**
  - Head: label, sentence, and the hide/show button.
  - Stage (16:9 illustration): eight clickable objects, each with a pulsing hotspot and a label
    that appears on hover or focus.
  - Window (`div.desk-pantalla`, `role="dialog"`, `aria-modal="false"`, `aria-labelledby="dk-tit"`),
    hidden until an object is opened. It imitates a browser window: one tab with the object's
    number and name, the button "← escritorio", a fake address
    "orpheus.studio/portal/`<path>`" (`aria-label` on `.dk-url`; the visible text is typed in by an
    animation), then the body and the action buttons.
  - Dock (`nav.dk-dock`, `aria-label="Ventanas del escritorio"`): one square button per object and
    a close button. It slides into view only while a window is open.
  - Shortcut row (`div.desk-atajos`, `role="group"`, `aria-label="Ir directo a"`) under the stage:
    one pill per object.

  Objects, in dock and shortcut order. `n` is the coloured number shown in the label, the dock and
  the shortcut:

  | Object id  | n   | Name             | Fake path     | Window body                                                                                                                                                                                                                                | Action buttons → destination                                                                                         |
  | ---------- | --- | ---------------- | ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------- |
  | `laptop`   | 1   | "Mi proyecto"    | `progreso`    | Dark window. Label "Mi proyecto", `h3` = project name, "`<n>`%", the phase line, "Siguiente hito: `<hito>` · `<fecha>`"                                                                                                                    | "ver el progreso completo →" → `#progreso` (`cliente.progreso`); "ver reportes →" → `#reportes` (`cliente.reportes`) |
  | `corcho`   | 6   | "Aprobaciones"   | `solicitudes` | Label "Por aprobar"; `h3` "1 pieza espera tu visto bueno" / "`<n>` piezas esperan tu visto bueno" / "Todo aprobado"; one sticky note per pending approval (caption "Aprobación", title, detail) or "No tienes nada pendiente por aprobar." | "ir a aprobaciones →" → `#solicitudes` (`cliente.solicitudes`)                                                       |
  | `cuaderno` | 1   | "Mis pendientes" | `solicitudes` | Label "Lo que te toca"; `h3` "`<n>` pendientes" / "Estás al día"; list of open client tasks or "No tienes pendientes. Nosotros seguimos trabajando."                                                                                       | "ver mis solicitudes →" → `#solicitudes` (`cliente.solicitudes`)                                                     |
  | `telefono` | 5   | "Soporte"        | `soporte`     | Label "Mensajes"; `h3` "Habla con el equipo"; the last three messages or "Todavía no hay mensajes."                                                                                                                                        | "escribir al equipo →" → `#soporte` (`cliente.soporte`)                                                              |
  | `taza`     | 3   | "Mi membresía"   | `membresia`   | Label "Tu plan"; `h3` = plan name; plan detail; rows "Mensualidad" (membership plans only: "`<precio>` + IVA" or "Por definir") and "Próximo pago" ("`<concepto>` · vence `<fecha>`" or "Al corriente")                                    | "ver membresía y facturas →" → `#membresia` (`cliente.membresia`)                                                    |
  | `repisa`   | 2   | "Entregables"    | `entregables` | Label "Lo que te hemos entregado"; `h3` "`<n>` entregables"; list with name, type, date and status chip                                                                                                                                    | "ver entregables →" → `#entregables` (`cliente.entregables`)                                                         |
  | `carpeta`  | 4   | "Documentos"     | `solicitudes` | Label "Documentos y formularios"; `h3` "`<n>` por enviar" / "Todo enviado"; requested documents ("Documento que te pedimos") and pending forms ("Formulario · `<tiempo>`"), each with chip "pendiente", or "No te falta nada por enviar."  | "subir archivos y formularios →" → `#solicitudes` (`cliente.solicitudes`)                                            |
  | `camara`   | 2   | "Reportes"       | `reportes`    | Label "Resultados"; `h3` "Cómo vamos"; up to three KPIs or "Los indicadores aparecen al arrancar."                                                                                                                                         | "ver reportes →" → `#reportes` (`cliente.reportes`)                                                                  |

- **Controls:**

  | Control (exact label or aria-label)                                                                           | Element                                                          | What it does                                                                                                                                                                                                       | Leads to              |
  | ------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------- |
  | "ocultar escritorio" / "mostrar escritorio"                                                                   | `button[data-desk-toggle]`, `aria-expanded`                      | Hides or shows the stage and the shortcut row (the head stays). Closes an open window at once. Stores `"1"` or `"0"` in `localStorage["orpheus-escritorio-oculto"]`; the choice is shared by client and team desks | —                     |
  | "`<Name>`. Acércate para verlo" (eight, one per object)                                                       | SVG `g.obj[data-o]`, `role="button"`, `tabindex="0"`             | Click, Enter or Space: the camera zooms to the object and its window opens. Focus moves to the first action button                                                                                                 | window of that object |
  | "`<n>``<Name>`" in the row "Ir directo a" (eight), for example "1Mi proyecto"                                 | `button[data-atajo]`                                             | Same as clicking the object; with a window already open it swaps windows                                                                                                                                           | window of that object |
  | "`<Name>`" in the dock (eight; visible text is only the number, the name is `aria-label` and a hover tooltip) | `button.dk-app[data-app]`                                        | Opens or swaps to that window. The open one gets class `on`                                                                                                                                                        | window of that object |
  | "Volver al escritorio" (visible text "×")                                                                     | `button[data-desk-cerrar-dock]` in the dock                      | Closes the window, zooms out, returns focus to the object                                                                                                                                                          | scene                 |
  | "← escritorio"                                                                                                | `button[data-desk-cerrar]` in the window                         | Same as above                                                                                                                                                                                                      | scene                 |
  | Escape                                                                                                        | key, while focus is inside the desk section and a window is open | Same as above                                                                                                                                                                                                      | scene                 |
  | Action buttons, text "`<label>` →" (table above)                                                              | `button[data-desk-ir]`; the first one is the primary style       | Closes the window at once and navigates                                                                                                                                                                            | see table             |

- **States and rules:**
  - While a window is open the scene objects ignore the pointer (`pointer-events:none`); moving to
    another object is done from the dock or the shortcut row. Opening is ignored while an
    animation is running, when that object is already open, and when the desk is hidden.
  - 700 px wide or less (`window.innerWidth <= 700`): the dock is not displayed; the window is a
    bottom sheet fixed to the viewport (8 px margins, at most 76 % of the height) that slides up;
    the fake window lights and arrows are hidden; the page scrolls the stage into view on open.
    Whether the shortcut row stays reachable behind the sheet is unclear from the code
    (`portal.html:601-606`, `628-631`).
  - Empty states are in the table. Counters drawn on the scene (red or black circles with a
    number) come from the same data and are not interactive.
  - With `prefers-reduced-motion` all animations are skipped and the address is written at once.
  - The object names repeat in three places (object, dock, shortcut), and two objects share the
    number 1 and two the number 2, so a test must scope its locator.
- **Source:** `escritorioHTML` `portal.html:1557-1567`; `dkEscena` `portal.html:1536-1556`;
  `deskCliente` `portal.html:1570-1603`; `initEscritorio` `portal.html:1680-1827` (`abrir`
  1770-1790, `cerrar` 1792-1803, `irDesk` 1804-1811); placement `portal.html:2501`, `2675`; CSS
  `portal.html:524-636`.

### `equipo.shell` · Panel del equipo

- **Role(s):** `direccion`, `desarrollo`, `produccion`, `ventas`.
- **Reached from:** `acceso.login` via "entrar" with a team address; `acceso.demo` via a team
  button; `cliente.shell.preview` via "volver al panel" or "Cerrar sesión"; hash `#admin` with a
  team session.
- **Identifying content:** `aside#riel` with `aria-label="Navegación del equipo"`; label
  "Solo equipo"; "Agency Admin" (`direccion`, `desarrollo`), "Producción" (`produccion`) or
  "Ventas" (`ventas`); `document.title` "Panel del equipo · Orpheus Portal".
- **Sections:**
  - Sidebar head: close button (mobile only) and logo.
  - "Solo equipo": the workspace name above, then "`<n>` clientes activos" (`direccion`,
    `desarrollo`), "`<n>` clientes en producción" (`produccion`) or "`<n>` prospectos activos"
    (`ventas`).
  - Navigation: the tabs of the signed-in role, numbered from 01 (table below).
  - Sidebar foot: avatar with initials ("AS", "DC", "RM", "VT"), full name, role text, logout icon.
  - Main area: header, then for the `espacio` tab a row of four figures and the desk scene, then
    `div#admin-panel` with the tab's panel.
  - Header: on `espacio` the `h1` is "Hola, `<corto>`" ("Hola, Ana Sofía", "Hola, Daniel",
    "Hola, Renzu Media", "Hola, Ventas") with the subtitle "`<rol>` · `<n>` proyectos activos"
    (`direccion`, `desarrollo`), "`<rol>` · `<n>` clientes en producción" (`produccion`) or
    "`<rol>` · `<n>` prospectos activos" (`ventas`). On any other tab the `h1` is that tab's label
    for the role and there is no subtitle. On the hidden `carpeta` tab there is no header, only
    the "menú" button.
  - Figures on `espacio` (not interactive). `direccion` and `desarrollo`: "Mis tareas abiertas"
    ("asignadas a `<corto>`"), "Atrasadas" ("de todo el equipo"), "Esperando al cliente"
    ("acciones y aprobaciones"), "Avance promedio" ("de `<n>` proyectos"). `ventas`:
    "Prospectos activos" ("`<n>` calientes"), "Citas esta semana" ("próximos 7 días"),
    "Pipeline estimado" ("MXN antes de IVA"), "Cierres" ("clientes ganados"). `produccion`:
    rendered by `kpisProd` (`portal.html:3288`, production spec).

  Tabs by role. Each cell is the position and the label that role sees; "—" means the role does
  not have the tab:

  | Tab id         | direccion (`ana`)         | desarrollo (`socio`)      | produccion (`prod`)       | ventas (`ventas`)       | Screen id             |
  | -------------- | ------------------------- | ------------------------- | ------------------------- | ----------------------- | --------------------- |
  | `espacio`      | 01 "Mi espacio"           | 01 "Mi espacio"           | 01 "Mi estudio"           | 01 "Mi escritorio"      | `equipo.espacio`      |
  | `tablero`      | 02 "Tablero de tareas"    | 02 "Tablero de tareas"    | 05 "Tablero de tareas"    | —                       | `equipo.tablero`      |
  | `clientes`     | 03 "Clientes y proyectos" | 03 "Clientes y proyectos" | —                         | —                       | `equipo.clientes`     |
  | `modulos`      | 04 "Módulos por proyecto" | 04 "Módulos por proyecto" | —                         | —                       | `equipo.modulos`      |
  | `aprobaciones` | 05 "Aprobaciones"         | 05 "Aprobaciones"         | 06 "Aprobaciones"         | —                       | `equipo.aprobaciones` |
  | `invitar`      | 06 "Invitar cliente"      | 06 "Invitar cliente"      | —                         | —                       | `equipo.invitar`      |
  | `documentos`   | 07 "Documentos"           | 07 "Documentos"           | 07 "Documentos"           | —                       | `equipo.documentos`   |
  | `cobranza`     | 08 "Cobranza y cierres"   | —                         | —                         | —                       | `equipo.cobranza`     |
  | `pipeline`     | 09 "Ventas"               | —                         | —                         | 02 "Tablero de interés" | `equipo.pipeline`     |
  | `comisiones`   | 10 "Comisiones"           | —                         | —                         | 06 "Comisiones"         | `equipo.comisiones`   |
  | `rodajes`      | —                         | —                         | 02 "Grabación y entrega"  | —                       | `produccion.rodajes`  |
  | `guiones`      | —                         | —                         | 03 "Guiones"              | —                       | `produccion.guiones`  |
  | `material`     | —                         | —                         | 04 "Material de clientes" | —                       | `produccion.material` |
  | `briefs`       | —                         | —                         | —                         | 03 "Client briefs"      | `ventas.briefs`       |
  | `agenda`       | —                         | —                         | —                         | 04 "Agenda"             | `ventas.agenda`       |
  | `tarifas`      | —                         | —                         | —                         | 05 "Tarifas"            | `ventas.tarifas`      |
  | `carpeta`      | no sidebar item           | no sidebar item           | no sidebar item           | not allowed             | `equipo.carpeta`      |

  Screen ids follow the rule "tabs only `ventas` sees → `ventas.`, tabs only `produccion` sees →
  `produccion.`, the rest → `equipo.`". `pipeline` and `comisiones` are shared by `ventas` and
  `direccion`, so they are `equipo.pipeline` and `equipo.comisiones` here; `mock-portal-ventas.md`
  names the same panels `ventas.pipeline` and `ventas.comisiones` (see the table in 3.1). The
  `espacio` tab is one id for all four roles although its label, figures, desk and panel body
  differ by role.

- **Controls:**

  | Control (exact label or aria-label)       | Element                                                                                               | What it does                                                                                                | Leads to            |
  | ----------------------------------------- | ----------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- | ------------------- |
  | The tab labels of the table above         | `a.item`, `href="#admin"`, `data-tab="<tab id>"`; the current one has `aria-current="page"`           | `preventDefault`, `tabAdmin = <tab id>`, `renderAdmin()`. The hash stays `#admin`. Closes the mobile drawer | the tab's screen id |
  | "Cerrar sesión" (`aria-label`; icon only) | `a#salir`, `href="#acceso"`                                                                           | `S.sesion = null`, saves, goes to `#acceso`                                                                 | `acceso.login`      |
  | "Abrir menú" (visible text "menú")        | `button.menu-movil` in the header (standalone on the `carpeta` tab); displayed only at 900 px or less | Toggles the off-canvas sidebar                                                                              | —                   |
  | "Cerrar menú"                             | `button.rl-cerrar`; displayed only at 900 px or less                                                  | Closes the drawer and returns focus to "Abrir menú"                                                         | —                   |

- **States and rules:**
  - **The tab is not in the URL.** Every team panel lives at `#admin`; the current tab is the
    in-memory variable `tabAdmin` (initial value `"espacio"`). A reload always returns to
    `espacio`; no tab can be deep-linked.
  - **Fallback.** If `tabAdmin` is not in the role's list, it is reset to `espacio`. The one
    exception is `carpeta` (a client folder), allowed for every role except `ventas`; while it is
    open the "espacio" item is the one marked `aria-current="page"`.
  - **Badge.** The `tablero` item shows a red pill with the number of overdue tasks of all clients
    (`aria-label="<n> atrasadas"`) when that number is above 0.
  - **Any `[data-tab]` element** inside the rendered panel is bound the same way as the sidebar
    items (for example the "ver agenda" button of the sales `espacio` panel, `portal.html:1979`).
  - Each render calls `PANEL_ACC[tabAdmin]()` to bind the panel's own handlers, and
    `initEscritorio(...)` when the tab is `espacio`. The page does not scroll to the top on a tab
    change.
  - An unknown `persona` falls back to the `direccion` layout (`EQUIPO[...] || EQUIPO.ana`).
  - Mobile drawer: same behaviour as in `cliente.shell`.
- **Source:** `renderAdmin` `portal.html:3120-3165` (tab lists 3130-3132, fallback 3133, markup
  3138-3156, bindings 3157-3164); `PANELES` `portal.html:3547-3643`; `PANEL_ACC`
  `portal.html:3644-3706`.

### `equipo.espacio.escritorio` · Escritorio del equipo (direccion, desarrollo)

- **Role(s):** `direccion`, `desarrollo`.
- **Reached from:** `equipo.espacio`: between the figures and the panel body.
- **Identifying content:** label "Tu escritorio"; "Hola, `<corto>`. Toca un objeto para acercarte a
  esa parte del trabajo."; scene `aria-label="Escritorio de <corto>"`; text on the laptop screen:
  "AGENCY ADMIN", "Avance promedio de `<n>` proyectos", "`<n>` tareas abiertas a tu nombre ·
  `<n>` aprobaciones en espera" (cut with "…" beyond 58 characters).
- **Sections:** the same structure as `cliente.inicio.escritorio` (head, stage, window, dock,
  shortcut row). The fake address is "orpheus.studio/portal/`<path>`".

  | Object id  | n   | Name                      | Fake path            | Window body                                                                                                                                                                          | Action buttons → destination                                                                                                                            |
  | ---------- | --- | ------------------------- | -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
  | `laptop`   | 1   | "Tablero de tareas"       | `admin/tablero`      | Dark window. Label "Todo el equipo"; `h3` "Tablero de tareas"; "`<n>`%" "avance promedio"; one count per state: "Por hacer", "En proceso", "En revisión", "Atascado", "Listo"        | "abrir tablero →" → tab `tablero` (`equipo.tablero`)                                                                                                    |
  | `corcho`   | 6   | "Aprobaciones"            | `admin/aprobaciones` | Label "Esperando al cliente"; `h3` "`<n>` aprobaciones"; one sticky note per pending approval (company, title, detail) or "Ningún cliente tiene aprobaciones pendientes."            | "ver aprobaciones →" → tab `aprobaciones` (`equipo.aprobaciones`)                                                                                       |
  | `cuaderno` | 1   | "Mis tareas"              | `admin/mi-espacio`   | Label "A tu nombre"; `h3` "`<n>` abiertas"; up to six open tasks with company, "atrasada · " when overdue, date and state chip, or "No tienes tareas abiertas."                      | "ver por prioridad →" → scrolls to `#mis-tareas` in the same tab (`equipo.espacio`)                                                                     |
  | `telefono` | 5   | "Invitar cliente"         | `admin/invitar`      | Label "Cliente nuevo"; `h3` "Invita a un cliente"; "Le mandas su acceso, eliges su plantilla de proyecto y su portal queda listo con solo su empresa."; row "Clientes activos" `<n>` | "invitar cliente →" → tab `invitar` (`equipo.invitar`)                                                                                                  |
  | `taza`     | 3   | "Mi semana"               | `admin/mi-espacio`   | Label "Próximos 7 días"; `h3` "Mi semana"; own deliveries ("Entrega") and posts ("Publicación") due within 7 days, or "Nada con fecha esta semana."                                  | "ver mis tareas →" → scrolls to `#mis-tareas` (`equipo.espacio`)                                                                                        |
  | `repisa`   | 2   | "Módulos por proyecto"    | `admin/modulos`      | Label "Cada portal se arma por módulos"; `h3` "Módulos por proyecto"; one row per client with project and the line bullets of its optional modules                                   | "ver módulos →" → tab `modulos` (`equipo.modulos`)                                                                                                      |
  | `carpeta`  | 4   | "Mis clientes"            | `admin/clientes`     | Label "Tus carpetas"; `h3` "`<n>` clientes"; one button per client the member is assigned to, text "`<line number>` `<Empresa>`", or "No tienes clientes asignados."                 | each client button → `equipo.carpeta` (that client, sub-tab `ficha`); "clientes y proyectos →" → tab `clientes` (`equipo.clientes`)                     |
  | `camara`   | 2   | "Calendario de contenido" | `admin/calendario`   | Label "Lo que viene"; `h3` "Calendario de contenido"; up to six upcoming unpublished posts, or "No hay publicaciones próximas."                                                      | "abrir calendario de `<Empresa>` →" → `equipo.carpeta` (client of the next post, sub-tab `calendario`). No button at all when there is no upcoming post |

- **Controls:** the scene-level controls are the same as in `cliente.inicio.escritorio`
  (hide/show button, eight objects with `aria-label` "`<Name>`. Acércate para verlo", eight
  shortcuts, eight dock buttons, "Volver al escritorio", "← escritorio", Escape). Window controls:

  | Control (exact label or aria-label)                                                                     | Element                                          | What it does                                                                                                                                                                              | Leads to                                                                                       |
  | ------------------------------------------------------------------------------------------------------- | ------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
  | "abrir tablero →", "ver aprobaciones →", "invitar cliente →", "ver módulos →", "clientes y proyectos →" | `button[data-desk-ir="tab:<id>"]`                | Closes the window, `tabAdmin = <id>`, `renderAdmin()`                                                                                                                                     | `equipo.tablero`, `equipo.aprobaciones`, `equipo.invitar`, `equipo.modulos`, `equipo.clientes` |
  | "ver por prioridad →", "ver mis tareas →"                                                               | `button[data-desk-ir="scroll:#mis-tareas"]`      | Closes the window and scrolls to the card with id `mis-tareas`                                                                                                                            | `equipo.espacio`                                                                               |
  | "`<n>` `<Empresa>`" inside "Mis clientes" (seed: "2 Café Norte", "4 Distribuidora Andén")               | `button[data-desk-ir="carpeta:<id>:ficha"]`      | Closes the window; `carpetaCliente = <id>`, `tabCarpeta = "ficha"`, `tabAdmin = "carpeta"`; the folder calendar month is set to the month of the client's next post, or the current month | `equipo.carpeta`                                                                               |
  | "abrir calendario de `<Empresa>` →"                                                                     | `button[data-desk-ir="carpeta:<id>:calendario"]` | Same, with `tabCarpeta = "calendario"`                                                                                                                                                    | `equipo.carpeta`                                                                               |

- **States and rules:** all behaviour rules of `cliente.inicio.escritorio` apply (zoom lock, 700 px
  sheet, hide/show, reduced motion). The return from a client folder to this screen is the folder's
  own button "← mi espacio" (`portal.html:3009`, `3050`; folder spec).
- **Source:** `deskEquipo` `portal.html:1634-1677`; `irDesk` `portal.html:1804-1811`; placement
  `portal.html:3156`, `3164`.

### `produccion.espacio.escritorio` · Escritorio de producción

- **Role(s):** `produccion`.
- **Reached from:** `equipo.espacio` (label "Mi estudio" for this role).
- **Identifying content:** "Hola, Renzu Media. Toca un objeto para ir a tus guiones, tus
  grabaciones o el material de cada cliente."; scene `aria-label="Escritorio de Renzu Media"`; text
  on the laptop screen "PRODUCCIÓN".
- **Sections:** the team desk with seven objects: `deskEquipo` builds the base, replaces the phone
  with the upload window (`ventanillaSubir`, in this spec's ranges) and hands over to `deskProd`
  (`portal.html:3519-3545`, outside this spec's ranges; the production spec is authoritative for
  those five windows). The shelf (`repisa`) is removed.

  | Object id  | n   | Name                   | Fake path            | Action buttons → destination                                                                                                                                                                  | Defined in        |
  | ---------- | --- | ---------------------- | -------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------- |
  | `laptop`   | 2   | "Edición en curso"     | `admin/material`     | "abrir material de clientes →" → tab `material` (`produccion.material`)                                                                                                                       | `deskProd`        |
  | `corcho`   | 6   | "Aprobaciones"         | `admin/aprobaciones` | "ver aprobaciones →" → tab `aprobaciones` (`equipo.aprobaciones`)                                                                                                                             | `deskEquipo`      |
  | `cuaderno` | 2   | "Guiones"              | `admin/guiones`      | "ver guiones →" → tab `guiones` (`produccion.guiones`)                                                                                                                                        | `deskProd`        |
  | `telefono` | 5   | "Subir archivos"       | `admin/subir`        | none: the window is the upload form itself                                                                                                                                                    | `ventanillaSubir` |
  | `taza`     | 3   | "Mi semana"            | `admin/rodajes`      | "ver calendario →" → tab `rodajes` (`produccion.rodajes`)                                                                                                                                     | `deskProd`        |
  | `carpeta`  | 4   | "Material de clientes" | `admin/material`     | one button per client, text "`<line number>` `<Empresa>`" (`data-desk-ir="material:<id>"`) → `produccion.material` with that client selected; "abrir material de clientes →" → tab `material` | `deskProd`        |
  | `camara`   | 5   | "Grabación y entrega"  | `admin/rodajes`      | "abrir calendario →" → tab `rodajes` (`produccion.rodajes`)                                                                                                                                   | `deskProd`        |

- **Controls** of the "Subir archivos" window (the scene-level controls are the same as in
  `cliente.inicio.escritorio`, with seven objects):

  | Control (exact label or aria-label)                                 | Element                                                                                                                                                                                                | What it does                                                                                                                    | Leads to            |
  | ------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------- | ------------------- |
  | "Cliente"                                                           | `select#dk-sub-cli`: the clients assigned to the member, or all clients when none is assigned                                                                                                          | Chooses the client folder                                                                                                       | —                   |
  | "¿Dónde va?"                                                        | `select#dk-sub-dest`. Group "Internos · solo equipo": "Material en bruto", "Editados en proceso" (selected), "Documentos internos". Group "Externos · los ve el cliente": "Entregable para el cliente" | Chooses the destination folder (`crudos`, `editados`, `docs`, `externo`)                                                        | —                   |
  | "Arrastra fotos, videos o documentos" / "o haz clic para elegirlos" | `label#dk-drop` wrapping `input#dk-sube` (`type="file"`, `multiple`, `accept="image/*,video/*,.pdf,.html,.json,.docx,.xlsx"`); also a drop target                                                      | On file choice or drop: `subirArchivos(client, destination, files, author)` (`portal.html:3015`), then refreshes the list below | stays in the window |
  | "← escritorio"                                                      | `button[data-desk-cerrar]`                                                                                                                                                                             | Closes the window. It receives focus on open because the window has no action button                                            | scene               |

- **States and rules:** the list "Lo último que subiste" shows the member's last four uploads to
  the three internal folders (file name, company, destination, date) or "Todavía no subes nada.".
  Files sent to "Entregable para el cliente" are not listed there.
- **Source:** `ventanillaSubir` `portal.html:1605-1632`; the branch `portal.html:1675`; `deskProd`
  `portal.html:3519-3545`.

### `ventas.espacio.escritorio` · Escritorio de ventas (pointer)

- **Role(s):** `ventas`.
- **Reached from:** `equipo.espacio` (label "Mi escritorio" for this role).
- **Identifying content:** "Toca un objeto para acercarte: prospectos, briefs, agenda, tarifas y
  comisiones."; scene `aria-label="Escritorio de Ventas"`; text on the laptop screen "VENTAS".
- **Sections:** the code is `deskVentas`, `portal.html:2149-2177`, outside this spec's ranges; the
  sales spec is authoritative. It uses the same engine (`escritorioHTML`, `initEscritorio`) with
  six objects and no shelf or camera. Summary for the navigation map: `laptop` "Tablero de interés"
  → "abrir tablero →" → tab `pipeline`; `corcho` "Seguimientos" → "ver tablero →" → tab `pipeline`;
  `carpeta` "Client briefs" → "ver briefs →" → tab `briefs`; `telefono` "Agenda" → "agendar cita →"
  → tab `agenda`; `cuaderno` "Tarifas" → "ver tarifas y cotizador →" → tab `tarifas`; `taza`
  "Mis comisiones" → "ver comisiones →" → tab `comisiones`.
- **Controls:** scene-level controls as in `cliente.inicio.escritorio`, with six objects.
- **States and rules:** as in `cliente.inicio.escritorio`.
- **Source:** `deskVentas` `portal.html:2149-2177`; selected in `renderAdmin` `portal.html:3156`,
  `3164`.

## 3. Navigation edges

### 3.1 Edges

Ids follow the scheme given for this spec. The sibling specs, as they stood on 27 Dec 2026, name
some of the same screens differently; the pairs below are the same screen:

| Id in this spec                             | Id in the sibling spec                                                    |
| ------------------------------------------- | ------------------------------------------------------------------------- |
| `cliente.shell` (main area part)            | `cliente.*` "Common frame of every module" in `mock-portal-client.md`     |
| account notice inside `cliente.shell`       | `cliente.aviso` in `mock-portal-client.md`                                |
| `cliente.shell.preview`                     | `equipo.clientes.preview` in `mock-portal-team.md`                        |
| `equipo.carpeta`                            | `equipo.carpeta.*` in `mock-portal-team.md`                               |
| `equipo.pipeline`, `equipo.comisiones`      | `ventas.pipeline`, `ventas.comisiones` in `mock-portal-ventas.md`         |
| `equipo.espacio` for the role `ventas`      | `ventas.espacio` in `mock-portal-ventas.md`                               |
| `ventas.espacio.escritorio` and its windows | `ventas.espacio` and `ventas.espacio.<objeto>` in `mock-portal-ventas.md` |

```text
public.home -> acceso.login | via: "acceso clientes" (top bar), "Acceso clientes" (menu), "acceso clientes" (footer) | role: publico | when: always
planes.catalogo -> acceso.login | via: "acceso clientes" (top bar and footer) | role: publico | when: always
planes.checkout.listo -> acceso.activar | via: "abrir mi invitación" | role: publico | when: after a purchase
acceso.login -> acceso.activar | via: "recibí una invitación" | role: publico | when: always
acceso.activar -> acceso.login | via: "ya tengo cuenta" | role: publico | when: always
acceso.login -> cliente.inicio | via: "entrar" | role: cliente | when: email is a client's and access is in force
acceso.login -> equipo.espacio | via: "entrar" | role: direccion, desarrollo, produccion, ventas | when: email is a team address
acceso.login -> acceso.login.deshabilitado | via: "entrar" | role: cliente | when: service cancelled and today is after accesoHasta
acceso.login.deshabilitado -> planes.catalogo | via: "planes" | role: cliente | when: always
acceso.activar -> cliente.inicio | via: "crear contraseña y entrar" | role: cliente | when: password has 8+ characters and both fields match
acceso.demo -> cliente.inicio | via: "<Nombre> · <Empresa>" | role: demo | when: always
acceso.demo -> equipo.espacio | via: "Ana Sofía", "Daniel", "Renzu Media", "Ventas" | role: demo | when: always
acceso.demo -> acceso.login | via: "sin sesión", "reiniciar" | role: demo | when: always
acceso.demo -> public.home | via: "← sitio público" | role: demo | when: always
cliente.shell -> cliente.inicio | via: "Inicio" | role: cliente | when: always
cliente.shell -> cliente.progreso | via: "Progreso del proyecto" | role: cliente | when: always
cliente.shell -> cliente.entregables | via: "Entregables" | role: cliente | when: always
cliente.shell -> cliente.solicitudes | via: "Solicitudes y aprobaciones" | role: cliente | when: always
cliente.shell -> cliente.campanas | via: "Tu proyecto a detalle" > "Campañas" | role: cliente | when: c.modulos includes campanas
cliente.shell -> cliente.flujos | via: "Tu proyecto a detalle" > "Flujos" | role: cliente | when: c.modulos includes flujos
cliente.shell -> cliente.pruebas | via: "Tu proyecto a detalle" > "Pruebas" | role: cliente | when: c.modulos includes pruebas
cliente.shell -> cliente.documentacion | via: "Tu proyecto a detalle" > "Documentación técnica" | role: cliente | when: c.modulos includes documentacion
cliente.shell -> cliente.reportes | via: "Resultados y cuenta" > "Reportes" | role: cliente | when: always
cliente.shell -> cliente.soporte | via: "Resultados y cuenta" > "Soporte" | role: cliente | when: always
cliente.shell -> cliente.membresia | via: "Resultados y cuenta" > "Membresía y facturación" | role: cliente | when: always
cliente.shell -> cliente.membresia | via: "ver pagos" (account notice) | role: cliente | when: an invoice is overdue or activities are suspended
cliente.shell -> docs.offboarding | via: "abrir Client Offboarding" (account notice, new tab) | role: cliente | when: service cancelled and offboarding delivered
cliente.shell -> acceso.login | via: "Cerrar sesión" | role: cliente | when: always
cliente.shell -> acceso.login | via: automatic redirect, no message | role: cliente | when: service cancelled and today is after accesoHasta
cliente.inicio -> cliente.inicio.escritorio | via: last section of the page | role: cliente | when: always
cliente.inicio.escritorio -> cliente.progreso | via: "Mi proyecto" > "ver el progreso completo →" | role: cliente | when: desk shown
cliente.inicio.escritorio -> cliente.reportes | via: "Mi proyecto" > "ver reportes →"; "Reportes" > "ver reportes →" | role: cliente | when: desk shown
cliente.inicio.escritorio -> cliente.solicitudes | via: "Aprobaciones" > "ir a aprobaciones →"; "Mis pendientes" > "ver mis solicitudes →"; "Documentos" > "subir archivos y formularios →" | role: cliente | when: desk shown
cliente.inicio.escritorio -> cliente.soporte | via: "Soporte" > "escribir al equipo →" | role: cliente | when: desk shown
cliente.inicio.escritorio -> cliente.membresia | via: "Mi membresía" > "ver membresía y facturas →" | role: cliente | when: desk shown
cliente.inicio.escritorio -> cliente.entregables | via: "Entregables" > "ver entregables →" | role: cliente | when: desk shown
equipo.shell -> equipo.espacio | via: "Mi espacio" (direccion, desarrollo), "Mi estudio" (produccion), "Mi escritorio" (ventas) | role: direccion, desarrollo, produccion, ventas | when: always
equipo.shell -> equipo.tablero | via: "Tablero de tareas" | role: direccion, desarrollo, produccion | when: always
equipo.shell -> equipo.clientes | via: "Clientes y proyectos" | role: direccion, desarrollo | when: always
equipo.shell -> equipo.modulos | via: "Módulos por proyecto" | role: direccion, desarrollo | when: always
equipo.shell -> equipo.aprobaciones | via: "Aprobaciones" | role: direccion, desarrollo, produccion | when: always
equipo.shell -> equipo.invitar | via: "Invitar cliente" | role: direccion, desarrollo | when: always
equipo.shell -> equipo.documentos | via: "Documentos" | role: direccion, desarrollo, produccion | when: always
equipo.shell -> equipo.cobranza | via: "Cobranza y cierres" | role: direccion | when: always
equipo.shell -> equipo.pipeline | via: "Ventas" (direccion), "Tablero de interés" (ventas) | role: direccion, ventas | when: always
equipo.shell -> equipo.comisiones | via: "Comisiones" | role: direccion, ventas | when: always
equipo.shell -> produccion.rodajes | via: "Grabación y entrega" | role: produccion | when: always
equipo.shell -> produccion.guiones | via: "Guiones" | role: produccion | when: always
equipo.shell -> produccion.material | via: "Material de clientes" | role: produccion | when: always
equipo.shell -> ventas.briefs | via: "Client briefs" | role: ventas | when: always
equipo.shell -> ventas.agenda | via: "Agenda" | role: ventas | when: always
equipo.shell -> ventas.tarifas | via: "Tarifas" | role: ventas | when: always
equipo.shell -> acceso.login | via: "Cerrar sesión" | role: direccion, desarrollo, produccion, ventas | when: always
equipo.espacio -> equipo.espacio.escritorio | via: section between the figures and the panel | role: direccion, desarrollo | when: always
equipo.espacio.escritorio -> equipo.tablero | via: "Tablero de tareas" > "abrir tablero →" | role: direccion, desarrollo | when: desk shown
equipo.espacio.escritorio -> equipo.aprobaciones | via: "Aprobaciones" > "ver aprobaciones →" | role: direccion, desarrollo | when: desk shown
equipo.espacio.escritorio -> equipo.espacio | via: "Mis tareas" > "ver por prioridad →"; "Mi semana" > "ver mis tareas →" (scroll to #mis-tareas) | role: direccion, desarrollo | when: desk shown
equipo.espacio.escritorio -> equipo.invitar | via: "Invitar cliente" > "invitar cliente →" | role: direccion, desarrollo | when: desk shown
equipo.espacio.escritorio -> equipo.modulos | via: "Módulos por proyecto" > "ver módulos →" | role: direccion, desarrollo | when: desk shown
equipo.espacio.escritorio -> equipo.clientes | via: "Mis clientes" > "clientes y proyectos →" | role: direccion, desarrollo | when: desk shown
equipo.espacio.escritorio -> equipo.carpeta | via: "Mis clientes" > "<n> <Empresa>" | role: direccion, desarrollo | when: the member is assigned to that client
equipo.espacio.escritorio -> equipo.carpeta | via: "Calendario de contenido" > "abrir calendario de <Empresa> →" | role: direccion, desarrollo | when: some client has an unpublished post dated today or later
equipo.carpeta -> equipo.espacio | via: "← mi espacio" | role: direccion, desarrollo, produccion | when: always
equipo.espacio -> produccion.espacio.escritorio | via: section between the figures and the panel | role: produccion | when: always
produccion.espacio.escritorio -> produccion.material | via: "Edición en curso" > "abrir material de clientes →"; "Material de clientes" > "abrir material de clientes →"; "Material de clientes" > "<n> <Empresa>" | role: produccion | when: desk shown
produccion.espacio.escritorio -> equipo.aprobaciones | via: "Aprobaciones" > "ver aprobaciones →" | role: produccion | when: desk shown
produccion.espacio.escritorio -> produccion.guiones | via: "Guiones" > "ver guiones →" | role: produccion | when: desk shown
produccion.espacio.escritorio -> produccion.rodajes | via: "Mi semana" > "ver calendario →"; "Grabación y entrega" > "abrir calendario →" | role: produccion | when: desk shown
equipo.espacio -> ventas.espacio.escritorio | via: section between the figures and the panel | role: ventas | when: always
ventas.espacio.escritorio -> equipo.pipeline | via: "Tablero de interés" > "abrir tablero →"; "Seguimientos" > "ver tablero →" | role: ventas | when: desk shown
ventas.espacio.escritorio -> ventas.briefs | via: "Client briefs" > "ver briefs →" | role: ventas | when: desk shown
ventas.espacio.escritorio -> ventas.agenda | via: "Agenda" > "agendar cita →" | role: ventas | when: desk shown
ventas.espacio.escritorio -> ventas.tarifas | via: "Tarifas" > "ver tarifas y cotizador →" | role: ventas | when: desk shown
ventas.espacio.escritorio -> equipo.comisiones | via: "Mis comisiones" > "ver comisiones →" | role: ventas | when: desk shown
equipo.clientes -> cliente.shell.preview | via: "ver portal" | role: direccion, desarrollo | when: always
equipo.modulos -> cliente.shell.preview | via: "ver como <Nombre>" | role: direccion, desarrollo | when: always
equipo.tablero -> cliente.shell.preview | via: "Ver portal de <Empresa>" (aria-label of the company name button) | role: direccion, desarrollo, produccion | when: always
equipo.carpeta -> cliente.shell.preview | via: "ver su portal" | role: direccion, desarrollo, produccion | when: always
produccion.material -> cliente.shell.preview | via: "ver su portal" | role: produccion | when: always
cliente.shell.preview -> equipo.shell | via: "volver al panel", "Cerrar sesión" | role: direccion, desarrollo, produccion | when: always
```

### 3.2 Hash routes

The router is `render()`, run on load and on every `hashchange` (`portal.html:1255-1275`). The
hash is the whole route: there are no paths and no query parameters.

| Hash                                                                                          | No session            | Client session                                                                                                | Team session, no preview         | Team session, preview set                            |
| --------------------------------------------------------------------------------------------- | --------------------- | ------------------------------------------------------------------------------------------------------------- | -------------------------------- | ---------------------------------------------------- |
| (empty)                                                                                       | `acceso.login`        | `cliente.inicio`                                                                                              | `equipo.shell`                   | `equipo.shell`                                       |
| `#acceso`                                                                                     | `acceso.login`        | `acceso.login` (session kept)                                                                                 | `acceso.login` (session kept)    | `acceso.login` (session kept)                        |
| `#activar`                                                                                    | `acceso.activar`      | `acceso.activar` (session kept)                                                                               | `acceso.activar` (session kept)  | `acceso.activar` (session kept)                      |
| `#admin`                                                                                      | redirect to `#acceso` | redirect to `#inicio`                                                                                         | `equipo.shell`, tab = `tabAdmin` | `equipo.shell`, tab = `tabAdmin` (preview stays set) |
| `#inicio`, `#progreso`, `#entregables`, `#solicitudes`, `#reportes`, `#soporte`, `#membresia` | redirect to `#acceso` | that module                                                                                                   | redirect to `#admin`             | that module of the previewed client                  |
| `#campanas`, `#flujos`, `#pruebas`, `#documentacion`                                          | redirect to `#acceso` | that module if its id is in `c.modulos`; otherwise `cliente.inicio` is rendered and the hash is left as typed | redirect to `#admin`             | as for a client                                      |
| `#formularios`, `#documentos`, `#tareas`, `#aprobaciones`                                     | redirect to `#acceso` | alias of `solicitudes` (hash left as typed)                                                                   | redirect to `#admin`             | alias of `solicitudes`                               |
| `#ruta`                                                                                       | redirect to `#acceso` | alias of `progreso`                                                                                           | redirect to `#admin`             | alias of `progreso`                                  |
| `#metricas`                                                                                   | redirect to `#acceso` | alias of `reportes`                                                                                           | redirect to `#admin`             | alias of `reportes`                                  |
| anything else                                                                                 | redirect to `#acceso` | `cliente.inicio` is rendered, hash left as typed                                                              | redirect to `#admin`             | `cliente.inicio` of the previewed client             |

Before a client route is rendered, the client checks listed under `cliente.shell` run (record
exists, not `admin`, access in force). Redirects use `location.replace`, so they add no history
entry. `ir(v)` (`portal.html:1255`) sets the hash, or calls `render()` directly when the hash is
already `v`.

### 3.3 How navigation is wired

There is no global click or submit delegation. Each render replaces `#app` and then binds handlers
on the new nodes: `renderWs` calls `ACCIONES[mod](c)` for the client module, `renderAdmin` calls
`PANEL_ACC[tabAdmin]()` for the team tab (`portal.html:1386`, `3163`).

- **Client side:** plain hash links (`href="#<module id>"`). Nothing else is needed to move
  between modules.
- **Team side:** the attributes below set module-level variables and call `renderAdmin()`. None of
  them changes the URL.

| Attribute                                                       | Bound in                                                                              | Effect                                                                                                                                       |
| --------------------------------------------------------------- | ------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| `data-tab="<tab id>"`                                           | `renderAdmin` (`portal.html:3157`), every match in `#app`                             | `tabAdmin = <tab id>`                                                                                                                        |
| `data-desk-ir="#<hash>"`                                        | desk window (`portal.html:1805`)                                                      | `ir(<hash>)`                                                                                                                                 |
| `data-desk-ir="tab:<tab id>"`                                   | desk window (`portal.html:1806`)                                                      | `tabAdmin = <tab id>`                                                                                                                        |
| `data-desk-ir="material:<client id>"`                           | desk window (`portal.html:1807`)                                                      | `prodCliente = <client id>`, `tabAdmin = "material"`                                                                                         |
| `data-desk-ir="scroll:<selector>"`                              | desk window (`portal.html:1808`)                                                      | scrolls to the element, no render                                                                                                            |
| `data-desk-ir="carpeta:<client id>:<sub-tab>"`                  | desk window (`portal.html:1809-1810`)                                                 | `carpetaCliente`, `tabCarpeta`, `tabAdmin = "carpeta"`, `calMes`                                                                             |
| `data-o`, `data-atajo`, `data-app`                              | desk (`portal.html:1813-1818`)                                                        | open the object's window                                                                                                                     |
| `data-desk-toggle`, `data-desk-cerrar`, `data-desk-cerrar-dock` | desk (`portal.html:1688`, `1732`, `1819`)                                             | hide/show the desk; close the window                                                                                                         |
| `data-verportal="<client id>"`                                  | `PANEL_ACC.clientes`, `PANEL_ACC.modulos` (`portal.html:3675`, `3689`)                | `verPortal(id)`: start a preview                                                                                                             |
| `data-ver="<client id>"`                                        | `PANEL_ACC.tablero`, `accCarpeta`, `accMaterial` (`portal.html:3657`, `3051`, `3485`) | `verPortal(id)`. In the client modules `inicio` and `entregables` the same attribute name only shows a toast (`bindVer`, `portal.html:2659`) |
| `data-carpeta`, `data-abrir-doc`, `data-docs-cliente`           | `accEspacio`, `PANEL_ACC.documentos` (`portal.html:3037-3038`, `3646`)                | open `equipo.carpeta` for a client                                                                                                           |
| `data-volver`                                                   | `accCarpeta` (`portal.html:3050`)                                                     | `tabAdmin = "espacio"`                                                                                                                       |
| `data-v-brief`, `data-v-agendar`                                | `accVentas` (`portal.html:2135-2136`)                                                 | `tabAdmin = "briefs"` / `"agenda"`                                                                                                           |
| `data-r-subir`, `data-ir-guion`                                 | `accRodajes` (`portal.html:3433-3434`)                                                | `tabAdmin = "material"` / `"guiones"`                                                                                                        |

Panel keys in `PANELES` (`portal.html:3547-3643`), 17 in all: `espacio`, `documentos`, `cobranza`,
`pipeline`, `briefs`, `agenda`, `tarifas`, `comisiones`, `carpeta`, `guiones`, `rodajes`,
`material`, `tablero`, `clientes`, `modulos`, `aprobaciones`, `invitar`. `PANEL_ACC` has a binder
for each except `aprobaciones` (a read-only table). `PANELES.espacio` picks the sales body
(`panelVentasEspacio`) for `ventas` and `panelEspacio` for the other three roles.

Init (`portal.html:3756-3760`): load the state from `localStorage` or build the seed;
`asegurarDocs()`; `ingresarContrataciones()`; `render()`; then listen for `storage` events on the
key `orpheus-contrataciones` to ingest purchases made in another tab and re-render.

## 4. Data touched

### 4.1 State and storage

- `localStorage["orpheus-portal-demo-v12"]` (`CLAVE`): the whole state `S`, written by `guardar()`
  after every change.
  - `S.sesion`: `null`, `{rol:"cliente", cliente:<client id>}`, or
    `{rol:"equipo", persona:"ana"|"socio"|"prod"|"ventas", preview?:<client id>}`.
  - `S.clientes[<id>]`: fields this surface reads: `id`, `empresa`, `contacto`, `correo`,
    `iniciales`, `tipo`, `linea`, `proyecto`, `modulos`, `fases`, `hito`, `puntosBase`, `tareas`,
    `aprobaciones`, `formularios`, `documentos`, `entregables`, `mensajes`, `kpis`, `plan`,
    `facturas`, `equipoRol`, `calendario`, `carpetas`, `cancelacion {fecha, motivo, detalle,
accesoHasta}`, `suspension {desde}`, `cobranza {aviso1, aviso2}`, `offboarding`,
    `comunicaciones`. Written here: `cancelacion`, `estado`, `offboarding`, `docsExtra`,
    `actividad`, `comunicaciones` (by `cancelarServicio` and `notificar`), and whole new records
    (by `crearCliente`).
  - `S.invitaciones`: array of client ids with a pending invitation.
  - `S.ventas`: sales data, read for the sales sidebar count and figures.
- `localStorage["orpheus-escritorio-oculto"]`: `"1"` when the desk is hidden, `"0"` otherwise.
- `localStorage["orpheus-contrataciones"]`: written by `planes.html`; read at init and on `storage`
  events. Each unprocessed entry becomes a client workspace (`crearCliente`), gets its plan,
  first invoice and fiscal data, is pushed to `S.invitaciones`, and is marked `procesado`.
- In memory only, lost on reload: `tabAdmin`, `clienteAdmin`, `carpetaCliente`, `tabCarpeta`,
  `calMes`, `prodCliente`, `FILTRO`, `reactivar`.
- Network: `notificar(c, tipo, asunto, extra)` (`portal.html:1125-1129`) appends to
  `c.comunicaciones` and sends a real `POST` with JSON
  `{evento, fecha, cliente:{id, empresa, contacto, correo}, asunto, ...extra}` to the constant
  `MAKE_WEBHOOK_URL` (`portal.html:1106`, a Make webhook on `hook.us2.make.com`). Events fired from
  the code in this spec: `invitacion.enviada` (purchase ingested at init), `servicio.cancelado`,
  `cobranza.cancelacion` (both from `cancelarServicio`). Fired by other panels with the same
  helper: `cobranza.aviso1`, `cobranza.reanudado`, `cambio.recibido`, `cambio.aprobado`,
  `cambio.respuesta`, `offboarding.entregado`, `acceso.reactivado`.

### 4.2 Levels and badges

Points (`puntos(c)`, `portal.html:1076-1081`): `c.puntosBase` + the `pts` of every client task
marked done + the `pts` of every form with `estado:"completo"` and the flag `ganado` + 10 per
message written by the client.

Level (`nivel(p)`, `portal.html:1082-1086`): the highest entry of `NIVELES` whose `min` is at most
the points (`portal.html:875-881`).

| Level | From (points) | Name               | Description                       |
| ----- | ------------- | ------------------ | --------------------------------- |
| 1     | 0             | "Andén"            | "Tu proyecto está por salir"      |
| 2     | 100           | "Primera estación" | "Ya arrancamos juntos"            |
| 3     | 250           | "En ruta"          | "El proyecto avanza a buen ritmo" |
| 4     | 450           | "Exprés"           | "Respondes rápido y se nota"      |
| 5     | 700           | "Línea completa"   | "Socio del proyecto"              |

Badges (`INSIGNIAS`, `portal.html:882-889`):

| Id           | Name                 | Earned when                                          |
| ------------ | -------------------- | ---------------------------------------------------- |
| `bienvenida` | "Bienvenida"         | always                                               |
| `brief`      | "Brief completo"     | the form with id `brief` has `estado:"completo"`     |
| `marca`      | "Marca cargada"      | a document of type `marca` is no longer `solicitado` |
| `aprueba`    | "Primera aprobación" | at least one approval is `aprobado`                  |
| `pendientes` | "Cero pendientes"    | every client task is done                            |
| `conversa`   | "Buena comunicación" | the client has written at least one message          |

Where they are displayed:

- The level name is shown to the team only, in the column "Nivel" of the table in
  `equipo.clientes` (`portal.html:3597-3601`). Computed from the seed, not read in a browser:
  "Primera estación" for Café Norte (120 points) and "En ruta" for Distribuidora Andén (350).
- Nothing is shown to the client. The card that would show points, level, progress to the next
  level and the six badges is `tarjetaJuego` (`portal.html:1407-1421`): heading "Tu avance como
  cliente", chip "`<p>` pts", "Nivel `<i>` de 5", level name and description, "Te faltan `<n>` pts
  para `<next level>`" or "Llegaste a la última estación.", and the badge names. No code calls it,
  so it is never rendered.
- `toast(txt, pts)` can prefix a toast with "+`<pts>` pts", but its only caller with points,
  `ganar()`, drops the number (`portal.html:1092-1097`).

### 4.3 Access lifecycle

- **Normal:** no `cancelacion`. The client signs in with the email only.
- **Overdue or suspended:** access is not cut. The client sees the account notice in every module
  (`cliente.shell`). Suspension is set by the team from `equipo.cobranza` ("enviar primer aviso").
- **Cancelled:** `cancelarServicio(c, motivo, detalle)` (`portal.html:1130-1138`) sets
  `c.cancelacion = {fecha: today, motivo, detalle, accesoHasta: today + 1 calendar month}`,
  `c.estado = "Cancelado"`, removes any suspension, adds the Offboarding document and checklist,
  logs "Se canceló el servicio (`<motivo>`). Tu acceso sigue activo hasta el `<fecha>`." and
  notifies. It is called from `equipo.cobranza` in two cases: "enviar aviso de cancelación"
  (motivo "falta de pago") and confirming a client's cancellation request (motivo "solicitud del
  cliente").
- **Grace month:** `accesoVigente(c)` is true while today ≤ `accesoHasta`
  (`portal.html:1139`). The client still signs in and sees the red notice "Tu servicio terminó el
  …".
- **Cut-off:** from the day after `accesoHasta`, login answers with the
  `acceso.login.deshabilitado` message, and an open session is cleared on its next render and sent
  to `#acceso` with no message.
- **Reactivation:** not automatic. Only `direccion` has it, in `equipo.cobranza`, card "Cierres y
  Client Offboarding", and only once the access has already expired: the button "reactivar acceso"
  changes to "confirmar: ya se acordaron las condiciones" on the first click; the second click
  deletes `cancelacion` and `suspension`, sets `estado:"Por arrancar"`, empties `cobranza`, logs
  "Se reactivó tu servicio", notifies `acceso.reactivado` ("Tu acceso al portal está activo de
  nuevo") and shows the toast "Acceso reactivado" (`portal.html:1213`, `1245-1250`; cobranza
  spec).

## 5. Observations

**Demo-only scaffolding** (the real app will not have it):

- The whole `acceso.demo` bar: profile switcher, "simular atraso", "reiniciar".
- Login never reads the password, and the note under the form lists working addresses.
- Activation has no token: it serves the last pending purchase, or Café Norte when there is none.
  No email is sent; the invitation link is the button in `planes.html`.
- The session and all data live in `localStorage`.

**Dead code and things with no way in:**

- `tarjetaJuego` (`portal.html:1407-1421`) is never called: clients never see points, levels or
  badges. `INSIGNIAS` is used nowhere else. The sidebar foot shows name and company only.
- `trabajoOrpheus`, `filaOrpheus` and `filaAccion` (`portal.html:1422-1435`) are never called.
- `VISTAS.metricas` (heading "Métricas", `portal.html:2603`) cannot be reached: the router maps
  `#metricas` to `reportes` and `MODULOS` has no `metricas` entry.
- `datosBase().vista` (`portal.html:894`) is never read.

**Routing behaviour worth a test:**

- Team tabs have no URL. A reload, or a link shared with a colleague, always opens `espacio`.
- The fallback to `espacio` misroutes one control: in the `pipeline` panel the lead cards have
  "ver brief" and "agendar" (`portal.html:2014`), which set the tabs `briefs` and `agenda`
  (`portal.html:2135-2136`). `direccion` has `pipeline` ("Ventas") but not those two tabs, so for
  that role both buttons land on "Mi espacio". Seen in code outside this spec's ranges; not run.
- An unknown hash, or the hash of a module the client does not have, renders `cliente.inicio`
  without correcting the URL.
- Opening `#acceso` or `#activar` while signed in shows the form and keeps the session.
- In preview, "Cerrar sesión" returns to the panel instead of signing out, and `preview` stays in
  the session if the panel is reached by browser back.
- A client forced out after the grace month gets no explanation until they try to sign in again.
- Clients invited from `equipo.invitar` are not added to `S.invitaciones`, so `#activar` never
  addresses them; they can only enter through `acceso.login` with their email.

**Desk scene:**

- Three client windows ("Aprobaciones", "Mis pendientes", "Documentos") lead to the top of
  `cliente.solicitudes`, with no anchor to the matching section.
- The team window "Calendario de contenido" has no action button when no client has an upcoming
  unpublished post; the seed posts are all dated November 2026, so from 27 Nov 2026 on it only
  offers "← escritorio".
- Headings do not handle the singular: "1 pendientes", "1 clientes", "1 aprobaciones".
- The production window "Subir archivos" has no forward action by design.
- "Por definir" appears as the monthly fee in "Mi membresía" when the plan has no price (every
  client created by invitation).

**Things a test harness must control:**

- `notificar()` posts to a live Make webhook. Block `hook.us2.make.com` in any browser test that
  opens the mock; a purchase left in `orpheus-contrataciones` fires `invitacion.enviada` on load.
- `HOY` is the real date in the America/Mexico_City time zone and the seed dates are fixed
  (September to November 2026). Overdue counts, "Mi semana", the calendar window and the access
  cut-off all depend on it. The cut-off and the "reactivar acceso" button cannot be reached through
  the interface without moving the clock or editing `localStorage`.
- The mobile drawer closes only with "Cerrar menú" or by choosing an item.
