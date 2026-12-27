# Mock portal · Production workspace (produccion) and client folder

> Source: `portal.html` 2804–2816 (content constants), 2884–3116 (team home panel, client folder
> and its handlers), 3209–3546 (production data, panels, handlers, desk), 1605–1677 (upload window
> and base team desk), 1557–1567 and 1680–1827 (desk shell), 2288–2343 (document cards used by the
> folder), 3117–3165 (`renderAdmin`), 3547–3552 and 3644–3650 (`PANELES`, `PANEL_ACC`) · mock
> `pagina-web-actualizada-3` (23 Dec 2026)

## 1. Overview

The production workspace is the team panel of the production partner Renzu Media (`produccion`;
mock id `prod`). Its rail has an illustrated desk home ("Mi estudio"), a shoot and delivery
calendar ("Grabación y entrega"), scripts ("Guiones") and a per-client upload portal ("Material de
clientes"), followed by three panels shared with the rest of the team (task board, approvals,
documents), which are specified elsewhere as `equipo.*`.

This file also covers the client folder ("Carpeta del cliente"): team notes, files, the content
calendar with its "Agregar publicación" form, documents to fill and tasks. The folder has no rail
entry. The founder (`direccion`; mock id `ana`), the co-founder (`desarrollo`; mock id `socio`) and
production can open it; sales (`ventas`) cannot.

Scheduling a shoot or delivery sends a real POST to the Make webhook (event `rodaje_agendado`) so
that a calendar event is created and the client invited. Everything else stays in memory and
`localStorage`. Every tab shares the URL `portal.html#admin`; the active tab is the in-memory
variable `tabAdmin`, so a reload returns to the `espacio` tab.

## 2. Screens

**Ids used by sibling specs for the same screens.** The client folder is `equipo.carpeta` and
`equipo.carpeta.<tab>` in `mock-portal-team.md` and `mock-portal-shell.md`; here it is
`produccion.carpeta` and `produccion.carpeta.<tab>`. `produccion.espacio` is the `espacio` tab
(`equipo.espacio`) as rendered for production, and `produccion.espacio.<objeto>` are the windows of
`produccion.espacio.escritorio`. The portal preview is `cliente.shell.preview` in the shell spec
and `equipo.clientes.preview` in the team spec.

**Shell shared by every screen in this file** (`renderAdmin`, `portal.html:3120-3165`). Document
title: "Panel del equipo · Orpheus Portal". For production the left rail (`aside` with aria-label
"Navegación del equipo") shows "Solo equipo", "Producción" and "{n} clientes en producción"
(clients where production has a role; all clients when it has none). The rail footer shows the
avatar "RM", "Renzu Media" and "Edición y contenido".

| Control (exact label or aria-label)                                                      | Element                                                           | What it does                                                                                           | Leads to              |
| ---------------------------------------------------------------------------------------- | ----------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ | --------------------- |
| "Mi estudio" (01)                                                                        | rail link `a.item[data-tab=espacio]`, `href="#admin"`             | sets `tabAdmin`, re-renders; `aria-current="page"` when active, and also while a client folder is open | `produccion.espacio`  |
| "Grabación y entrega" (02)                                                               | rail link `data-tab=rodajes`                                      | same                                                                                                   | `produccion.rodajes`  |
| "Guiones" (03)                                                                           | rail link `data-tab=guiones`                                      | same                                                                                                   | `produccion.guiones`  |
| "Material de clientes" (04)                                                              | rail link `data-tab=material`                                     | same                                                                                                   | `produccion.material` |
| "Tablero de tareas" (05), with a badge aria-label "{n} atrasadas" when tasks are overdue | rail link `data-tab=tablero`                                      | same                                                                                                   | `equipo.tablero`      |
| "Aprobaciones" (06)                                                                      | rail link `data-tab=aprobaciones`                                 | same                                                                                                   | `equipo.aprobaciones` |
| "Documentos" (07)                                                                        | rail link `data-tab=documentos`                                   | same                                                                                                   | `equipo.documentos`   |
| "Cerrar sesión" (aria-label)                                                             | link `#salir`, icon only                                          | clears the session                                                                                     | `acceso.login`        |
| "Abrir menú" (aria-label; visible text "menú")                                           | button `.menu-movil`, only shown at 900 px wide or less           | opens or closes the rail as a drawer                                                                   | same screen           |
| "Cerrar menú" (aria-label)                                                               | button `.rl-cerrar` inside the rail, only shown at 900 px or less | closes the drawer                                                                                      | same screen           |

### `produccion.espacio` · Mi estudio (production home)

- **Role(s):** produccion.
- **Reached from:** the login form with the address `produccion@orpheus.studio` (team sessions
  open `#admin` on the `espacio` tab, `portal.html:1347-1348`); rail "Mi estudio";
  `produccion.carpeta` via "← mi espacio"; any desk window via "← escritorio"; the prototype bar
  button "Renzu Media" (demo scaffolding).
- **Identifying content:** `h1` "Hola, Renzu Media"; sub-heading "Edición y contenido · {n}
  clientes en producción"; KPI labels "Grabaciones", "Próxima entrega", "Guiones", "Material
  subido"; card headings "Mis tareas por prioridad" and "Mis documentos".
- **Sections:**
  - KPI row (`kpisProd`): "Grabaciones" = shoots and photo sessions not done in the next 7 days,
    detail "en los próximos 7 días"; "Próxima entrega" = date of the next delivery not done, or
    "—", detail "{empresa} · {n} por entregar" or "nada por entregar"; "Guiones" = scripts in
    "Aprobado", detail "aprobados para grabar · {n} por aprobar"; "Material subido" = files added
    to raw, edited and client-material folders in the last 7 days, detail "archivos en los últimos
    7 días".
  - Desk ("Tu escritorio", screen-reader heading "Escritorio interactivo"), text "Hola, Renzu
    Media. Toca un objeto para ir a tus guiones, tus grabaciones o el material de cada cliente."
    Seven clickable objects, see `produccion.espacio.<objeto>`. The drawing also prints
    "PRODUCCIÓN", "{n} grabaciones y entregas por venir", "{n} guiones listos para grabar · {n}
    fechas esta semana", "GUIONES" with a count, "MATERIAL" with a count, "SEMANA", "REC" and "↑".
  - "Mis tareas por prioridad", counter "{n} abiertas · {n} terminadas": three columns labelled
    "Prioridad alta", "Prioridad media", "Prioridad baja" with a count each. Task card: client
    button, the chip "interna" when the client cannot see the task, title, detail, due date
    (prefixed "atrasada · " and red when overdue) and a status select.
  - "Mis documentos", counter "{n} por terminar" (plus " · ves los 8 más avanzados" when more than
    8): documents assigned to the user that are not "listo". Row: document name, "{empresa}" plus
    " · entrega {fecha}" when it has a due date, a status chip ("por llenar", "borrador", "en
    revisión").
- **Controls:**

  | Control (exact label or aria-label)                                                                     | Element                                                                             | What it does                                                                                                                                | Leads to                        |
  | ------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------- |
  | "ocultar escritorio" / "mostrar escritorio"                                                             | button `[data-desk-toggle]` with `aria-expanded`                                    | hides or shows the desk scene and its shortcuts; remembered in `localStorage` key `orpheus-escritorio-oculto`                               | same screen                     |
  | "{nombre}. Acércate para verlo" (7 objects)                                                             | SVG group `role="button"`, `tabindex="0"`; click, Enter or Space                    | zooms the scene and opens that object's window                                                                                              | `produccion.espacio.<objeto>`   |
  | "{nombre}" (aria-label of 7 dock buttons; visible text is the number, with the name as a hover tooltip) | buttons `.dk-app` in `nav` "Ventanas del escritorio"; dock hidden at 700 px or less | opens that object's window                                                                                                                  | `produccion.espacio.<objeto>`   |
  | "{n}{nombre}" (7 shortcut pills, e.g. "2Guiones")                                                       | buttons in group "Ir directo a"                                                     | opens that object's window                                                                                                                  | `produccion.espacio.<objeto>`   |
  | "{línea} {empresa}" on a task card (e.g. "2 Café Norte")                                                | button `.tcard-cli[data-carpeta]`                                                   | opens that client's folder on its first tab; the content calendar is set to the month of the client's next post                             | `produccion.carpeta.ficha`      |
  | "Estado de {título de la tarea}" (aria-label)                                                           | `select`: "Por hacer", "En proceso", "En revisión", "Atascado", "Listo"             | sets the task status; "Listo" on a client-visible task adds "Orpheus terminó {título}" to the client's activity; toast "{título}: {estado}" | same screen                     |
  | "abrir" (one per row of "Mis documentos")                                                               | button `[data-abrir-doc]`                                                           | opens that client's folder on the documents tab                                                                                             | `produccion.carpeta.documentos` |

- **States and rules:** empty column: "Nada aquí." Empty "Mis documentos": "No tienes documentos
  pendientes." The panel under the desk (`panelEspacio`) is the same one the founder and
  co-founder get; only the KPIs and the desk are specific to production.
- **Source:** `kpisProd` `portal.html:3288-3300`; `panelEspacio` `portal.html:2895-2918`;
  `accEspacio` `portal.html:3036-3045`; `deskEquipo` `portal.html:1634-1677`; `deskProd`
  `portal.html:3519-3545`.

### `produccion.espacio.<objeto>` · Desk window (laptop, corcho, cuaderno, telefono, taza, carpeta, camara)

- **Role(s):** produccion.
- **Reached from:** `produccion.espacio` via the object itself, its dock button or its shortcut
  pill.
- **Identifying content:** a floating window (`role="dialog"`, not modal) whose tab shows the
  object's number and name, a decorative address bar that types "orpheus.studio/portal/{url}",
  and a button "← escritorio".
- **Sections:** one window per object.

  | Object id  | Number and name            | Decorative address   | Window content                                                                                                                       | Action button                  | Leads to              |
  | ---------- | -------------------------- | -------------------- | ------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------ | --------------------- |
  | `laptop`   | 2 · "Edición en curso"     | `admin/material`     | "En la isla de edición", `h3` "{n} piezas en edición", up to 5 files not yet sent for approval ("{archivo}" / "{empresa} · {pieza}") | "abrir material de clientes →" | `produccion.material` |
  | `corcho`   | 6 · "Aprobaciones"         | `admin/aprobaciones` | "Esperando al cliente", `h3` "{n} aprobaciones", one note per pending approval                                                       | "ver aprobaciones →"           | `equipo.aprobaciones` |
  | `cuaderno` | 2 · "Guiones"              | `admin/guiones`      | "Qué grabar y cómo", `h3` "{n} listos para grabar", up to 6 scripts in "Aprobado" or "Por aprobar"                                   | "ver guiones →"                | `produccion.guiones`  |
  | `telefono` | 5 · "Subir archivos"       | `admin/subir`        | "Fotos, video y documentos", `h3` "Subir archivos", an upload form and "Lo último que subiste" (last 4 files uploaded by this user)  | none                           | stays in the window   |
  | `taza`     | 3 · "Mi semana"            | `admin/rodajes`      | "Próximos 7 días", `h3` "Mi semana", rows "{tipo} · {título}" / "{empresa} · {lugar}" / "{fecha} · {hora}"                           | "ver calendario →"             | `produccion.rodajes`  |
  | `carpeta`  | 4 · "Material de clientes" | `admin/material`     | "Fotos y video por cliente", `h3` "{n} carpetas", one button per client                                                              | "abrir material de clientes →" | `produccion.material` |
  | `camara`   | 5 · "Grabación y entrega"  | `admin/rodajes`      | "Lo que viene", `h3` "Calendario de grabación", up to 6 upcoming items with date and type chip                                       | "abrir calendario →"           | `produccion.rodajes`  |

- **Controls:**

  | Control (exact label or aria-label)                                                          | Element                                                                                                                                                                                               | What it does                                                                                                                                                                     | Leads to              |
  | -------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------- |
  | "← escritorio"                                                                               | button `[data-desk-cerrar]`                                                                                                                                                                           | closes the window and zooms out                                                                                                                                                  | `produccion.espacio`  |
  | "Volver al escritorio" (aria-label; text "×")                                                | dock button                                                                                                                                                                                           | closes the window                                                                                                                                                                | `produccion.espacio`  |
  | Escape                                                                                       | key, while a window is open                                                                                                                                                                           | closes the window                                                                                                                                                                | `produccion.espacio`  |
  | the action button of the table above                                                         | button `[data-desk-ir="tab:…"]`                                                                                                                                                                       | closes the window and changes tab                                                                                                                                                | see table             |
  | "{línea} {empresa}" in the `carpeta` window                                                  | button `[data-desk-ir="material:{id}"]`                                                                                                                                                               | opens the upload portal with that client selected                                                                                                                                | `produccion.material` |
  | "Cliente" in the `telefono` window                                                           | `select#dk-sub-cli`, one option per client                                                                                                                                                            | client that receives the upload                                                                                                                                                  | —                     |
  | "¿Dónde va?" in the `telefono` window                                                        | `select#dk-sub-dest`; group "Internos · solo equipo": "Material en bruto", "Editados en proceso" (default), "Documentos internos"; group "Externos · los ve el cliente": "Entregable para el cliente" | destination of the upload                                                                                                                                                        | —                     |
  | "Arrastra fotos, videos o documentos" / "o haz clic para elegirlos" in the `telefono` window | drop zone `label#dk-drop` over `input#dk-sube type=file multiple` (accepts images, video, .pdf, .html, .json, .docx, .xlsx)                                                                           | uploads the files to the chosen client and destination; toast "1 archivo en {destino} · {empresa}" or "{n} archivos en {destino} · {empresa}"; refreshes "Lo último que subiste" | stays in the window   |

- **States and rules:** empty states: "Nada en edición." (laptop), "Ningún cliente tiene
  aprobaciones pendientes." (corcho), "No hay guiones pendientes." (cuaderno), "Todavía no subes
  nada." (telefono), "Nada con fecha esta semana." (taza), "Nada agendado." (camara). Destination
  names used in the toast: "Material en bruto", "Editados en proceso", "Documentos internos",
  "Publicados para el cliente". An upload to "Entregable para el cliente" becomes a client
  deliverable in state "en revisión" and does not appear in "Lo último que subiste".
- **Source:** `deskProd` `portal.html:3519-3545`; `ventanillaSubir` `portal.html:1605-1632`;
  `deskEquipo` (`corcho`) `portal.html:1653-1655`; `irDesk` `portal.html:1804-1811`.

### `produccion.carpeta` · Carpeta del cliente (client folder frame)

- **Role(s):** direccion, desarrollo, produccion. Sales is sent back to its home
  (`portal.html:3133`).
- **Reached from:** `produccion.espacio` or `equipo.espacio` via a task card's client button
  "{línea} {empresa}" (opens `ficha`) or via "abrir" in "Mis documentos" (opens `documentos`);
  `equipo.documentos` via "abrir documentos" (opens `documentos`); for direccion and desarrollo
  only, the team desk windows "Mis clientes" via "{línea} {empresa}" (opens `ficha`) and
  "Calendario de contenido" via "abrir calendario de {empresa} →" (opens `calendario`). There is
  no rail entry.
- **Identifying content:** label "Carpeta del cliente"; `h2` with the client's company name; under
  it the user's role on that client (e.g. "Sesiones de foto, reels y edición") or "No estás
  asignada a este cliente"; five tabs. The page has no `h1`.
- **Sections:** header, tab strip (`role="tablist"`, aria-label "Secciones de la carpeta"), then
  the body of the selected tab.
- **Controls:**

  | Control (exact label or aria-label) | Element                                       | What it does                                             | Leads to                                                                    |
  | ----------------------------------- | --------------------------------------------- | -------------------------------------------------------- | --------------------------------------------------------------------------- |
  | "← mi espacio"                      | button `[data-volver]`                        | returns to the home tab                                  | `produccion.espacio` (or `equipo.espacio`)                                  |
  | "ver su portal"                     | button `[data-ver]` with an eye icon          | opens the client portal as a preview of that client      | `cliente.shell.preview` (opens on `cliente.inicio`, with "volver al panel") |
  | "Ficha del cliente"                 | tab button `[data-tc=ficha]`, `aria-selected` | shows the tab; clears any selected post or open document | `produccion.carpeta.ficha`                                                  |
  | "Archivos"                          | tab button `[data-tc=archivos]`               | same                                                     | `produccion.carpeta.archivos`                                               |
  | "Calendario de contenido"           | tab button `[data-tc=calendario]`             | same                                                     | `produccion.carpeta.calendario`                                             |
  | "Documentos por llenar"             | tab button `[data-tc=documentos]`             | same                                                     | `produccion.carpeta.documentos`                                             |
  | "Tareas"                            | tab button `[data-tc=tareas]`                 | same                                                     | `produccion.carpeta.tareas`                                                 |

- **States and rules:** the selected client and tab are in-memory variables (`carpetaCliente`,
  `tabCarpeta`). Returning from the portal preview with "volver al panel" comes back to the folder.
- **Source:** `panelCarpeta` `portal.html:2920-2924`, `3009-3011`; `accCarpeta`
  `portal.html:3046-3052`.

### `produccion.carpeta.ficha` · Ficha del cliente

- **Role(s):** direccion, desarrollo, produccion.
- **Reached from:** `produccion.carpeta` via tab "Ficha del cliente"; default tab when the folder
  is opened from a task card or from the desk.
- **Identifying content:** card headings "Datos para trabajar", "Equipo en este cliente", "Notas
  del equipo".
- **Sections:**
  - "Datos para trabajar": read-only list with "Contacto" ("{contacto} · {correo}"), "Proyecto",
    "Plan", "Fase actual", "Horario", "Tono", "Referencias", "Accesos", "Brief" ("Completo" or
    "Pendiente del cliente").
  - "Equipo en este cliente": one row per assigned team member with the short name (plus " (tú)"
    for the current user) and the role on this client.
  - "Notas del equipo": a text area and the note "Solo las ve el equipo. Credenciales nunca aquí:
    se comparten por canal seguro."
- **Controls:**

  | Control (exact label or aria-label) | Element                     | What it does                                                            | Leads to    |
  | ----------------------------------- | --------------------------- | ----------------------------------------------------------------------- | ----------- |
  | "Notas" (screen-reader label)       | `textarea#notas`            | team notes for this client                                              | —           |
  | "guardar notas"                     | submit button of `#f-notas` | stores the notes in the client's `ficha.notas`; toast "Notas guardadas" | same screen |

- **States and rules:** no validation; empty notes are saved as empty. The rest of the card is
  not editable.
- **Source:** `portal.html:2925-2934`, handler `portal.html:3053`.

### `produccion.carpeta.archivos` · Archivos

- **Role(s):** direccion, desarrollo, produccion.
- **Reached from:** `produccion.carpeta` via tab "Archivos".
- **Identifying content:** card heading "Subir archivos"; group labels "Internos" ("Solo los ve
  el equipo de Orpheus") and "Externos" ("Los ve {contacto} en su portal"); folder headings
  "Documentos internos", "Material en bruto", "Editados en proceso", "Publicados para el cliente",
  "Compartidos por el cliente".
- **Sections:** each folder shows "{descripción} · {n}" and a grid of file tiles (thumbnail or a
  type label "VIDEO", "PDF", "FOTO", "DOC", "ARCHIVO"; file name; "{autor} · {fecha}").
  - "Documentos internos" ("documentos del equipo"): team documents that are no longer "por
    llenar", with a status chip, plus files uploaded as internal documents.
  - "Material en bruto" ("fotos y video sin editar").
  - "Editados en proceso" ("aún no los ve el cliente"): edited files not yet sent for approval.
  - "Publicados para el cliente" ("entregables, reportes y piezas enviadas a aprobación"): client
    deliverables not in state "en proceso", with their status chip.
  - "Compartidos por el cliente" ("marca y archivos que subió"): the tile "Client Brief ·
    respuestas" when the brief is answered, brand files and documents the client uploaded.
- **Controls:**

  | Control (exact label or aria-label)                                 | Element                                                                                                                                                                                                       | What it does                                                                                                                                                                                                                                                | Leads to                        |
  | ------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------- |
  | "¿Dónde va?"                                                        | `select#dest-sub`; group "Internos · solo equipo": "Material en bruto", "Editados en proceso" (default), "Documentos internos"; group "Externos · los ve el cliente": "Entregable para {nombre del contacto}" | destination of the upload; changes the help text beside it                                                                                                                                                                                                  | same screen                     |
  | "Arrastra fotos, videos o documentos" / "o haz clic para elegirlos" | drop zone `label#drop-eq` over `input#sube-eq type=file multiple` (accepts images, video, .pdf, .html, .json, .docx, .xlsx)                                                                                   | adds the files to the chosen destination; toast "1 archivo en {destino} · {empresa}" or "{n} archivos en {destino} · {empresa}"                                                                                                                             | same screen                     |
  | "enviar a aprobación" (one per file in "Editados en proceso")       | button `[data-enviar]`                                                                                                                                                                                        | marks the file as sent; adds a pending approval and a deliverable "en revisión" for the client, and the activity "Orpheus te envió {archivo} para aprobar"; toast "Enviado: {nombre} lo ve en Aprobaciones"; the file moves to "Publicados para el cliente" | same screen                     |
  | "abrir" on a team document tile                                     | link, new tab                                                                                                                                                                                                 | opens the document's template                                                                                                                                                                                                                               | `docs.<id>`                     |
  | "abrir" on "Client Brief · respuestas"                              | button `[data-abrir-int="brief"]`                                                                                                                                                                             | switches to the documents tab with the brief answers open                                                                                                                                                                                                   | `produccion.carpeta.documentos` |

- **States and rules:**
  - Help text by destination: "Solo lo ve el equipo. Desde Editados lo mandas a aprobación cuando
    esté listo." (edited, the default), "Solo lo ve el equipo." (raw and internal documents), "Lo
    verá {contacto} en su portal, en Entregables, como en revisión." (client deliverable, in red).
  - Empty states: "Aquí aparecen los documentos en cuanto se guardan como borrador, revisión o
    listos." (Documentos internos), "Carpeta vacía." (Material en bruto), "Nada en proceso. Lo
    enviado está en Externos." (Editados en proceso), "Todavía no hay nada publicado para el
    cliente." (Publicados), "El cliente todavía no ha subido archivos." (Compartidos).
  - An upload to the client destination creates a deliverable "en revisión", version "v1", and the
    activity "Orpheus compartió {archivo}". It does not create an approval.
  - File tiles cannot be opened, downloaded, renamed or deleted.
- **Source:** `portal.html:2935-2963`; `subirArchivos` `portal.html:3014-3026`; handlers
  `portal.html:3054-3076`.

### `produccion.carpeta.calendario` · Calendario de contenido

- **Role(s):** direccion, desarrollo, produccion.
- **Reached from:** `produccion.carpeta` via tab "Calendario de contenido"; for direccion and
  desarrollo, the team desk window "Calendario de contenido" via "abrir calendario de {empresa}
  →".
- **Identifying content:** month heading (the text is lower case, e.g. "noviembre de 2026", and
  capitalised by CSS); legend "Idea", "Guion", "Grabado", "En edición", "Aprobado", "Publicado";
  card heading "Agregar publicación"; button "agregar al calendario".
- **Sections:**
  - Month calendar: weekday row "lun mar mié jue vie sáb dom" and a grid (`role="grid"`,
    aria-label "Calendario de contenido de {empresa}") with today highlighted. Each post is a
    button "{formato} · {título}" coloured by stage. At 760 px wide or less the grid is replaced
    by a list of buttons "{fecha} · {título}" / "{formato} · {canal}" with the stage chip.
  - Post detail (`#post-det`), only while a post is selected: heading with the post title and
    four fields.
  - "Agregar publicación" (form `#f-post`).
- **Controls:**

  | Control (exact label or aria-label)                                        | Element                                                                                                       | What it does                                                                                 | Leads to                 |
  | -------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- | ------------------------ |
  | "Mes anterior" (aria-label; text "←")                                      | button `[data-mes="-1"]`                                                                                      | shows the previous month; closes the post detail                                             | same screen              |
  | "Mes siguiente" (aria-label; text "→")                                     | button `[data-mes="1"]`                                                                                       | shows the next month; closes the post detail                                                 | same screen              |
  | "{formato} · {título}" (grid) or "{fecha} · {título}" (narrow-screen list) | button `[data-post]`                                                                                          | opens the post detail below the calendar                                                     | same screen, detail open |
  | "cerrar"                                                                   | button `[data-cerrar-post]` in the detail                                                                     | closes the detail                                                                            | same screen              |
  | "Etapa"                                                                    | `select#pe-est`: "Idea", "Guion", "Grabado", "En edición", "Aprobado", "Publicado"                            | sets the post's stage; toast "{título}: {etapa}"                                             | same screen              |
  | "Responsable" (detail)                                                     | `select#pe-resp`: "Ana Sofía", "Daniel", "Renzu Media", "Ventas"                                              | reassigns the post; toast "Asignada a {nombre}"                                              | same screen              |
  | "Fecha" (detail)                                                           | `input#pe-fecha type=date`                                                                                    | moves the post; the calendar jumps to that month; no toast                                   | same screen              |
  | "Canal y formato"                                                          | `input#pe-canal`, disabled, value "{canal} · {formato}"                                                       | read-only                                                                                    | —                        |
  | "Título"                                                                   | `input#np-tit`, placeholder "Ej. Reel del nuevo menú"                                                         | title of the new post; required by the script                                                | —                        |
  | "Fecha" (form)                                                             | `input#np-fecha type=date`; default today when the current month is shown, otherwise day 1 of the month shown | date of the new post; today when left empty                                                  | —                        |
  | "Responsable" (form)                                                       | `select#np-resp`: "Ana Sofía", "Daniel", "Renzu Media", "Ventas"; default the current user                    | owner                                                                                        | —                        |
  | "Formato"                                                                  | `select#np-for`: "Reel", "Carrusel", "Post", "Historia", "Video"                                              | format                                                                                       | —                        |
  | "Canal"                                                                    | `select#np-can`: "Instagram", "TikTok", "Facebook", "WhatsApp", "YouTube"                                     | channel                                                                                      | —                        |
  | "agregar al calendario"                                                    | submit button                                                                                                 | adds the post in stage "Idea"; the calendar jumps to its month; toast "Publicación agregada" | same screen              |

- **States and rules:** an empty "Título" only moves the focus to the field, with no message.
  Empty state of the narrow-screen list: "Sin publicaciones este mes." The grid has no empty
  text. A post's title, channel and format cannot be changed after it is created, and a post
  cannot be deleted. The month shown starts at the current month, or at the month of the client's
  next post when the folder is opened from a task card or the desk.
- **Source:** `portal.html:2964-2989`; handlers `portal.html:3077-3092`; `FORMATOS`, `CANALES`,
  `ETAPAS` `portal.html:2805-2810`.

### `produccion.carpeta.documentos` · Documentos por llenar

- **Role(s):** direccion, desarrollo, produccion. Only direccion and desarrollo get "editar
  servicios".
- **Reached from:** `produccion.carpeta` via tab "Documentos por llenar"; `produccion.espacio` or
  `equipo.espacio` via "abrir" in "Mis documentos"; `equipo.documentos` via "abrir documentos";
  `produccion.carpeta.archivos` via "abrir" on "Client Brief · respuestas".
- **Identifying content:** intro "Los documentos se ordenan según los servicios y membresías que
  contrató el cliente. Cada uno tiene a alguien asignado y un estado; las skills de Claude leen
  esta lista para saber qué le toca a cada quien."; label "Contrató"; group heading "Comercial y
  arranque"; card "Client Brief · respuestas".
- **Sections:**
  - "Contrató": the contracted codes with their names, or "Todavía no hay servicios ni membresías
    registrados."; then the scope note that starts "El OIA es obligatorio antes de los servicios
    SRV-04, SRV-05, SRV-07 y SRV-09".
  - "Comercial y arranque": the brief card, one card per commercial document ("Discovery &
    Diagnostic Report", "Service Recommendation & Selection", "Pricing & Project Estimator",
    "Proposal Kit", "Scope of Work", "Client Onboarding Kit") and the card "Opción secundaria al
    Discovery & Diagnostic Report" for "Operational Intelligence Assessment".
  - One group per contracted code ("{código} {nombre}") with its required document cards, the
    line "También usa: …" for documents already shown above, and a list of optional documents
    ("{documento}" / "{nombre} · opcional en {código}: {condición}").
  - "Agregados al proyecto": documents the team added by hand.
  - Collapsible "Agregar otro documento · transversales de gestión y de resultados".
  - Brief answers (`#doc-form`, heading "Client Brief · {empresa}"), only while open: the six
    groups "01 Contacto" to "06 Inversión y tiempos", or "{contacto} todavía no responde el
    brief."
  - Document card: assignee avatar, chip "externo" or "interno", status chip ("por llenar",
    "borrador", "en revisión", "listo"), English title, Spanish name, "Le toca a {nombre}" or "Por
    {nombre} · {fecha}", and for client-facing documents "Al quedar listo, el cliente lo ve en su
    portal" (plus " y lo aprueba" for the proposal).
- **Controls:**

  | Control (exact label or aria-label)                                 | Element                                                                                                                                          | What it does                                                                                                                                                                                                    | Leads to                  |
  | ------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------- |
  | "editar servicios" / "cerrar"                                       | button `[data-editar-contrato]`, direccion and desarrollo only                                                                                   | shows or hides the checkbox list of services and memberships                                                                                                                                                    | same screen               |
  | "{código} {nombre}" (13 checkboxes)                                 | `input[data-contrato]`, direccion and desarrollo only                                                                                            | adds or removes a contracted code and its documents; toast "{código} agregado" or "{código} quitado"                                                                                                            | same screen               |
  | "ver respuestas"                                                    | button `[data-doc="brief"]` on the brief card, when the brief is answered                                                                        | opens the brief answers below                                                                                                                                                                                   | same screen, answers open |
  | "recordar al cliente"                                               | button `[data-recordar]` on the brief card, when the brief is not answered                                                                       | adds "Orpheus te recordó completar tu Client Brief" to the client's activity; toast "Recordatorio enviado a {nombre}"                                                                                           | same screen               |
  | "cerrar"                                                            | button `[data-cerrar-doc]` in the brief answers                                                                                                  | closes them                                                                                                                                                                                                     | same screen               |
  | "Asignado a"                                                        | `select[data-asignar]` on each card; "Ana Sofía", "Daniel", "Ventas" for commercial documents, "Ana Sofía", "Daniel", "Renzu Media" for the rest | reassigns the document; toast "{documento} ahora le toca a {nombre}"                                                                                                                                            | same screen               |
  | "abrir plantilla"                                                   | link on each card, new tab                                                                                                                       | opens the document template                                                                                                                                                                                     | `docs.<id>`               |
  | "mandar a revisión"                                                 | button `[data-doc-estado]`, while the document is "por llenar" or "borrador"                                                                     | sets "en revisión"; toast "{documento} · en revisión"                                                                                                                                                           | same screen               |
  | "marcar listo"                                                      | button `[data-doc-estado]`, while the document is "en revisión"                                                                                  | sets "listo"; toast "{documento} · listo"; a client-facing document is published to the client's deliverables with the activity "Orpheus publicó tu {nombre}", and the proposal also creates a pending approval | same screen               |
  | "quitar"                                                            | button `[data-quitar-doc]`, on documents added by hand that are still "por llenar"                                                               | removes the document; no toast                                                                                                                                                                                  | same screen               |
  | "incluir en este cliente"                                           | button `[data-incluir-doc]` on the secondary-option card                                                                                         | adds the document; toast "Operational Intelligence Assessment agregado"                                                                                                                                         | same screen               |
  | "ver plantilla"                                                     | link on the secondary-option card, new tab                                                                                                       | opens the template                                                                                                                                                                                              | `docs.oia`                |
  | "incluir" (optional rows and "Agregar otro documento" rows)         | button `[data-incluir-doc]`                                                                                                                      | adds the document; toast "{documento} agregado"                                                                                                                                                                 | same screen               |
  | "ver" (same rows)                                                   | link, new tab                                                                                                                                    | opens the template                                                                                                                                                                                              | `docs.<id>`               |
  | "Agregar otro documento · transversales de gestión y de resultados" | `details > summary`                                                                                                                              | expands or collapses the list                                                                                                                                                                                   | same screen               |

- **States and rules:** note under the checkbox list: "Al agregar un servicio aparecen sus
  documentos. Al quitarlo, solo se van los documentos que nadie ha empezado." Empty state of
  "Agregar otro documento": "Ya están todos incluidos." The code also contains an inline form
  ("llenar" / "ver y editar", then "Guardar como:" "borrador", "revisión", "listo") for documents
  without a template; no document reaches it, see Observations.
- **Source:** `portal.html:2990-3004`; `docCardHTML`, `vistaDocsCliente`, `accDocsCliente`
  `portal.html:2288-2343`; `vistaBrief` `portal.html:2890-2894`; handlers
  `portal.html:3093-3114`.

### `produccion.carpeta.tareas` · Tareas

- **Role(s):** direccion, desarrollo, produccion.
- **Reached from:** `produccion.carpeta` via tab "Tareas".
- **Identifying content:** a single list of this client's team tasks: avatar, title, "{responsable}
  · {fecha} · prioridad {alta, media or baja}" and a status chip ("Por hacer", "En proceso", "En
  revisión", "Atascado", "Listo").
- **Sections:** one card with the list; the current user's tasks come first.
- **Controls:** none. The list is read-only.
- **States and rules:** no empty-state text; a client with no team tasks shows an empty card.
- **Source:** `portal.html:3005-3008`.

### `produccion.guiones` · Guiones (scripts)

- **Role(s):** produccion only.
- **Reached from:** rail "Guiones"; `produccion.espacio.cuaderno` via "ver guiones →";
  `produccion.rodajes` via a script title in "Guiones:" (opens the detail).
- **Identifying content:** `h1` "Guiones"; intro "Cada pieza del calendario de contenido tiene su
  guion. Ana Sofía lo aprueba con el cliente antes de grabar; aquí ves qué toca grabar y con qué
  tomas."; card headings "Guiones" and "Nuevo guion"; with nothing selected, "Elige un guion para
  ver sus escenas, tomas y fechas."
- **Sections:**
  - "Guiones": legend "Borrador", "Por aprobar", "Aprobado", "Grabado"; the scripts of every
    production client, ordered "Por aprobar", "Borrador", "Aprobado", "Grabado". Row: "{título}",
    "{empresa} · {formato} · {canal} · {duración}", status chip.
  - "Nuevo guion" (form `#f-guion`).
  - Right column: the detail of the selected script, see `produccion.guiones.detalle`.
- **Controls:**

  | Control (exact label or aria-label) | Element                                                                   | What it does                                                                                           | Leads to                     |
  | ----------------------------------- | ------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ | ---------------------------- |
  | "{título}" (one per script)         | button `[data-guion="{cliente}:{id}"]`                                    | selects the script and shows its detail; below 900 px wide it scrolls to the detail                    | `produccion.guiones.detalle` |
  | "Pieza"                             | `input#ng-tit`, placeholder "Ej. Reel del nuevo menú"                     | title; required by the script                                                                          | —                            |
  | "Cliente"                           | `select#ng-cli`, one option per production client                         | client                                                                                                 | —                            |
  | "Duración"                          | `input#ng-dur`, placeholder "30 s", optional                              | length                                                                                                 | —                            |
  | "Formato"                           | `select#ng-for`: "Reel", "Carrusel", "Post", "Historia", "Video"          | format                                                                                                 | —                            |
  | "Canal"                             | `select#ng-can`: "Instagram", "TikTok", "Facebook", "WhatsApp", "YouTube" | channel                                                                                                | —                            |
  | "crear guion"                       | submit button                                                             | creates the script in "Borrador" with one empty scene, selects it; toast "Guion creado para {empresa}" | `produccion.guiones.detalle` |

- **States and rules:** empty list: "Todavía no hay guiones." An empty "Pieza" only moves the
  focus to the field, with no message.
- **Source:** `panelGuiones` `portal.html:3303-3320`, `3339`; `accGuiones`
  `portal.html:3342-3350`; `GUION_ESTADOS` `portal.html:3212`.

### `produccion.guiones.detalle` · Script detail and editor

- **Role(s):** produccion.
- **Reached from:** `produccion.guiones` via a script row or "crear guion"; `produccion.rodajes`
  via a script title in "Guiones:".
- **Identifying content:** card `#guion-det` with the label "{empresa} · {formato} · {canal}",
  the script title as `h2` and its status chip; field label "Gancho (primeros 3 segundos)";
  "Escenas y tomas".
- **Sections:**
  - Dates line: "Publicación: {fecha}" with the stage chip of the linked calendar post, when the
    script is linked to one; "Grabación: {fecha} · {hora} · {lugar}" when a shoot or photo session
    covers the script, otherwise "Sin grabación agendada."
  - Editor form (`#f-guion-ed`): hook, the scenes table (`role="table"`, aria-label "Escenas",
    columns "#", "Toma", "Qué pasa en cámara", "Texto o voz en off"), closing line, length, notes.
- **Controls:**

  | Control (exact label or aria-label)        | Element                                                                                 | What it does                                                                                                                                                                                                               | Leads to                   |
  | ------------------------------------------ | --------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------- |
  | "Gancho (primeros 3 segundos)"             | `input#ge-gancho`                                                                       | hook                                                                                                                                                                                                                       | —                          |
  | "Toma de la escena {n}" (aria-label)       | `input`, one per scene                                                                  | shot                                                                                                                                                                                                                       | —                          |
  | "Acción de la escena {n}" (aria-label)     | `textarea`, one per scene                                                               | what happens on camera                                                                                                                                                                                                     | —                          |
  | "Texto de la escena {n}" (aria-label)      | `textarea`, one per scene                                                               | text or voice-over                                                                                                                                                                                                         | —                          |
  | "Quitar escena {n}" (aria-label; text "×") | button `[data-quitar-esc]`                                                              | saves the form and removes that scene; no toast                                                                                                                                                                            | same screen                |
  | "+ agregar escena"                         | button `[data-agregar-esc]`                                                             | saves the form and adds an empty scene; no toast                                                                                                                                                                           | same screen                |
  | "Cierre / llamado a la acción"             | `input#ge-cta`                                                                          | call to action                                                                                                                                                                                                             | —                          |
  | "Duración"                                 | `input#ge-dur`                                                                          | length                                                                                                                                                                                                                     | —                          |
  | "Notas para el set"                        | `textarea#ge-notas`                                                                     | notes                                                                                                                                                                                                                      | —                          |
  | "guardar"                                  | submit button                                                                           | saves every field; toast "Guion guardado"                                                                                                                                                                                  | same screen                |
  | "mandar a aprobación"                      | button `[data-g-estado="Por aprobar"]`, only in "Borrador"                              | saves; sets "Por aprobar"; creates an internal high-priority task for the founder, "Aprobar guion: {título}" ("Revisarlo y pasarlo al cliente"), due in 2 days; toast "{título}: por aprobar · Ana Sofía recibió la tarea" | same screen                |
  | "marcar como grabado"                      | button `[data-g-estado="Grabado"]`, only in "Aprobado"                                  | saves; sets "Grabado"; a linked calendar post in "Idea" or "Guion" moves to "Grabado"; toast "{título}: grabado"                                                                                                           | same screen                |
  | "agendar grabación"                        | button `[data-g-agendar]`, only when no shoot covers the script and it is not "Grabado" | saves; opens the shoot calendar on the current month with the form prefilled (client, title, this script checked) and scrolled into view                                                                                   | `produccion.rodajes`       |
  | "ver lista de tomas"                       | button `[data-g-imprimir]`                                                              | saves; opens a new window with the printable shot list                                                                                                                                                                     | `produccion.guiones.tomas` |

- **States and rules:** in "Por aprobar" the buttons row shows the text "Esperando el visto bueno
  de Ana Sofía y el cliente." instead of a status button. No control in the mock moves a script
  from "Por aprobar" to "Aprobado" (see Observations). No validation on any field.
- **Source:** `panelGuiones` `portal.html:3321-3338`; `accGuiones` `portal.html:3351-3377`.

### `produccion.guiones.tomas` · Lista de tomas (printable shot list, new window)

- **Role(s):** produccion.
- **Reached from:** `produccion.guiones.detalle` via "ver lista de tomas".
- **Identifying content:** window title "{título} · lista de tomas"; `h1` with the script title;
  "{empresa} · {formato} · {canal} · {duración}"; "Gancho:"; a table with columns "#", "Toma",
  "Qué pasa en cámara", "Texto o voz en off", "✓"; "Cierre:"; "Notas para el set:".
- **Sections:** a single static page written into a blank window. Empty values print as "—".
- **Controls:** none.
- **States and rules:** when the browser blocks the new window, the portal shows the toast
  "Permite ventanas emergentes para ver la lista de tomas".
- **Source:** `portal.html:3369-3377`.

### `produccion.rodajes` · Grabación y entrega (shoot and delivery calendar)

- **Role(s):** produccion only.
- **Reached from:** rail "Grabación y entrega"; `produccion.espacio.camara` via "abrir calendario
  →"; `produccion.espacio.taza` via "ver calendario →"; `produccion.guiones.detalle` via "agendar
  grabación".
- **Identifying content:** `h1` "Grabación y entrega"; month heading such as "Diciembre de 2026";
  card headings "Lo que viene" and "Agendar grabación o entrega"; button "agendar en el calendario
  de Orpheus".
- **Sections:**
  - Month calendar: legend "Grabación", "Sesión de foto", "Entrega", "↗ publicación"; weekday row
    "lun mar mié jue vie sáb dom"; grid (`role="grid"`, aria-label "Calendario de grabación y
    entrega") with today highlighted. Each item is a link "{hora} {empresa}" (`title` "{tipo} ·
    {empresa} · {título} · {hora}"), struck through when done. Posts of the content calendar
    assigned to production appear as plain text "↗ {título}".
  - "Lo que viene" ("grabaciones, sesiones y entregas"): up to 8 items not done and dated today or
    later. Row: type chip, title, "{línea} {empresa} · {fecha} · {hora} · {lugar}", "Guiones:"
    with one button per covered script, the notes.
  - "Agendar grabación o entrega" (form `#f-rodaje`), with the help text "Se crea el evento en el
    calendario de Orpheus Studio y les llega la invitación al cliente. Si no hay conexión, se abre
    Google Calendar con el evento listo para guardar."
- **Controls:**

  | Control (exact label or aria-label)                                     | Element                                                                                                                                  | What it does                                                                                                                                                                                                                                                                                                                                                           | Leads to                     |
  | ----------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------- |
  | "Mes anterior" (aria-label; text "←")                                   | button `[data-p-mes="-1"]`                                                                                                               | shows the previous month                                                                                                                                                                                                                                                                                                                                               | same screen                  |
  | "Mes siguiente" (aria-label; text "→")                                  | button `[data-p-mes="1"]`                                                                                                                | shows the next month                                                                                                                                                                                                                                                                                                                                                   | same screen                  |
  | "{hora} {empresa}" (calendar cell)                                      | link, new tab                                                                                                                            | opens the event in the Orpheus calendar when it was created there, otherwise the Google Calendar event template                                                                                                                                                                                                                                                        | external: calendar event     |
  | "{título del guion}" after "Guiones:"                                   | button `[data-ir-guion]`                                                                                                                 | opens the scripts tab with that script selected                                                                                                                                                                                                                                                                                                                        | `produccion.guiones.detalle` |
  | "enviar al calendario de Orpheus"                                       | button `[data-r-cal]`, while the item has no calendar event and is not done                                                              | reads "enviando…" and is disabled while it posts the item to the Make webhook; on success toast "{título} en el calendario de Orpheus · invitación enviada"; on failure opens the Google Calendar template in a new tab and shows "No se pudo conectar; se abrió Google Calendar para guardarlo a mano"                                                                | same screen                  |
  | "✓ en calendario de Orpheus"                                            | link, new tab, shown instead of the previous button once the event exists                                                                | opens the event URL returned by Make                                                                                                                                                                                                                                                                                                                                   | external: calendar event     |
  | "marcar hecho" (shoot or photo session) / "marcar entregado" (delivery) | button `[data-r-hecho]`                                                                                                                  | marks the item done; for a shoot or session, covered scripts in "Aprobado" move to "Grabado"; for a delivery, adds "Producción entregó {título}" to the client's activity; toast "{título} hecho" or "{título} entregado"; the item leaves the list                                                                                                                    | same screen                  |
  | "subir entrega"                                                         | button `[data-r-subir]`, only on deliveries not done                                                                                     | opens the upload portal for that client with the destination "Entrega para el cliente" selected                                                                                                                                                                                                                                                                        | `produccion.material`        |
  | "Cliente"                                                               | `select#nr-cli`, one option per production client                                                                                        | client; changing it reloads the script checkboxes and keeps only title, date and time                                                                                                                                                                                                                                                                                  | same screen                  |
  | "Tipo"                                                                  | `select#nr-tipo`: "Grabación", "Sesión de foto", "Entrega"                                                                               | type                                                                                                                                                                                                                                                                                                                                                                   | —                            |
  | "Qué se graba o se entrega"                                             | `input#nr-tit`, placeholder "Ej. Reels de diciembre"                                                                                     | title; required by the script                                                                                                                                                                                                                                                                                                                                          | —                            |
  | "Fecha"                                                                 | `input#nr-f type=date`, required, default today                                                                                          | date                                                                                                                                                                                                                                                                                                                                                                   | —                            |
  | "Hora"                                                                  | `input#nr-h type=time`, required, default "10:00", 15-minute steps                                                                       | time                                                                                                                                                                                                                                                                                                                                                                   | —                            |
  | "Lugar"                                                                 | `input#nr-l`, placeholder "Locación, estudio o remoto", optional                                                                         | place                                                                                                                                                                                                                                                                                                                                                                  | —                            |
  | "Guiones que cubre"                                                     | fieldset with one checkbox `name="nr-g"` per script of the chosen client that is not "Grabado", labelled "{título}" plus its status chip | scripts covered                                                                                                                                                                                                                                                                                                                                                        | —                            |
  | "Notas para el equipo"                                                  | `textarea#nr-n`, placeholder "Equipo, permisos, vestuario, lo que el cliente debe preparar", optional                                    | notes                                                                                                                                                                                                                                                                                                                                                                  | —                            |
  | "agendar en el calendario de Orpheus"                                   | submit button `#nr-btn`                                                                                                                  | saves the item, jumps to its month, reads "agendando…" while it posts to the Make webhook; on success toast "{tipo} en el calendario de Orpheus · invitación enviada a {nombre del contacto}"; on failure opens the Google Calendar template in a new tab and shows "No se pudo conectar con el calendario de Orpheus; se abrió Google Calendar para guardarlo a mano" | same screen                  |

- **States and rules:**
  - Month shown on first visit: the month of the next item not done, otherwise the current month.
  - Empty "Lo que viene": "No hay nada agendado." Fieldset with no scripts: "Este cliente no tiene
    guiones pendientes."
  - An empty title only moves the focus to the field, with no message. Date and time use the
    browser's `required` check. The date has no minimum, so a past date is accepted.
  - **Make webhook.** Event name `rodaje_agendado`, sent as a form-encoded POST to
    `PROD_CAL.WEBHOOK_URL` (the same address as the portal's central webhook). It fires on submit
    of the form, after the item is saved locally, and on "enviar al calendario de Orpheus" for an
    item that has no event yet. Fields: `evento`, `tipo`, `empresa`, `titulo`, `inicio` and `fin`
    (local time with offset `-06:00`), `lugar`, `cliente_email`, `cliente_nombre`, `renzu_email`
    (empty), `guiones` (titles, or "—"), `notas`, `agendo`. The mock expects JSON with `ok`,
    `evento_id` and `evento_url`, and stores them on the item as `cal`. Any other outcome counts
    as a failure (`agendarEnCalendario`, `portal.html:3226-3235`).
  - Durations used for the event end: 120 minutes for "Grabación" and "Sesión de foto", 30 for
    "Entrega".
  - Fallback link (`gcalRodaje`): Google Calendar template titled "{tipo} · {empresa} · {título}"
    with details, place, time zone `America/Mexico_City` and the client's email as guest.
  - At 760 px wide or less the calendar grid is hidden and this panel has no list in its place;
    only "Lo que viene" remains.
- **Source:** `panelRodajes` `portal.html:3381-3416`; `accRodajes` `portal.html:3417-3448`;
  `PROD_CAL`, `DUR_RODAJE`, `agendarEnCalendario` `portal.html:3219-3235`; `gcalRodaje`
  `portal.html:3276-3284`; `TIPOS_RODAJE` `portal.html:3213`.

### `produccion.material` · Material de clientes (upload portal)

- **Role(s):** produccion only.
- **Reached from:** rail "Material de clientes"; `produccion.espacio.laptop` and
  `produccion.espacio.carpeta` via "abrir material de clientes →"; `produccion.espacio.carpeta`
  via a client button "{línea} {empresa}"; `produccion.rodajes` via "subir entrega".
- **Identifying content:** `h1` "Material de clientes"; label "Portal de subida"; `h2` "Subir
  fotos y video de {empresa}"; folder headings "Material del cliente", "Material en bruto",
  "Editados en proceso", "Entregados al cliente".
- **Sections:**
  - Client selector: one tab per production client.
  - "Portal de subida": two selects, a help line, the drop zone and the note "En el prototipo los
    archivos se quedan en este navegador; en el portal real se guardan en la carpeta del cliente."
  - "Internos" ("Solo los ve el equipo de Orpheus"): "Material del cliente" ("lo que mandó
    {nombre} · {n}"), "Material en bruto" ("fotos y video sin editar · {n}"), "Editados en
    proceso" ("aún no los ve el cliente · {n}").
  - "Externos" ("Los ve {contacto} en su portal"): "Entregados al cliente" ("fotos y video en su
    portal · {n}"), listing the client's photo and video deliverables with their status chip.
  - File tile: thumbnail or type label ("VIDEO", "FOTO", "PDF", "ARCHIVO"), file name, "{autor} ·
    {fecha}" plus " · {pieza}" when tagged.
- **Controls:**

  | Control (exact label or aria-label)                                                    | Element                                                                                                                   | What it does                                                                                                                                                                                                                                                                                         | Leads to                                                                    |
  | -------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
  | "{línea} {empresa}" (one per client)                                                   | tab button `[data-pm-cli]` in tablist aria-label "Cliente", `aria-selected`                                               | switches the client shown                                                                                                                                                                                                                                                                            | same screen                                                                 |
  | "ver su portal"                                                                        | button `[data-ver]` with an eye icon                                                                                      | opens the client portal as a preview of that client                                                                                                                                                                                                                                                  | `cliente.shell.preview` (opens on `cliente.inicio`, with "volver al panel") |
  | "¿Qué es?"                                                                             | `select#pm-dest`: "Material del cliente", "Material en bruto" (default), "Editados en proceso", "Entrega para el cliente" | destination; changes the help line                                                                                                                                                                                                                                                                   | same screen                                                                 |
  | "¿Para qué pieza?"                                                                     | `select#pm-pieza`: "Sin pieza específica" plus the title of every script of the client that is not "Borrador"             | tags the uploaded files with that piece                                                                                                                                                                                                                                                              | —                                                                           |
  | "Arrastra fotos o videos" / "o haz clic para elegirlos · puedes subir varios a la vez" | drop zone `label#pm-drop` over `input#pm-sube type=file multiple` (accepts images, video, .pdf, .zip)                     | uploads to the destination chosen in "¿Qué es?"; toast "1 archivo en {destino} · {empresa}" or "{n} archivos en {destino} · {empresa}"                                                                                                                                                               | same screen                                                                 |
  | each folder card (4)                                                                   | drop target `section[data-pm-drop]`                                                                                       | files dropped on a folder go to that folder, whatever "¿Qué es?" says                                                                                                                                                                                                                                | same screen                                                                 |
  | "mandar a aprobación" (one per file in "Editados en proceso")                          | button `[data-pm-enviar]`                                                                                                 | marks the file as sent; adds a deliverable "en revisión", a pending approval ("Revisa la pieza y apruébala o pide cambios") and the activity "Producción mandó {archivo} a aprobación" for the client; toast "{archivo} enviado a aprobación de {nombre}"; the file moves to "Entregados al cliente" | same screen                                                                 |

- **States and rules:**
  - Help line by destination: "Fotos y videos que te mandó el cliente (producto, local, equipo).
    Solo lo ve el equipo." / "Lo que grabaste o fotografiaste, sin editar. Solo lo ve el equipo."
    (default) / "Versiones en edición. Cuando una esté lista, la mandas a aprobación y el cliente
    la ve." / "Lo ve el cliente en su portal, en Entregables, para aprobarlo."
  - Destination names in the toast: "Material del cliente", "Material en bruto", "Editados en
    proceso", "Publicados para el cliente".
  - Empty states: "El cliente todavía no manda material. Arrastra aquí lo que te comparta por
    WhatsApp o correo." / "Carpeta vacía. Arrastra archivos aquí." / "Nada en edición. Lo que
    mandas a aprobación pasa a Entregados." / "Todavía no entregas fotos ni video a este cliente."
  - An upload to "Entrega para el cliente" creates a deliverable "en revisión", version "v1", and
    the activity "Orpheus compartió {archivo}", with no approval and no piece tag.
  - Files are not stored: the mock keeps the file name and, for images, a small thumbnail. Tiles
    cannot be opened, downloaded, moved or deleted.
- **Source:** `panelMaterial` `portal.html:3454-3480`; `accMaterial` `portal.html:3481-3516`;
  `PM_DEST`, `PM_AYUDA` `portal.html:3451-3453`; `subirArchivos` `portal.html:3014-3026`.

## 3. Navigation edges

```
acceso.login -> produccion.espacio | via: "entrar" with produccion@orpheus.studio | role: produccion | when: always
produccion.* -> produccion.espacio | via: rail "Mi estudio" | role: produccion | when: always
produccion.* -> produccion.rodajes | via: rail "Grabación y entrega" | role: produccion | when: always
produccion.* -> produccion.guiones | via: rail "Guiones" | role: produccion | when: always
produccion.* -> produccion.material | via: rail "Material de clientes" | role: produccion | when: always
produccion.* -> equipo.tablero | via: rail "Tablero de tareas" | role: produccion | when: always
produccion.* -> equipo.aprobaciones | via: rail "Aprobaciones" | role: produccion | when: always
produccion.* -> equipo.documentos | via: rail "Documentos" | role: produccion | when: always
produccion.* -> acceso.login | via: "Cerrar sesión" | role: produccion | when: always
produccion.espacio -> produccion.espacio.<objeto> | via: desk object "{nombre}. Acércate para verlo", dock button "{nombre}" or shortcut "{n}{nombre}" | role: produccion | when: desk not hidden
produccion.espacio.<objeto> -> produccion.espacio | via: "← escritorio", "Volver al escritorio" or Escape | role: produccion | when: always
produccion.espacio.laptop -> produccion.material | via: "abrir material de clientes →" | role: produccion | when: always
produccion.espacio.corcho -> equipo.aprobaciones | via: "ver aprobaciones →" | role: produccion | when: always
produccion.espacio.cuaderno -> produccion.guiones | via: "ver guiones →" | role: produccion | when: always
produccion.espacio.taza -> produccion.rodajes | via: "ver calendario →" | role: produccion | when: always
produccion.espacio.carpeta -> produccion.material | via: "{línea} {empresa}" or "abrir material de clientes →" | role: produccion | when: always
produccion.espacio.camara -> produccion.rodajes | via: "abrir calendario →" | role: produccion | when: always
produccion.espacio -> produccion.carpeta.ficha | via: task card button "{línea} {empresa}" | role: produccion | when: the user has an open task
produccion.espacio -> produccion.carpeta.documentos | via: "abrir" in "Mis documentos" | role: produccion | when: the user has an unfinished document
equipo.espacio -> produccion.carpeta.ficha | via: task card button "{línea} {empresa}", or desk window "Mis clientes" button "{línea} {empresa}" | role: direccion, desarrollo | when: an open task or an assigned client exists
equipo.espacio -> produccion.carpeta.calendario | via: desk window "Calendario de contenido" button "abrir calendario de {empresa} →" | role: direccion, desarrollo | when: an upcoming unpublished post exists
equipo.espacio -> produccion.carpeta.documentos | via: "abrir" in "Mis documentos" | role: direccion, desarrollo | when: the user has an unfinished document
equipo.documentos -> produccion.carpeta.documentos | via: "abrir documentos" | role: direccion, desarrollo, produccion | when: always
produccion.carpeta.* -> produccion.carpeta.ficha | via: tab "Ficha del cliente" | role: direccion, desarrollo, produccion | when: always
produccion.carpeta.* -> produccion.carpeta.archivos | via: tab "Archivos" | role: direccion, desarrollo, produccion | when: always
produccion.carpeta.* -> produccion.carpeta.calendario | via: tab "Calendario de contenido" | role: direccion, desarrollo, produccion | when: always
produccion.carpeta.* -> produccion.carpeta.documentos | via: tab "Documentos por llenar" | role: direccion, desarrollo, produccion | when: always
produccion.carpeta.* -> produccion.carpeta.tareas | via: tab "Tareas" | role: direccion, desarrollo, produccion | when: always
produccion.carpeta.* -> produccion.espacio | via: "← mi espacio" | role: produccion | when: always
produccion.carpeta.* -> equipo.espacio | via: "← mi espacio" | role: direccion, desarrollo | when: always
produccion.carpeta.* -> cliente.shell.preview | via: "ver su portal" | role: direccion, desarrollo, produccion | when: always
produccion.carpeta.archivos -> produccion.carpeta.documentos | via: "abrir" on "Client Brief · respuestas" | role: direccion, desarrollo, produccion | when: the client answered the brief
produccion.carpeta.archivos -> docs.<id> | via: "abrir" on a team document tile | role: direccion, desarrollo, produccion | when: a document is past "por llenar"
produccion.carpeta.documentos -> docs.<id> | via: "abrir plantilla", "ver" or "ver plantilla" | role: direccion, desarrollo, produccion | when: always
produccion.guiones -> produccion.guiones.detalle | via: script row "{título}" or "crear guion" | role: produccion | when: always
produccion.guiones.detalle -> produccion.rodajes | via: "agendar grabación" | role: produccion | when: no shoot covers the script and it is not "Grabado"
produccion.guiones.detalle -> produccion.guiones.tomas | via: "ver lista de tomas" | role: produccion | when: pop-ups allowed
produccion.rodajes -> produccion.guiones.detalle | via: script title after "Guiones:" | role: produccion | when: the item covers a script
produccion.rodajes -> produccion.material | via: "subir entrega" | role: produccion | when: a delivery is not done
produccion.rodajes -> external:calendar-event | via: calendar entry "{hora} {empresa}" or "✓ en calendario de Orpheus" | role: produccion | when: always
produccion.rodajes -> external:google-calendar | via: "agendar en el calendario de Orpheus" or "enviar al calendario de Orpheus" | role: produccion | when: the Make webhook fails
produccion.material -> cliente.shell.preview | via: "ver su portal" | role: produccion | when: always
cliente.shell.preview -> produccion.carpeta.* or produccion.material | via: "volver al panel" | role: direccion, desarrollo, produccion | when: the preview was opened from there
```

## 4. Data touched

All under `S.clientes[id]`, saved in the `localStorage` key `orpheus-portal-demo-v12`.

- `produccion.guiones[]`: `id`, `post` (id of a content-calendar post, seed only), `titulo`,
  `formato`, `canal`, `estado` ("Borrador", "Por aprobar", "Aprobado", "Grabado"), `duracion`,
  `gancho`, `cta`, `notas`, `escenas[]` (`toma`, `accion`, `voz`). Written by `produccion.guiones`
  and its detail; `estado` also by "marcar hecho" in `produccion.rodajes`.
- `produccion.rodajes[]`: `id`, `tipo` ("Grabación", "Sesión de foto", "Entrega"), `fecha`,
  `hora`, `lugar`, `titulo`, `guiones[]` (script ids), `notas`, `hecho`, `cal` (`id`, `url`,
  `fecha`, set after a successful Make call). Written by `produccion.rodajes`.
- `carpetas`: `marca[]`, `crudos[]`, `editados[]`, `docs[]`, `cliente[]`; each file has `nombre`,
  `autor`, `fecha`, `thumb`, `color`, `enviado`, `pieza`. Written by the three upload surfaces and
  by the two "a aprobación" buttons (`enviado`).
- `calendario[]` (content calendar): `id`, `fecha`, `titulo`, `formato`, `canal`, `estado`
  ("Idea", "Guion", "Grabado", "En edición", "Aprobado", "Publicado"), `resp`. Written by
  `produccion.carpeta.calendario`; `estado` also by "marcar como grabado".
- `ficha`: `horario`, `tono`, `referencias`, `accesos` (read), `notas` (written by "guardar
  notas"). `equipoRol` (role text per team member, read).
- `docsInternos[]`: `id`, `nombre`, `asignado`, `asignables[]`, `estado` ("pendiente",
  "borrador", "revision", "listo"), `autor`, `fecha`, `entrega`, `formato`, `externo`,
  `aprobacion`, `tipo`, `grupo`. `contratado[]`, `docsExtra[]`. Written by
  `produccion.carpeta.documentos`.
- `brief` (`estado`, `origen`, `fecha`, `respuestas`): read.
- `tareas[]`: `estado` and `hecho` written by the status select in `produccion.espacio`; a new
  internal task is pushed by "mandar a aprobación".
- `entregables[]`, `aprobaciones[]`, `actividad[]`: appended by uploads to the client
  destination, by the "a aprobación" buttons, by "marcar entregado", by "marcar listo" on a
  client-facing document and by "recordar al cliente".
- Read only: `empresa`, `contacto`, `correo`, `linea`, `proyecto`, `plan`, `fases`, `documentos`,
  `formularios`.
- Constants: `FORMATOS`, `CANALES`, `ETAPAS`, `GUION_ESTADOS`, `TIPOS_RODAJE`, `DUR_RODAJE`,
  `PROD_CAL` (`WEBHOOK_URL`, `RENZU_CORREO`, `ZONA`), `PM_DEST`, `PM_AYUDA`, `DEST_SUB`,
  `EQUIPO`, `DOCCAT`, `MATRIZ`.
- In-memory UI state, lost on reload: `tabAdmin`, `carpetaCliente`, `tabCarpeta`, `calMes`,
  `postSel`, `docAbierto`, `guionSel`, `prodMes`, `prodCliente`, `VF.editContrato`.
- `localStorage` key `orpheus-escritorio-oculto`: "1" when the desk is hidden.
- Network: POST to the Make webhook, event `rodaje_agendado` (see `produccion.rodajes`).

## 5. Observations

Marked as pending by the mock itself:

1. **`PROD_CAL.RENZU_CORREO` is empty**, with the comment "POR DEFINIR: correo de Renzu Media para
   invitarlo a cada grabación y entrega" (`portal.html:3221`). Until it is set, Renzu Media is not
   invited and the help text and the success toast leave out " y a Renzu Media" / " y Renzu
   Media".
2. **`PLANTILLAS_DOC` is empty**, with the comment "se llena con las plantillas que Ana Sofía
   comparta" (`portal.html:2831`).

Dead ends and unreachable code:

3. **A script cannot be approved.** "mandar a aprobación" sets "Por aprobar" and gives the founder
   a task, but no control in any role sets "Aprobado": the founder has no "Guiones" panel and
   nothing on that task changes the script. A script created in the mock therefore never reaches
   "marcar como grabado"; only the seeded script that starts in "Aprobado" does.
4. **Inline document form is unreachable.** The buttons "llenar" / "ver y editar" and the form
   "Guardar como:" "borrador", "revisión", "listo" only render for documents without a template
   link, and every document has one (`portal.html:2297-2298`, `3001-3003`, `3096-3103`).
5. **`CARPETAS` is declared and never used** (`portal.html:2811-2816`); the folder names on screen
   come from literals.
6. **The client folder has no rail entry and no `h1`.** It is reachable only through a task card,
   "Mis documentos", "Documentos" → "abrir documentos" or, for the founder and co-founder, the
   desk. A production user with no open task and no pending document can reach it only through
   "Documentos".
7. **Done items vanish.** After "marcar hecho" or "marcar entregado" the item leaves "Lo que
   viene", so the chips "hecho" and "entregado" in that row are never seen. Shoots and deliveries
   cannot be edited, moved or deleted.
8. **No list for the shoot calendar on narrow screens** (760 px or less), unlike the sales agenda
   and the content calendar.
9. **Files are inert.** No tile in the folder or in the upload portal can be opened, downloaded,
   renamed, moved or deleted.

Simulations and outside effects:

10. **Live Make call.** Scheduling posts to a real `hook.us2.make.com` address from the
    prototype. Browser tests must intercept that request; the fallback also opens
    calendar.google.com in a new tab.
11. **Uploads are not stored.** Only the file name and an image thumbnail are kept in
    `localStorage`; the panel says so ("En el prototipo los archivos se quedan en este
    navegador…").
12. **"recordar al cliente"** only writes an activity line and a toast; no email and no webhook.
13. **"mandar a aprobación" on a script** notifies nobody outside the task list.
14. **Prototype bar** at the top of the page (profile buttons, "simular atraso", "reiniciar") is
    demo scaffolding.

Inconsistencies:

15. **Two labels for one action.** The folder says "enviar a aprobación" (toast "Enviado: {nombre}
    lo ve en Aprobaciones"); the upload portal says "mandar a aprobación" (toast "{archivo}
    enviado a aprobación de {nombre}"). Both create a deliverable and an approval, with different
    detail text.
16. **Uploading straight to the client skips the approval.** The destinations "Entregable para
    …" and "Entrega para el cliente" create a deliverable "en revisión" but no approval request,
    although the help line says "para aprobarlo".
17. **Scripts and the content calendar are not tied together in the UI.** The intro says "Cada
    pieza del calendario de contenido tiene su guion", but "crear guion" does not link a post and
    "agregar al calendario" does not create a script; only seeded scripts carry `post`.
18. **Two ways to mark a script recorded, different results.** "marcar como grabado" also moves
    the linked calendar post to "Grabado"; "marcar hecho" on the shoot moves the script but leaves
    the post untouched.
19. **Changing "Cliente" in the scheduling form** discards the chosen type, place, notes and
    checked scripts; only title, date and time survive.
20. **"Material del cliente" uploads are attributed to the client** ("{nombre} · cliente") even
    though a team member uploads them. The desk list "Lo último que subiste" only reads the raw,
    edited and internal-document folders, so these uploads and client deliverables never show
    there.
21. **Fixed gender in copy:** "No estás asignada a este cliente" is shown to every user.
22. **Seed dates.** Shoots and deliveries are seeded relative to today, so they are always
    upcoming; content-calendar posts are fixed in November 2026, so after that month the folder
    calendar opens empty and "Publicación:" dates in scripts are in the past.
23. **No routes.** Every tab is `portal.html#admin`; a reload returns to `espacio` and loses the
    selected client, script and month. The desk windows show decorative addresses
    (`admin/material`, `admin/guiones`, `admin/rodajes`, `admin/subir`, `admin/aprobaciones`) that
    hint at intended routes but do not exist.
