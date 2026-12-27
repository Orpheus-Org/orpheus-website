# Mock portal · team management panels (founder and co-founder)

> Source: `mocks/pagina-web-actualizada-3/portal.html` lines 853–872, 1099–1142, 1193–1251,
> 2183–2357, 2804–2918, 3036–3045, 3117–3208, 3547–3760 (context only: 784–791, 1283–1295,
> 1375–1393, 1634–1678, 2990–3003, 3104–3114) · mock v3, 23 Dec 2026

## 1. Overview

`portal.html` is a single-page prototype. After a team member signs in, every team screen lives
under one hash route, `#admin`, drawn by `renderAdmin()` (3120–3165): a sidebar of tabs plus one
panel. The current tab is the in-memory variable `tabAdmin` (3118), not part of the URL, so there
are no deep links to a panel and a page reload always lands on the first tab.

This file specifies the **management panels**: the ones the founder and the co-founder use to run
the agency. Three of them are also shown to the production partner. Roles, by function, with the
mock's own id (`EQUIPO`, 854–859):

| Function     | Mock id  | Name shown                                             | Role line shown                                      | Login e-mail              |
| ------------ | -------- | ------------------------------------------------------ | ---------------------------------------------------- | ------------------------- |
| `direccion`  | `ana`    | "Ana Sofía Urrutia" (short "Ana Sofía", initials "AS") | "Fundadora · diseño y estrategia"                    | ana@orpheus.studio        |
| `desarrollo` | `socio`  | "Daniel Colin" (short "Daniel", "DC")                  | "Cofundador · programación, desarrollo y estrategia" | dev@orpheus.studio        |
| `produccion` | `prod`   | "Renzu Media" ("RM")                                   | "Edición y contenido"                                | produccion@orpheus.studio |
| `ventas`     | `ventas` | "Equipo de ventas" (short "Ventas", "VT")              | "Ventas · prospectos, citas y cierres"               | ventas@orpheus.studio     |

Panels covered here: `equipo.espacio`, `equipo.tablero`, `equipo.clientes` (+ `equipo.clientes.preview`),
`equipo.modulos`, `equipo.aprobaciones`, `equipo.invitar`, `equipo.documentos`, `equipo.cobranza`,
and the document cards of `equipo.carpeta.documentos` (the per-client document list that the
library opens). The other nine keys of `PANELES` exist but belong to other specs: `pipeline`,
`briefs`, `agenda`, `tarifas`, `comisiones` (sales), `carpeta`, `guiones`, `rodajes`, `material`
(client folder and production).

All state is kept in `localStorage` under `orpheus-portal-demo-v12` (1062–1064). Nothing is sent to
a server except the Make webhook calls listed in section 4.4.

## 2. Screens

### Common frame of every `equipo.*` screen

Context for the panels below. The sidebar, login and desk illustration are specified in detail in
the access/sidebar spec; only what gates and identifies the management panels is repeated here.

- **Document title:** "Panel del equipo · Orpheus Portal" on every tab (3121).
- **Sidebar header:** label "Solo equipo", strong "Agency Admin", then "{n} clientes activos"
  (e.g. "2 clientes activos") for direccion and desarrollo (3140). Produccion sees "Producción",
  ventas sees "Ventas".
- **Tabs per role** (3129–3133). The list is chosen by `S.sesion.persona`:

  | Tab id         | Label for direccion / desarrollo | direccion (`ana`) | desarrollo (`socio`) | produccion (`prod`)        | ventas                                          |
  | -------------- | -------------------------------- | ----------------- | -------------------- | -------------------------- | ----------------------------------------------- |
  | `espacio`      | "Mi espacio"                     | yes               | yes                  | yes, labelled "Mi estudio" | yes, labelled "Mi escritorio" (different panel) |
  | `tablero`      | "Tablero de tareas"              | yes               | yes                  | yes                        | no                                              |
  | `clientes`     | "Clientes y proyectos"           | yes               | yes                  | no                         | no                                              |
  | `modulos`      | "Módulos por proyecto"           | yes               | yes                  | no                         | no                                              |
  | `aprobaciones` | "Aprobaciones"                   | yes               | yes                  | yes                        | no                                              |
  | `invitar`      | "Invitar cliente"                | yes               | yes                  | no                         | no                                              |
  | `documentos`   | "Documentos"                     | yes               | yes                  | yes                        | no                                              |
  | `cobranza`     | "Cobranza y cierres"             | yes               | no                   | no                         | no                                              |
  | `pipeline`     | "Ventas"                         | yes               | no                   | no                         | yes, labelled "Tablero de interés"              |
  | `comisiones`   | "Comisiones"                     | yes               | no                   | no                         | yes                                             |

  Exact founder-only condition: `...(yo.id === "ana" ? [["cobranza", "Cobranza y cierres"],
["pipeline", "Ventas"], ["comisiones", "Comisiones"]] : [])` (3132). Order in the sidebar for
  direccion: Mi espacio 01, Tablero de tareas 02, Clientes y proyectos 03, Módulos por proyecto 04,
  Aprobaciones 05, Invitar cliente 06, Documentos 07, Cobranza y cierres 08, Ventas 09,
  Comisiones 10. Desarrollo sees 01–07 only.

- **Guard** (3133): if `tabAdmin` is not in the role's list it is reset to `espacio`, except
  `carpeta` (the client folder), which is allowed for every role but ventas. So desarrollo can
  never render `cobranza`, and produccion can never render `clientes`, `modulos` or `invitar`.
- **Heading rule** (3144, `cabeza` 1389): the `<h1>` is the tab label (e.g. "Tablero de tareas").
  Only `espacio` has a sub-heading. The client folder (`carpeta`) has no `<h1>`.
- **Toast:** every action reports through `#toast` (`role="status"`, `aria-live="polite"`, 791),
  visible for 2.6 s (1092–1096).

- **Controls of the frame:**

  | Control (exact label or aria-label)                                                                                                                                              | Element                                                                                                                                              | What it does                                                                          | Leads to                                    |
  | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- | ------------------------------------------- |
  | "Mi espacio", "Tablero de tareas", "Clientes y proyectos", "Módulos por proyecto", "Aprobaciones", "Invitar cliente", "Documentos", "Cobranza y cierres", "Ventas", "Comisiones" | `<a class="item" href="#admin" data-tab="{id}">` in `<nav>` of `aside[aria-label="Navegación del equipo"]`; the active one has `aria-current="page"` | Sets `tabAdmin` and re-renders; the hash stays `#admin` (3157)                        | the matching `equipo.*` / `ventas.*` screen |
  | "{n} atrasadas" (aria-label of the count badge inside the "Tablero de tareas" item)                                                                                              | `<span class="cuenta">`, not interactive                                                                                                             | Shown only when at least one task of any client is overdue (3141)                     | —                                           |
  | "Cerrar sesión" (aria-label)                                                                                                                                                     | `<a href="#acceso" id="salir">`                                                                                                                      | Clears the session and goes to `#acceso` (3158)                                       | login screen (`acceso.*`)                   |
  | "Abrir menú" (aria-label; visible text "menú")                                                                                                                                   | `<button class="menu-movil">`                                                                                                                        | Opens the sidebar drawer. Only displayed at viewport width ≤ 900 px (CSS 107–112)     | same screen                                 |
  | "Cerrar menú" (aria-label)                                                                                                                                                       | `<button class="rl-cerrar">`                                                                                                                         | Closes the drawer and returns focus to "menú". Only displayed ≤ 900 px (CSS 120, 152) | same screen                                 |

- **Source:** `renderAdmin`, portal.html:3117–3165; `cabeza`, 1389.

### `equipo.espacio` · Mi espacio

- **Role(s):** direccion (`ana`) and desarrollo (`socio`) under the tab label "Mi espacio".
  Produccion gets the same two cards under "Mi estudio" with its own KPI strip and desk
  (production spec). Ventas gets a different panel, `panelVentasEspacio` (sales spec) (3548).
- **Reached from:**
  - login screen (`acceso.*`, hash `#acceso`) via "entrar" with a team e-mail; `tabAdmin` starts as `espacio` (3118).
  - prototype bar via "Ana Sofía" / "Daniel" (1290).
  - any `equipo.*` screen via sidebar "Mi espacio".
  - `equipo.carpeta.*` via "← mi espacio" (3050).
  - any `#admin` load or reload, and whenever the guard rejects a tab (3133).
- **Identifying content:** `<h1>` "Hola, Ana Sofía" (pattern "Hola, {short name}"; "Hola, Daniel"
  for desarrollo); sub-heading "{role line} · {n} proyectos activos", e.g. "Fundadora · diseño y
  estrategia · 2 proyectos activos"; `<h2>` "Mis tareas por prioridad"; `<h2>` "Mis documentos".
- **Sections:**
  - KPI strip (3150–3155), four tiles, each label / value / caption:
    "Mis tareas abiertas" / count / "asignadas a {short name}";
    "Atrasadas" / count (red when > 0) / "de todo el equipo";
    "Esperando al cliente" / pending client tasks + pending approvals / "acciones y aprobaciones";
    "Avance promedio" / "{n}%" / "de {n} proyectos".
    Seed state for direccion: 3, date-dependent, 7, "43%" "de 2 proyectos".
  - "Tu escritorio" desk illustration (`escritorioHTML(deskEquipo(cs))`, 3156). Specified in the
    desk spec. Its objects link into the panels of this file; see section 3.
  - "Mis tareas por prioridad" (`section#mis-tareas`, 2912–2913). Caption "{n} abiertas · {n}
    terminadas" (seed, direccion: "3 abiertas · 1 terminadas"). Three columns, each a
    `<section aria-label="Prioridad Alta|Media|Baja">` with label "Prioridad alta" / "Prioridad
    media" / "Prioridad baja" and a count. Each open task assigned to me (`t.quien === "orpheus"`,
    `t.resp === yo`, state not "Listo"), sorted by due date, is a card: client button, chip
    "interna" when the client cannot see the task, title, detail, due date ("atrasada · 12 nov"
    when overdue, "sin fecha" when empty) and a state select. Tasks without priority count as
    "Media".
  - "Mis documentos" (2915–2916). Caption "{n} por terminar", plus " · ves los 8 más avanzados"
    when there are more than 8. Lists up to 8 documents assigned to me whose state is not
    "listo", ordered en revisión, borrador, por llenar. Row: document name (pattern "{English
    title} · {Spanish name}", e.g. "Content Strategy · Campañas de contenido"), "{empresa}" plus
    " · entrega {fecha}" when it has a due date, a state chip ("por llenar", "borrador", "en
    revisión") and "abrir". Seed, direccion: "8 por terminar", first row "Propuesta comercial ·
    Proposal Kit" / "Café Norte · entrega 5 nov" / "en revisión". Seed, desarrollo: "4 por terminar".
- **Controls:**

  | Control (exact label or aria-label)                                | Element                                                                                               | What it does                                                                                                                                                                                         | Leads to                                            |
  | ------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------- |
  | "{línea} {empresa}", e.g. "2 Café Norte"                           | `<button class="tcard-cli" data-carpeta="{id}">` on each task card                                    | Opens the client folder on its first tab; sets the folder calendar to the month of the next post (3038)                                                                                              | `equipo.carpeta.ficha`                              |
  | "Estado de {título de la tarea}" (aria-label)                      | `<select data-campo="estado">`; options "Por hacer", "En proceso", "En revisión", "Atascado", "Listo" | Saves the state; "Listo" marks the task done and, if the client can see the task, adds the activity "Orpheus terminó **{título}**" to the client. Toast "{título}: {estado}". Re-renders (3039–3044) | same screen (a task set to "Listo" leaves the list) |
  | "abrir"                                                            | `<button data-abrir-doc>` on each row of "Mis documentos"                                             | Opens the client folder on its Documents tab (3037)                                                                                                                                                  | `equipo.carpeta.documentos`                         |
  | Desk objects, dock and "ocultar escritorio" / "mostrar escritorio" | see desk spec                                                                                         | see desk spec                                                                                                                                                                                        | see section 3                                       |

- **States and rules:**
  - Empty priority column: "Nada aquí."
  - No pending documents: "No tienes documentos pendientes."
  - Overdue rule (871): a task is overdue when it has a due date earlier than today (Mexico City
    date, 869) and its state is not "Listo". Overdue cards get the prefix "atrasada · ".
- **Source:** `panelEspacio`, portal.html:2895–2918; `accEspacio`, 3036–3045; KPIs, 3150–3156.

### `equipo.tablero` · Tablero de tareas

- **Role(s):** direccion, desarrollo, produccion. Not ventas (3130–3132).
- **Reached from:** any `equipo.*` screen via sidebar "Tablero de tareas"; `equipo.espacio` via desk
  object "Tablero de tareas" → "abrir tablero →" (1652).
- **Identifying content:** `<h1>` "Tablero de tareas"; the strip "Pendientes" + "Tablero de
  tareas" with a clock (`aria-label="Fecha y hora"`, format `dd/mm/aaaa hh:mm`, refreshed every
  15 s, 3206); filter group `aria-label="Responsable"`; one `<section aria-label="Tablero de
{empresa}">` per client; the closing note `Las tareas con "Cliente lo ve" aparecen en el portal
del cliente como "Orpheus está trabajando en". Las internas solo las ve el equipo.`
- **Sections:**
  - Filter bar (3565–3569).
  - One group per client (3570–3592), in the order of `S.clientes`:
    - header: gate number (`<small>NO.</small>01`, `02`…); the project name; the company name drawn as
      split-flap tiles (a button, see controls); chip "suspendido" or "cancelado" when it applies
      (`chipSusp`, 1141); "{n} abiertas" (seed: "8 abiertas" for Café Norte, "7 abiertas" for
      Distribuidora Andén); a decorative state bar (`aria-hidden`).
    - ticker `aria-label="Resumen de {empresa}"` (`flCinta`, 3170–3184), text repeated twice (the
      second copy is `aria-hidden`): "**{empresa}** · {proyecto} ✦ Contacto: {contacto} ✦ Equipo:
      {nombres} ✦ Fase: {fase actual} ✦ Próximas: {título} ({fecha}) - … ✦ {n} abiertas ✦ {n} con
      {nombre del contacto} ✦ **{n} atrasada(s)**".
    - table with these column headers, each followed by an English `<small>`: "Tarea" (task),
      "Responsable" (owner), "Estado" (status), "Entrega" (due), "Prioridad" (priority), "Línea"
      (line), "Cliente lo ve" (visible). Rows are the client's tasks that pass the filters,
      sorted by due date (tasks without date last). The first cell shows title and detail.
    - an "add task" form.
- **Controls:**

  | Control (exact label or aria-label)                                                        | Element                                                                                                                  | What it does                                                                                                                                                                       | Leads to                  |
  | ------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------- |
  | "Todo el equipo", "Mis tareas", "Ana Sofía", "Daniel", "Renzu Media", "Ventas", "Clientes" | 7 `<button data-fp>` with `aria-pressed`, in `role="group"` `aria-label="Responsable"`                                   | Owner filter. "Mis tareas" = Orpheus tasks assigned to me; a person = Orpheus tasks assigned to that person; "Clientes" = tasks owned by the client (3556–3558)                    | same screen               |
  | "Buscar" (label; placeholder "Buscar tarea o cliente")                                     | `<input id="fb" type="search">`                                                                                          | Filters by task title or company name, case-insensitive, 250 ms after typing; focus returns to the field (3654)                                                                    | same screen               |
  | "Estado" (label)                                                                           | `<select id="fe">`: "Todos los estados", "Por hacer", "En proceso", "En revisión", "Atascado", "Listo", "Con el cliente" | State filter (3655)                                                                                                                                                                | same screen               |
  | "solo atrasadas"                                                                           | `<input type="checkbox" id="fa">`                                                                                        | Shows only overdue tasks (3656)                                                                                                                                                    | same screen               |
  | "Ver portal de {empresa}" (aria-label)                                                     | `<button class="tb-tog" data-ver="{id}">`, the split-flap company name                                                   | Opens the client's portal as a preview (3657, 3754)                                                                                                                                | `equipo.clientes.preview` |
  | "Responsable" (aria-label)                                                                 | `<select data-campo="resp">` on Orpheus tasks: "Ana Sofía", "Daniel", "Renzu Media", "Ventas"                            | Reassigns the task. Toast "Asignada a {short name}"                                                                                                                                | same screen               |
  | "Estado" (aria-label)                                                                      | `<select data-campo="estado">` on Orpheus tasks: "Por hacer", "En proceso", "En revisión", "Atascado", "Listo"           | Saves the state; "Listo" marks it done and, if visible to the client, adds the activity "Orpheus terminó **{título}**". Toast "{título}: {estado}"                                 | same screen               |
  | "Fecha de entrega" (aria-label)                                                            | `<input type="date" data-campo="entrega">` on every task, client tasks included                                          | Saves the due date. Toast "Tarea actualizada"                                                                                                                                      | same screen               |
  | "Prioridad" (aria-label)                                                                   | `<select data-campo="prio">` on Orpheus tasks: "Alta", "Media", "Baja"                                                   | Saves the priority. Toast "Tarea actualizada"                                                                                                                                      | same screen               |
  | "Visible para el cliente" (screen-reader label)                                            | `<input type="checkbox" data-campo="visible">` on Orpheus tasks                                                          | Toggles whether the client sees the task. Toast "El cliente ya ve esta tarea" or "Tarea interna: el cliente no la ve"                                                              | same screen               |
  | "Nueva tarea para {empresa}" (label; placeholder "+ agregar tarea a {empresa}")            | `<input id="nt-{id}">` in `<form class="tb-nueva">`                                                                      | Title of the new task. Required: an empty value only moves focus to the field, no message                                                                                          | same screen               |
  | "agregar"                                                                                  | `<button type="submit">`                                                                                                 | Adds an Orpheus task: owner = me, state "Por hacer", no due date, priority "Media", client line, **not** visible to the client. Toast "Tarea agregada y asignada a ti" (3668–3673) | same screen               |

- **States and rules:**
  - Task states (`ESTADOS`, 860–867): "Por hacer", "En proceso", "En revisión", "Atascado",
    "Listo", "Con el cliente". A client-owned task is "Con el cliente" until the client completes
    it, then "Listo" (`estadoDe`, 868); the team cannot change it.
  - Client-owned rows are read-only except for the date: owner cell "{nombre} · cliente" (e.g.
    "Laura · cliente"), state as plain text, priority "—", visibility "siempre".
  - Overdue rows show `<small>atrasada</small>` under the date.
  - No task passes the filters in a group: "Ninguna tarea con estos filtros." (one cell spanning
    the 7 columns). The group and its add form stay visible.
  - Filters live in memory (`FILTRO`, 3119): they survive tab changes, not a reload.
- **Source:** `PANELES.tablero`, portal.html:3553–3595; `PANEL_ACC.tablero`, 3651–3674; `flCinta`,
  `flAnimar`, 3166–3208; `ESTADOS`, `estadoDe`, `atrasada`, `avatarDe`, 860–872.

### `equipo.clientes` · Clientes y proyectos

- **Role(s):** direccion, desarrollo (3132).
- **Reached from:** sidebar "Clientes y proyectos"; `equipo.espacio` via desk object "Mis clientes"
  → "clientes y proyectos →" (1670); `equipo.invitar` after a successful invitation (3703).
- **Identifying content:** `<h1>` "Clientes y proyectos"; table headers "Cliente", "Proyecto",
  "Tipo", "Avance", "Pendientes", "Nivel"; `<h2>` "Actividad de clientes"; one "ver portal" button
  per client.
- **Sections:**
  - Clients table (no card heading). Columns: "Cliente" (company in bold, chip "suspendido" /
    "cancelado" when it applies, contact name underneath), "Proyecto", "Tipo" (service-line
    bullets of the project template), "Avance" (bar + "{n}%"), "Pendientes" (client tasks not
    done), "Nivel" (gamification level name), and an unnamed column with the button.
    Seed rows: "Café Norte" / "Laura Pérez" / "Estrategia digital y contenido" / 31% / 3 /
    "Primera estación"; "Distribuidora Andén" / "Jorge Ramos" / "Chatbot de WhatsApp conectado al
    ERP" / 55% / 2 / "En ruta".
  - "Actividad de clientes": the 3 most recent activity entries of each client, as "**{empresa}**
    · {texto}" with the relative time underneath (e.g. "Café Norte · Orpheus subió Paleta de
    contenido" / "hace 1 día").
- **Controls:**

  | Control (exact label or aria-label) | Element                                       | What it does                                                             | Leads to                  |
  | ----------------------------------- | --------------------------------------------- | ------------------------------------------------------------------------ | ------------------------- |
  | "ver portal"                        | `<button data-verportal="{id}">`, one per row | Sets `S.sesion.preview` to the client and goes to `#inicio` (3675, 3754) | `equipo.clientes.preview` |

- **States and rules:** no empty state for either section (an empty client list renders an empty
  table body). Rows are not clickable.
- **Source:** `PANELES.clientes`, portal.html:3596–3605; `PANEL_ACC.clientes`, 3675; `verPortal`, 3754.

### `equipo.clientes.preview` · Vista previa del portal de un cliente

- **Role(s):** every team role that has a control leading here: direccion, desarrollo, produccion.
- **Reached from:** `equipo.clientes` via "ver portal"; `equipo.tablero` via "Ver portal de
  {empresa}"; `equipo.modulos` via "ver como {nombre}"; `equipo.carpeta.*` via "ver su portal"
  (3009, 3051); production material panel via "ver su portal" (3467).
- **Identifying content:** the banner "Vista previa del portal de **{empresa}**. Así lo ve
  {contacto}: solo su empresa." with the button "volver al panel"; the client sidebar ("Tu espacio"
  / {empresa}); document title "{módulo} · {empresa} · Orpheus Portal". It opens on the client's
  "Inicio" module (`#inicio`).
- **Sections:** the banner (1378), then the client module exactly as the client sees it
  (`renderWs`, client portal spec).
- **Controls:**

  | Control (exact label or aria-label)                         | Element                    | What it does                                                                        | Leads to                                            |
  | ----------------------------------------------------------- | -------------------------- | ----------------------------------------------------------------------------------- | --------------------------------------------------- |
  | "volver al panel"                                           | `<button id="salir-prev">` | Deletes `S.sesion.preview` and goes to `#admin` (1381)                              | the `equipo.*` tab that was open before the preview |
  | "Cerrar sesión" (aria-label, client sidebar)                | `<a id="salir">`           | In preview it does **not** sign out: same effect as "volver al panel" (1380)        | the previous `equipo.*` tab                         |
  | client sidebar links and every control of the client module | see client portal spec     | Work as for the client: the module's handlers are bound without a team check (1386) | `cliente.*` screens, still inside the preview       |

- **States and rules:** the preview flag is saved with the session, so it survives a reload. While
  it is set, any hash other than `#admin` renders the client portal; `#admin` renders the team
  panel without clearing the flag (1269). An unknown module hash falls back to "Inicio" (1273).
- **Source:** `verPortal`, portal.html:3754; `renderWs`, 1375–1388; `cli`, 1068; router, 1258–1275.

### `equipo.modulos` · Módulos por proyecto

- **Role(s):** direccion, desarrollo (3132).
- **Reached from:** sidebar "Módulos por proyecto"; `equipo.espacio` via desk object "Módulos por
  proyecto" → "ver módulos →" (1667).
- **Identifying content:** `<h1>` "Módulos por proyecto"; field "Proyecto"; "Plantilla: **{nombre
  de plantilla}**"; labels "Base · siempre activos" and "Módulos del proyecto"; field "Fase
  actual"; `<h2>` "Pedir una acción al cliente".
- **Sections:**
  - Project card (3608–3617): project selector; "Plantilla: Marketing y contenido" (or
    "Automatización e IA", "Identidad de marca"); the text "Todos los clientes tienen la misma
    estructura base. Activa los módulos que este proyecto necesita: el portal del cliente cambia
    al momento."; "Base · siempre activos": seven non-interactive tiles ("Inicio", "Progreso del
    proyecto", "Entregables", "Solicitudes y aprobaciones", "Reportes", "Soporte", "Membresía y
    facturación", each with its description); "Módulos del proyecto": four toggles; "Fase actual"
    selector and the preview button.
  - "Pedir una acción al cliente" form (3618–3622).
- **Controls:**

  | Control (exact label or aria-label)                                        | Element                                                                                                                                              | What it does                                                                                                                                                                                                                                                                           | Leads to                                                                                                      |
  | -------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
  | "Proyecto"                                                                 | `<select id="sel-cli">`; options "{empresa} · {proyecto}", e.g. "Café Norte · Estrategia digital y contenido"                                        | Chooses the project the whole screen applies to (`clienteAdmin`, default Café Norte) and re-renders (3678)                                                                                                                                                                             | same screen                                                                                                   |
  | "Campañas" ("Campañas activas por canal")                                  | `<input type="checkbox" data-mod="campanas">`                                                                                                        | Adds or removes the module in the client's portal, saved at once. Toast "Activaste Campañas para {empresa}" / "Desactivaste Campañas para {empresa}" (3679–3682)                                                                                                                       | same screen                                                                                                   |
  | "Flujos" ("Automatizaciones y su estado")                                  | `<input type="checkbox" data-mod="flujos">`                                                                                                          | Same, with "Flujos" in the toast                                                                                                                                                                                                                                                       | same screen                                                                                                   |
  | "Pruebas" ("Casos de prueba y resultados")                                 | `<input type="checkbox" data-mod="pruebas">`                                                                                                         | Same, with "Pruebas"                                                                                                                                                                                                                                                                   | same screen                                                                                                   |
  | "Documentación técnica" ("Entrega técnica, integraciones y mantenimiento") | `<input type="checkbox" data-mod="documentacion">`                                                                                                   | Same, with "Documentación técnica"                                                                                                                                                                                                                                                     | same screen                                                                                                   |
  | "Fase actual"                                                              | `<select id="sel-fase">`; one option per phase of the project (Café Norte: "Diagnóstico", "Estrategia", "Producción", "Lanzamiento", "Optimización") | Marks earlier phases done, the chosen one current, later ones upcoming; sets the next milestone to the last milestone of that phase with date "por definir"; adds the client activity "Tu proyecto llegó a la estación **{fase}**". Toast "{empresa} ahora está en {fase}" (3683–3688) | same screen                                                                                                   |
  | "ver como {nombre}", e.g. "ver como Laura"                                 | `<button data-verportal="{id}">`                                                                                                                     | Opens the selected client's portal as a preview                                                                                                                                                                                                                                        | `equipo.clientes.preview`                                                                                     |
  | "Acción" (placeholder "Ej. Sube las fotos de tu local")                    | `<input id="nt-tit">`, text                                                                                                                          | Title of the request. Required: empty only moves focus to the field, no message                                                                                                                                                                                                        | —                                                                                                             |
  | "Puntos"                                                                   | `<select id="nt-pts">`: "30", "50" (default), "80"                                                                                                   | Points the client earns                                                                                                                                                                                                                                                                | —                                                                                                             |
  | "Detalle" (placeholder "Lo que necesita saber para hacerlo")               | `<input id="nt-det">`, text, optional                                                                                                                | Detail; when empty the task detail is "Pedido por Orpheus"                                                                                                                                                                                                                             | —                                                                                                             |
  | "agregar a sus pendientes"                                                 | `<button type="submit">` of `form#f-tarea`                                                                                                           | Adds a client-owned task (not done) to the selected project. Toast "Acción agregada a los pendientes de {empresa}". Re-renders, clearing the form (3690–3694)                                                                                                                          | same screen; the task shows in `equipo.tablero` as "Con el cliente" and in the client's `cliente.solicitudes` |

- **States and rules:** module toggles and the phase selector save immediately, with no
  confirmation and no re-render. No empty states.
- **Source:** `PANELES.modulos`, portal.html:3606–3623; `PANEL_ACC.modulos`, 3676–3695; `MODULOS`,
  `PLANTILLAS`, 834–851.

### `equipo.aprobaciones` · Aprobaciones

- **Role(s):** direccion, desarrollo, produccion (3130, 3132).
- **Reached from:** sidebar "Aprobaciones"; `equipo.espacio` via desk object "Aprobaciones" → "ver
  aprobaciones →" (1655).
- **Identifying content:** `<h1>` "Aprobaciones"; table headers "Cliente", "Entregable", "Estado",
  "Comentarios".
- **Sections:** one table with every approval of every client. "Estado" is a chip with the raw
  state: "pendiente", "aprobado" or "cambios". "Comentarios" shows the client's comment or "—".
  Seed rows: "Café Norte" / "Paleta de contenido" / "pendiente" / "—"; "Café Norte" / "Reporte de
  diagnóstico" / "aprobado" / "—"; "Distribuidora Andén" / "Flujo de leads nuevos" / "pendiente" /
  "—"; "Distribuidora Andén" / "Propuesta comercial" / "aprobado" / "—".
- **Controls:** none. The screen is read-only.
- **States and rules:** no empty state (no approvals renders an empty table body).
- **Source:** `PANELES.aprobaciones`, portal.html:3624–3629; `chipEstado`, 1390–1393.

### `equipo.invitar` · Invitar cliente

- **Role(s):** direccion, desarrollo (3132).
- **Reached from:** sidebar "Invitar cliente"; `equipo.espacio` via desk object "Invitar cliente" →
  "invitar cliente →" (1661).
- **Identifying content:** `<h1>` "Invitar cliente"; `<h2>` "Invitar a un cliente nuevo"; "Crea su
  workspace con la plantilla del tipo de proyecto. El cliente recibe un correo para crear su
  contraseña."; legend "Servicios o membresías que contrata"; the note "En el prototipo no se
  envía ningún correo: el cliente aparece en la lista y puedes ver su portal."
- **Sections:** one card with the form `form#f-inv` (`novalidate`).
- **Controls:**

  | Control (exact label or aria-label)                            | Element                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | What it does                                                                                                                                              | Leads to          |
  | -------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------- |
  | "Empresa" (placeholder "Nombre de la empresa")                 | `<input id="i-emp">`, text, required                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | Company name                                                                                                                                              | —                 |
  | "Contacto" (placeholder "Nombre y apellido")                   | `<input id="i-con">`, text, required                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | Contact name; the initials are derived from it                                                                                                            | —                 |
  | "Correo" (placeholder "contacto@empresa.com")                  | `<input id="i-mail" type="email">`, required                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | Contact e-mail, stored in lower case; it becomes the client's login                                                                                       | —                 |
  | "Tipo de proyecto"                                             | `<select id="i-tipo">`: "Marketing y contenido" (`marketing`), "Automatización e IA" (`automatizacion`), "Identidad de marca" (`marca`)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | Chooses the template: its service lines and initial modules                                                                                               | —                 |
  | "Nombre del proyecto" (placeholder "Ej. Lanzamiento de marca") | `<input id="i-proy">`, text, optional                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | Project name; when empty the template name is used                                                                                                        | —                 |
  | "Servicios o membresías que contrata"                          | `<fieldset>` with 13 `<input type="checkbox" name="i-contr">`, optional: "SRV-01 Diagnóstico estratégico", "SRV-02 Estrategia de marca y posicionamiento", "SRV-03 Estrategia y producción de contenido", "SRV-04 CRM y seguimiento comercial", "SRV-05 Automatización e integración", "SRV-06 Growth strategy", "SRV-07 Agentes de IA y asistentes conversacionales", "SRV-08 Operational Intelligence Assessment (OIA)", "SRV-09-1 Plataforma web a la medida · nivel bajo", "SRV-09-2 Plataforma web a la medida · nivel medio", "MEM-01 Strategy & Growth Direction", "MEM-02 Marketing, Content & Positioning", "MEM-03 Commercial Growth, CRM & Automation" | Contracted codes; they decide which documents the client needs (section 4.3)                                                                              | —                 |
  | "crear workspace y enviar invitación"                          | `<button type="submit">`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | Validates, creates the client workspace (`crearCliente`, 3708–3727), toast "Invitación lista para {correo}", then switches to the clients tab (3696–3704) | `equipo.clientes` |

- **States and rules:**
  - Validation, in this order, shown in `p#i-err` (`role="alert"`): empty company or contact →
    "Falta la empresa o el contacto."; e-mail not matching `^[^\s@]+@[^\s@]+\.[^\s@]+$` → "Revisa
    el correo.".
  - What a new workspace contains (3710–3725): state "Por arrancar"; four phases ("Diagnóstico"
    current, "Estrategia", "Ejecución", "Resultados"); client tasks "Completa el brief del negocio"
    and "Sube tus archivos de marca"; an Orpheus task "Sesión de diagnóstico" assigned to
    direccion; form "Client Brief"; welcome message "¡Bienvenido! Empieza por el brief: con eso
    preparamos tu diagnóstico."; activity "Se creó tu workspace"; the inviting person as
    "Responsable del proyecto"; the six commercial documents plus those of the checked codes.
  - After creation the client appears in `equipo.clientes` (0%, 2 pending, level "Andén"), in
    `equipo.tablero`, in the "Proyecto" selector of `equipo.modulos`, in `equipo.documentos`
    ("sin servicios registrados · 0 de 6 listos" when no code was checked) and in the prototype
    bar.
- **Source:** `PANELES.invitar`, portal.html:3630–3642; `PANEL_ACC.invitar`, 3696–3705;
  `crearCliente`, 3708–3727.

### `equipo.documentos` · Documentos (biblioteca)

- **Role(s):** direccion, desarrollo, produccion (3130, 3132).
- **Reached from:** sidebar "Documentos".
- **Identifying content:** `<h1>` "Documentos"; the opening paragraph starting "El OIA es
  obligatorio antes de los servicios SRV-04, SRV-05, SRV-07 y SRV-09" (`NOTA_ALCANCE`, 2256, full
  text in section 4.3); `<h2>` "Clientes y sus documentos", "01 · Servicios", "02 · Membresías",
  "03 · Transversales de gestión y operación", "04 · Resultados y portafolio", "Comercial y
  arranque".
- **Sections:**
  - "Clientes y sus documentos": one row per client: company, then "{códigos unidos con ' · '} ·
    {n} de {n} listos" or "sin servicios registrados · {n} de {n} listos". Seed: "Café Norte" /
    "MEM-02 · 5 de 12 listos"; "Distribuidora Andén" / "SRV-07 · 6 de 12 listos".
  - "01 · Servicios": table with headers "Código", "Servicio", "Documentos correspondientes"; ten
    rows, SRV-01 to SRV-09-2. The third cell lists each document's English title as a link,
    separated by "; ", with the condition in parentheses when the document is optional, e.g.
    "Motion Design Brief (cuando aplique)".
  - "02 · Membresías": same table with headers "Código", "Membresía", "Documentos
    correspondientes"; rows MEM-01 to MEM-03.
  - "03 · Transversales de gestión y operación", with "Se usan en cualquier servicio o membresía
    cuando el proyecto lo requiera.": seven rows (title / use): "Project Kickoff" / "Inicio de
    proyectos"; "Project Roadmap & Timeline" / "Planeación y seguimiento"; "Meeting Notes /
    Decision Log" / "Reuniones y decisiones"; "Change Request" / "Solicitudes de cambios de
    alcance"; "Client Approval & Feedback" / "Aprobaciones y retroalimentación"; "Project
    Retrospective" / "Cierre y evaluación interna"; "Client Offboarding" / "Cierre de la relación y
    entrega de accesos".
  - "04 · Resultados y portafolio": five rows: "KPI Dashboard" / "Seguimiento de indicadores";
    "Monthly Performance Report" / "Reportes periódicos"; "Optimization & Experiment Log" /
    "Registro interno de mejoras"; "Quarterly Business Review" / "Revisión estratégica trimestral";
    "Case Study" / "Documentación de resultados para clientes y portafolio".
  - "Comercial y arranque": "Discovery & Diagnostic Report" / "Diagnóstico"; then a row labelled
    "Opción secundaria": "Operational Intelligence Assessment" / "OIA · diagnóstico operativo ·
    Segundo diagnóstico, de procesos internos. Úsalo además del Discovery cuando el problema está
    en la operación."; "Service Recommendation & Selection" / "Selección de servicios"; "Pricing &
    Project Estimator" / "Estimador de cotización"; "Proposal Kit" / "Propuesta comercial"; "Scope
    of Work" / "Alcance del proyecto"; "Client Onboarding Kit" / "Kit de bienvenida"; and "Catálogo
    y hoja de precios" / "Servicios SRV-01–09 y membresías MEM-01–03".
- **Controls:**

  | Control (exact label or aria-label)     | Element                                                                                                                                                       | What it does                                                         | Leads to                                |
  | --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- | --------------------------------------- |
  | "abrir documentos"                      | `<button data-docs-cliente="{id}">`, one per client                                                                                                           | Opens the client folder on its Documents tab (3646)                  | `equipo.carpeta.documentos`             |
  | document title, e.g. "Brand Strategy"   | `<a target="_blank" rel="noopener">` in the tables "01 · Servicios" (63 links) and "02 · Membresías" (24 links)                                               | Opens the template of that document kind in a new browser tab (2345) | `docs.*` template (file in section 4.2) |
  | "abrir"                                 | `<a class="btn chico" target="_blank">`, 7 in "03 · Transversales…", 5 in "04 · Resultados…", 7 in "Comercial y arranque" (6 base + the OIA secondary option) | Opens the template in a new tab                                      | `docs.*` template                       |
  | "abrir" on "Catálogo y hoja de precios" | `<a href="docs/precios-orpheus-sitio.html" target="_blank">`                                                                                                  | Opens the price sheet in a new tab (2356)                            | `docs/precios-orpheus-sitio.html`       |

- **States and rules:** no empty states. The library itself has no assign, status or upload
  actions: those live in the per-client list (`equipo.carpeta.documentos`).
- **Source:** `panelBiblioteca`, portal.html:2344–2357; `PANEL_ACC.documentos`, 3646; `listaComercial`,
  `filaSecundaria`, 2236–2237.

### `equipo.carpeta.documentos` · Documentos de un cliente (document cards)

This is the "Documentos por llenar" tab of the client folder. The folder frame, its other tabs, the
"Client Brief · respuestas" card and the fill-in form are specified in the client-folder spec
(`panelCarpeta`, 2920–3013). Specified here: the contract block and the document cards, which come
from `vistaDocsCliente` and `docCardHTML`, and are where a document is assigned and its state
changed.

- **Role(s):** direccion, desarrollo, produccion (the folder is open to every role but ventas,
  3133). "editar servicios" only for direccion and desarrollo: `["ana",
"socio"].includes(S.sesion.persona)` (2302).
- **Reached from:** `equipo.documentos` via "abrir documentos"; `equipo.espacio` via "abrir" in "Mis
  documentos"; inside the folder via the tab "Documentos por llenar".
- **Identifying content:** "Carpeta del cliente" + `<h2>` {empresa}; tab "Documentos por llenar"
  selected; label "Contrató"; `<h3>` "Comercial y arranque"; one `<h3>` per contracted code, e.g.
  "MEM-02 Marketing, Content & Positioning"; the collapsed block "Agregar otro documento ·
  transversales de gestión y de resultados".
- **Sections:**
  - "Contrató" (2307–2312): the contracted codes with their names, or "Todavía no hay servicios
    ni membresías registrados."; the `NOTA_ALCANCE` paragraph. In edit mode, one checkbox per
    code and the note "Al agregar un servicio aparecen sus documentos. Al quitarlo, solo se van
    los documentos que nadie ha empezado."
  - "Comercial y arranque" (2313–2317): the brief card, then one card per commercial document
    (`diagnostico`, `seleccion-servicios`, `estimacion`, `propuesta`, `sow`, `onboarding`). After
    the diagnostic comes its secondary option, the OIA: a full card if it was included, otherwise
    a card labelled "Opción secundaria al Discovery & Diagnostic Report" with "Operational
    Intelligence Assessment", "OIA · diagnóstico operativo" and its use text.
  - One block per contracted code (2318–2328): heading "{código} {nombre}"; "También usa:
    {títulos}." for documents already shown above; cards for the required documents; cards for
    optional documents already included (origin line "Incluido: {condición}"); a list of optional
    documents not yet included: "{English title}" / "{Spanish name} · opcional en {código}:
    {condición}".
  - "Agregados al proyecto" (2329–2330), only when the team added documents outside the matrix:
    cards with origin line "Agregado por el equipo".
  - "Agregar otro documento · transversales de gestión y de resultados" (`<details>`, 2331–2333):
    the transversal and results documents the client does not have yet, each "{English title}" /
    "{Spanish name} · {uso}".
  - Document card (`docCardHTML`, 2288–2299): owner's avatar; chip "externo" or "interno"; state
    chip "por llenar", "borrador", "en revisión" or "listo" (`DOC_ESTADOS`, 2825); English title
    as heading and the Spanish name; "Le toca a {short name}" while pending, otherwise "Por
    {short name} · {fecha}", plus " · entrega {fecha}" when it has a due date and is not done;
    the origin line when there is one ("También en {códigos}", "Opción secundaria al Discovery &
    Diagnostic Report"); for the proposal "Se arma sola con el diagnóstico ya listo." or "Se arma
    sola con el diagnóstico; termínalo primero."; for external documents "Al quedar listo, el
    cliente lo ve en su portal." (the proposal: "Al quedar listo, el cliente lo ve en su portal y
    lo aprueba.").
- **Controls:**

  | Control (exact label or aria-label)                                     | Element                                                                                                                                                                       | What it does                                                                                                                                                                                           | Leads to                                                                   |
  | ----------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------- |
  | "editar servicios" / "cerrar"                                           | `<button data-editar-contrato>` (direccion, desarrollo)                                                                                                                       | Shows or hides the list of codes (2337)                                                                                                                                                                | same screen                                                                |
  | "{código} {nombre}", e.g. "SRV-03 Estrategia y producción de contenido" | 13 `<input type="checkbox" data-contrato="{código}">`                                                                                                                         | Adds or removes a contracted code and re-syncs the documents: the required ones appear; on removal only untouched (pending) ones disappear. Toast "{código} agregado" / "{código} quitado" (2338–2340) | same screen                                                                |
  | "Asignado a"                                                            | `<select id="as-{id}" data-asignar="{id}">` on each card; options "Ana Sofía", "Daniel", "Ventas" for commercial documents, "Ana Sofía", "Daniel", "Renzu Media" for the rest | Reassigns the document. Toast "{nombre del documento} ahora le toca a {short name}" (3104)                                                                                                             | same screen                                                                |
  | "abrir plantilla"                                                       | `<a class="btn chico prim" target="_blank">` on each card                                                                                                                     | Opens the document template in a new tab                                                                                                                                                               | `docs.*` template                                                          |
  | "mandar a revisión"                                                     | `<button data-doc-estado data-v="revision">`, on cards in "por llenar" or "borrador"                                                                                          | Sets the state to "en revisión", stamps author and today's date. Toast "{nombre} · en revisión" (3105–3114)                                                                                            | same screen                                                                |
  | "marcar listo"                                                          | `<button data-doc-estado data-v="listo">`, on cards "en revisión"                                                                                                             | Sets "listo". For an external document it also publishes to the client's portal (see rules). Toast "{nombre} · listo"                                                                                  | same screen; the deliverable appears in the client's `cliente.entregables` |
  | "quitar"                                                                | `<button data-quitar-doc>`, only on pending documents that the team added by hand                                                                                             | Removes the document from the client; no toast (2342)                                                                                                                                                  | same screen                                                                |
  | "incluir en este cliente"                                               | `<button data-incluir-doc="oia">` on the OIA secondary card                                                                                                                   | Adds the document to the client. Toast "Operational Intelligence Assessment agregado" (2341)                                                                                                           | same screen                                                                |
  | "ver plantilla"                                                         | `<a target="_blank">` on the OIA secondary card                                                                                                                               | Opens the template in a new tab                                                                                                                                                                        | `docs.oia` template                                                        |
  | "incluir"                                                               | `<button data-incluir-doc="{id}">` on optional rows and in "Agregar otro documento"                                                                                           | Adds the document. Toast "{English title} agregado"                                                                                                                                                    | same screen                                                                |
  | "ver"                                                                   | `<a class="btn chico link" target="_blank">` next to each "incluir"                                                                                                           | Opens the template in a new tab                                                                                                                                                                        | `docs.*` template                                                          |
  | "Agregar otro documento · transversales de gestión y de resultados"     | `<summary>` of `<details>`                                                                                                                                                    | Expands or collapses the list                                                                                                                                                                          | same screen                                                                |

- **States and rules:**
  - Document states and their chips: `pendiente` "por llenar", `borrador` "borrador", `revision`
    "en revisión", `listo` "listo". The buttons only move forward: por llenar/borrador → en
    revisión → listo. A document in "listo" has no state button.
  - Publishing (3107–3112): when an external document reaches "listo", a deliverable with the
    document's client-facing name is added to the client as "PDF", "en revisión", "v1" (if a
    deliverable with that name already exists it is set to "aprobado" instead); the client gets
    the activity "Orpheus publicó tu **{nombre}**"; for the proposal an approval "Propuesta
    comercial" with the text "Acepta tu propuesta comercial: modalidad, inversión y siguientes
    pasos." is created as "pendiente". The client-facing name is the Spanish name, except the
    diagnostic, which is published as "Reporte de diagnóstico" (2826–2829, 2264).
  - Which documents a client has (`docsRequeridos`, 2267–2272): the six commercial ones, plus
    every document the matrix lists without a condition for each contracted code, plus the ones
    added by hand.
  - "Agregar otro documento" with nothing left: "Ya están todos incluidos."
  - File upload to the client's portal is not on this tab: it is the "Archivos" tab of the folder
    (`subirArchivos`, 3015–3026, client-folder spec).
- **Source:** `docCardHTML`, portal.html:2288–2299; `vistaDocsCliente`, 2300–2335; `accDocsCliente`,
  2336–2343; assign and state handlers, 3104–3114; host tab, 2990–3003.

### `equipo.cobranza` · Cobranza y cierres

- **Role(s):** direccion only. Exact condition: `yo.id === "ana"` (3132); for any other role the
  guard resets the tab to `espacio` (3133).
- **Reached from:** sidebar "Cobranza y cierres".
- **Identifying content:** `<h1>` "Cobranza y cierres"; "Procesos de los Términos y condiciones
  (TyC 2026.11). Los avisos salen al correo de contratación por Make."; `<h2>` "Pagos vencidos",
  "Solicitudes de cambio", "Cierres y Client Offboarding", "Comunicaciones enviadas".
- **Sections:**
  - "Pagos vencidos", with the caption "1 mes de atraso → primer aviso y suspensión · 3 semanas
    después → cancelación". Table headers: "Cliente", "Factura", "Venció", "Días", "Etapa",
    "Acción" and an unnamed last column. One row per overdue invoice (state "por pagar" and due
    date before today) of every client that is neither up to date nor cancelled. Client, stage
    and action are shown only on the client's first row. "Factura" is "{folio} · {concepto}".
    Seed row, once that invoice is overdue: "Café Norte" / "OS-0019 · Membresía mensual ·
    noviembre" / "13 nov 2026".
  - "Solicitudes de cambio", with the chip "{n} por responder" when there are any. One row per
    change request in state `enviado`: "**{empresa} · {título}**", then "Cancelación de
    membresía" or "Cambio de alcance" · {fecha} · {detalle}. Closing note: "Al aprobar un cambio
    de alcance, documenta el costo en la plantilla de Change Request (Gestión) antes de
    ejecutarlo."
  - "Cierres y Client Offboarding": one block per cancelled client: company; "Cancelado el
    {fecha} · {motivo} · acceso hasta el {fecha}" (or "· acceso deshabilitado desde el {fecha}"
    once the month has passed), e.g. "Cancelado el 27 dic 2026 · falta de pago · acceso hasta el
    27 ene 2027"; the offboarding checklist and its buttons, or the chip "entregado {fecha}".
    Closing note: "Las contraseñas nunca se escriben en el portal: se entregan con la bóveda
    cifrada de la plantilla de Offboarding y la clave va por otro canal."
  - "Comunicaciones enviadas": the 10 most recent notices of all clients, newest first:
    "**{asunto}**", "{empresa} · para {correo} · {fecha}", and the event name on the right (e.g.
    "cobranza.cancelacion").
- **Controls:**

  | Control (exact label or aria-label)                               | Element                                                                                                              | What it does                                                                                                                                                                                                                                                                                                                                                                                                                             | Leads to                                                                                                                                       |
  | ----------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
  | "enviar primer aviso"                                             | `<button data-cob="aviso1:{id}">`, stage "Toca primer aviso"                                                         | Records the first notice today, suspends the client's activities, adds the client activity "Se suspendieron las actividades de tu cuenta por pago vencido", sends event `cobranza.aviso1`. Toast "Primer aviso enviado y actividades suspendidas" (1223–1225)                                                                                                                                                                            | same screen; stage becomes "Suspendido · cancelación en 21 días"; the client shows chip "suspendido" in `equipo.tablero` and `equipo.clientes` |
  | "enviar aviso de cancelación"                                     | `<button data-cob="aviso2:{id}">`, stage "Suspendido · toca aviso de cancelación"                                    | Cancels the service for "falta de pago" (`cancelarServicio`, 1130–1138): state "Cancelado", portal access until one month from today, suspension removed, offboarding checklist created, document "Client Offboarding" added to the client, activity "Se canceló el servicio (falta de pago). Tu acceso sigue activo hasta el {fecha}.", event `cobranza.cancelacion`. Toast "Servicio cancelado. Empieza el Client Offboarding." (1226) | same screen; the client moves to "Cierres y Client Offboarding"                                                                                |
  | "registrar pago"                                                  | `<button data-cob="pago:{id}:{folio}">`, one per overdue invoice                                                     | Marks the invoice "pagada" and adds the activity "Registramos tu pago de **{concepto}**". If nothing is overdue any more it clears the collection record and, when the client was suspended, lifts the suspension with the activity "Se reanudaron las actividades de tu cuenta" and event `cobranza.reanudado`. Toast "Pago registrado" (1227–1228)                                                                                     | same screen                                                                                                                                    |
  | "aprobar"                                                         | `<button data-cr="ok:…">` on a scope-change request                                                                  | Sets the request to `aprobado` with answer "aprobado"; event `cambio.aprobado`. Toast "Respuesta enviada a {correo}" (1233–1236)                                                                                                                                                                                                                                                                                                         | same screen                                                                                                                                    |
  | "rechazar"                                                        | `<button data-cr="no:…">` on a scope-change request                                                                  | Sets it to `rechazado` with answer "fuera de alcance, te enviamos cotización"; event `cambio.respuesta`. Toast "Respuesta enviada a {correo}"                                                                                                                                                                                                                                                                                            | same screen                                                                                                                                    |
  | "confirmar cancelación"                                           | `<button data-cr="ok:…">` on a membership-cancellation request                                                       | Sets it to `aprobado` with answer "cancelación confirmada" and cancels the service for "solicitud del cliente" (same effects as above, event `servicio.cancelado`). Toast "Respuesta enviada a {correo}"                                                                                                                                                                                                                                 | same screen; the client moves to "Cierres y Client Offboarding"                                                                                |
  | "contactar antes"                                                 | `<button data-cr="no:…">` on a membership-cancellation request                                                       | Sets it to `rechazado` with answer "te contactamos para platicarlo"; event `cambio.respuesta`. Toast "Respuesta enviada a {correo}"                                                                                                                                                                                                                                                                                                      | same screen                                                                                                                                    |
  | "abrir plantilla"                                                 | `<a href="docs/gestion-orpheus-sitio.html?doc=offboarding" target="_blank">`, while the offboarding is not delivered | Opens the offboarding template in a new tab                                                                                                                                                                                                                                                                                                                                                                                              | `docs.offboarding` template                                                                                                                    |
  | "Resumen de avances y trabajos realizados"                        | `<input type="checkbox" data-off="{id}:resumen">`                                                                    | Ticks the checklist item; saved; re-renders (1238)                                                                                                                                                                                                                                                                                                                                                                                       | same screen                                                                                                                                    |
  | "Estado de proyectos, procesos y entregables"                     | `<input type="checkbox" data-off="{id}:estado">`                                                                     | Same                                                                                                                                                                                                                                                                                                                                                                                                                                     | same screen                                                                                                                                    |
  | "Contraseñas y accesos del cliente, por mecanismo seguro"         | `<input type="checkbox" data-off="{id}:accesos">`                                                                    | Same                                                                                                                                                                                                                                                                                                                                                                                                                                     | same screen                                                                                                                                    |
  | "Documentación técnica y operativa"                               | `<input type="checkbox" data-off="{id}:documentacion">`                                                              | Same                                                                                                                                                                                                                                                                                                                                                                                                                                     | same screen                                                                                                                                    |
  | "Otra información para dar continuidad"                           | `<input type="checkbox" data-off="{id}:otra">`                                                                       | Same                                                                                                                                                                                                                                                                                                                                                                                                                                     | same screen                                                                                                                                    |
  | "entregar al cliente"                                             | `<button data-off-ent="{id}">`, `disabled` until the five items are ticked                                           | Records the delivery today, sets the client's "Client Offboarding" document to "listo", adds the activity "Te entregamos tu información de cierre (Client Offboarding)", event `offboarding.entregado`. Toast "Offboarding entregado a {correo}" (1239–1244)                                                                                                                                                                             | same screen; the block shows chip "entregado {fecha}" and loses the checklist and "abrir plantilla"                                            |
  | "reactivar acceso" → "confirmar: ya se acordaron las condiciones" | `<button data-reac="{id}">`, only once the access date has passed                                                    | Two clicks. The first only changes the label. The second removes cancellation and suspension, sets state "Por arrancar", clears the collection record, adds the activity "Se reactivó tu servicio", event `acceso.reactivado`. Toast "Acceso reactivado" (1245–1250)                                                                                                                                                                     | same screen; the client leaves "Cierres y Client Offboarding"                                                                                  |

- **States and rules:**
  - Stages (`etapaCobranza`, 1118–1124) and what the "Acción" cell offers:

    | Condition                          | Stage chip                                                   | "Acción"                      |
    | ---------------------------------- | ------------------------------------------------------------ | ----------------------------- |
    | no overdue invoice                 | (client not listed) "Al corriente"                           | —                             |
    | overdue ≤ 30 days, no first notice | "Vencida · {n} días"                                         | "—"                           |
    | overdue > 30 days, no first notice | "Toca primer aviso"                                          | "enviar primer aviso"         |
    | first notice sent < 21 days ago    | "Suspendido · cancelación en {n} días"                       | "—"                           |
    | first notice sent ≥ 21 days ago    | "Suspendido · toca aviso de cancelación"                     | "enviar aviso de cancelación" |
    | cancelled                          | (client not listed here; shown under "Cierres…") "Cancelado" | —                             |

  - Empty states: "Todos los clientes están al corriente."; "No hay solicitudes pendientes."; "No
    hay servicios cancelados."; "Todavía no se envían avisos."
  - If `MAKE_WEBHOOK_URL` were empty, the intro would end with "POR DEFINIR: webhook de Make"
    instead of "por Make" (1199). It is set (1106).
  - Change requests are created by the client in the client portal (`form#f-cr`, 1165–1189, event
    `cambio.recibido`). The seed data has none.
  - The prototype bar has "simular atraso" (`title` "Prototipo: pone un pago de Café Norte con 40
    días de atraso"): it sets one Café Norte invoice to "por pagar" due 40 days ago, clears its
    collection record, cancellation and suspension, and shows the toast "Café Norte tiene un pago
    con 40 días de atraso" (1294). It puts Café Norte in stage "Toca primer aviso".

- **Source:** `panelCobranza`, portal.html:1193–1217; `accCobranza`, 1218–1251; `vencidas`,
  `etapaCobranza`, `notificar`, `cancelarServicio`, `accesoVigente`, `suspendido`, `chipSusp`,
  `ITEMS_OFF`, 1117–1142.

## 3. Navigation edges

Ids outside this file are written with their area prefix and the mock's own id: the login screen as
`acceso.acceso` (hash `#acceso`), client-folder tabs as `equipo.carpeta.<tab>`, sales panels as
`ventas.<tab>`, templates as `docs.<catalog id>`. The specs that own those screens fix the final ids.

```
acceso.acceso -> equipo.espacio | via: "entrar" (correo ana@orpheus.studio / dev@orpheus.studio) | role: direccion, desarrollo | when: always
(prototype bar) -> equipo.espacio | via: "Ana Sofía" / "Daniel" | role: direccion, desarrollo | when: always (demo scaffolding)
equipo.* -> equipo.espacio | via: "Mi espacio" (sidebar) | role: direccion, desarrollo | when: always
equipo.* -> equipo.tablero | via: "Tablero de tareas" (sidebar) | role: direccion, desarrollo, produccion | when: always
equipo.* -> equipo.clientes | via: "Clientes y proyectos" (sidebar) | role: direccion, desarrollo | when: always
equipo.* -> equipo.modulos | via: "Módulos por proyecto" (sidebar) | role: direccion, desarrollo | when: always
equipo.* -> equipo.aprobaciones | via: "Aprobaciones" (sidebar) | role: direccion, desarrollo, produccion | when: always
equipo.* -> equipo.invitar | via: "Invitar cliente" (sidebar) | role: direccion, desarrollo | when: always
equipo.* -> equipo.documentos | via: "Documentos" (sidebar) | role: direccion, desarrollo, produccion | when: always
equipo.* -> equipo.cobranza | via: "Cobranza y cierres" (sidebar) | role: direccion | when: always
equipo.* -> ventas.pipeline | via: "Ventas" (sidebar) | role: direccion | when: always
equipo.* -> ventas.comisiones | via: "Comisiones" (sidebar) | role: direccion | when: always
equipo.* -> acceso.acceso | via: "Cerrar sesión" (aria-label) | role: direccion, desarrollo, produccion | when: always
equipo.espacio -> equipo.tablero | via: desk "Tablero de tareas" then "abrir tablero →" | role: direccion, desarrollo | when: always
equipo.espacio -> equipo.aprobaciones | via: desk "Aprobaciones" then "ver aprobaciones →" | role: direccion, desarrollo, produccion | when: always
equipo.espacio -> equipo.invitar | via: desk "Invitar cliente" then "invitar cliente →" | role: direccion, desarrollo | when: always
equipo.espacio -> equipo.modulos | via: desk "Módulos por proyecto" then "ver módulos →" | role: direccion, desarrollo | when: always
equipo.espacio -> equipo.clientes | via: desk "Mis clientes" then "clientes y proyectos →" | role: direccion, desarrollo | when: always
equipo.espacio -> equipo.espacio#mis-tareas | via: desk "Mis tareas" then "ver por prioridad →"; desk "Mi semana" then "ver mis tareas →" | role: direccion, desarrollo | when: always
equipo.espacio -> equipo.carpeta.ficha | via: "{línea} {empresa}" on a task card | role: direccion, desarrollo, produccion | when: I have an open task for that client
equipo.espacio -> equipo.carpeta.ficha | via: desk "Mis clientes" then "{línea} {empresa}" | role: direccion, desarrollo | when: I am on that client's team (c.equipoRol)
equipo.espacio -> equipo.carpeta.calendario | via: desk "Calendario de contenido" then "abrir calendario de {empresa} →" | role: direccion, desarrollo | when: some client has an unpublished post dated today or later
equipo.espacio -> equipo.carpeta.documentos | via: "abrir" (Mis documentos) | role: direccion, desarrollo, produccion | when: I have a document not yet "listo"
equipo.tablero -> equipo.clientes.preview | via: "Ver portal de {empresa}" (aria-label) | role: direccion, desarrollo, produccion | when: always
equipo.clientes -> equipo.clientes.preview | via: "ver portal" | role: direccion, desarrollo | when: always
equipo.modulos -> equipo.clientes.preview | via: "ver como {nombre}" | role: direccion, desarrollo | when: always
equipo.carpeta.* -> equipo.clientes.preview | via: "ver su portal" | role: direccion, desarrollo, produccion | when: always
equipo.clientes.preview -> equipo.<previous tab> | via: "volver al panel" | role: direccion, desarrollo, produccion | when: always
equipo.clientes.preview -> equipo.<previous tab> | via: "Cerrar sesión" (aria-label, client sidebar) | role: direccion, desarrollo, produccion | when: always
equipo.clientes.preview -> cliente.<módulo> | via: client sidebar links | role: direccion, desarrollo, produccion | when: module active for that client
equipo.invitar -> equipo.clientes | via: "crear workspace y enviar invitación" | role: direccion, desarrollo | when: company, contact and e-mail are valid
equipo.documentos -> equipo.carpeta.documentos | via: "abrir documentos" | role: direccion, desarrollo, produccion | when: always
equipo.documentos -> docs.<catalog id> | via: document title link / "abrir" (new browser tab) | role: direccion, desarrollo, produccion | when: always
equipo.documentos -> docs/precios-orpheus-sitio.html | via: "abrir" on "Catálogo y hoja de precios" (new browser tab) | role: direccion, desarrollo, produccion | when: always
equipo.carpeta.documentos -> docs.<catalog id> | via: "abrir plantilla" / "ver" / "ver plantilla" (new browser tab) | role: direccion, desarrollo, produccion | when: always
equipo.carpeta.* -> equipo.espacio | via: "← mi espacio" | role: direccion, desarrollo, produccion | when: always
equipo.cobranza -> docs.offboarding | via: "abrir plantilla" (new browser tab) | role: direccion | when: a client is cancelled and its offboarding is not delivered
planes.checkout -> equipo.clientes (new row) | via: contracting in planes.html (localStorage "orpheus-contrataciones") | role: publico | when: the portal is loaded or open in another tab
```

Screens of this file with no inbound control other than the sidebar: `equipo.documentos`,
`equipo.cobranza`. `equipo.aprobaciones` and `equipo.clientes.preview` have no outbound edge to
another team panel other than the sidebar / "volver al panel".

## 4. Data touched

### 4.1 Entities and fields

- **`localStorage["orpheus-portal-demo-v12"]`** = `S` (1062–1064): `S.sesion {rol:"equipo",
persona, preview?}`, `S.clientes{id → client}`, `S.invitaciones[]`, `S.ventas`.
- **In-memory only (lost on reload):** `tabAdmin`, `clienteAdmin` (3118), `FILTRO {persona,
estado, buscar, atrasadas}` (3119), `carpetaCliente`, `tabCarpeta`, `docAbierto` (2885),
  `reactivar` (1218), `VF.editContrato` (2309).
- **`localStorage["orpheus-contrataciones"]`** (3729–3753, 3760): purchases made in `planes.html`.
  On load and on every `storage` event each unprocessed entry becomes a client workspace
  (`crearCliente` as direccion), with plan, first invoice, fiscal data, activity "Contrataste
  **{plan}** en línea", `terminos`, `vendedor`, an entry in `S.invitaciones`, and the event
  `invitacion.enviada`.

| Screen                      | Reads                                                                                                                                                                                                                   | Writes                                                                                                                                                                                                                                                                                                                                                 |
| --------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `equipo.espacio`            | `c.tareas[]` (`quien`, `resp`, `estado`, `hecho`, `prio`, `entrega`, `visible`, `titulo`, `detalle`), `c.docsInternos[]` (`asignado`, `estado`, `nombre`, `entrega`, `formato`), `c.aprobaciones[].estado`, `c.fases[]` | `t.estado`, `t.hecho`, `c.actividad[]`                                                                                                                                                                                                                                                                                                                 |
| `equipo.tablero`            | `c.tareas[]`, `c.proyecto`, `c.contacto`, `c.fases[]`, `c.linea`, `c.suspension`, `c.cancelacion`                                                                                                                       | `t.resp`, `t.estado`, `t.hecho`, `t.entrega`, `t.prio`, `t.visible`, new `c.tareas[]` item, `c.actividad[]`                                                                                                                                                                                                                                            |
| `equipo.clientes`           | `c.empresa`, `c.contacto`, `c.proyecto`, `c.tipo`, `c.fases[]`, `c.tareas[]`, `c.puntosBase`, `c.formularios[]`, `c.mensajes[]`, `c.actividad[]`                                                                        | `S.sesion.preview`                                                                                                                                                                                                                                                                                                                                     |
| `equipo.modulos`            | `c.modulos[]`, `c.tipo`, `c.fases[]`, `MODULOS`, `PLANTILLAS`                                                                                                                                                           | `c.modulos[]`, `c.fases[].estado`, `c.fases[].hechos`, `c.hito`, `c.actividad[]`, new client task in `c.tareas[]` (`quien:"cliente"`, `pts`, `hecho:false`)                                                                                                                                                                                            |
| `equipo.aprobaciones`       | `c.aprobaciones[]` (`titulo`, `estado`, `comentario`)                                                                                                                                                                   | —                                                                                                                                                                                                                                                                                                                                                      |
| `equipo.invitar`            | `PLANTILLAS`, `MATRIZ`                                                                                                                                                                                                  | new `S.clientes[id]` (all client fields, `equipoRol`, `brief`, `ficha`, `carpetas`, `calendario`, `docsInternos`, `contratado`, `docsExtra`)                                                                                                                                                                                                           |
| `equipo.documentos`         | `c.contratado[]`, `c.docsInternos[].estado`, `MATRIZ`, `DOCCAT`, `TRANSVERSALES`, `RESULTADOS_DOCS`, `COMERCIAL_BASE`, `COMERCIAL_SECUNDARIO`                                                                           | `carpetaCliente`, `tabCarpeta`, `tabAdmin`                                                                                                                                                                                                                                                                                                             |
| `equipo.carpeta.documentos` | `c.contratado[]`, `c.docsExtra[]`, `c.docsInternos[]`                                                                                                                                                                   | `c.contratado[]`, `c.docsExtra[]`, `c.docsInternos[]` (`asignado`, `estado`, `autor`, `fecha`), `c.entregables[]`, `c.aprobaciones[]`, `c.actividad[]`                                                                                                                                                                                                 |
| `equipo.cobranza`           | `c.facturas[]` (`folio`, `concepto`, `vence`, `estado`), `c.cobranza.aviso1`, `c.cambios[]`, `c.cancelacion`, `c.offboarding`, `c.comunicaciones[]`, `c.correo`                                                         | `c.cobranza {aviso1, aviso2}`, `c.suspension {desde}`, `c.cancelacion {fecha, motivo, detalle, accesoHasta}`, `c.estado`, `c.offboarding {resumen, estado, accesos, documentacion, otra, entregado}`, `c.facturas[].estado`, `c.cambios[].estado`, `c.cambios[].respuesta`, `c.docsExtra[]`, `c.docsInternos[]`, `c.comunicaciones[]`, `c.actividad[]` |

### 4.2 Document catalog (`DOCCAT`, 2184–2231)

40 document kinds. The card and the library show the English title (`t`); the Spanish name (`n`)
is the secondary line and, for external documents, the name the client sees. "Default owner" is
the `a` field. "Assignable to" follows `mkDoc` / `syncDocs` (2263, 2278): group `comercial` →
direccion, desarrollo, ventas; every other group → direccion, desarrollo, produccion. The template
path is `docs/` + file + `?doc=` key (`docURL`, 2258). All 16 files exist in the mock's `docs/`
folder and every `?doc=` key exists in its file's `DOCS` table (checked by reading the files).

| #   | id                      | Title shown (`t`)                   | Spanish name (`n`)              | Group (`g`)                             | Type (`tipo`) | Default owner (`a`) | Assignable to                     | Template opened                                        |
| --- | ----------------------- | ----------------------------------- | ------------------------------- | --------------------------------------- | ------------- | ------------------- | --------------------------------- | ------------------------------------------------------ |
| 1   | `diagnostico`           | Discovery & Diagnostic Report       | Diagnóstico                     | `comercial` · Comercial y arranque      | externo       | direccion           | direccion, desarrollo, ventas     | `docs/diagnostico-orpheus-sitio.html`                  |
| 2   | `oia`                   | Operational Intelligence Assessment | OIA · diagnóstico operativo     | `comercial` · Comercial y arranque      | externo       | direccion           | direccion, desarrollo, ventas     | `docs/oia-orpheus-sitio.html`                          |
| 3   | `seleccion-servicios`   | Service Recommendation & Selection  | Selección de servicios          | `comercial` · Comercial y arranque      | externo       | ventas              | direccion, desarrollo, ventas     | `docs/seleccion-orpheus-sitio.html`                    |
| 4   | `estimacion`            | Pricing & Project Estimator         | Estimador de cotización         | `comercial` · Comercial y arranque      | interno       | ventas              | direccion, desarrollo, ventas     | `docs/estimador-orpheus-sitio.html`                    |
| 5   | `propuesta`             | Proposal Kit                        | Propuesta comercial             | `comercial` · Comercial y arranque      | externo       | direccion           | direccion, desarrollo, ventas     | `docs/propuesta-orpheus-sitio.html`                    |
| 6   | `sow`                   | Scope of Work                       | Alcance del proyecto            | `comercial` · Comercial y arranque      | externo       | direccion           | direccion, desarrollo, ventas     | `docs/sow-orpheus-sitio.html`                          |
| 7   | `onboarding`            | Client Onboarding Kit               | Kit de bienvenida               | `comercial` · Comercial y arranque      | externo       | direccion           | direccion, desarrollo, ventas     | `docs/onboarding-orpheus-sitio.html`                   |
| 8   | `estrategia-marketing`  | Marketing Strategy                  | Estrategia de marketing         | `estrategia` · Estrategia y consultoría | externo       | direccion           | direccion, desarrollo, produccion | `docs/estrategia-marketing-orpheus-sitio.html`         |
| 9   | `estrategia-marca`      | Brand Strategy                      | Estrategia de marca             | `estrategia` · Estrategia y consultoría | externo       | direccion           | direccion, desarrollo, produccion | `docs/marca-orpheus-sitio.html?doc=estrategia`         |
| 10  | `identidad-marca`       | Brand Identity                      | Identidad de marca              | `estrategia` · Estrategia y consultoría | externo       | direccion           | direccion, desarrollo, produccion | `docs/marca-orpheus-sitio.html?doc=identidad`          |
| 11  | `manual-marca`          | Brand Manual                        | Manual de marca                 | `estrategia` · Estrategia y consultoría | externo       | direccion           | direccion, desarrollo, produccion | `docs/marca-orpheus-sitio.html?doc=manual`             |
| 12  | `campaign-brief`        | Campaign Strategy & Brief           | Estrategia y brief de campaña   | `estrategia` · Estrategia y consultoría | externo       | direccion           | direccion, desarrollo, produccion | `docs/crecimiento-orpheus-sitio.html?doc=campana`      |
| 13  | `customer-journey`      | Customer Journey Map                | Customer journey map            | `estrategia` · Estrategia y consultoría | externo       | direccion           | direccion, desarrollo, produccion | `docs/crecimiento-orpheus-sitio.html?doc=journey`      |
| 14  | `growth-roadmap`        | Growth Roadmap                      | Hoja de ruta de crecimiento     | `estrategia` · Estrategia y consultoría | externo       | direccion           | direccion, desarrollo, produccion | `docs/crecimiento-orpheus-sitio.html?doc=roadmap`      |
| 15  | `campanas-contenido`    | Content Strategy                    | Campañas de contenido           | `contenido` · Diseño y contenido        | externo       | direccion           | direccion, desarrollo, produccion | `docs/contenido-orpheus-sitio.html?doc=campanas`       |
| 16  | `calendario-contenido`  | Content Calendar                    | Calendario de contenido         | `contenido` · Diseño y contenido        | externo       | direccion           | direccion, desarrollo, produccion | `docs/contenido-orpheus-sitio.html?doc=calendario`     |
| 17  | `guiones-produccion`    | Content Production Brief            | Guiones y frameworks            | `contenido` · Diseño y contenido        | interno       | produccion          | direccion, desarrollo, produccion | `docs/contenido-orpheus-sitio.html?doc=guiones`        |
| 18  | `direccion-creativa`    | Creative Direction                  | Dirección creativa              | `contenido` · Diseño y contenido        | externo       | direccion           | direccion, desarrollo, produccion | `docs/diseno-orpheus-sitio.html?doc=direccion`         |
| 19  | `presentacion-diseno`   | Design Presentation                 | Presentación de diseño          | `contenido` · Diseño y contenido        | externo       | direccion           | direccion, desarrollo, produccion | `docs/diseno-orpheus-sitio.html?doc=presentacion`      |
| 20  | `presentacion-uxui`     | Website/App UX/UI Presentation      | Presentación UX/UI              | `contenido` · Diseño y contenido        | externo       | direccion           | direccion, desarrollo, produccion | `docs/diseno-orpheus-sitio.html?doc=uxui`              |
| 21  | `design-system`         | Design System                       | Design system                   | `contenido` · Diseño y contenido        | externo       | desarrollo          | direccion, desarrollo, produccion | `docs/diseno-orpheus-sitio.html?doc=sistema`           |
| 22  | `motion-brief`          | Motion Design Brief                 | Brief de motion design          | `contenido` · Diseño y contenido        | interno       | produccion          | direccion, desarrollo, produccion | `docs/diseno-orpheus-sitio.html?doc=motion`            |
| 23  | `automation-blueprint`  | Automation Design Blueprint         | Blueprint de automatización     | `tecnico` · Automatización y técnico    | externo       | desarrollo          | direccion, desarrollo, produccion | `docs/automatizacion-orpheus-sitio.html?doc=blueprint` |
| 24  | `crm-architecture`      | CRM Architecture                    | Arquitectura del CRM            | `tecnico` · Automatización y técnico    | externo       | desarrollo          | direccion, desarrollo, produccion | `docs/automatizacion-orpheus-sitio.html?doc=crm`       |
| 25  | `ai-agent-spec`         | AI Agent Specification              | Especificación del agente de IA | `tecnico` · Automatización y técnico    | externo       | direccion           | direccion, desarrollo, produccion | `docs/automatizacion-orpheus-sitio.html?doc=agente`    |
| 26  | `data-flow-map`         | Integration & Data Flow Map         | Mapa de integraciones y datos   | `tecnico` · Automatización y técnico    | externo       | desarrollo          | direccion, desarrollo, produccion | `docs/automatizacion-orpheus-sitio.html?doc=flujo`     |
| 27  | `automation-qa`         | Automation QA / Testing             | Pruebas de automatización       | `tecnico` · Automatización y técnico    | interno       | desarrollo          | direccion, desarrollo, produccion | `docs/automatizacion-orpheus-sitio.html?doc=qa`        |
| 28  | `runbook`               | Technical Handover / Runbook        | Entrega técnica y runbook       | `tecnico` · Automatización y técnico    | externo       | desarrollo          | direccion, desarrollo, produccion | `docs/automatizacion-orpheus-sitio.html?doc=runbook`   |
| 29  | `kpi-dashboard`         | KPI Dashboard                       | Tablero de KPIs                 | `resultados` · Resultados y portafolio  | externo       | direccion           | direccion, desarrollo, produccion | `docs/resultados-orpheus-sitio.html?doc=dashboard`     |
| 30  | `reporte-mensual`       | Monthly Performance Report          | Reporte mensual                 | `resultados` · Resultados y portafolio  | externo       | direccion           | direccion, desarrollo, produccion | `docs/resultados-orpheus-sitio.html?doc=reporte`       |
| 31  | `experiment-log`        | Optimization & Experiment Log       | Bitácora de experimentos        | `resultados` · Resultados y portafolio  | interno       | direccion           | direccion, desarrollo, produccion | `docs/resultados-orpheus-sitio.html?doc=experimentos`  |
| 32  | `qbr`                   | Quarterly Business Review           | Revisión trimestral             | `resultados` · Resultados y portafolio  | externo       | direccion           | direccion, desarrollo, produccion | `docs/resultados-orpheus-sitio.html?doc=qbr`           |
| 33  | `caso-estudio`          | Case Study                          | Caso de estudio                 | `resultados` · Resultados y portafolio  | externo       | direccion           | direccion, desarrollo, produccion | `docs/resultados-orpheus-sitio.html?doc=caso`          |
| 34  | `kickoff`               | Project Kickoff                     | Arranque del proyecto           | `gestion` · Gestión y operación         | externo       | direccion           | direccion, desarrollo, produccion | `docs/gestion-orpheus-sitio.html?doc=kickoff`          |
| 35  | `timeline`              | Project Roadmap & Timeline          | Calendario del proyecto         | `gestion` · Gestión y operación         | externo       | direccion           | direccion, desarrollo, produccion | `docs/gestion-orpheus-sitio.html?doc=timeline`         |
| 36  | `minutas`               | Meeting Notes / Decision Log        | Minutas y decisiones            | `gestion` · Gestión y operación         | externo       | direccion           | direccion, desarrollo, produccion | `docs/gestion-orpheus-sitio.html?doc=minutas`          |
| 37  | `cambios`               | Change Request                      | Solicitudes de cambio           | `gestion` · Gestión y operación         | externo       | direccion           | direccion, desarrollo, produccion | `docs/gestion-orpheus-sitio.html?doc=cambios`          |
| 38  | `aprobaciones-feedback` | Client Approval & Feedback          | Aprobaciones y comentarios      | `gestion` · Gestión y operación         | externo       | direccion           | direccion, desarrollo, produccion | `docs/gestion-orpheus-sitio.html?doc=aprobaciones`     |
| 39  | `retro`                 | Project Retrospective               | Retrospectiva                   | `gestion` · Gestión y operación         | interno       | direccion           | direccion, desarrollo, produccion | `docs/gestion-orpheus-sitio.html?doc=retro`            |
| 40  | `offboarding`           | Client Offboarding                  | Cierre y entrega al cliente     | `gestion` · Gestión y operación         | externo       | desarrollo          | direccion, desarrollo, produccion | `docs/gestion-orpheus-sitio.html?doc=offboarding`      |

Totals: 34 `externo`, 6 `interno`. Groups (`DOC_GRUPOS`, 2232): `comercial` 7, `estrategia` 7,
`contenido` 8, `tecnico` 6, `resultados` 5, `gestion` 7. One more template is linked from the
library without being in the catalog: `docs/precios-orpheus-sitio.html`.

Related lists: `COMERCIAL_BASE` (2233) = `diagnostico`, `seleccion-servicios`, `estimacion`,
`propuesta`, `sow`, `onboarding` (every client has them). `COMERCIAL_SECUNDARIO` (2235) = `oia`
as the secondary option of `diagnostico`. `TRANSVERSALES` (2254) = `kickoff`, `timeline`,
`minutas`, `cambios`, `aprobaciones-feedback`, `retro`, `offboarding`. `RESULTADOS_DOCS` (2255) =
`kpi-dashboard`, `reporte-mensual`, `experiment-log`, `qbr`, `caso-estudio`.

### 4.3 Service → documents matrix (`MATRIZ`, 2239–2253)

A document without a condition is created for the client automatically when the code is
contracted. A document with a condition is optional and is added by hand with "incluir".

| Code       | Name (`n`)                                  | Required (no condition)                                                                                                              | Optional (condition shown in parentheses)                                                                                                              |
| ---------- | ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `SRV-01`   | Diagnóstico estratégico                     | `diagnostico`, `growth-roadmap`, `timeline`, `minutas`                                                                               | `estrategia-marca` ("según el área diagnosticada"), `estrategia-marketing` ("según el área diagnosticada")                                             |
| `SRV-02`   | Estrategia de marca y posicionamiento       | `estrategia-marca`, `identidad-marca`, `manual-marca`, `design-system`                                                               | —                                                                                                                                                      |
| `SRV-03`   | Estrategia y producción de contenido        | `campanas-contenido`, `calendario-contenido`, `guiones-produccion`                                                                   | `motion-brief` ("cuando aplique"), `direccion-creativa` ("solo si se contrata por separado")                                                           |
| `SRV-04`   | CRM y seguimiento comercial                 | `oia`, `crm-architecture`, `automation-qa`, `runbook`, `kickoff`, `timeline`, `minutas`, `aprobaciones-feedback`                     | —                                                                                                                                                      |
| `SRV-05`   | Automatización e integración                | `oia`, `automation-blueprint`, `data-flow-map`, `automation-qa`, `runbook`                                                           | `campaign-brief` ("para automatizaciones comerciales, según el proyecto"), `customer-journey` ("para automatizaciones comerciales, según el proyecto") |
| `SRV-06`   | Growth strategy                             | `estrategia-marketing`, `campaign-brief`, `customer-journey`, `growth-roadmap`, `experiment-log`, `kpi-dashboard`, `reporte-mensual` | —                                                                                                                                                      |
| `SRV-07`   | Agentes de IA y asistentes conversacionales | `oia`, `ai-agent-spec`, `automation-blueprint`, `data-flow-map`, `automation-qa`, `runbook`                                          | —                                                                                                                                                      |
| `SRV-08`   | Operational Intelligence Assessment (OIA)   | `oia`, `minutas`                                                                                                                     | —                                                                                                                                                      |
| `SRV-09-1` | Plataforma web a la medida · nivel bajo     | `oia`, `design-system`, `data-flow-map`, `kickoff`, `timeline`, `minutas`, `aprobaciones-feedback`, `automation-qa`, `runbook`       | —                                                                                                                                                      |
| `SRV-09-2` | Plataforma web a la medida · nivel medio    | `oia`, `design-system`, `data-flow-map`, `kickoff`, `timeline`, `minutas`, `aprobaciones-feedback`, `automation-qa`, `runbook`       | —                                                                                                                                                      |
| `MEM-01`   | Strategy & Growth Direction                 | `estrategia-marketing`, `campaign-brief`, `customer-journey`, `growth-roadmap`, `kpi-dashboard`, `reporte-mensual`, `qbr`, `minutas` | `estrategia-marca` ("cuando corresponda")                                                                                                              |
| `MEM-02`   | Marketing, Content & Positioning            | `campanas-contenido`, `calendario-contenido`, `guiones-produccion`, `kpi-dashboard`, `reporte-mensual`, `experiment-log`             | `campaign-brief` ("cuando corresponda")                                                                                                                |
| `MEM-03`   | Commercial Growth, CRM & Automation         | `oia`, `automation-blueprint`, `data-flow-map`, `automation-qa`, `runbook`, `kpi-dashboard`, `reporte-mensual`, `experiment-log`     | —                                                                                                                                                      |

`NOTA_ALCANCE` (2256), shown at the top of `equipo.documentos` and in the "Contrató" block: "El OIA
es obligatorio antes de los servicios SRV-04, SRV-05, SRV-07 y SRV-09, y en la membresía MEM-03 va
incluido; no aplica si solo se contrata SRV-01. La correspondencia de documentos identifica los
recursos que pueden apoyar cada servicio. No implica que todos deban producirse o entregarse en
cada contratación. Los entregables específicos deben establecerse en el SOW."

Seed contracts (`CONTRATO_DEMO`, 2257): Café Norte `MEM-02`, Distribuidora Andén `SRV-07`.

### 4.4 Outbound calls (Make webhook)

`notificar(c, tipo, asunto, extra)` (1125–1129) appends `{fecha, tipo, asunto, para}` to
`c.comunicaciones` and sends `POST https://hook.us2.make.com/<redacted>`
(`MAKE_WEBHOOK_URL`, 1106) with JSON `{evento, fecha, cliente:{id, empresa, contacto, correo},
asunto, …extra}`. Failures are swallowed. The comment at 1106 says the Make scenario routes these
to e-mail. No calendar invite is created by the panels of this file.

| Event (`evento`)        | Subject (`asunto`)                                  | Extra fields                                         | Triggered by                                                                                |
| ----------------------- | --------------------------------------------------- | ---------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| `cobranza.aviso1`       | "Aviso de pago vencido y suspensión de actividades" | `facturas` (folios), `cancelacion` (today + 21 days) | `equipo.cobranza` "enviar primer aviso"                                                     |
| `cobranza.cancelacion`  | "Cancelación del servicio por falta de pago"        | `motivo`, `accesoHasta`                              | `equipo.cobranza` "enviar aviso de cancelación"                                             |
| `cobranza.reanudado`    | "Recibimos tu pago: reanudamos tus actividades"     | —                                                    | `equipo.cobranza` "registrar pago", when the client was suspended and nothing stays overdue |
| `cambio.aprobado`       | "Tu solicitud de cambio fue aprobada: {título}"     | —                                                    | `equipo.cobranza` "aprobar"                                                                 |
| `cambio.respuesta`      | "Respuesta a tu solicitud: {título}"                | —                                                    | `equipo.cobranza` "rechazar" / "contactar antes"                                            |
| `servicio.cancelado`    | "Confirmación de cancelación de tu membresía"       | `motivo`, `accesoHasta`                              | `equipo.cobranza` "confirmar cancelación"                                                   |
| `offboarding.entregado` | "Tu entrega de cierre: Client Offboarding"          | —                                                    | `equipo.cobranza` "entregar al cliente"                                                     |
| `acceso.reactivado`     | "Tu acceso al portal está activo de nuevo"          | —                                                    | `equipo.cobranza` second click on "reactivar acceso"                                        |
| `invitacion.enviada`    | "Tu invitación al portal de Orpheus Studio"         | `plan` (code)                                        | automatic, when a purchase from `planes.html` is ingested (3748)                            |
| `cambio.recibido`       | "Recibimos tu solicitud de cambio: {título}"        | `tipo`                                               | client portal, not this file (1187)                                                         |

`equipo.invitar`, `equipo.tablero`, `equipo.modulos`, `equipo.aprobaciones`, `equipo.documentos`
and `equipo.carpeta.documentos` send nothing.

## 5. Observations

**External side effects**

1. The Make webhook URL is hard-coded and live. Every `equipo.cobranza` action in section 4.4
   sends a real `POST` from the browser, also when the mock is opened from a file. Browser tests
   that run against the mock must block `hook.us2.make.com`.
2. "Invitar cliente" sends nothing, although its copy says "El cliente recibe un correo para crear
   su contraseña." The mock says so itself: "En el prototipo no se envía ningún correo". The
   manually invited client is also not added to `S.invitaciones`, so the activation screen
   (`#activar`, 1308) never shows that invitation; the client can only enter by typing the e-mail
   on the login screen (no password check) or through the prototype bar. Only purchases from
   `planes.html` create an invitation and the `invitacion.enviada` event.

**Dead, missing or placeholder controls**

3. `equipo.aprobaciones` has no controls at all. The team cannot create, resend, answer or open
   an approval there, and the rows do not link to the deliverable or the client.
4. There is no form in the management panels to create an approval request or a document request
   for the client. Approvals are only created as a side effect: marking the Proposal Kit "listo"
   (3111) and "enviar" on an edited file in the client folder (3069–3076, client-folder spec). The
   only request form is "Pedir una acción al cliente" in `equipo.modulos`, which creates a generic
   client task with no link (`ir`) to a module.
5. `equipo.clientes` has one control ("ver portal"). There is no link from a client row to its
   folder, documents or tasks; the folder is only reachable from `equipo.espacio` (task card, desk)
   and `equipo.documentos`.
6. Document state changes are simulated: "mandar a revisión" and "marcar listo" only flip a
   field; nothing checks or stores the template content. "abrir plantilla" opens the generic
   static template in a new tab with no client reference in the URL. There is no way back from
   "en revisión" or "listo".
7. "registrar pago" only flips the invoice to "pagada"; no amount, date or proof is asked for.
8. `PLANTILLAS_DOC` is empty (2831) and every catalog document has a template (`formato`), so the
   "llenar" / "ver y editar" button of the document card (2298) never renders, and "abrir" in "Mis
   documentos" never opens the in-portal fill-in form (inferred from the data, 3037).
9. `DOC_GRUPOS` (2232) is declared and never used; the library headings are hard-coded and do not
   follow those six groups (there is no "Estrategia y consultoría", "Diseño y contenido" or
   "Automatización y técnico" section).
10. Catalog entries `presentacion-diseno` and `presentacion-uxui` are not referenced by `MATRIZ`,
    `COMERCIAL_BASE`, `TRANSVERSALES` or `RESULTADOS_DOCS`: no control in the portal can open or
    assign them.
11. The task board cannot delete a task or edit its title or detail. A new task is always
    assigned to the person who adds it, with priority "Media" and hidden from the client.
12. Required fields without a message: an empty "Acción" (`equipo.modulos`) and an empty new-task
    title (`equipo.tablero`) only move focus to the field.

**States that a single session cannot reach**

13. "enviar aviso de cancelación" needs a first notice at least 21 days old, and "reactivar acceso"
    needs a cancellation whose access month has passed. Neither appears in one sitting; tests
    must seed `localStorage` (`c.cobranza.aviso1`, `c.cancelacion.accesoHasta`) or move the
    browser clock.
14. Everything overdue depends on the real date. "Today" is the current date in Mexico City (869)
    while the seed data is dated October–November 2026. The two seed invoices fall due on 13 and
    15 Nov 2026, so "Pagos vencidos" is empty before those dates, shows "Vencida · {n} días"
    with no action for the next 30 days, and from 16 Dec 2026 shows both clients at "Toca primer
    aviso" (on 27 Dec 2026: 44 and 42 days). On that date every open seed task is "atrasada"
    (sidebar badge 15) and the desk has no upcoming post, so its "abrir calendario de {empresa}
    →" button does not render. Tests need a fixed clock.

**Inconsistencies**

15. No deep links: all team panels share `#admin`; sidebar links have `href="#admin"`. A reload
    always returns to `equipo.espacio`.
16. The preview is not read-only. Inside `equipo.clientes.preview` every client action is live
    (approving, completing tasks, sending messages), performed by the team member as if they were
    the client. The preview flag also stays set if the user returns to `#admin` by URL or with the
    browser's back button instead of "volver al panel".
17. KPI "Atrasadas" is captioned "de todo el equipo" and the sidebar badge says "{n} atrasadas",
    but both count client-owned tasks too (3128).
18. "Ventas" is offered as task owner in the board and as document owner for commercial
    documents, but the ventas role has no task board, no "Mis tareas" list and cannot open the
    client folder (3131, 3133), so that person never sees what is assigned to them (inferred).
19. When an external document is marked "listo" and a deliverable with the same name exists, the
    deliverable is set to "aprobado" without any client approval (3108–3109).
20. "rechazar" and "contactar antes" both store the request as `rechazado` with a canned answer;
    there is no field to write a reply or a quote.
21. Reactivating a client does not touch its unpaid invoices or its offboarding record, so the
    client goes straight back to "Pagos vencidos" (inferred from 1247).
22. `equipo.invitar` does not check for an existing client with the same e-mail; login picks the
    first match (1349).
23. `equipo.modulos`: module toggles and "Fase actual" apply at once with no confirmation or undo,
    and each phase change writes a client-visible activity entry.
24. "editar servicios" stays open across clients (`VF.editContrato` is one global flag), and
    opening a client's documents from `equipo.documentos` does not reset `docAbierto`, so a brief
    panel left open in another client's folder reopens (inferred, 3646).
25. `equipo.aprobaciones` and `equipo.clientes` have no empty states.
26. Table headers of the task board carry an English suffix in `<small>` ("Tarea" + "task"), so
    the header text content is "Tareatask", "Responsableowner", and so on.

**Demo-only scaffolding**

27. The prototype bar (`div.demo`, 785–789): profile buttons that sign in as any client or team
    member, "simular atraso", "reiniciar" (restores the seed data, toast "Prototipo reiniciado")
    and "← sitio público".
28. Seed clients "Café Norte" and "Distribuidora Andén", their tasks, documents and invoices
    (`datosBase`, 892–1058; `extrasEquipo`, 2832–2883; `CONTRATO_DEMO`, 2257).
29. The split-flap animation, ticker and clock of the task board are decorative
    (`flAnimar`, 3185–3207) and are disabled under `prefers-reduced-motion`.
