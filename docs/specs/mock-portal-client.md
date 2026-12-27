# Mock · Client portal modules

> Source: `mocks/pagina-web-actualizada-3/portal.html` lines 834–852, 892–1060, 1070–1192,
> 2300–2343, 2363–2468, 2469–2651, 2652–2803, 2817–2894 (plus 1253–1275, 1375–1393, 1570–1603,
> 3105–3114, 3708–3727 where a handler or a data source lives outside those ranges) · mock v3
> (23 Dec 2026). All `file:line` references below are to `portal.html`.

## 1. Overview

What a signed-in **client** sees inside each module of the portal. `portal.html` is a single-page
app routed by URL hash: `#<module id>` renders one function of `VISTAS` inside
`<main id="main">`, next to the sidebar (the sidebar, login and the desk illustration are specified
in their own spec). There are **7 base modules** every client gets (`inicio`, `progreso`,
`entregables`, `solicitudes`, `reportes`, `soporte`, `membresia`) and **4 optional modules**
switched on per client (`campanas`, `flujos`, `pruebas`, `documentacion`), `portal.html:834-846`.
A client only ever sees their own company (`cli()`, `portal.html:1068`). Team members can open the
same screens through the portal preview; the handlers do not check the role, so every action below
also works in preview.

State lives in memory and in `localStorage["orpheus-portal-demo-v12"]`; client actions send
nothing to a server, with one exception: submitting a Change Request POSTs to a live Make webhook
(`portal.html:1106,1128`). "Today" (`HOY`) is the real current date in `America/Mexico_City`
(`portal.html:869`), while the demo data has fixed dates in Oct–Nov 2026, so overdue states depend
on the day the mock is opened.

Module list (`MODULOS`, `portal.html:834-846`):

| id              | Sidebar name (`nombre`)      | Base        | Sidebar group           | Description (`desc`, shown to the team only)                     |
| --------------- | ---------------------------- | ----------- | ----------------------- | ---------------------------------------------------------------- |
| `inicio`        | "Inicio"                     | yes         | main list               | "Cómo va tu proyecto, qué sigue y qué necesitamos de ti"         |
| `progreso`      | "Progreso del proyecto"      | yes         | main list               | "Etapas, hitos y avances"                                        |
| `entregables`   | "Entregables"                | yes         | main list               | "Documentos, reportes, propuestas y entregas"                    |
| `solicitudes`   | "Solicitudes y aprobaciones" | yes         | main list               | "Lo que necesitamos de ti: información, archivos y aprobaciones" |
| `reportes`      | "Reportes"                   | yes         | "Resultados y cuenta"   | "Indicadores y recomendaciones"                                  |
| `soporte`       | "Soporte"                    | yes         | "Resultados y cuenta"   | "Dudas, solicitudes y acuerdos"                                  |
| `membresia`     | "Membresía y facturación"    | yes         | "Resultados y cuenta"   | "Tu plan, pagos y facturas"                                      |
| `campanas`      | "Campañas"                   | no (line 2) | "Tu proyecto a detalle" | "Campañas activas por canal"                                     |
| `flujos`        | "Flujos"                     | no (line 4) | "Tu proyecto a detalle" | "Automatizaciones y su estado"                                   |
| `pruebas`       | "Pruebas"                    | no (line 3) | "Tu proyecto a detalle" | "Casos de prueba y resultados"                                   |
| `documentacion` | "Documentación técnica"      | no (line 5) | "Tu proyecto a detalle" | "Entrega técnica, integraciones y mantenimiento"                 |

Optional modules by client type (`PLANTILLAS`, `portal.html:847-851`): `marketing` ("Marketing y
contenido") → `campanas`; `automatizacion` ("Automatización e IA") → `flujos`, `pruebas`,
`documentacion`; `marca` ("Identidad de marca") → none. The template only sets the initial list
(`crearCliente`, `portal.html:3711`); the team can tick or untick each optional module per client
afterwards (`portal.html:3614,3679-3682`). A client's modules are
`MODULOS.filter(m => m.base || c.modulos.includes(m.id))` (`modsDe`, `portal.html:1088`).

Demo clients: Café Norte (`cafe`, type `marketing`, modules `campanas`) and Distribuidora Andén
(`anden`, type `automatizacion`, modules `flujos`, `pruebas`, `documentacion`),
`portal.html:896-899,969-972`.

## 2. Screens

### `cliente.*` · Common frame of every module

- **Role(s):** `cliente`; team roles while in portal preview.
- **Reached from:** every module route. Routing rules (`render`, `portal.html:1258-1275`):
  - `#<id>` renders the module when it is in the client's module list; any other hash, or an
    optional module that is switched off, renders `cliente.inicio`.
  - Hash aliases ("secciones que se unieron", `portal.html:1272`): `#formularios`, `#documentos`,
    `#tareas`, `#aprobaciones` → `cliente.solicitudes`; `#ruta` → `cliente.progreso`; `#metricas`
    → `cliente.reportes`.
  - A client opening `#admin` is redirected to `#inicio` (`portal.html:1266`).
  - If the service was cancelled and today is after `cancelacion.accesoHasta`, the session is
    cleared and the client is sent to `#acceso` (`portal.html:1267`); the login then answers "Tu
    acceso se deshabilitó el {fecha}, un mes después de la cancelación del servicio. …"
    (`portal.html:1351`).
- **Identifying content:** browser title `{module nombre} · {empresa} · Orpheus Portal`, e.g.
  "Entregables · Café Norte · Orpheus Portal" (`portal.html:1377`); one `<h1>` per module
  (`cabeza`, `portal.html:1389`).
- **Sections:** inside `<main id="main">`, in this order (`portal.html:1379`):
  1. Preview banner, team only: "Vista previa del portal de **{empresa}**. Así lo ve {contacto}:
     solo su empresa." (`portal.html:1378`).
  2. Account banner `cliente.aviso` (below), only when there is an overdue payment, a suspension or
     a cancellation.
  3. The module: header (`<h1>` + one `<p>` sub-heading, and for optional modules a numbered
     service-line bullet with `title="Línea {n} · {nombre}"`) followed by its cards.
- **Controls:**

  | Control (exact label or aria-label) | Element                                                   | What it does                                                                                                         | Leads to                 |
  | ----------------------------------- | --------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- | ------------------------ |
  | "menú" (`aria-label="Abrir menú"`)  | `button.menu-movil`, first element of every module header | Toggles the sidebar drawer (class `abierto` on `#riel`). Only displayed at viewport ≤ 900px (`portal.html:107-112`). | same screen, drawer open |
  | "volver al panel"                   | `button#salir-prev` in the preview banner (team only)     | Ends the preview (`delete S.sesion.preview`)                                                                         | team panel (`#admin`)    |

- **States and rules:**
  - Every render scrolls the window to the top (`portal.html:1387`), then the anchor jump (if one
    is pending) scrolls again.
  - Feedback is a toast: `div#toast[role=status][aria-live=polite]`, visible for 2.6 s
    (`portal.html:791,1092-1096`).
  - Labels with class `label`, table headers, `dt` labels, the request type line and the
    "Qué necesitamos" / "Para qué" keys are upper-cased by CSS only; the DOM text is as quoted here
    (`portal.html:36,223,253,291,347,706,720,721`).
- **Source:** `render` `portal.html:1258-1275`; `renderWs` `portal.html:1375-1388`; `cabeza`
  `portal.html:1389`; `toast` `portal.html:1092-1096`.

### `cliente.aviso` · Account banner (overdue, suspended, cancelled)

- **Role(s):** `cliente`; team roles in preview.
- **Reached from:** shown automatically at the top of **every** module, above the heading.
- **Identifying content:** `div.aviso-tyc[role=status]` starting with one of: "Tienes un pago
  vencido:", "Actividades suspendidas desde el", "Tu servicio terminó el".
- **Sections:** one of three texts (first match wins):
  1. `cliente.aviso.cancelado` (red; `c.cancelacion` set): "**Tu servicio terminó el {fecha}**
     ({motivo}). Tu acceso al portal sigue activo hasta el **{accesoHasta}**." then either
     "Estamos preparando tu entrega de cierre (Client Offboarding) con lo necesario para continuar
     por tu cuenta." or, once the team delivered the offboarding, "Ya está tu entrega de cierre:
     abrir Client Offboarding." and always "Para retomar el servicio, escribe a tu ejecutivo de
     ventas." `{motivo}` is "solicitud del cliente" or "falta de pago" (`portal.html:1226,1234`).
  2. `cliente.aviso.suspendido` (red; `c.suspension` set, not cancelled): "**Actividades
     suspendidas desde el {fecha} por pago vencido**: {concepto} ({folio}), vencido desde el
     {vence}. Pausamos trabajos, desarrollos y entregas hasta que se regularice el pago. Si sigue
     pendiente, el {fecha del primer aviso + 21 días} se cancela el servicio por falta de pago. La
     suspensión no elimina el saldo pendiente. ver pagos". The ": {concepto} ({folio}), vencido
     desde el {vence}" part is omitted when no invoice is both "por pagar" and past due.
  3. `cliente.aviso.vencido` (yellow; an invoice is "por pagar" and past its due date, and the
     team has not sent the first notice): "**Tienes un pago vencido:** {concepto} ({folio}),
     venció el {vence}. ver pagos". Example: "Tienes un pago vencido: Membresía mensual ·
     noviembre (OS-0019), venció el 13 nov 2026. ver pagos".
  - Dates use the long format `d mmm yyyy`, e.g. "27 dic 2026" (`fLarga`, `portal.html:1115`).
- **Controls:**

  | Control (exact label or aria-label) | Element                                                                                                                                 | What it does                                         | Leads to                          |
  | ----------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- | --------------------------------- |
  | "ver pagos"                         | `a[href="#membresia"]` (overdue and suspended banners)                                                                                  | Hash navigation                                      | `cliente.membresia` (top of page) |
  | "abrir Client Offboarding"          | `a[target=_blank]` → `docs/gestion-orpheus-sitio.html?doc=offboarding` (cancelled banner, only after the team delivers the offboarding) | Opens the offboarding document template in a new tab | `docs.offboarding`                |

- **States and rules:**
  - No banner when the client is up to date.
  - Overdue = invoice `estado === "por pagar"` and `vence` earlier than today (`vencidas`,
    `portal.html:1117`). Pressing "ya pagué · subir comprobante" moves the invoice to "en
    revisión", which removes the yellow banner.
  - Suspension and cancellation are set by the team only (collections panel:
    `portal.html:1223-1226,1233-1234`). Suspension does not disable anything in the client portal;
    it only shows the banner (`suspendido` is used only at `portal.html:1141,1153`).
  - Cancellation also changes `c.estado` to "Cancelado" (shown in the state chip of
    `cliente.inicio` and `cliente.progreso`), hides the Change Request form, and adds the activity
    line "Se canceló el servicio ({motivo}). Tu acceso sigue activo hasta el {fecha}."
    (`portal.html:1131-1136`). Access ends one month after the cancellation date (`masMes`,
    `portal.html:1113,1131,1139`).
  - The offboarding checklist (`ITEMS_OFF`, `portal.html:1142`) is a team-side list; the client
    only gets the banner link and the activity line "Te entregamos tu información de cierre
    (Client Offboarding)" (`portal.html:1242`).
  - Other activity lines the team's collections actions write into the client's history: "Se
    suspendieron las actividades de tu cuenta por pago vencido", "Se reanudaron las actividades de
    tu cuenta", "Registramos tu pago de **{concepto}**", "Se reactivó tu servicio"
    (`portal.html:1224,1228,1248`).
- **Source:** `avisoCliente` `portal.html:1145-1158`; helpers `portal.html:1117-1141`.

### `cliente.inicio` · Inicio

- **Role(s):** `cliente`; team roles in preview.
- **Reached from:** login "entrar" and account activation "crear contraseña y entrar"
  (`portal.html:1343,1352`); sidebar "Inicio"; prototype bar profile buttons such as "Laura · Café
  Norte" (`portal.html:1291`); team preview ("ver portal", "ver como {nombre}",
  `aria-label="Ver portal de {empresa}"`, `portal.html:3577,3602,3616,3754`); fallback for any
  unknown hash, a disabled optional module, or `#admin` opened by a client.
- **Identifying content:** `<h1>` "Hola, {first name of the contact}" (e.g. "Hola, Laura"); card
  headings "Lo que necesitamos de ti", "Etapas del proyecto", "Entregables", "Actividad reciente".
  Sub-heading, built from data (`portal.html:2475`):
  - With open requests: "Tu proyecto va en {pct}%. Hay 1 cosa que necesitamos de ti." / "Tu
    proyecto va en {pct}%. Hay {n} cosas que necesitamos de ti." Before the final period, when some
    are overdue: " y ya venció" (the only one), " y ya vencieron" (all of several), "; 1 ya
    venció" or "; {v} ya vencieron" (some). Example with every date past: "Tu proyecto va en 31%.
    Hay 3 cosas que necesitamos de ti y ya vencieron."
  - Without open requests: "Tu proyecto va en {pct}%. No tienes pendientes: nosotros seguimos
    trabajando."
- **Sections:**
  - **Project card** (dark, `aria-labelledby="t-proy"`): label = company name; `<h2>` = project
    name; "Desde {inicio}"; state chip (`c.estado`, e.g. "En curso", "Por arrancar", "Cancelado");
    "{pct}%" + "de avance"; progress bar `role="img" aria-label="Avance {pct}%"`; "Etapa actual" →
    name of the phase in state `actual` ("Proyecto completado" when all are done); "Siguiente hito"
    → "{hito.nombre} · {hito.fecha}".
  - **"Lo que necesitamos de ti"** (`t-acc`): chip "{n} por hacer" (red when any is overdue) or
    "al día"; the first 4 open requests as request rows (see `cliente.solicitudes`); when the
    client has documents still requested: "Además te pedimos 1 archivo." / "Además te pedimos {n}
    archivos." + link "ver cuáles"; footer text "{k} completada" / "{k} completadas" and, with
    more than 4 open, " · {m} más por hacer"; link "ver todas las solicitudes".
  - **"Etapas del proyecto"** (`t-etapas`): `ol[aria-label="Etapas del proyecto"]`, one item per
    phase: name + "Completada" / "Etapa actual" / "Próxima" + " · {h} de {t} hitos"; below,
    "Próximo hito" + milestone name + "fecha estimada · {fecha}".
  - **"Entregables"** (`t-ent`): up to 4 deliverables, those pending approval first; each row:
    name, category (service-line name) + " · " + "Actualizado · {fecha}" or "Fecha estimada ·
    {fecha}", client-facing state chip, and one action (see controls).
  - **"Actividad reciente"** (`t-act`): the 5 newest activity lines (text + relative time such as
    "justo ahora", "hace 1 día").
  - **Desk** ("Tu escritorio", `escritorioHTML(deskCliente(c))`, `portal.html:2501`): specified in
    the desk spec. Its windows are extra entry points to the modules (see section 3).
- **Controls:**

  | Control (exact label or aria-label) | Element                                                                                                                                                       | What it does                                                                                      | Leads to                                                                                                   |
  | ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
  | "subir archivos"                    | `button[data-ancla="sol-archivos"]` on a request row of type "Subir archivos"                                                                                 | Stores the anchor, navigates                                                                      | `cliente.solicitudes`, scrolls to `#sol-archivos` (card "Archivos"), highlights it, focuses the file input |
  | "responder"                         | `button[data-ancla="form-brief"]` (request from a task of type forms) or `button[data-ancla="form-{id}"]` (form without a task), type "Compartir información" | Same                                                                                              | `cliente.solicitudes`, scrolls to that form row in "Formularios" and focuses its "responder" button        |
  | "revisar"                           | `button[data-ancla="ap-{id}"]` (or `"sol-aprobaciones"` when the task has no linked approval), type "Revisar y aprobar"                                       | Same                                                                                              | `cliente.solicitudes`, scrolls to that approval card (or to the "Aprobaciones" card) and focuses "aprobar" |
  | "marcar como hecho"                 | `button[data-hecho="{task id}"]` on a request row of type "Confirmar"                                                                                         | Marks the task done, adds activity "Completaste **{título}**", toast = the task title, re-renders | same screen; the row leaves the list                                                                       |
  | "ver cuáles"                        | `a[href="#solicitudes"][data-ancla="sol-archivos"]`                                                                                                           | Navigates with anchor                                                                             | `cliente.solicitudes#sol-archivos`                                                                         |
  | "ver todas las solicitudes"         | `a[href="#solicitudes"]`                                                                                                                                      | Hash navigation                                                                                   | `cliente.solicitudes` (top)                                                                                |
  | "ver el detalle"                    | `a[href="#progreso"]` in "Etapas del proyecto"                                                                                                                | Hash navigation                                                                                   | `cliente.progreso`                                                                                         |
  | "ver todos ({n})"                   | `a[href="#entregables"]` in "Entregables" (n = total deliverables, also "ver todos (0)")                                                                      | Hash navigation                                                                                   | `cliente.entregables`                                                                                      |
  | "revisar y aprobar"                 | `button[data-ancla="ap-{id}"]` on a deliverable row in state "Pendiente de aprobación"                                                                        | Navigates with anchor                                                                             | `cliente.solicitudes`, scrolls to that approval card                                                       |
  | "abrir"                             | `button[data-ver="{nombre}"]` on any other deliverable row that is not "En preparación"                                                                       | Toast "En el portal real aquí se abre {nombre}" (placeholder)                                     | nowhere                                                                                                    |
  | "abrir"                             | `a[target=_blank]` when the deliverable has a `url`                                                                                                           | Opens the URL in a new tab. No code sets `url`, so this never renders (`portal.html:2427`)        | external                                                                                                   |
  | "ver historial"                     | `a[href="#progreso"]` in "Actividad reciente", only when there are more than 5 activity lines                                                                 | Hash navigation                                                                                   | `cliente.progreso`                                                                                         |

- **States and rules:**
  - Empty "Lo que necesitamos de ti": "Estás al día. Te avisaremos aquí cuando necesitemos algo."
  - Empty "Entregables": "Aquí aparecerán tus entregables en cuanto los compartamos contigo."
  - Empty "Actividad reciente": "Aquí verás los avances importantes de tu proyecto."
  - A deliverable "En preparación" shows the text "Pronto" instead of a button.
  - Brand-new client (`crearCliente`, `portal.html:3708-3727`): "Hola, {nombre}", "Tu proyecto va
    en 0%. Hay 2 cosas que necesitamos de ti." (requests "Completa el brief del negocio" and "Sube
    tus archivos de marca", no due dates so never overdue), chip "Por arrancar", "Desde hoy", stage
    "Diagnóstico", milestone "Sesión de diagnóstico · por definir", "Además te pedimos 1 archivo.",
    empty deliverables text, one activity line "Se creó tu workspace" (plus "Contrataste
    **{plan}** en línea" when the client came from the plans page, `portal.html:3743`).
  - Progress % = completed milestones / all milestones, rounded (`progreso`,
    `portal.html:1071-1075`).
- **Source:** `VISTAS.inicio` `portal.html:2470-2502`; `ACCIONES.inicio` `portal.html:2675`;
  `filaSolicitud` `portal.html:2412-2422`; `accEntregable` `portal.html:2424-2429`; `etapasHTML`
  `portal.html:2452-2458`.

### `cliente.progreso` · Progreso del proyecto

- **Role(s):** `cliente`; team roles in preview.
- **Reached from:** sidebar "Progreso del proyecto"; `cliente.inicio` via "ver el detalle" and "ver
  historial"; desk window "Mi proyecto" via "ver el progreso completo →"; hash alias `#ruta`.
- **Identifying content:** `<h1>` "Progreso del proyecto"; sub-heading "{proyecto} · {pct}%
  completado" (e.g. "Estrategia digital y contenido · 31% completado"); "Etapa actual"; "{n}
  etapas"; `<h2>` "Historial".
- **Sections:**
  - **Stage card** (dark): label "Etapa actual" + `<h2>` current phase name; "{pct}%"; state chip
    (`c.estado`); the project line (`role="img" aria-label="Avance {pct}%, fase actual {fase}"`)
    with one caption per phase: name + "Completada" / "En curso" / "Próxima"; "Próximo hito" +
    "{hito.nombre} · {hito.fecha}".
  - **Route map**: sign "{n} etapas" + service-line bullet; one block per phase: `<h3>` phase name
    - chip "completada" / "en curso" / "próxima", and the list of its milestones (done ones carry
      class `ok`).
  - **"Historial"** (`t-hist`): every activity line, newest first.
- **Controls:**

  | Control (exact label or aria-label)     | Element | What it does                                                               | Leads to |
  | --------------------------------------- | ------- | -------------------------------------------------------------------------- | -------- |
  | (none besides the common "menú" button) | —       | The module is read-only; `ACCIONES.progreso` is empty (`portal.html:2676`) | —        |

- **States and rules:**
  - Empty history: "Aquí verás los avances importantes de tu proyecto."
  - At viewport ≤ 640px the caption row under the project line hides the 5th and later phases
    (`portal.html:203`); the route map still lists all of them.
  - The phase and milestone shown change when the team picks "Fase actual" for the client; that
    adds the activity line "Tu proyecto llegó a la estación **{fase}**" and sets the next
    milestone date to "por definir" (`portal.html:3683-3688`).
- **Source:** `VISTAS.progreso` `portal.html:2503-2518`; `lineaProyecto` `portal.html:1395-1406`;
  `actividadHTML` `portal.html:2459`.

### `cliente.entregables` · Entregables

- **Role(s):** `cliente`; team roles in preview.
- **Reached from:** sidebar "Entregables"; `cliente.inicio` via "ver todos ({n})"; desk window
  "Entregables" via "ver entregables →".
- **Identifying content:** `<h1>` "Entregables"; sub-heading "Documentos, reportes, propuestas y
  entregas de tu proyecto."; filter group `aria-label="Filtrar entregables por estado"`; category
  headings such as "Estrategia", "Contenido".
- **Sections:**
  - **Filter bar** (only when there are 2 or more deliverables): "Todos {n}" followed by one button
    per client-facing state that has at least one deliverable, in this order: "Pendiente de
    aprobación {n}", "En revisión {n}", "En preparación {n}", "Aprobado {n}", "Entregado {n}".
  - **List** (`#ent-lista`): grouped under an `<h2>` per category = service-line name of the
    deliverable ("Estrategia", "Contenido", "IA", "Automatización", "Desarrollo", "Marca"); inside
    a group, ordered pending approval → in review → in preparation → approved → delivered.
  - **Deliverable card**: cover with the type label (`tipo`, e.g. "PDF", "Diseño", "Documento",
    "Diagrama", "Video", "Foto"); `<h3>` name; state chip; description (the linked approval's
    `detalle`, else the deliverable's `desc`); "Actualizado · {fecha}" or "Fecha estimada ·
    {fecha}" (in preparation) + " · {versión}" (e.g. " · v2"); one action.
- **Controls:**

  | Control (exact label or aria-label)                                                                         | Element                                                                                    | What it does                                                            | Leads to                                             |
  | ----------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------- | ---------------------------------------------------- |
  | "Todos {n}"                                                                                                 | `button[data-fent="todos"][aria-pressed]`                                                  | Shows every deliverable; re-renders the list only                       | same screen                                          |
  | "Pendiente de aprobación {n}" / "En revisión {n}" / "En preparación {n}" / "Aprobado {n}" / "Entregado {n}" | `button[data-fent="aprobacion\|revision\|preparacion\|aprobado\|entregado"][aria-pressed]` | Keeps only that state; sets `aria-pressed="true"` on the pressed button | same screen                                          |
  | "revisar y aprobar"                                                                                         | `button[data-ancla="ap-{id}"]` on a card in "Pendiente de aprobación"                      | Navigates with anchor                                                   | `cliente.solicitudes`, scrolls to that approval card |
  | "abrir"                                                                                                     | `button[data-ver="{nombre}"]` on cards in review, approved or delivered                    | Toast "En el portal real aquí se abre {nombre}" (placeholder)           | nowhere                                              |
  | "abrir"                                                                                                     | `a[target=_blank]` when the deliverable has a `url`                                        | Never rendered: no code sets `url` (`portal.html:2427`)                 | external                                             |

- **States and rules:**
  - Client-facing state (`estadoEntregable`, `portal.html:2375-2384`), computed from the internal
    state without changing it: internal "entregado" → "Entregado"; "en proceso" → "En
    preparación"; an approval with the same name that is pending → "Pendiente de aprobación"; that
    approval in "cambios" → "En revisión"; a team document published as external without approval
    → "Entregado"; internal "aprobado" → "Aprobado"; anything else → "En revisión".
  - A card "En preparación" shows the text "Lo verás aquí en cuanto esté listo." instead of a
    button.
  - Empty, no deliverables at all: "Aquí aparecerán tus entregables en cuanto los compartamos
    contigo." (and no filter bar).
  - Empty for the chosen filter: "No hay entregables con este estado."
  - The chosen filter is kept in memory (`FENT`) while moving between modules; it resets to
    "Todos" on reload (`portal.html:2439`).
  - Deliverables appear here when the team: publishes an external document as ready (activity
    "Orpheus publicó tu **{nombre}**", `portal.html:3107-3111`), uploads a file for the client
    ("Orpheus compartió **{archivo}**", `portal.html:3019-3021`), or sends an edited piece for
    approval ("Orpheus te envió **{archivo}** para aprobar" / "Producción mandó **{archivo}** a
    aprobación", `portal.html:3069-3075,3509-3514`). Sending a piece for approval also creates a
    pending approval; so does publishing a document that carries an approval text (the commercial
    proposal, `portal.html:2829,3111`).
- **Source:** `VISTAS.entregables` `portal.html:2519-2525`; `entregablesCliente`
  `portal.html:2385-2390`; `cardEntregable` `portal.html:2431-2438`; `listaEnt`
  `portal.html:2445-2450`; `ACCIONES.entregables` `portal.html:2748-2755`.

### `cliente.solicitudes` · Solicitudes y aprobaciones

- **Role(s):** `cliente`; team roles in preview.
- **Reached from:** sidebar "Solicitudes y aprobaciones" (it carries the open-request count,
  `aria-label="{n} pendientes"`, `portal.html:1360-1362`); `cliente.inicio` via "ver todas las
  solicitudes", "ver cuáles", "subir archivos", "responder", "revisar", "revisar y aprobar";
  `cliente.entregables` via "revisar y aprobar"; desk windows "Aprobaciones" ("ir a aprobaciones
  →"), "Mis pendientes" ("ver mis solicitudes →"), "Documentos" ("subir archivos y formularios
  →"); hash aliases `#formularios`, `#documentos`, `#tareas`, `#aprobaciones`.
- **Identifying content:** `<h1>` "Solicitudes y aprobaciones"; card headings "Lo que necesitamos
  de ti", "Aprobaciones", "Formularios", "Archivos"; "Arrastra tus archivos aquí".
  Sub-heading (`portal.html:2531`): with open requests "Lo que necesitamos de ti para avanzar:
  {n} por hacer." and, before the period when some are overdue, ", ya vencida" (the only one),
  ", todas vencidas" (all of several), ", 1 de ellas vencida" or ", {v} de ellas vencidas".
  Without open requests: "Estás al día. Aquí queda el registro de lo que nos compartiste y
  aprobaste."
- **Sections:**
  - **"Lo que necesitamos de ti"** (`t-sol`): filter group `aria-label="Filtrar solicitudes"` and
    the request list `#sol-lista`. The list merges (`accionesCliente`, `portal.html:2399-2410`):
    every task assigned to the client; approvals not linked to a task, titled "Aprueba:
    {título}"; forms, titled "Responde: {nombre}" (the Client Brief is left out when a client task
    already points at the forms). Order: overdue, pending, completed; then by due date.
  - **Request row**: type line "Subir archivos" / "Compartir información" / "Revisar y aprobar" /
    "Confirmar"; title; "Qué necesitamos" + detail; "Para qué" + reason (only when the item has
    `porque`; no demo item has it); chip "vencida" / "pendiente" / "completada"; date "venció el
    {d mmm}" / "antes del {d mmm}" / "fecha límite {d mmm}" (completed), e.g. "venció el 3 nov";
    one button while open.
  - **"Aprobaciones"** (`#sol-aprobaciones`): chip "{n} por revisar" or "nada por aprobar"; text
    "Revisa y aprueba, o pide cambios. Tu respuesta mueve el proyecto a la siguiente etapa."; one
    card per pending approval (`#ap-{id}`: cover "por aprobar", `<h3>` title, chip "Pendiente de
    aprobación", detail, two buttons); then "Decisiones tomadas": one row per decided approval with
    its detail and chip "Aprobado", or "Pediste cambios: {comentario}" and chip "cambios pedidos".
  - **"Formularios"** (`#sol-formularios`, only when the client has forms): one row per form
    (`#form-{id}`): name, "{desc} · {tiempo}" (e.g. "Tu negocio, objetivos e inversión · 10 min"),
    and "responder" or the chip "enviado".
  - **"Archivos"** (`#sol-archivos`): drop zone "Arrastra tus archivos aquí" / "o haz clic para
    elegirlos" with format tags "PDF", "AI", "PNG", "JPG", "DOCX", "XLSX", "MP4"; note "En el
    prototipo los archivos no se suben a ningún lado: solo se agregan a la lista."; heading "Lo que
    te pedimos y nos compartiste" with one row per document: name, "Recibido · {fecha}" or "Aún no
    lo recibimos", chip "por enviar" (requested) / "recibido" / "revisado" (approved by the team).
- **Controls:**

  | Control (exact label or aria-label)                        | Element                                                                                     | What it does                                                                                                                                                                                                                                         | Leads to                                                             |
  | ---------------------------------------------------------- | ------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
  | "Por hacer {n}"                                            | `button[data-fsol="abiertas"][aria-pressed]` (default)                                      | Lists open requests (pending + overdue); re-renders `#sol-lista` only                                                                                                                                                                                | same screen                                                          |
  | "Vencidas {n}"                                             | `button[data-fsol="vencida"]`                                                               | Lists overdue requests                                                                                                                                                                                                                               | same screen                                                          |
  | "Completadas {n}"                                          | `button[data-fsol="completada"]`                                                            | Lists completed requests                                                                                                                                                                                                                             | same screen                                                          |
  | "Todas {n}"                                                | `button[data-fsol="todas"]`                                                                 | Lists every request                                                                                                                                                                                                                                  | same screen                                                          |
  | "subir archivos"                                           | `button[data-ancla="sol-archivos"]` on a row of type "Subir archivos"                       | Smooth-scrolls to the "Archivos" card, highlights it (class `resalta`), focuses the file input                                                                                                                                                       | `cliente.solicitudes#sol-archivos`                                   |
  | "responder" (request row)                                  | `button[data-ancla="form-brief"]` or `"form-{id}"` on a row of type "Compartir información" | Scrolls to that form row and focuses its "responder" button                                                                                                                                                                                          | `cliente.solicitudes#form-{id}`                                      |
  | "revisar"                                                  | `button[data-ancla="ap-{id}"]` or `"sol-aprobaciones"` on a row of type "Revisar y aprobar" | Scrolls to the approval card and focuses "aprobar"                                                                                                                                                                                                   | `cliente.solicitudes#ap-{id}`                                        |
  | "marcar como hecho"                                        | `button[data-hecho="{task id}"]` on a row of type "Confirmar"                               | Task done; activity "Completaste **{título}**"; toast = task title; full re-render                                                                                                                                                                   | same screen                                                          |
  | "aprobar"                                                  | `button[data-aprobar="{id}"]` on an approval card                                           | Approval → "aprobado"; activity "Aprobaste **{título}**"; the deliverable with the same name → internal "aprobado"; the linked task (if any) is completed (extra activity "Completaste **{tarea}**", toast = task title), otherwise toast "Aprobado" | same screen; card moves to "Decisiones tomadas" with chip "Aprobado" |
  | "pedir cambios"                                            | `button[data-cambios="{id}"]` on an approval card                                           | Injects the comment form into `#cm-{id}` and focuses its textarea                                                                                                                                                                                    | `cliente.solicitudes.cambios`                                        |
  | "responder" (form row "Client Brief")                      | `button[data-form="brief"]`                                                                 | Opens the brief form inline in `#fi-brief`; the button becomes disabled                                                                                                                                                                              | `cliente.solicitudes.brief`                                          |
  | "responder" (any other form row)                           | `button[data-form="{id}"]`                                                                  | Opens the short form inline in `#fi-{id}`; the button becomes disabled                                                                                                                                                                               | `cliente.solicitudes.formulario`                                     |
  | "Arrastra tus archivos aquí" / "o haz clic para elegirlos" | `label#drop.drop` wrapping `input#archivos[type=file][multiple]` (visually hidden)          | Click opens the file picker; dragging over adds class `sobre`; choosing or dropping files runs the simulated upload below                                                                                                                            | same screen                                                          |

- **States and rules:**
  - Simulated upload (`portal.html:2688-2699`): for each file, the first document still "por
    enviar" becomes "recibido", gets today's date ("Recibido · {d mmm}") and its name becomes
    "{nombre} · {archivo}"; when nothing is requested any more, a new row named after the file is
    added on top. Then the first open client task of type "Subir archivos" is completed (activity
    "Completaste **{título}**", toast = task title); with no such task the toast is "Archivo
    recibido" or "{n} archivos recibidos". The file itself is not kept. No `accept` attribute: the
    format tags are informative.
  - A request is overdue when it is open and its due date is before today; requests without a due
    date are never overdue (`portal.html:2408`).
  - Empty list texts by filter: "No tienes nada pendiente. Nosotros seguimos trabajando y te
    avisamos cuando necesitemos algo." (Por hacer); "No tienes solicitudes vencidas." (Vencidas);
    "Todavía no hay solicitudes completadas." (Completadas); "Todavía no te hemos pedido nada."
    (Todas).
  - Empty "Aprobaciones" (none pending, none decided): "Cuando tengamos algo para tu visto bueno,
    aparecerá aquí."
  - Empty "Archivos" list: "Todavía no te hemos pedido archivos."
  - The "Formularios" card is not rendered when the client has no forms.
  - The filter is kept in memory (`FSOL`) between modules; resets to "Por hacer" on reload.
  - An anchor jump only scrolls when the element exists (an `#ap-{id}` card exists only while the
    approval is pending), `portal.html:2667-2673`.
  - What the client never sees here (`portal.html:2359-2362,2401,2549`): tasks whose owner is
    Orpheus (only `quien === "cliente"` tasks are listed), who is responsible, priorities, the
    team's internal documents and comments; documents of type `orpheus` are filtered out of
    "Archivos".
  - Requests the team adds with "Pedir una acción al cliente" have no target, so they show as type
    "Confirmar" with "marcar como hecho" and the default detail "Pedido por Orpheus"
    (`portal.html:3690-3693`).
  - Brand-new client: 2 open requests ("Completa el brief del negocio" → "responder"; "Sube tus
    archivos de marca" → "subir archivos"), chip "nada por aprobar" with the empty approvals text,
    one form "Client Brief", one requested document "Logo y materiales de marca" with "Aún no lo
    recibimos" / "por enviar".
- **Source:** `VISTAS.solicitudes` `portal.html:2526-2552`; `accionesCliente`
  `portal.html:2399-2410`; `filaSolicitud` `portal.html:2412-2422`; `listaSol`
  `portal.html:2440-2444`; `aprobacionCard` `portal.html:2460-2467`; `ACCIONES.solicitudes`,
  `.documentos`, `.formularios`, `.aprobaciones` `portal.html:2677-2776`; `bindAncla`, `irAncla`
  `portal.html:2661-2673`; `marcarTarea` `portal.html:2653-2657`.

### `cliente.solicitudes.cambios` · Request changes on an approval (inline form)

- **Role(s):** `cliente`; team roles in preview.
- **Reached from:** `cliente.solicitudes` via "pedir cambios" on an approval card.
- **Identifying content:** inside the approval card: textarea with placeholder "Qué cambiarías y
  por qué" and button "enviar comentarios".
- **Sections:** one form inside `#cm-{id}`.
- **Controls:**

  | Control (exact label or aria-label)                                              | Element               | What it does                                                                                                                                                                                     | Leads to                                                                                                               |
  | -------------------------------------------------------------------------------- | --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------- |
  | "Qué cambiarías" (visually hidden label; placeholder "Qué cambiarías y por qué") | `textarea#cm-t-{id}`  | Free text, required by the handler                                                                                                                                                               | —                                                                                                                      |
  | "enviar comentarios"                                                             | `button[type=submit]` | Approval → "cambios" with the comment; activity "Pediste cambios en **{título}**"; the linked task (if any) is completed (toast = task title), otherwise toast "Comentarios enviados"; re-render | `cliente.solicitudes`: row in "Decisiones tomadas" reading "Pediste cambios: {comentario}" with chip "cambios pedidos" |

- **States and rules:** empty text → nothing happens, no message. No cancel button; pressing
  "pedir cambios" again rebuilds an empty form. The deliverable with the same name shows "En
  revisión" afterwards. The team sees the comment in its approvals table (`portal.html:3627`).
- **Source:** `ACCIONES.aprobaciones` `portal.html:2764-2775`.

### `cliente.solicitudes.brief` · Client Brief (inline form)

- **Role(s):** `cliente`; team roles in preview.
- **Reached from:** `cliente.solicitudes` via "responder" on the form row "Client Brief" (the row
  is the target of the "responder" request button for "Completa el brief del negocio").
- **Identifying content:** legends "01 · Contacto", "02 · Tu negocio", "03 · Situación actual",
  "04 · Necesidades", "05 · Objetivos", "06 · Inversión y tiempos"; button "enviar brief".
- **Sections:** six fieldsets, 25 fields (`BRIEF`, `portal.html:2817-2824`). Field ids are
  `br-{key}`; `name` = key.
  - "01 · Contacto": "Nombre completo" (`nombre`), "Puesto" (`puesto`), "Empresa" (`empresa`),
    "Ciudad" (`ciudad`), "Correo" (`correo`), "WhatsApp" (`whatsapp`), "Sitio web o redes"
    (`web`). Text inputs.
  - "02 · Tu negocio": "Giro o industria" (`giro`), "Años operando" (`anios`), "Tamaño del equipo"
    (`equipo`, select: "elige…", "solo yo", "2 a 5 personas", "6 a 20 personas", "más de 20"),
    "Ticket promedio" (`ticket`), "Productos o servicios principales" (`productos`, textarea),
    "¿Quién es tu cliente ideal?" (`cliente_ideal`, textarea).
  - "03 · Situación actual": "¿Qué te trajo con nosotros?" (`motivo`, textarea), "Canales que usas
    hoy" (`canales`), "Herramientas que ya usas" (`herramientas`).
  - "04 · Necesidades": "¿En qué te podemos ayudar?" (`servicios`), "El problema principal que
    quieres resolver" (`problema`, textarea), "¿Qué has intentado antes y cómo te fue?"
    (`intentado`, textarea).
  - "05 · Objetivos": "Objetivo a 3 meses" (`obj_3m`), "Objetivo a 12 meses" (`obj_12m`), "¿Cómo
    sabremos que funcionó?" (`exito`).
  - "06 · Inversión y tiempos": "Rango de inversión mensual (MXN)" (`inversion`, select: "elige…",
    "menos de $10,000", "$10,000 a $20,000", "$20,000 a $40,000", "más de $40,000", "aún no lo
    defino"), "Fecha ideal de arranque" (`arranque`), "¿Quién toma la decisión?" (`decision`).
- **Controls:**

  | Control (exact label or aria-label) | Element                                           | What it does                                                                                                                                                                                                                                            | Leads to                                                                                 |
  | ----------------------------------- | ------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
  | The 25 fields listed above          | `input`, `textarea`, `select` with ids `br-{key}` | Collect the answers; "Nombre completo", "Empresa" and "Correo" come prefilled from the client record, plus any answers already stored                                                                                                                   | —                                                                                        |
  | "enviar brief"                      | `button[type=submit]`                             | Validates, stores `c.brief = {estado:"respondido", origen:"portal", fecha, respuestas}`, marks the form "completo", completes the first open task of type forms, adds activity "Enviaste tu **Client Brief**", toast "Client Brief enviado", re-renders | `cliente.solicitudes`: the form row shows chip "enviado"; the request moves to completed |
  | "cancelar"                          | `button[data-cancel]`                             | Removes the form without saving and re-enables "responder"                                                                                                                                                                                              | `cliente.solicitudes`                                                                    |

- **States and rules:**
  - Validation: only `nombre`, `empresa` and `problema` are required. Error in `p#br-err`
    (`role="alert"`): "Para enviarlo falta tu nombre, tu empresa o el problema principal." The
    e-mail format is not checked.
  - On open, focus goes to the first field.
  - After sending, the client cannot reopen, read or edit the answers; the team reads them in the
    client folder and in the sales briefs list (`vistaBrief`, `portal.html:2890-2894`, rendered
    only at `portal.html:3000`; `portal.html:1964`).
  - Satisfies the badge condition "Brief completo" and adds the form's points (see section 4);
    neither is shown to the client.
- **Source:** `ACCIONES.formularios` `portal.html:2705-2728`; `BRIEF` `portal.html:2817-2824`.

### `cliente.solicitudes.formulario` · Any other form (inline short form)

- **Role(s):** `cliente`; team roles in preview.
- **Reached from:** `cliente.solicitudes` via "responder" on a form row that is not the Client
  Brief (demo: "Preguntas frecuentes de clientes" for Distribuidora Andén).
- **Identifying content:** "¿Qué hace única a tu empresa?", "¿Cuál es tu objetivo principal en 3
  meses?", "Versión corta para el prototipo. En el portal real aquí va el formulario completo."
- **Sections:** one form inside `#fi-{id}` with two fixed questions, the same for every form.
- **Controls:**

  | Control (exact label or aria-label)          | Element                      | What it does                                                                                                                                                                                               | Leads to                                        |
  | -------------------------------------------- | ---------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------- |
  | "¿Qué hace única a tu empresa?"              | `textarea#q1-{id}[required]` | Free text                                                                                                                                                                                                  | —                                               |
  | "¿Cuál es tu objetivo principal en 3 meses?" | `input#q2-{id}[required]`    | Free text                                                                                                                                                                                                  | —                                               |
  | "enviar"                                     | `button[type=submit]`        | Browser `required` validation, then: form → "completo", activity "Enviaste **{nombre}**", toast "{nombre} enviado" (e.g. "Preguntas frecuentes de clientes enviado"), re-render. The answers are discarded | `cliente.solicitudes`: row shows chip "enviado" |
  | "cancelar"                                   | `button[data-cancel]`        | Removes the form and re-enables "responder"                                                                                                                                                                | `cliente.solicitudes`                           |

- **States and rules:** placeholder form; the questions do not depend on the form.
- **Source:** `ACCIONES.formularios` `portal.html:2729-2746`.

### `cliente.reportes` · Reportes

- **Role(s):** `cliente`; team roles in preview.
- **Reached from:** sidebar "Reportes" (group "Resultados y cuenta"); desk windows "Reportes" and
  "Mi proyecto" via "ver reportes →"; hash alias `#metricas`.
- **Identifying content:** `<h1>` "Reportes"; sub-heading "Indicadores, resultados y
  recomendaciones de tu proyecto."; `<h2>` "Recomendaciones"; "en 8 semanas".
- **Sections:**
  - **KPI tiles** (one per `kpis` entry): name, value, "**{d}** en 8 semanas" (e.g. "+22% en 8
    semanas"), sparkline `role="img" aria-label="Tendencia de {nombre} en 8 semanas"`.
  - **Weekly chart**: `<h2>` = `semanas.titulo` (e.g. "Mensajes recibidos por semana"); bar chart
    `role="img" aria-label="{titulo}"`, one bar per week ("S1"…), the last bar labelled with its
    value.
  - **"Recomendaciones"**: one paragraph per recommendation, each with a service-line bullet.
- **Controls:**

  | Control (exact label or aria-label) | Element                             | What it does                                                                                                                            | Leads to    |
  | ----------------------------------- | ----------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- | ----------- |
  | Bar of the weekly chart             | `g.b[data-l]` inside `.grafica svg` | On pointer enter shows a tooltip "{semana}: {valor} {unidad}" (e.g. "S8: 46 mensajes"); hides on pointer leave. Not focusable, no click | same screen |

- **States and rules:** client without KPIs (brand-new client): a single card "Tus indicadores
  aparecen aquí" / "Después del diagnóstico definimos qué medir y cada semana verás cómo va."; the
  chart and the recommendations are emitted inside an HTML comment and therefore not shown
  (`portal.html:2555-2557`).
- **Source:** `VISTAS.reportes` `portal.html:2553-2558`; `spark`, `barras`, `activarGraficas`
  `portal.html:2629-2650`; `ACCIONES.reportes` `portal.html:2787`.

### `cliente.soporte` · Soporte

- **Role(s):** `cliente`; team roles in preview.
- **Reached from:** sidebar "Soporte" (group "Resultados y cuenta"); `cliente.membresia` via
  "solicitar cambio"; desk window "Soporte" via "escribir al equipo →".
- **Identifying content:** `<h1>` "Soporte"; sub-heading "Dudas, solicitudes y acuerdos con el
  equipo."; toggle group `aria-label="Tipo de mensaje"`; "Respondemos en horario laboral."
- **Sections:** one card: message thread `#hilo` (each message: "{autor} · {fecha}" + text; the
  client's own messages aligned right), the message-type toggle, the compose form, the note
  "Respondemos en horario laboral."
- **Controls:**

  | Control (exact label or aria-label)                                 | Element                                            | What it does                                                                                                                                                                                                            | Leads to    |
  | ------------------------------------------------------------------- | -------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------- |
  | "duda"                                                              | `.tipos button[aria-pressed]` (pressed by default) | Selects the message type (exclusive toggle)                                                                                                                                                                             | same screen |
  | "solicitud de cambio"                                               | `.tipos button[aria-pressed]`                      | Selects the message type                                                                                                                                                                                                | same screen |
  | "acuerdo"                                                           | `.tipos button[aria-pressed]`                      | Selects the message type                                                                                                                                                                                                | same screen |
  | "Mensaje" (visually hidden label; placeholder "Escribe tu mensaje") | `textarea#txt`                                     | Message text                                                                                                                                                                                                            | —           |
  | "enviar"                                                            | `form#f-msg button[type=submit]`                   | Appends a message signed "{contacto} · {tipo}" dated "ahora" (e.g. "Laura Pérez · duda · ahora"), toast "Mensaje enviado", re-renders with the thread scrolled to the end, the text cleared and the type back to "duda" | same screen |

- **States and rules:**
  - Empty or whitespace-only text → nothing happens, no message.
  - The type only labels the message; "solicitud de cambio" does not create a Change Request.
  - No activity line is written. No reply is produced; the team panels have no screen that reads
    or answers `mensajes` (only use outside this view: the client desk, `portal.html:1576,1587`).
  - No empty-state text: a client with no messages sees an empty thread. A brand-new client has
    one message from "Equipo Orpheus": "¡Bienvenido! Empieza por el brief: con eso preparamos tu
    diagnóstico." dated "hoy" (`portal.html:3722`).
  - The first own message satisfies the badge condition "Buena comunicación"; each own message
    adds 10 points (not shown to the client).
- **Source:** `VISTAS.soporte` `portal.html:2559-2565`; `ACCIONES.soporte` `portal.html:2789-2801`.

### `cliente.membresia` · Membresía y facturación

- **Role(s):** `cliente`; team roles in preview.
- **Reached from:** sidebar "Membresía y facturación" (group "Resultados y cuenta");
  `cliente.aviso` via "ver pagos"; desk window "Mi membresía" via "ver membresía y facturas →".
- **Identifying content:** `<h1>` "Membresía y facturación"; sub-heading "Tu plan con Orpheus
  Studio, lo que incluye, tus pagos y tus facturas."; card headings "Próximo pago", "Datos de
  facturación", "Facturas", "Solicitudes de cambio", "Términos y condiciones"; label "Tu plan".
- **Sections** (left column: plan, phase payments, invoices; right column: next payment, billing
  data, change requests, terms):
  - **Plan card** (dark, `t-plan`): label "Tu plan"; `<h2>` plan name (e.g. "Membresía mensual",
    "Proyecto por fases"); "{detalle} · desde {desde}"; service-line bullets. Membership: price
    "{$15,000}" + "al mes + IVA", or "Por definir" when there is no price; chip "Activa · renueva
    {renueva}". Project: sum of the phases "{$40,000}" + "proyecto + IVA"; chip "{n} fases". Then
    "Incluye" (list), "Uso de este mes" (only when the plan has usage rows: "{concepto}" + "{u} de
    {t}" + bar) and an optional note (`plan.extra`).
  - **"Pagos por fase"** (project plans only): table "Fase", "Monto + IVA", "Anticipo 50%",
    "Finiquito 50%" with chips "pagado", "por pagar", "en revisión" or "—".
  - **"Facturas"** ("CFDI 4.0 · PDF y XML"): table "Folio", "Fecha", "Concepto", "Total",
    "Estado", "Archivos"; newest first; chip "pagada" / "por pagar" / "en revisión".
  - **"Próximo pago"** (`t-pago`): the first invoice that is not "pagada" (oldest first): chip =
    its state; total amount; "{concepto} · vence {vence}"; breakdown "Subtotal", "IVA 16%",
    "Retención ISR 1.25%" (shown with "−", only when the billing data says legal entity), "Total";
    "Transferencia SPEI. Cuenta y CLABE: por definir"; then the pay button, or after pressing it
    "Recibimos tu comprobante. Lo confirmamos en 1 día hábil."
  - **"Datos de facturación"**: "Razón social", "RFC", "Régimen", "Uso de CFDI", "Envío".
  - **"Solicitudes de cambio"** and **"Términos y condiciones"**: see `cliente.membresia.cambios`.
- **Controls:**

  | Control (exact label or aria-label) | Element                                                                    | What it does                                                                                                                                                          | Leads to                                                                                                                                             |
  | ----------------------------------- | -------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
  | "ya pagué · subir comprobante"      | `button[data-pague="{folio}"]`, only while the next invoice is "por pagar" | No file dialog. Invoice → "en revisión"; activity "Enviaste el comprobante de **{concepto}**"; toast "Comprobante enviado. Lo confirmamos en 1 día hábil."; re-render | same screen: chip "en revisión", button replaced by "Recibimos tu comprobante. Lo confirmamos en 1 día hábil."; the yellow overdue banner disappears |
  | "PDF"                               | `button[data-arch="{folio} PDF"]`, one per invoice row                     | Toast "En el portal real aquí se descarga {folio} PDF" (placeholder)                                                                                                  | nowhere                                                                                                                                              |
  | "XML"                               | `button[data-arch="{folio} XML"]`, one per invoice row                     | Toast "En el portal real aquí se descarga {folio} XML" (placeholder)                                                                                                  | nowhere                                                                                                                                              |
  | "solicitar cambio"                  | `button[data-fiscal]` in "Datos de facturación" (always shown)             | Navigates; nothing is prefilled                                                                                                                                       | `cliente.soporte`                                                                                                                                    |
  | "leer términos"                     | `a[href="planes.html#terminos"][target=_blank]`                            | Opens the plans page at its terms section in a new tab                                                                                                                | `planes.html#terminos` (id defined by the plans spec)                                                                                                |
  | Change Request form                 | `form#f-cr`                                                                | See `cliente.membresia.cambios`                                                                                                                                       | —                                                                                                                                                    |

- **States and rules:**
  - Totals: subtotal + 16% IVA − 1.25% ISR retention when `fiscal.persona === "moral"`
    (`portal.html:2567-2568`). Example: subtotal $15,000 → total "$17,212.50".
  - No pending invoice: chip "al corriente" and "No tienes pagos pendientes."
  - No invoices: table row "Todavía no hay facturas."
  - No billing data: "Aún no tenemos tus datos fiscales. Los pedimos antes de la primera factura."
  - Brand-new client created by the team: plan "Membresía mensual", detail = client type name
    (e.g. "Marketing y contenido · desde hoy"), price "Por definir", chip "Activa · renueva por
    definir", "Incluye": "Lo definimos contigo después del diagnóstico", no usage block, no
    invoices, no billing data (`portal.html:3720-3721`). A client who contracted on the plans page
    gets the contracted plan, one invoice ("Membresía · primer mes" or "Anticipo 50%", state
    "pagada" or "en revisión") and, when given, billing data (`portal.html:3738-3742`).
  - "Pagos por fase" is not rendered for membership plans.
- **Source:** `VISTAS.membresia` `portal.html:2566-2596`; `ACCIONES.membresia`
  `portal.html:2777-2786`; `mxn`, `chipPago` `portal.html:2626-2627`.

### `cliente.membresia.cambios` · Change Request and terms (cards inside Membresía)

- **Role(s):** `cliente`; team roles in preview.
- **Reached from:** `cliente.membresia` (card `section#cambios`; no link in the portal points at
  this anchor).
- **Identifying content:** `<h2>` "Solicitudes de cambio" with "Change Request"; "Cambios fuera
  del alcance o después de aprobar un entregable se documentan aquí antes de ejecutarse y pueden
  tener costo adicional."; button "enviar solicitud"; `<h2>` "Términos y condiciones".
- **Sections:**
  - **"Solicitudes de cambio"**: the intro above, plus for membership plans " Para terminar tu
    membresía también se pide por aquí, con el motivo."; list of requests already sent: title,
    "Cambio de alcance" or "Cancelación de membresía" + " · {fecha}" + " · {respuesta}" (once the
    team answers), chip "pendiente" (sent), "aprobado" or "cambios" (rejected); the form.
  - **"Términos y condiciones"**: "Aceptaste {versión} el {fecha} al contratar." (clients who
    contracted online, `portal.html:3745`; the plans page stores version "TyC 2026.11",
    `planes.html:513`) or "Aplican los Términos y
    condiciones vigentes de Orpheus Studio."; then "Los avisos se envían a **{correo}**; mantenlo
    actualizado desde Soporte."; link "leer términos".
- **Controls:**

  | Control (exact label or aria-label)                         | Element                                                                                       | What it does                                                                                                                                                                                                                                                                                       | Leads to                                 |
  | ----------------------------------------------------------- | --------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------- |
  | "Tipo"                                                      | `select#cr-tipo`: "Cambio de alcance" (default); "Cancelar membresía" (membership plans only) | Choosing "Cancelar membresía" switches the form to `cliente.membresia.cancelar`                                                                                                                                                                                                                    | same card                                |
  | "Qué necesitas" (placeholder "Ej. sumar 2 piezas este mes") | `input#cr-tit`                                                                                | Request title, required                                                                                                                                                                                                                                                                            | —                                        |
  | "Detalle"                                                   | `textarea#cr-det` (label `#cr-det-l`)                                                         | Optional detail                                                                                                                                                                                                                                                                                    | —                                        |
  | "enviar solicitud"                                          | `form#f-cr button[type=submit]`                                                               | Validates; adds the request (`estado:"enviado"`) on top of the list; activity "Enviaste una solicitud de cambio: **{título}**"; records the notice "Recibimos tu solicitud de cambio: {título}" and POSTs it to the Make webhook; toast "Solicitud enviada. Te respondemos por correo."; re-render | same card: new row with chip "pendiente" |

- **States and rules:**
  - Validation (`p#cr-err`, `role="alert"`): empty title → "Escribe qué necesitas."
  - The form is not rendered once the service is cancelled.
  - Answers come from the team's collections panel and show on the row
    (`portal.html:1231-1236`): scope change approved → " · aprobado", chip "aprobado"; rejected →
    " · fuera de alcance, te enviamos cotización", chip "cambios".
- **Source:** `tarjetasTyC` `portal.html:1160-1175`; `accTyC` `portal.html:1176-1190`; `notificar`
  `portal.html:1125-1129`.

### `cliente.membresia.cancelar` · Cancel membership (state of the Change Request form)

- **Role(s):** `cliente` with a membership plan (`plan.tipo === "membresia"`), service not
  cancelled; team roles in preview.
- **Reached from:** `cliente.membresia.cambios` by choosing "Cancelar membresía" in "Tipo".
- **Identifying content:** label "Motivo de la cancelación (obligatorio)"; "Qué necesitas"
  prefilled with "Terminar la membresía".
- **Sections:** same form as `cliente.membresia.cambios`.
- **Controls:**

  | Control (exact label or aria-label)      | Element                                  | What it does                                                                                                                                                                                                 | Leads to  |
  | ---------------------------------------- | ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------- |
  | "Tipo" = "Cancelar membresía"            | `select#cr-tipo` (`value="cancelacion"`) | Renames the detail label to "Motivo de la cancelación (obligatorio)" and, when the title is empty, fills it with "Terminar la membresía". Switching back to "Cambio de alcance" restores the label "Detalle" | same card |
  | "Motivo de la cancelación (obligatorio)" | `textarea#cr-det`                        | Reason, at least 10 characters                                                                                                                                                                               | —         |
  | "enviar solicitud"                       | `form#f-cr button[type=submit]`          | Same as a scope change, stored with `tipo:"cancelacion"`; the row reads "Cancelación de membresía · {fecha}" with chip "pendiente"                                                                           | same card |

- **States and rules:**
  - Validation: reason shorter than 10 characters → "Para cancelar necesitamos el motivo." and
    focus on the reason.
  - There is no confirmation dialog and nothing is cancelled by the client. The membership ends
    only when the team presses "confirmar cancelación": the row gets " · cancelación confirmada"
    and chip "aprobado", and the portal enters `cliente.aviso.cancelado`. If the team presses
    "contactar antes": " · te contactamos para platicarlo" and chip "cambios"
    (`portal.html:1206,1233-1235`).
  - Project plans do not have the "Cancelar membresía" option.
- **Source:** `accTyC` `portal.html:1176-1190`; `cancelarServicio` `portal.html:1130-1138`.

### `cliente.campanas` · Campañas (optional)

- **Role(s):** `cliente` whose module list includes `campanas` (client type `marketing` by
  default; demo: Café Norte); team roles in preview.
- **Reached from:** sidebar group "Tu proyecto a detalle" → "Campañas".
- **Identifying content:** `<h1>` "Campañas"; sub-heading "Campañas activas, en diseño y
  planeadas."; table headers "Campaña", "Canal", "Estado", "Inicio", "Resultado".
- **Sections:** one table, a row per campaign: name, channel, state chip (demo values "Activa",
  "En diseño", "Planeada"), start, result.
- **Controls:**

  | Control (exact label or aria-label)     | Element | What it does                        | Leads to |
  | --------------------------------------- | ------- | ----------------------------------- | -------- |
  | (none besides the common "menú" button) | —       | Read-only; no handler in `ACCIONES` | —        |

- **States and rules:** empty: table row "Sin campañas todavía."
- **Source:** `VISTAS.campanas` `portal.html:2597-2602`.

### `cliente.flujos` · Flujos (optional)

- **Role(s):** `cliente` whose module list includes `flujos` (client type `automatizacion` by
  default; demo: Distribuidora Andén); team roles in preview.
- **Reached from:** sidebar group "Tu proyecto a detalle" → "Flujos".
- **Identifying content:** `<h1>` "Flujos"; sub-heading "Tus automatizaciones, paso por paso."
- **Sections:** one card per flow: `<h2>` name, state chip (demo values "Activo", "En prueba",
  "Borrador"), runs text (e.g. "318 esta semana" or "—"), and the ordered steps as nodes.
- **Controls:**

  | Control (exact label or aria-label)     | Element | What it does | Leads to |
  | --------------------------------------- | ------- | ------------ | -------- |
  | (none besides the common "menú" button) | —       | Read-only    | —        |

- **States and rules:** empty: "Sin flujos todavía."
- **Source:** `VISTAS.flujos` `portal.html:2608-2612`.

### `cliente.pruebas` · Pruebas (optional)

- **Role(s):** `cliente` whose module list includes `pruebas` (client type `automatizacion` by
  default); team roles in preview.
- **Reached from:** sidebar group "Tu proyecto a detalle" → "Pruebas".
- **Identifying content:** `<h1>` "Pruebas"; sub-heading "{ok} de {total} casos aprobados." (e.g.
  "3 de 5 casos aprobados."); table headers "Caso de prueba", "Flujo", "Resultado".
- **Sections:** one card: progress bar (share of passed cases) and a table with a row per test
  case: case, flow, result chip "pasa" / "falla" / "pendiente".
- **Controls:**

  | Control (exact label or aria-label)     | Element | What it does | Leads to |
  | --------------------------------------- | ------- | ------------ | -------- |
  | (none besides the common "menú" button) | —       | Read-only    | —        |

- **States and rules:** no empty-state text: with no cases the sub-heading reads "0 de 0 casos
  aprobados." and the table has only its header.
- **Source:** `VISTAS.pruebas` `portal.html:2613-2619`.

### `cliente.documentacion` · Documentación técnica (optional)

- **Role(s):** `cliente` whose module list includes `documentacion` (client type `automatizacion`
  by default); team roles in preview.
- **Reached from:** sidebar group "Tu proyecto a detalle" → "Documentación técnica".
- **Identifying content:** `<h1>` "Documentación técnica"; sub-heading "Todo lo necesario para
  operar y dar mantenimiento."; cards ending in "· en preparación" or "· listo".
- **Sections:** a grid of cards:
  - one per team document of group `tecnico` that is external (`docsInternos` with `externo`):
    `<h2>` = template title (e.g. "AI Agent Specification", "Technical Handover / Runbook"), text
    "{nombre para el cliente} · listo" or "{nombre para el cliente} · en preparación" (e.g.
    "Entrega técnica y runbook · en preparación"), and "abrir" when ready;
  - one per `documentacion` entry: `<h2>` title + description (demo: "Credenciales y accesos" /
    "Se entregan por un canal seguro, nunca dentro del portal.").
- **Controls:**

  | Control (exact label or aria-label) | Element                                                                                                   | What it does                                  | Leads to                                                                                        |
  | ----------------------------------- | --------------------------------------------------------------------------------------------------------- | --------------------------------------------- | ----------------------------------------------------------------------------------------------- |
  | "abrir"                             | `a[target=_blank]` → `docs/automatizacion-orpheus-sitio.html?doc={k}`, only on documents in state "listo" | Opens the document template page in a new tab | `docs.*` (template page; what it shows for this client is unclear from `portal.html:2258,2622`) |

- **States and rules:**
  - Internal documents never appear: templates of type `interno` have no client name (`externo`
    is null, `portal.html:2264`), and only group `tecnico` is listed.
  - No empty-state text: with nothing to list the grid is empty.
  - Which documents exist depends on the services contracted (`MATRIZ`, `portal.html:2239-2253`)
    plus the ones the team adds; they turn "listo" when the team marks them ready
    (`portal.html:3105-3113`).
- **Source:** `VISTAS.documentacion` `portal.html:2620-2623`.

### `cliente.metricas` · Métricas (unreachable)

- **Role(s):** none in practice.
- **Reached from:** nothing. `VISTAS.metricas` exists, but no module has the id `metricas` and the
  router maps `#metricas` to `cliente.reportes` (`portal.html:1272`).
- **Identifying content:** `<h1>` "Métricas"; sub-heading "Alcance, mensajes y conversiones de tus
  canales."
- **Sections:** KPI tiles (without "en 8 semanas") and the weekly chart card.
- **Controls:**

  | Control (exact label or aria-label) | Element       | What it does                               | Leads to |
  | ----------------------------------- | ------------- | ------------------------------------------ | -------- |
  | Bar of the weekly chart             | `g.b[data-l]` | Tooltip on hover, as in `cliente.reportes` | —        |

- **States and rules:** dead code left from before the sections were merged.
- **Source:** `VISTAS.metricas` `portal.html:2603-2607`; `ACCIONES.metricas` `portal.html:2788`.

## 3. Navigation edges

Sidebar (controls specified in the sidebar spec; listed here because they are the main way in):

```
cliente.* -> cliente.inicio | via: "Inicio" (sidebar) | role: cliente | when: always
cliente.* -> cliente.progreso | via: "Progreso del proyecto" (sidebar) | role: cliente | when: always
cliente.* -> cliente.entregables | via: "Entregables" (sidebar) | role: cliente | when: always
cliente.* -> cliente.solicitudes | via: "Solicitudes y aprobaciones" (sidebar) | role: cliente | when: always
cliente.* -> cliente.reportes | via: "Reportes" (sidebar group "Resultados y cuenta") | role: cliente | when: always
cliente.* -> cliente.soporte | via: "Soporte" (sidebar group "Resultados y cuenta") | role: cliente | when: always
cliente.* -> cliente.membresia | via: "Membresía y facturación" (sidebar group "Resultados y cuenta") | role: cliente | when: always
cliente.* -> cliente.campanas | via: "Campañas" (sidebar group "Tu proyecto a detalle") | role: cliente | when: module campanas is on for the client
cliente.* -> cliente.flujos | via: "Flujos" (sidebar group "Tu proyecto a detalle") | role: cliente | when: module flujos is on
cliente.* -> cliente.pruebas | via: "Pruebas" (sidebar group "Tu proyecto a detalle") | role: cliente | when: module pruebas is on
cliente.* -> cliente.documentacion | via: "Documentación técnica" (sidebar group "Tu proyecto a detalle") | role: cliente | when: module documentacion is on
```

Inside the modules:

```
cliente.inicio -> cliente.solicitudes | via: "ver todas las solicitudes" | role: cliente | when: always
cliente.inicio -> cliente.solicitudes#sol-archivos | via: "ver cuáles" | role: cliente | when: at least 1 document is still requested
cliente.inicio -> cliente.solicitudes#sol-archivos | via: "subir archivos" | role: cliente | when: an open request of type "Subir archivos" is among the first 4
cliente.inicio -> cliente.solicitudes#form-brief | via: "responder" | role: cliente | when: an open request of type "Compartir información" that comes from a task is among the first 4
cliente.inicio -> cliente.solicitudes#form-{id} | via: "responder" | role: cliente | when: an open form without a task is among the first 4
cliente.inicio -> cliente.solicitudes#ap-{id} | via: "revisar" | role: cliente | when: an open request of type "Revisar y aprobar" is among the first 4
cliente.inicio -> cliente.solicitudes#ap-{id} | via: "revisar y aprobar" | role: cliente | when: a deliverable pending approval is among the 4 listed
cliente.inicio -> cliente.progreso | via: "ver el detalle" | role: cliente | when: always
cliente.inicio -> cliente.progreso | via: "ver historial" | role: cliente | when: more than 5 activity lines
cliente.inicio -> cliente.entregables | via: "ver todos ({n})" | role: cliente | when: always
cliente.inicio -> cliente.progreso | via: "ver el progreso completo →" (desk window "Mi proyecto") | role: cliente | when: desk shown
cliente.inicio -> cliente.reportes | via: "ver reportes →" (desk windows "Mi proyecto" and "Reportes") | role: cliente | when: desk shown
cliente.inicio -> cliente.solicitudes | via: "ir a aprobaciones →" (desk window "Aprobaciones") | role: cliente | when: desk shown
cliente.inicio -> cliente.solicitudes | via: "ver mis solicitudes →" (desk window "Mis pendientes") | role: cliente | when: desk shown
cliente.inicio -> cliente.solicitudes | via: "subir archivos y formularios →" (desk window "Documentos") | role: cliente | when: desk shown
cliente.inicio -> cliente.soporte | via: "escribir al equipo →" (desk window "Soporte") | role: cliente | when: desk shown
cliente.inicio -> cliente.membresia | via: "ver membresía y facturas →" (desk window "Mi membresía") | role: cliente | when: desk shown
cliente.inicio -> cliente.entregables | via: "ver entregables →" (desk window "Entregables") | role: cliente | when: desk shown
cliente.entregables -> cliente.solicitudes#ap-{id} | via: "revisar y aprobar" | role: cliente | when: the deliverable is "Pendiente de aprobación"
cliente.solicitudes -> cliente.solicitudes#sol-archivos | via: "subir archivos" | role: cliente | when: open request of type "Subir archivos" in the list
cliente.solicitudes -> cliente.solicitudes#form-{id} | via: "responder" (request row) | role: cliente | when: open request of type "Compartir información" in the list
cliente.solicitudes -> cliente.solicitudes#ap-{id} | via: "revisar" | role: cliente | when: open request of type "Revisar y aprobar" in the list
cliente.solicitudes -> cliente.solicitudes.brief | via: "responder" (form row "Client Brief") | role: cliente | when: the brief is pending
cliente.solicitudes -> cliente.solicitudes.formulario | via: "responder" (other form rows) | role: cliente | when: that form is pending
cliente.solicitudes -> cliente.solicitudes.cambios | via: "pedir cambios" | role: cliente | when: an approval is pending
cliente.solicitudes.brief -> cliente.solicitudes | via: "enviar brief" | role: cliente | when: nombre, empresa and problema are filled
cliente.solicitudes.brief -> cliente.solicitudes | via: "cancelar" | role: cliente | when: always
cliente.solicitudes.formulario -> cliente.solicitudes | via: "enviar" | role: cliente | when: both questions answered
cliente.solicitudes.formulario -> cliente.solicitudes | via: "cancelar" | role: cliente | when: always
cliente.solicitudes.cambios -> cliente.solicitudes | via: "enviar comentarios" | role: cliente | when: the comment is not empty
cliente.membresia -> cliente.soporte | via: "solicitar cambio" | role: cliente | when: always
cliente.membresia -> planes.html#terminos | via: "leer términos" (new tab) | role: cliente | when: always
cliente.membresia.cambios -> cliente.membresia.cancelar | via: "Tipo" = "Cancelar membresía" | role: cliente | when: membership plan and service not cancelled
cliente.membresia.cancelar -> cliente.membresia.cambios | via: "enviar solicitud" | role: cliente | when: title filled and reason of 10+ characters
cliente.aviso.vencido -> cliente.membresia | via: "ver pagos" | role: cliente | when: an invoice is "por pagar" and past due
cliente.aviso.suspendido -> cliente.membresia | via: "ver pagos" | role: cliente | when: the team suspended the account
cliente.aviso.cancelado -> docs.offboarding | via: "abrir Client Offboarding" (new tab) | role: cliente | when: cancelled and the team delivered the offboarding
cliente.documentacion -> docs.* (docs/automatizacion-orpheus-sitio.html?doc={k}) | via: "abrir" (new tab) | role: cliente | when: the document is "listo"
```

Route-level edges (no control):

```
#formularios | #documentos | #tareas | #aprobaciones -> cliente.solicitudes | via: hash alias | role: cliente | when: always
#ruta -> cliente.progreso | via: hash alias | role: cliente | when: always
#metricas -> cliente.reportes | via: hash alias | role: cliente | when: always
#admin -> cliente.inicio | via: redirect | role: cliente | when: always
#<unknown or disabled optional module> -> cliente.inicio | via: fallback | role: cliente | when: always
cliente.* -> acceso (login) | via: forced sign-out on next render | role: cliente | when: cancelled and today is after cancelacion.accesoHasta
```

## 4. Data touched

All under `S.clientes[<id>]` (`datosBase`, `portal.html:892-1057`; team extras
`portal.html:2832-2883`), persisted whole in `localStorage["orpheus-portal-demo-v12"]`.

Read by the client views:

- Identity and project: `empresa`, `contacto`, `correo`, `iniciales`, `tipo`, `linea`, `proyecto`,
  `estado`, `inicio`, `modulos[]`.
- `fases[]`: `n`, `estado` (`hecha` / `actual` / `prox`), `hitos[]`, `hechos`. `hito`: `nombre`,
  `fecha`.
- `tareas[]`: `id`, `quien` (`cliente` / `orpheus`), `titulo`, `detalle`, `porque`, `pts`,
  `hecho`, `ir` (`documentos` / `formularios` / `aprobaciones` / none), `entrega` (ISO date),
  `linea`; Orpheus tasks also `resp`, `estado`, `prio`, `visible` (never rendered to the client).
- `documentos[]`: `nombre`, `tipo`, `estado` (`solicitado` / `recibido` / `aprobado`), `fecha`.
- `formularios[]`: `id`, `nombre`, `desc`, `tiempo`, `estado` (`pendiente` / `completo`), `pts`,
  `ganado`, `porque`, `entrega`.
- `entregables[]`: `nombre`, `tipo`, `fecha`, `estado` (`en proceso` / `en revisión` / `aprobado`
  / `entregado`), `v`, `linea`, `desc`, `url`, `thumb`.
- `aprobaciones[]`: `id`, `titulo`, `detalle`, `estado` (`pendiente` / `aprobado` / `cambios`),
  `tarea`, `linea`, `comentario`, `porque`, `entrega`.
- `kpis[]`: `nombre`, `v`, `d`, `serie[]`. `semanas`: `titulo`, `unidad`, `datos[]`.
  `recomendaciones[]`.
- `campanas[]`: `nombre`, `canal`, `estado`, `inicio`, `resultado`. `flujos[]`: `nombre`,
  `estado`, `ejec`, `pasos[]`. `pruebas[]`: `caso`, `flujo`, `res`. `documentacion[]`: `titulo`,
  `desc`.
- `docsInternos[]` (only `id`, `grupo`, `externo`, `aprobacion`, `estado`, `formato`).
- `plan`: `tipo` (`membresia` / `proyecto`), `nombre`, `detalle`, `precio`, `desde`, `renueva`,
  `lineas[]`, `incluye[]`, `uso[]` (`n`, `u`, `t`), `fases[]` (`n`, `sub`, `ant`, `fin`),
  `extra`.
- `fiscal`: `razon`, `rfc`, `regimen`, `uso`, `correo`, `persona`. `facturas[]`: `folio`, `fecha`,
  `concepto`, `sub`, `estado` (`pagada` / `por pagar` / `en revisión`), `vence`.
- `mensajes[]`: `de`, `texto`, `fecha`, `yo`. `actividad[]`: `t` (HTML), `f`, `c`.
- Terms and collections: `terminos` (`version`, `aceptado`), `cambios[]`, `cancelacion` (`fecha`,
  `motivo`, `detalle`, `accesoHasta`), `suspension` (`desde`), `cobranza` (`aviso1`),
  `offboarding` (`entregado`).

Written by client actions:

| Action                         | Writes                                                                                                                                                                                                                                                      |
| ------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| "marcar como hecho"            | `tareas[].hecho = true`; `actividad` += "Completaste **{título}**"                                                                                                                                                                                          |
| File upload                    | `documentos[].estado = "recibido"`, `.fecha`, `.nombre` (or a new entry `tipo:"otro"`); completes the first open task with `ir:"documentos"`                                                                                                                |
| "enviar brief"                 | `brief = {estado:"respondido", origen:"portal", fecha, respuestas}`; `formularios[brief].estado = "completo"`, `.ganado = true`; first open task with `ir:"formularios"` → `hecho = true`, `pts = 0`; `actividad` += "Enviaste tu **Client Brief**"         |
| "enviar" (other form)          | `formularios[].estado = "completo"`, `.ganado = true`; `actividad` += "Enviaste **{nombre}**"                                                                                                                                                               |
| "aprobar"                      | `aprobaciones[].estado = "aprobado"`; `entregables[same name].estado = "aprobado"`; linked task completed; `actividad` += "Aprobaste **{título}**"                                                                                                          |
| "enviar comentarios"           | `aprobaciones[].estado = "cambios"`, `.comentario`; linked task completed; `actividad` += "Pediste cambios en **{título}**"                                                                                                                                 |
| "enviar" (Soporte)             | `mensajes` += `{de:"{contacto} · {tipo}", texto, fecha:"ahora", yo:true}`                                                                                                                                                                                   |
| "ya pagué · subir comprobante" | `facturas[].estado = "en revisión"`; `actividad` += "Enviaste el comprobante de **{concepto}**"                                                                                                                                                             |
| "enviar solicitud"             | `cambios` += `{id, tipo:"cambio"\|"cancelacion", titulo, detalle, fecha, estado:"enviado"}`; `actividad` += "Enviaste una solicitud de cambio: **{título}**"; `comunicaciones` += `{fecha, tipo:"cambio.recibido", asunto, para}`; POST to the Make webhook |

Derived, never stored: sidebar count on "Solicitudes y aprobaciones" = open requests
(`portal.html:1360`); progress % (`portal.html:1071-1075`); points = `puntosBase` + points of
completed client tasks + points of completed forms + 10 per own message (`portal.html:1076-1081`);
level thresholds 0 / 100 / 250 / 450 / 700 named "Andén", "Primera estación", "En ruta",
"Exprés", "Línea completa" (`portal.html:875-881`); badges "Bienvenida", "Brief completo", "Marca
cargada", "Primera aprobación", "Cero pendientes", "Buena comunicación" (`portal.html:882-889`).

View state kept in memory only: `FSOL` (requests filter), `FENT` (deliverables filter),
`anclaPend` (pending anchor), `portal.html:2439`.

## 5. Observations

Placeholder, simulated or dead controls:

1. **"abrir" on deliverables** (`cliente.inicio`, `cliente.entregables`) only shows the toast "En
   el portal real aquí se abre {nombre}" (`portal.html:2428,2659`). The real-link variant needs
   `entregable.url`, which nothing sets (`portal.html:2427`). A client cannot open any deliverable
   in the mock.
2. **Invoice "PDF" and "XML"** only show the toast "En el portal real aquí se descarga {folio}
   PDF" / "… XML" (`portal.html:2783`).
3. **"ya pagué · subir comprobante"** opens no file dialog and uploads nothing; it only moves the
   invoice to "en revisión" (`portal.html:2778-2782`).
4. **File upload / drop zone** keeps no file; it renames the first requested document and marks it
   received, whatever the file is (`portal.html:2688-2699`). The screen says so: "En el prototipo
   los archivos no se suben a ningún lado: solo se agregan a la lista." One upload completes the
   task "Sube tus archivos de marca" even if other requested documents are still missing.
5. **Short form** for every form other than the Client Brief: two fixed questions unrelated to the
   form, answers discarded, labelled "Versión corta para el prototipo. En el portal real aquí va
   el formulario completo." (`portal.html:2729-2744`).
6. **Soporte** is one-way: no reply is simulated and no team screen reads the messages. The type
   toggle only labels the message; "solicitud de cambio" does not create a Change Request
   (`portal.html:2789-2800`).
7. **"solicitar cambio"** in "Datos de facturación" only navigates to Soporte with nothing
   prefilled (`portal.html:2784`).
8. **Change Request submit performs a real network call**: `notificar` POSTs JSON (client id,
   company, contact, e-mail, subject) to `https://hook.us2.make.com/…` (`portal.html:1106,1128`).
   Browser tests against the mock should block that host.

"POR DEFINIR" items shown to the client:

9. "Transferencia SPEI. Cuenta y CLABE: por definir" (`portal.html:2585`).
10. New clients: price "Por definir", "Activa · renueva por definir", "Incluye": "Lo definimos
    contigo después del diagnóstico", milestone date "por definir" (`portal.html:3713,3720`).

Screens and code with no way in:

11. `VISTAS.metricas` ("Métricas") is unreachable: no module id, and `#metricas` is an alias of
    Reportes (`portal.html:1272,2603-2607`).
12. The gamification card `tarjetaJuego` ("Tu avance como cliente", level ring, "Te faltan {n} pts
    para {nivel}", badges) is never rendered (`portal.html:1407-1421`, no caller). Points, levels
    and badges are still computed, but the client never sees them; `ganar` ignores its points
    argument, so no toast shows "+{n} pts" (`portal.html:1097`). The only place a level name shows
    is the team's clients table (`portal.html:3601`).
13. `filaOrpheus`, `trabajoOrpheus` and `filaAccion` are unused (`portal.html:1422-1435`). So the
    client never sees Orpheus's own tasks, even those the team flags "Cliente lo ve"; that flag
    only decides whether finishing the task writes "Orpheus terminó **{título}**" into the
    client's activity (`portal.html:3662`).
14. `vistaDocsCliente` (`portal.html:2300-2335`) and `vistaBrief` (`portal.html:2890-2894`) are
    **team** views despite their names: both are rendered only inside the team's client folder
    (`portal.html:2999-3000`) and re-render with `renderAdmin()`. The client has no documents
    module: uploads live in Solicitudes › "Archivos", published documents in Entregables and
    Documentación técnica, and the brief is the inline form `cliente.solicitudes.brief`.
15. `section#cambios` has an id but no link in the portal targets it.

Inconsistencies and gaps:

16. **Dates.** `HOY` is the real date while the demo data is fixed in Oct–Nov 2026
    (`portal.html:869,909-912,956-957`). Opened after mid-November 2026, every seeded open request
    is "vencida" and both demo clients show `cliente.aviso.vencido`. Tests need a frozen clock or
    assertions that do not depend on the date. The prototype bar button "simular atraso" forces a
    40-day overdue invoice on Café Norte (`portal.html:1294`).
17. **Requesting changes completes the request.** "enviar comentarios" on an approval linked to a
    task marks that task done, so "Aprueba la paleta de contenido" ends up "completada" and the
    toast shows the task title, the same feedback as approving (`portal.html:2761,2772`). After
    that the approval stays in "cambios"; no client or team control returns it to pending
    (inferred: no code sets `estado = "pendiente"` on an existing approval).
18. **Toasts for task-linked actions are the task title** (e.g. "Sube tus archivos de marca"),
    not a confirmation sentence (`portal.html:2656`).
19. **"en revisión" payments cannot be confirmed** (inferred): the team's "registrar pago" exists
    only on rows of invoices that are "por pagar" and past due (`portal.html:1117,1194,1202,1227`),
    so after "ya pagué" the invoice never reaches "pagada" and a suspended account stays suspended.
20. **Suspension changes nothing but the banner**; every client control keeps working. The plan
    chip keeps saying "Activa · renueva {fecha}" while suspended or cancelled
    (`portal.html:2573`).
21. **Membership cancellation is only a request** with no confirmation step for the client and no
    feedback beyond the generic toast "Solicitud enviada. Te respondemos por correo."
22. **Brief answers are write-once for the client**: after "enviar brief" there is no way to read
    or correct them. Only 3 of 25 fields are required and the e-mail is not validated.
23. **Deliverables with an unknown service line are dropped from the list** (inferred): they get
    the category "Otros", but `listaEnt` only prints the six service-line names, so they would be
    counted in the filters and not shown (`portal.html:2388,2448`).
24. **Stale deliverables filter** (inferred): `FENT` survives navigation; if the chosen state no
    longer has items the list shows "No hay entregables con este estado." with no filter button
    pressed (`portal.html:2439,2521-2523`).
25. **Missing empty states**: `cliente.pruebas` (empty table, "0 de 0 casos aprobados."),
    `cliente.documentacion` (empty grid) and the Soporte thread have none.
26. **Reportes hides content with an HTML comment** when there are no KPIs, so the seeded
    recommendation of a new client ("Las recomendaciones aparecen después del diagnóstico.") is
    never visible; "en 8 semanas" is hard-coded (`portal.html:2555-2557,3718`).
27. **Thumbnails**: deliverables the team uploads carry `thumb`, but the client card always draws a
    generic cover (`portal.html:2431-2437,3020`).
28. **Documentación técnica "abrir"** opens the shared template under `docs/`, not a file of this
    client; what the client reads there is unclear from `portal.html:2258,2622`.
29. **Preview is not read-only**: no handler checks the role, so a team member in preview can
    approve, upload, pay, send messages (signed with the client's name) and file a Change Request
    on the client's behalf (inferred from `ACCIONES`, `portal.html:2674-2802`).
30. **Seed copy** mentions "Aprobaciones" as a place ("…para que la revises en Aprobaciones",
    `portal.html:960,1047`), but the client portal has no module with that name; it is a card
    inside "Solicitudes y aprobaciones".
31. **"Para qué"** on request rows is implemented but no seed item or team form fills `porque`
    (`portal.html:2420`), so the line never shows.
