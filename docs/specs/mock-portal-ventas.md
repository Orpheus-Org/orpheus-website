# Mock portal · Sales workspace (ventas)

> Source: `portal.html` 1830–2177 (sales data, panels, handlers, desk), 1557–1567 and 1680–1827
> (desk shell), 2184–2237 (commercial document catalog), 2817–2824 (`BRIEF`), 3117–3165
> (`renderAdmin`), 3547–3552 and 3644–3650 (`PANELES`, `PANEL_ACC`) · mock
> `pagina-web-actualizada-3` (23 Dec 2026)

## 1. Overview

The sales workspace is the team panel that the sales role (`ventas`; mock id `ventas`, "Equipo de
ventas") gets after signing in to `portal.html`. It has six tabs: an illustrated desk home, a kanban
of leads ("Tablero de interés"), the Client Brief answers, an appointment calendar, the price
catalog and the commission scheme. The founder (`direccion`; mock id `ana`) also gets two of these
tabs in her own rail: the kanban, labelled "Ventas", and "Comisiones", where only she can edit the
percentages. The co-founder (`desarrollo`; mock id `socio`) and production (`produccion`; mock id
`prod`) see none of them.

Everything lives in memory and `localStorage`; nothing in this workspace calls the Make webhook.
The only outside effect is opening Google Calendar in a new browser tab with a prefilled event.
Every tab shares the URL `portal.html#admin`: the active tab is the in-memory variable `tabAdmin`,
so a reload always returns to the `espacio` tab.

## 2. Screens

**Ids used by sibling specs for the same screens.** `mock-portal-shell.md` names the two tabs the
founder shares `equipo.pipeline` and `equipo.comisiones`; here they are `ventas.pipeline` and
`ventas.comisiones`. `ventas.espacio` is the `espacio` tab (`equipo.espacio`) as rendered for the
sales role, and `ventas.espacio.<objeto>` are the windows of `ventas.espacio.escritorio`.

**Shell shared by every screen in this file** (`renderAdmin`, `portal.html:3120-3165`). Document
title: "Panel del equipo · Orpheus Portal". Left rail (`aside` with aria-label "Navegación del
equipo") shows "Solo equipo", "Ventas" and "{n} prospectos activos" (leads whose stage is neither
"Ganado" nor "Perdido"; 4 with the seed data). The rail footer shows the avatar "VT", "Equipo de
ventas" and "Ventas · prospectos, citas y cierres".

| Control (exact label or aria-label)            | Element                                                           | What it does                                                        | Leads to            |
| ---------------------------------------------- | ----------------------------------------------------------------- | ------------------------------------------------------------------- | ------------------- |
| "Mi escritorio" (01)                           | rail link `a.item[data-tab=espacio]`, `href="#admin"`             | sets `tabAdmin`, re-renders; gets `aria-current="page"` when active | `ventas.espacio`    |
| "Tablero de interés" (02)                      | rail link `data-tab=pipeline`                                     | same                                                                | `ventas.pipeline`   |
| "Client briefs" (03)                           | rail link `data-tab=briefs`                                       | same                                                                | `ventas.briefs`     |
| "Agenda" (04)                                  | rail link `data-tab=agenda`                                       | same                                                                | `ventas.agenda`     |
| "Tarifas" (05)                                 | rail link `data-tab=tarifas`                                      | same                                                                | `ventas.tarifas`    |
| "Comisiones" (06)                              | rail link `data-tab=comisiones`                                   | same                                                                | `ventas.comisiones` |
| "Cerrar sesión" (aria-label)                   | link `#salir`, icon only                                          | clears the session                                                  | `acceso.login`      |
| "Abrir menú" (aria-label; visible text "menú") | button `.menu-movil`, only shown at 900 px wide or less           | opens or closes the rail as a drawer                                | same screen         |
| "Cerrar menú" (aria-label)                     | button `.rl-cerrar` inside the rail, only shown at 900 px or less | closes the drawer                                                   | same screen         |

For the founder the rail is the general team rail; the two sales entries are "Ventas"
(`data-tab=pipeline`, position 09) and "Comisiones" (`data-tab=comisiones`, position 10)
(`portal.html:3132`).

### `ventas.espacio` · Mi escritorio (sales home)

- **Role(s):** ventas. (Other team roles get a different `espacio` panel.)
- **Reached from:** the login form with the address `ventas@orpheus.studio` (team sessions open
  `#admin` on the `espacio` tab, `portal.html:1347-1348`); rail "Mi escritorio"; any desk window via
  "← escritorio"; the prototype bar button "Ventas" (demo scaffolding, `portal.html:1283-1293`).
- **Identifying content:** `h1` "Hola, Ventas"; sub-heading "Ventas · prospectos, citas y cierres ·
  {n} prospectos activos"; KPI labels "Prospectos activos", "Citas esta semana", "Pipeline
  estimado", "Cierres"; card headings "Seguimientos" and "Próximas citas".
- **Sections:**
  - KPI row (`portal.html:3145-3150`): "Prospectos activos" = open leads, detail "{n} calientes";
    "Citas esta semana" = appointments not done dated from today to today + 7 days, detail
    "próximos 7 días"; "Pipeline estimado" = sum of the value range of open leads (example
    "$94,000 – $123,000"), detail "MXN antes de IVA"; "Cierres" = leads in "Ganado", detail
    "clientes ganados".
  - Desk ("Tu escritorio", screen-reader heading "Escritorio interactivo"), text "Toca un objeto
    para acercarte: prospectos, briefs, agenda, tarifas y comisiones." Six clickable objects, see
    `ventas.espacio.<objeto>`. The drawing also prints live figures: "VENTAS", "Tasa de cierre ·
    {n} prospectos activos", "{n} calientes · pipeline {rango}", "TARIFAS" with the number of
    catalog items, "BRIEFS" with the number of briefs, "COMISIÓN", and badges with the number of
    follow-ups and upcoming appointments.
  - "Seguimientos", counter "{n} con fecha": open leads that have a next-action date, earliest
    first. Row: next action (bold), "{empresa} · {etapa}", interest chip ("Caliente", "Tibio",
    "Frío"), date (red when in the past).
  - "Próximas citas": up to 5 appointments not done and dated today or later. Row: "{tipo} ·
    {empresa}", "{fecha} · {hora} · {modalidad}".
- **Controls:**

  | Control (exact label or aria-label)                                                                     | Element                                                                             | What it does                                                                                                  | Leads to                      |
  | ------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- | ----------------------------- |
  | "ocultar escritorio" / "mostrar escritorio"                                                             | button `[data-desk-toggle]` with `aria-expanded`                                    | hides or shows the desk scene and its shortcuts; remembered in `localStorage` key `orpheus-escritorio-oculto` | same screen                   |
  | "{nombre}. Acércate para verlo" (6 objects)                                                             | SVG group `role="button"`, `tabindex="0"`; click, Enter or Space                    | zooms the scene and opens that object's window                                                                | `ventas.espacio.<objeto>`     |
  | "{nombre}" (aria-label of 6 dock buttons; visible text is the number, with the name as a hover tooltip) | buttons `.dk-app` in `nav` "Ventanas del escritorio"; dock hidden at 700 px or less | opens that object's window                                                                                    | `ventas.espacio.<objeto>`     |
  | "{n}{nombre}" (6 shortcut pills, e.g. "1Tablero de interés")                                            | buttons in group "Ir directo a"                                                     | opens that object's window                                                                                    | `ventas.espacio.<objeto>`     |
  | "ver agenda"                                                                                            | button `[data-tab=agenda]` in "Próximas citas"                                      | changes tab                                                                                                   | `ventas.agenda`               |
  | "Google Calendar" (one per appointment row)                                                             | link, new tab                                                                       | opens the Google Calendar event template for that appointment                                                 | external: calendar.google.com |

- **States and rules:** empty "Seguimientos": "Sin seguimientos pendientes." Empty "Próximas
  citas": "No hay citas próximas." The desk does nothing while hidden. Rows of "Seguimientos" are
  not clickable.
- **Source:** `panelVentasEspacio` `portal.html:1971-1982`; KPIs `portal.html:3145-3150`;
  `deskVentas` `portal.html:2149-2177`; `escritorioHTML` `portal.html:1557-1567`;
  `initEscritorio` `portal.html:1680-1827`.

### `ventas.espacio.<objeto>` · Desk window (laptop, corcho, carpeta, telefono, cuaderno, taza)

- **Role(s):** ventas.
- **Reached from:** `ventas.espacio` via the object itself, its dock button or its shortcut pill.
- **Identifying content:** a floating window (`role="dialog"`, not modal) whose tab shows the
  object's number and name, a decorative address bar that types
  "orpheus.studio/portal/{url}", and a button "← escritorio".
- **Sections:** one window per object.

  | Object id  | Number and name          | Decorative address          | Window content                                                                                                                                                                                                                                                                                                       | Action button               | Leads to            |
  | ---------- | ------------------------ | --------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------- | ------------------- |
  | `laptop`   | 1 · "Tablero de interés" | `admin/ventas/tablero`      | "Pipeline", `h3` "Tablero de interés", "{tasa}%" "tasa de cierre", counts for the first five stages, "Pipeline activo: {rango}"                                                                                                                                                                                      | "abrir tablero →"           | `ventas.pipeline`   |
  | `corcho`   | 6 · "Seguimientos"       | `admin/ventas/seguimientos` | "Lo que sigue con cada prospecto", `h3` "{n} seguimientos", up to 6 notes "{empresa} · {fecha}" / action / "{etapa} · {interés}"                                                                                                                                                                                     | "ver tablero →"             | `ventas.pipeline`   |
  | `carpeta`  | 4 · "Client briefs"      | `admin/ventas/briefs`       | "Respuestas de prospectos y clientes", `h3` "{n} briefs", up to 6 rows                                                                                                                                                                                                                                               | "ver briefs →"              | `ventas.briefs`     |
  | `telefono` | 5 · "Agenda"             | `admin/ventas/agenda`       | "Próximas citas", `h3` "Agenda", up to 5 rows                                                                                                                                                                                                                                                                        | "agendar cita →"            | `ventas.agenda`     |
  | `cuaderno` | 1 · "Tarifas"            | `admin/ventas/tarifas`      | "Precios 2026.1 · MXN antes de IVA", `h3` "Tarifas comerciales", every service and membership with its price                                                                                                                                                                                                         | "ver tarifas y cotizador →" | `ventas.tarifas`    |
  | `taza`     | 3 · "Mis comisiones"     | `admin/ventas/comisiones`   | "Comisiones", `h3` "{mensual}% · {anual}% anual", "{mensual}% de cada cobro mensual de membresía o servicio. {anual}% si el cliente paga el año por adelantado. Siempre sobre lo efectivamente cobrado.", "{importe}" "de tus cierres con cobro registrado", one row per won lead with its commission or "sin cobro" | "ver comisiones →"          | `ventas.comisiones` |

- **Controls:**

  | Control (exact label or aria-label)           | Element                         | What it does                      | Leads to                  |
  | --------------------------------------------- | ------------------------------- | --------------------------------- | ------------------------- |
  | "← escritorio"                                | button `[data-desk-cerrar]`     | closes the window and zooms out   | `ventas.espacio`          |
  | "Volver al escritorio" (aria-label; text "×") | dock button                     | closes the window                 | `ventas.espacio`          |
  | Escape                                        | key, while a window is open     | closes the window                 | `ventas.espacio`          |
  | the action button of the table above          | button `[data-desk-ir="tab:…"]` | closes the window and changes tab | see table                 |
  | another dock button or shortcut               | button                          | swaps to that object's window     | `ventas.espacio.<objeto>` |

- **States and rules:** the close rate ("tasa de cierre") is
  `round(leads in "Ganado" / leads in "Ganado" or "Perdido" × 100)`, and 0 when no lead is closed
  (`portal.html:2153-2154`); 67% with the seed data. Empty states inside windows: "Sin
  seguimientos." (corcho), "No hay citas próximas." (telefono). The `carpeta` and `taza` windows
  render an empty list with no text when there is nothing to show.
- **Source:** `deskVentas` `portal.html:2149-2177`; `pintarPanel`, `abrir`, `cerrar`, `irDesk`
  `portal.html:1723-1811`.

### `ventas.pipeline` · Tablero de interés (lead kanban)

- **Role(s):** ventas (rail label and `h1` "Tablero de interés"); direccion (rail label and `h1`
  "Ventas"). Same panel and same controls for both.
- **Reached from:** rail "Tablero de interés" (ventas) or "Ventas" (direccion);
  `ventas.espacio.laptop` via "abrir tablero →"; `ventas.espacio.corcho` via "ver tablero →".
- **Identifying content:** the `h1` above; filter buttons "Todos", "Caliente", "Tibio", "Frío";
  the hint "Arrastra las tarjetas entre columnas o cambia la etapa y el interés desde cada
  tarjeta."; seven columns named "Nuevo", "Contactado", "Diagnóstico agendado", "Propuesta
  enviada", "Negociación", "Ganado", "Perdido".
- **Sections:**
  - Filter bar: interest filter, search box, "nuevo prospecto" button.
  - "Nuevo prospecto" form, only while open: see `ventas.pipeline.nuevo`.
  - Kanban: one `section` per stage (aria-label = stage name) with the stage name, the number of
    cards shown and the summed value range of those cards, or "—" when the column is empty.
  - Lead card (`article`, draggable): company name; interest chip; "{contacto} · {origen}"; one
    pill per catalog code (the pill's `title` is the item name); value, either "{importe} cobrado"
    (stage "Ganado" with an amount captured) or the range of its items; commission line (hidden in
    "Perdido"): "Comisión {importe}" for a won lead with an amount, with the suffix " por cobro
    mensual" when it has a membership not paid annually, otherwise "Comisión est. {rango}" at the
    monthly percentage; "{próxima acción} · {fecha}" when there is a next action.
- **Controls:**

  | Control (exact label or aria-label)                            | Element                                                                                                                                                   | What it does                                                                                                                                                  | Leads to                                                                                      |
  | -------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
  | "Todos", "Caliente", "Tibio", "Frío"                           | 4 buttons in group aria-label "Interés", `aria-pressed`                                                                                                   | filters cards by interest level                                                                                                                               | same screen                                                                                   |
  | "Buscar" (screen-reader label; placeholder "Buscar prospecto") | `input#vb type=search`                                                                                                                                    | filters cards whose company or contact contains the text, case-insensitive, 250 ms after typing stops; focus stays in the box                                 | same screen                                                                                   |
  | "nuevo prospecto"                                              | button `[data-v-nuevo]` with a plus icon                                                                                                                  | opens or closes the new-lead form                                                                                                                             | `ventas.pipeline.nuevo`                                                                       |
  | lead card                                                      | `article.v-card[draggable]` dragged onto a column `section.v-col`                                                                                         | sets the lead's stage to that column; toast "{empresa} · {etapa}"; nothing happens when dropped on its own column                                             | same screen                                                                                   |
  | "Etapa de {empresa}" (aria-label)                              | `select` with the 7 stages                                                                                                                                | sets the lead's stage; toast "{empresa} · {etapa}"                                                                                                            | same screen                                                                                   |
  | "Interés de {empresa}" (aria-label)                            | `select`: "Caliente", "Tibio", "Frío"                                                                                                                     | sets the interest level; no toast                                                                                                                             | same screen                                                                                   |
  | "Importe cobrado" or "Importe cobrado este mes"                | `input type=number` (min 0, step 500, placeholder "MXN"), only on cards in "Ganado"; " este mes" appears when the lead has a membership not paid annually | stores the collected amount (`cobrado`), or clears it when emptied; value and commission lines update; no toast                                               | same screen                                                                                   |
  | "Pago de la membresía"                                         | `select`, only on cards in "Ganado" that include a `MEM-` item: "Mes a mes ({mensual}%)", "Año por adelantado ({anual}%)"                                 | stores `pago`; choosing the annual option on a lead with exactly one item and an amount already captured overwrites the amount with 12 × the membership price | same screen                                                                                   |
  | "ver brief"                                                    | button, only when the lead has a brief; otherwise the text "sin brief"                                                                                    | selects that brief and switches to the briefs tab, scrolled to the detail                                                                                     | ventas: `ventas.briefs.detalle`; direccion: falls back to `equipo.espacio` (see Observations) |
  | "agendar"                                                      | button, hidden in "Ganado" and "Perdido"                                                                                                                  | preselects the lead and the type "Diagnóstico" in the appointment form and switches to the agenda tab, scrolled to the form                                   | ventas: `ventas.agenda`; direccion: falls back to `equipo.espacio` (see Observations)         |

- **States and rules:**
  - Stages (`ETAPAS_V`): "Nuevo", "Contactado", "Diagnóstico agendado", "Propuesta enviada",
    "Negociación", "Ganado", "Perdido". Interest levels (`INTERES`): `caliente` "Caliente", `tibio`
    "Tibio", `frio` "Frío".
  - Value of a lead (`valorLead`): the captured amount when it is in "Ganado" with an amount;
    otherwise the sum of the minimum and of the maximum price of its items (a membership counts
    its monthly price on both ends). Ranges print as "$94,000 – $123,000", or as one figure when
    both ends match.
  - Commission of a lead (`comisionLead`): amount collected × percentage ÷ 100. The percentage is
    the annual one when the lead has a membership and `pago` is "anual", else the monthly one. No
    amount collected means no commission.
  - Column counters and sums follow the active filters. Empty columns have no text, only "0" and
    "—".
  - Moving a lead to "Ganado" only reveals the "Importe cobrado" input and, for memberships, the
    "Pago de la membresía" select. It does not create a client, does not ask for anything and does
    not link to "Invitar cliente". Moving to "Perdido" asks for no reason.
  - A lead and a Client Brief: a lead may carry `brief` (date, origin, answers). Only seeded leads
    have one; no code attaches a brief to a lead, and leads created here always show "sin brief".
- **Source:** `panelPipeline` `portal.html:1983-2016`; handlers in `accVentas`
  `portal.html:2116-2136`; constants `portal.html:1892-1893`; `valorLead`, `comisionLead`
  `portal.html:1941-1952`.

### `ventas.pipeline.nuevo` · Nuevo prospecto (new-lead form)

- **Role(s):** ventas, direccion.
- **Reached from:** `ventas.pipeline` via "nuevo prospecto".
- **Identifying content:** card heading "Nuevo prospecto"; legend "Le interesa"; submit button
  "agregar al tablero".
- **Sections:** one form (`#f-lead`) above the kanban.
- **Controls:**

  | Control (exact label or aria-label) | Element                                                                                                                                                                        | What it does                                                                                                              | Leads to          |
  | ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------- | ----------------- |
  | "cerrar"                            | button `[data-v-nuevo]`                                                                                                                                                        | closes the form without saving                                                                                            | `ventas.pipeline` |
  | "Empresa"                           | `input#nl-emp`, required                                                                                                                                                       | company name                                                                                                              | —                 |
  | "Contacto"                          | `input#nl-con`, optional                                                                                                                                                       | contact name                                                                                                              | —                 |
  | "Correo"                            | `input#nl-mail type=email`, optional                                                                                                                                           | email                                                                                                                     | —                 |
  | "WhatsApp"                          | `input#nl-wa`, optional                                                                                                                                                        | phone                                                                                                                     | —                 |
  | "Origen"                            | `select#nl-ori`: "Sitio web", "Instagram", "Referido", "WhatsApp", "Evento", "Otro"                                                                                            | lead source                                                                                                               | —                 |
  | "Interés"                           | `select#nl-int`: "Caliente", "Tibio", "Frío"                                                                                                                                   | interest level                                                                                                            | —                 |
  | "Le interesa"                       | fieldset with 13 checkboxes `name="it"`, one per catalog code, labelled "{código} {nombre}" (e.g. "SRV-01 Diagnóstico estratégico", "MEM-02 Marketing, Content & Positioning") | items the lead is interested in                                                                                           | —                 |
  | "Próxima acción"                    | `input#nl-acc`, placeholder "Primera llamada", optional                                                                                                                        | next action                                                                                                               | —                 |
  | "Fecha"                             | `input#nl-f type=date`, optional                                                                                                                                               | date of the next action                                                                                                   | —                 |
  | "Notas"                             | `textarea#nl-not`, optional                                                                                                                                                    | notes                                                                                                                     | —                 |
  | "agregar al tablero"                | submit button                                                                                                                                                                  | adds the lead at the top of "Nuevo" with today's date as `alta` and no brief; closes the form; toast "Prospecto agregado" | `ventas.pipeline` |

- **States and rules:** validation is the browser's own: "Empresa" is `required` and "Correo" must
  look like an email when filled. No custom error text. A lead can be saved with no item checked;
  its value then shows as "$0".
- **Source:** form `portal.html:1987-1996`; submit handler `portal.html:2119-2122`.

### `ventas.briefs` · Client briefs

- **Role(s):** ventas only. The founder's rail has no entry for it.
- **Reached from:** rail "Client briefs"; `ventas.espacio.carpeta` via "ver briefs →";
  `ventas.pipeline` via "ver brief" (opens the detail).
- **Identifying content:** `h1` "Client briefs"; intro "Respuestas del Client Brief que llenan los
  prospectos desde "agenda tu diagnóstico" y los clientes desde su portal."; buttons "ver
  respuestas".
- **Sections:** a grid of cards, newest first, built from two sources: leads that carry a brief,
  and clients whose brief has state "respondido". Card: label "Prospecto · desde el sitio",
  "Prospecto · desde su portal", "Cliente · desde el sitio" or "Cliente · desde su portal"; the
  lead's interest chip, or the chip "cliente" for a client; company (`h2`); "{contacto} ·
  {fecha}"; the answer to the main problem (or to "what brought you", when the first is empty);
  the investment range answered.
- **Controls:**

  | Control (exact label or aria-label) | Element                               | What it does                                                                     | Leads to                |
  | ----------------------------------- | ------------------------------------- | -------------------------------------------------------------------------------- | ----------------------- |
  | "ver respuestas" (one per card)     | button `[data-v-brief="{tipo}:{id}"]` | selects the brief, highlights its card, shows the detail below and scrolls to it | `ventas.briefs.detalle` |

- **States and rules:** empty state "Todavía no hay briefs." The selection is kept in memory
  (`VF.briefSel`), so returning to the tab shows the same detail still open.
- **Source:** `panelBriefs` `portal.html:2017-2026`; `briefsTodos` `portal.html:1961-1966`.

### `ventas.briefs.detalle` · Client Brief · {empresa}

- **Role(s):** ventas.
- **Reached from:** `ventas.briefs` via "ver respuestas"; `ventas.pipeline` via "ver brief".
- **Identifying content:** card `#v-brief` with heading "Client Brief · {empresa}"; section labels
  "Contacto", "Tu negocio", "Situación actual", "Necesidades", "Objetivos", "Inversión y tiempos".
- **Sections:** read-only answers in six groups (`BRIEF`). An unanswered field shows "—".
  - "Contacto": "Nombre completo", "Puesto", "Empresa", "Ciudad", "Correo", "WhatsApp", "Sitio web
    o redes".
  - "Tu negocio": "Giro o industria", "Años operando", "Tamaño del equipo", "Ticket promedio",
    "Productos o servicios principales", "¿Quién es tu cliente ideal?".
  - "Situación actual": "¿Qué te trajo con nosotros?", "Canales que usas hoy", "Herramientas que
    ya usas".
  - "Necesidades": "¿En qué te podemos ayudar?", "El problema principal que quieres resolver",
    "¿Qué has intentado antes y cómo te fue?".
  - "Objetivos": "Objetivo a 3 meses", "Objetivo a 12 meses", "¿Cómo sabremos que funcionó?".
  - "Inversión y tiempos": "Rango de inversión mensual (MXN)", "Fecha ideal de arranque", "¿Quién
    toma la decisión?".
- **Controls:**

  | Control (exact label or aria-label) | Element                                                                                               | What it does                                                                                                              | Leads to        |
  | ----------------------------------- | ----------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- | --------------- |
  | "agendar diagnóstico"               | button `[data-v-agendar]`, only when the brief belongs to a lead that is not in "Ganado" or "Perdido" | preselects that lead and the type "Diagnóstico" in the appointment form; switches to the agenda tab, scrolled to the form | `ventas.agenda` |
  | "cerrar"                            | button `[data-v-brief=""]`                                                                            | clears the selection                                                                                                      | `ventas.briefs` |

- **States and rules:** a client's brief never shows "agendar diagnóstico". Nothing here can be
  edited.
- **Source:** `panelBriefs` `portal.html:2024-2025`; `briefDetalle` `portal.html:1967`; `BRIEF`
  `portal.html:2817-2824`; handlers `portal.html:2135-2136`.

### `ventas.agenda` · Agenda (appointments)

- **Role(s):** ventas only.
- **Reached from:** rail "Agenda"; `ventas.espacio` via "ver agenda"; `ventas.espacio.telefono` via
  "agendar cita →"; `ventas.pipeline` via "agendar"; `ventas.briefs.detalle` via "agendar
  diagnóstico".
- **Identifying content:** `h1` "Agenda"; month heading such as "Noviembre de 2026"; card headings
  "Citas del mes" and "Agendar cita"; button "agendar y abrir Google Calendar".
- **Sections:**
  - Month calendar: heading with the month name, legend chips "Diagnóstico", "Seguimiento",
    "Presentación de propuesta", "Cierre", weekday row "lun mar mié jue vie sáb dom", a grid
    (`role="grid"`, aria-label "Agenda de ventas") with today highlighted. Each appointment is a
    link "{hora} {empresa}" (`title` "{tipo} · {empresa} · {hora}"), coloured by type, struck
    through when done. At 760 px wide or less the grid is replaced by a list of links "{fecha} ·
    {hora} · {tipo}" / "{empresa}".
  - "Citas del mes": one row per appointment of the month shown: "{tipo} · {empresa}", "{fecha} ·
    {hora} · {dur} min · {modalidad}" plus " · {notas}" when there are notes.
  - "Agendar cita" (`#v-agendar`, form `#f-cita`), with the help text "La cita se guarda en el
    portal y se abre Google Calendar con el evento listo para guardar e invitar al prospecto. Un
    diagnóstico mueve al prospecto a "Diagnóstico agendado"."
- **Controls:**

  | Control (exact label or aria-label)                                                    | Element                                                                            | What it does                                                                                                                                                                                                                                                                                                | Leads to                                        |
  | -------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------- |
  | "Mes anterior" (aria-label; text "←")                                                  | button `[data-v-mes="-1"]`                                                         | shows the previous month                                                                                                                                                                                                                                                                                    | same screen                                     |
  | "Mes siguiente" (aria-label; text "→")                                                 | button `[data-v-mes="1"]`                                                          | shows the next month                                                                                                                                                                                                                                                                                        | same screen                                     |
  | "{hora} {empresa}" (calendar cell) or "{fecha} · {hora} · {tipo}" (narrow-screen list) | link, new tab                                                                      | opens the Google Calendar event template                                                                                                                                                                                                                                                                    | external: calendar.google.com                   |
  | "Google Calendar" (one per row of "Citas del mes")                                     | link, new tab                                                                      | same                                                                                                                                                                                                                                                                                                        | external: calendar.google.com                   |
  | "marcar realizada"                                                                     | button `[data-v-hecha]`, shown while the appointment is not done                   | marks it done; the button becomes the chip "realizada" and the calendar entry is struck through; no toast                                                                                                                                                                                                   | same screen                                     |
  | "Prospecto"                                                                            | `select#ci-l`, required; one option per open lead, "{empresa} · {contacto}"        | lead for the appointment                                                                                                                                                                                                                                                                                    | —                                               |
  | "Tipo"                                                                                 | `select#ci-t`: "Diagnóstico", "Seguimiento", "Presentación de propuesta", "Cierre" | appointment type                                                                                                                                                                                                                                                                                            | —                                               |
  | "Modalidad"                                                                            | `select#ci-m`: "Videollamada", "Presencial", "Llamada"                             | how it takes place                                                                                                                                                                                                                                                                                          | —                                               |
  | "Fecha"                                                                                | `input#ci-f type=date`, required, minimum today, default today                     | date                                                                                                                                                                                                                                                                                                        | —                                               |
  | "Hora"                                                                                 | `input#ci-h type=time`, required, default "10:00", 15-minute steps                 | time                                                                                                                                                                                                                                                                                                        | —                                               |
  | "Duración"                                                                             | `select#ci-d`: "30 min", "60 min" (default), "90 min"                              | length                                                                                                                                                                                                                                                                                                      | —                                               |
  | "Notas"                                                                                | `textarea#ci-n`, optional                                                          | notes                                                                                                                                                                                                                                                                                                       | —                                               |
  | "agendar y abrir Google Calendar"                                                      | submit button                                                                      | saves the appointment; sets the lead's next action to "{tipo} · {modalidad}" and its date; a "Diagnóstico" moves a lead that is in "Nuevo" or "Contactado" to "Diagnóstico agendado"; the calendar jumps to the appointment's month; opens the Google Calendar template in a new tab; toast "Cita agendada" | same screen, plus external: calendar.google.com |

- **States and rules:**
  - Month shown on first visit: the month of the earliest appointment dated today or later,
    otherwise the current month (`portal.html:2029`). It is then kept in memory.
  - Empty states: "Sin citas este mes." in "Citas del mes" and in the narrow-screen list.
  - Validation is the browser's own (`required` on lead, date and time; date not before today).
    The handler also shows the toast "Primero agrega un prospecto" when no lead is selected;
    whether that can be reached is unclear, since the `required` select blocks the submit first
    (`portal.html:2047`, `2140`).
  - Google Calendar: no event is created by the mock. The link is
    `https://calendar.google.com/calendar/render?action=TEMPLATE` with the title "{tipo} ·
    {empresa} · Orpheus Studio", start and end from date, time and duration, time zone
    `America/Mexico_City` and the details "{tipo} con {contacto} ({empresa}). {modalidad}.
    {notas}". It carries no guests, so no invitation is sent (`gcalCita`, `portal.html:1953-1960`).
  - No Make webhook call anywhere in this panel.
- **Source:** `panelAgenda` `portal.html:2027-2058`; handlers `portal.html:2136-2144`;
  `TIPOS_CITA` `portal.html:1894`.

### `ventas.tarifas` · Tarifas (price catalog)

- **Role(s):** ventas only.
- **Reached from:** rail "Tarifas"; `ventas.espacio.cuaderno` via "ver tarifas y cotizador →".
- **Identifying content:** `h1` "Tarifas"; intro "Precios 2026.1 · MXN antes de IVA. Tal cual del
  documento de precios; para cambiarlas, actualiza el documento y esta tabla."; headings "Un
  proyecto, un entregable", "Acompañamiento mes a mes", "Documentos comerciales".
- **Sections:**
  - "01 · Servicios por proyecto" / "Un proyecto, un entregable": table with columns "Código",
    "Servicio", "Qué incluye", "Inversión"; ten rows; rows `SRV-09-1` and `SRV-09-2` add the word
    "estimado" under the price. Followed by the note "Estos precios presuponen un alcance acotado
    y una ejecución controlada. Si se requiere más de una integración, una migración compleja,
    múltiples canales o producción intensiva, se sube de rango o se cotiza por fases."

    | Código   | Servicio                                    | Inversión                     |
    | -------- | ------------------------------------------- | ----------------------------- |
    | SRV-01   | Diagnóstico estratégico                     | $7,500 – $9,500               |
    | SRV-02   | Estrategia de marca y posicionamiento       | $26,000 – $35,000             |
    | SRV-03   | Estrategia y producción de contenido        | $12,000 – $15,000             |
    | SRV-04   | CRM y seguimiento comercial                 | $25,000 – $32,000             |
    | SRV-05   | Automatización e integración                | $15,000 – $25,000             |
    | SRV-06   | Growth strategy                             | $9,000 – $12,000              |
    | SRV-07   | Agentes de IA y asistentes conversacionales | $25,000 – $45,000             |
    | SRV-08   | OIA · Operational Intelligence Assessment   | $6,500 – $10,500              |
    | SRV-09-1 | Plataforma web a la medida · nivel bajo     | $40,000 – $55,000 (estimado)  |
    | SRV-09-2 | Plataforma web a la medida · nivel medio    | $80,000 – $120,000 (estimado) |

  - "02 · Membresías" / "Acompañamiento mes a mes": three cards, each with the code pill, the
    price "{precio} al mes", the name, a one-line summary and a collapsible "Incluye y no incluye"
    holding the lists "Incluye" and "No incluye" (MEM-03 adds a note defining "ajuste menor").
    `MEM-01` "Strategy & Growth Direction" $9,500; `MEM-02` "Marketing, Content & Positioning"
    $12,000; `MEM-03` "Commercial Growth, CRM & Automation" $12,500. Followed by "Las membresías
    tienen un alcance mensual definido. No equivalen a disponibilidad ilimitada ni incluyen la
    implementación de proyectos nuevos."
  - "03 · Condiciones": eight items titled "Herramientas", "Consumo de IA", "Herramientas
    externas", "Producción externa", "Cambios de alcance", "Juntas de cambios", "Agentes de IA",
    "Plataformas web".
  - "Documentos comerciales": "Las plantillas del proceso de venta. Se llenan en el navegador y se
    suben al portal desde la carpeta del cliente." Then the list of templates below.

- **Controls:**

  | Control (exact label or aria-label)                                                                                                                                                                                                 | Element             | What it does                                | Leads to                   |
  | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------- | ------------------------------------------- | -------------------------- |
  | "Incluye y no incluye" (3, one per membership)                                                                                                                                                                                      | `details > summary` | expands or collapses the lists              | same screen                |
  | "abrir" on "Discovery & Diagnostic Report" ("Diagnóstico · externo")                                                                                                                                                                | link, new tab       | opens `docs/diagnostico-orpheus-sitio.html` | `docs.diagnostico`         |
  | "abrir" on "Operational Intelligence Assessment" (row labelled "Opción secundaria"; "OIA · diagnóstico operativo · Segundo diagnóstico, de procesos internos. Úsalo además del Discovery cuando el problema está en la operación.") | link, new tab       | opens `docs/oia-orpheus-sitio.html`         | `docs.oia`                 |
  | "abrir" on "Service Recommendation & Selection" ("Selección de servicios · externo")                                                                                                                                                | link, new tab       | opens `docs/seleccion-orpheus-sitio.html`   | `docs.seleccion-servicios` |
  | "abrir" on "Pricing & Project Estimator" ("Estimador de cotización · interno")                                                                                                                                                      | link, new tab       | opens `docs/estimador-orpheus-sitio.html`   | `docs.estimacion`          |
  | "abrir" on "Proposal Kit" ("Propuesta comercial · externo")                                                                                                                                                                         | link, new tab       | opens `docs/propuesta-orpheus-sitio.html`   | `docs.propuesta`           |
  | "abrir" on "Scope of Work" ("Alcance del proyecto · externo")                                                                                                                                                                       | link, new tab       | opens `docs/sow-orpheus-sitio.html`         | `docs.sow`                 |
  | "abrir" on "Client Onboarding Kit" ("Kit de bienvenida · externo")                                                                                                                                                                  | link, new tab       | opens `docs/onboarding-orpheus-sitio.html`  | `docs.onboarding`          |
  | "abrir" on "Catálogo y hoja de precios" ("Versión editable de las tarifas")                                                                                                                                                         | link, new tab       | opens `docs/precios-orpheus-sitio.html`     | `docs.precios`             |

- **States and rules:** fully read-only; no empty states. All eight template files exist in the
  mock's `docs/` folder. The `docs.*` ids above use the catalog keys of `DOCCAT`; `docs.precios`
  has no catalog key and is named here after its file.
- **Source:** `panelTarifas` `portal.html:2059-2075`; `TARIFAS` `portal.html:1833-1871`;
  `listaComercial`, `COMERCIAL_BASE`, `COMERCIAL_SECUNDARIO` `portal.html:2233-2237`; `DOCCAT`
  `portal.html:2184-2192`.

### `ventas.comisiones` · Comisiones (commission scheme)

- **Role(s):** ventas (read-only) and direccion (can edit the two percentages).
- **Reached from:** rail "Comisiones" (both roles); `ventas.espacio.taza` via "ver comisiones →".
- **Identifying content:** `h1` "Comisiones"; intro "Esquema de comisiones · vendedor · Escenario
  A · nov 2026." followed by "Así se calcula tu comisión." (ventas) or "Puedes ajustar los
  porcentajes; el equipo de ventas los ve en su escritorio." (direccion); headings "Cómo se
  calcula", "Mis cierres", "Puntos por definir".
- **Sections:**
  - Three big figures: "{mensual}%" "de cada cobro mensual de membresía o servicio"; "{anual}%"
    "del importe anual si el cliente paga el año por adelantado"; "{importe}" "al mes si cierras
    MEM-01, MEM-02 y MEM-03 ({cartera} de cartera)". Defaults: 10%, 15%, "$3,400" and "$34,000".
  - "Porcentajes", direccion only, chip "puedes editar": the two inputs below and a table with
    columns "Comisión", "Vendedor", "Restante", "Fundadora", "Cofundador" and rows 8%, 10%, 12%,
    15% (the row equal to the monthly percentage is highlighted); note "Sensibilidad por cada
    $10,000 cobrados, sin costos directos."
  - "Cómo se calcula": three numbered steps, "El cliente paga", "Se aparta el {mensual}%", "El
    restante se reparte"; then "Ejemplo con MEM-01 ($9,500)" as a bar split into "Vendedor",
    "Reserva operativa", "Fundadora", "Cofundador · desarrollo", "Reinversión".
  - "Comisión por membresía": table "Código", "Membresía", "Precio mensual", "Comisión
    ({mensual}%)", "Restante para Orpheus"; three rows and a "Total" row; note "Si las tres
    membresías siguen activas, la comisión suma {importe} cada mes."
  - "Membresía anual": "Si el cliente paga un año por adelantado, la comisión es del {anual}%
    sobre el importe efectivamente cobrado. Este {anual}% sustituye al {mensual}% mensual; no se
    suman."; table "Membresía", "Importe anual", "12 pagos ({mensual}%)", "Pago anual ({anual}%)",
    "Diferencia".
  - "Comisión por servicio": table "Código", "Servicio", "Precio", "Comisión ({mensual}%)",
    "Restante para Orpheus", ten rows; note "Sobre lo que de verdad se cobre dentro del rango de
    cada servicio. Precios antes de IVA."
  - "Mis cierres": total commission of all leads in "Ganado" and, when some have no amount, the
    chip "{n} sin importe cobrado". Row: company; "{códigos unidos con " + "} · {importe} cobrado"
    plus " · año adelantado" or " · mes a mes" for memberships, or "falta el importe cobrado"; on
    the right "{comisión} {porcentaje}%" (with " por mes" for a membership paid monthly) or the
    chip "sin cobro". Note "Captura el importe cobrado en la tarjeta del cliente ganado, en el
    tablero de interés."
  - "Evaluación del porcentaje": four items titled "El 10% deja margen al equipo", "El 15% anual
    premia el cierre largo", "Subir a 12% cuesta poco por cobro", "Bajar a 8% le resta incentivo".
  - "Puntos por definir", chip "acordar antes de firmar": five open questions, listed in
    Observations.
- **Controls:**

  | Control (exact label or aria-label)         | Element                                                             | What it does                                                                                                                                                                    | Leads to    |
  | ------------------------------------------- | ------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------- |
  | "Comisión mensual (membresías y servicios)" | `input#esq-m type=number` (min 0, max 50, step 0.5), direccion only | on change stores `esquema.mensual`; toast "Comisión actualizada"; every figure on the screen, on the sales desk and on the kanban cards recalculates; an empty value is ignored | same screen |
  | "Comisión por pago anual adelantado"        | `input#esq-a type=number` (min 0, max 50, step 0.5), direccion only | same for `esquema.anual`                                                                                                                                                        | same screen |

- **States and rules:** empty "Mis cierres": "Todavía no hay cierres." The sales role has no
  control on this screen. The script does not enforce the 0–50 range; only the input attributes
  do (`portal.html:2146`).
- **Source:** `panelComisiones` `portal.html:2076-2113`; `ESQUEMA_COM` `portal.html:1872-1889`;
  `puedeComision` `portal.html:1939`; handler `portal.html:2146`.

## 3. Navigation edges

```
acceso.login -> ventas.espacio | via: "entrar" with ventas@orpheus.studio | role: ventas | when: always
ventas.* -> ventas.espacio | via: rail "Mi escritorio" | role: ventas | when: always
ventas.* -> ventas.pipeline | via: rail "Tablero de interés" | role: ventas | when: always
ventas.* -> ventas.briefs | via: rail "Client briefs" | role: ventas | when: always
ventas.* -> ventas.agenda | via: rail "Agenda" | role: ventas | when: always
ventas.* -> ventas.tarifas | via: rail "Tarifas" | role: ventas | when: always
ventas.* -> ventas.comisiones | via: rail "Comisiones" | role: ventas | when: always
ventas.* -> acceso.login | via: "Cerrar sesión" | role: ventas | when: always
equipo.* -> ventas.pipeline | via: rail "Ventas" | role: direccion | when: always
equipo.* -> ventas.comisiones | via: rail "Comisiones" | role: direccion | when: always
ventas.espacio -> ventas.espacio.<objeto> | via: desk object "{nombre}. Acércate para verlo", dock button "{nombre}" or shortcut "{n}{nombre}" | role: ventas | when: desk not hidden
ventas.espacio.<objeto> -> ventas.espacio | via: "← escritorio", "Volver al escritorio" or Escape | role: ventas | when: always
ventas.espacio.laptop -> ventas.pipeline | via: "abrir tablero →" | role: ventas | when: always
ventas.espacio.corcho -> ventas.pipeline | via: "ver tablero →" | role: ventas | when: always
ventas.espacio.carpeta -> ventas.briefs | via: "ver briefs →" | role: ventas | when: always
ventas.espacio.telefono -> ventas.agenda | via: "agendar cita →" | role: ventas | when: always
ventas.espacio.cuaderno -> ventas.tarifas | via: "ver tarifas y cotizador →" | role: ventas | when: always
ventas.espacio.taza -> ventas.comisiones | via: "ver comisiones →" | role: ventas | when: always
ventas.espacio -> ventas.agenda | via: "ver agenda" | role: ventas | when: always
ventas.espacio -> external:google-calendar | via: "Google Calendar" | role: ventas | when: an upcoming appointment exists
ventas.pipeline -> ventas.pipeline.nuevo | via: "nuevo prospecto" | role: ventas, direccion | when: always
ventas.pipeline.nuevo -> ventas.pipeline | via: "agregar al tablero" or "cerrar" | role: ventas, direccion | when: always
ventas.pipeline -> ventas.briefs.detalle | via: "ver brief" | role: ventas | when: the lead has a brief
ventas.pipeline -> ventas.agenda | via: "agendar" | role: ventas | when: the lead is not in "Ganado" or "Perdido"
ventas.pipeline -> equipo.espacio | via: "ver brief" or "agendar" | role: direccion | when: always (fallback, see Observations)
ventas.briefs -> ventas.briefs.detalle | via: "ver respuestas" | role: ventas | when: at least one brief
ventas.briefs.detalle -> ventas.briefs | via: "cerrar" | role: ventas | when: always
ventas.briefs.detalle -> ventas.agenda | via: "agendar diagnóstico" | role: ventas | when: the brief belongs to an open lead
ventas.agenda -> external:google-calendar | via: calendar entry "{hora} {empresa}", "Google Calendar" or submit "agendar y abrir Google Calendar" | role: ventas | when: always
ventas.tarifas -> docs.diagnostico | via: "abrir" on "Discovery & Diagnostic Report" | role: ventas | when: always
ventas.tarifas -> docs.oia | via: "abrir" on "Operational Intelligence Assessment" | role: ventas | when: always
ventas.tarifas -> docs.seleccion-servicios | via: "abrir" on "Service Recommendation & Selection" | role: ventas | when: always
ventas.tarifas -> docs.estimacion | via: "abrir" on "Pricing & Project Estimator" | role: ventas | when: always
ventas.tarifas -> docs.propuesta | via: "abrir" on "Proposal Kit" | role: ventas | when: always
ventas.tarifas -> docs.sow | via: "abrir" on "Scope of Work" | role: ventas | when: always
ventas.tarifas -> docs.onboarding | via: "abrir" on "Client Onboarding Kit" | role: ventas | when: always
ventas.tarifas -> docs.precios | via: "abrir" on "Catálogo y hoja de precios" | role: ventas | when: always
```

`ventas.comisiones` has no outgoing edge other than the rail.

## 4. Data touched

- `S.ventas` (created from `ventasBase()` on first use, saved under the `localStorage` key
  `orpheus-portal-demo-v12`):
  - `esquema`: `mensual`, `anual` (percentages). Written by `ventas.comisiones` (direccion).
  - `leads[]`: `id`, `empresa`, `contacto`, `correo`, `whatsapp`, `origen`, `interes`, `etapa`,
    `items[]` (catalog codes), `accion`, `fechaAccion`, `alta`, `notas`, `brief` (`fecha`,
    `origen`, `respuestas{…}`) or `null`, `cobrado`, `pago` ("mensual" or "anual"), `cliente`
    (seed only). Written by the new-lead form (creates), the kanban (`etapa`, `interes`,
    `cobrado`, `pago`) and the appointment form (`accion`, `fechaAccion`, `etapa`).
  - `citas[]`: `id`, `lead`, `fecha`, `hora`, `dur`, `tipo`, `modalidad`, `notas`, `hecha`.
    Written by the appointment form (creates) and "marcar realizada" (`hecha`).
- `S.clientes[*].brief` (`estado`, `origen`, `fecha`, `respuestas`) and `empresa`, `contacto`:
  read by `ventas.briefs`. Never written here.
- Constants read: `TARIFAS` (`version`, `servicios[]`, `membresias[]`, `condiciones[]`, notes),
  `ESQUEMA_COM`, `ETAPAS_V`, `INTERES`, `TIPOS_CITA`, `ORIGENES`, `BRIEF`, `DOCCAT`,
  `COMERCIAL_BASE`, `COMERCIAL_SECUNDARIO`.
- In-memory UI state, lost on reload: `tabAdmin`; `VF` (`interes`, `buscar`, `briefSel`,
  `calMesV`, `nuevo`, `leadCita`, `tipoCita`).
- `localStorage` key `orpheus-escritorio-oculto`: "1" when the desk is hidden.

## 5. Observations

Dead ends and missing links:

1. **Founder dead ends on the kanban.** For direccion, "ver brief" and "agendar" set the tab to
   `briefs` or `agenda`, which are not in her rail; `renderAdmin` then resets the tab to `espacio`
   and she lands on her own home with no message (`portal.html:2135-2136`, `3132-3133`). She has no
   way to read a lead's brief or schedule an appointment.
2. **A lead never becomes a client.** Moving a card to "Ganado" changes only its stage. The seed
   field `cliente` on two won leads is never read. Clients are created elsewhere ("Invitar
   cliente", or a purchase in `planes.html`), with no link back to the lead.
3. **Briefs never reach a lead.** Only seeded leads carry a brief. Nothing imports the answers of
   the public "agenda tu diagnóstico" flow into `S.ventas.leads`, and there is no control to
   request or attach a brief. Briefs sent by clients from their portal do appear in
   `ventas.briefs`.
4. **Lead data that is collected and never shown:** "Correo", "WhatsApp" and "Notas" of the
   new-lead form, and the `alta` date. A lead cannot be edited (beyond stage, interest, amount and
   payment) or deleted, and has no detail view.
5. **Appointments** cannot be edited, moved, cancelled or deleted. "marcar realizada" cannot be
   undone.
6. **"ver tarifas y cotizador →"** promises a quoting tool; `ventas.tarifas` has none. The closest
   thing is the link to the "Pricing & Project Estimator" template.
7. **"Documentos comerciales"** says the templates "se suben al portal desde la carpeta del
   cliente", but the sales role is the one team role blocked from the client folder
   (`portal.html:3133`). Sales has no upload control anywhere.

Placeholders and simulations:

8. **Google Calendar** is only a prefilled template opened in a new tab. The mock does not create
   the event or invite anyone, despite "abrir Google Calendar con el evento listo para guardar e
   invitar al prospecto".
9. **Prices are static.** The intro says "para cambiarlas, actualiza el documento y esta tabla":
   there is no editing.
10. **"Mis cierres"** lists every won lead for whoever opens the screen. Leads have no owner, so
    there is no per-seller commission.
11. **Static copy next to editable percentages.** "Evaluación del porcentaje" and the third step
    of "Cómo se calcula" keep their fixed 10%, 15%, 8% and 12% wording after the founder changes
    the percentages.
12. **Prototype bar** at the top of the page ("Prototipo", profile buttons, "simular atraso",
    "reiniciar") is demo scaffolding, not part of the product.

Items the mock marks as pending ("Puntos por definir", chip "acordar antes de firmar",
`portal.html:1884-1888`):

13. "Si la comisión mensual se paga mientras el cliente siga activo o solo durante los primeros
    meses."
14. "Si el 10% se calcula sobre el precio completo o después de descontar costos directos."
15. "Qué pasa con la comisión anual si el cliente cancela antes de los 12 meses."
16. "En qué fecha se paga la comisión: al confirmar el cobro o en un corte mensual."
17. "Si la fundadora o el cofundador cobran la comisión cuando ellos mismos cierran la venta."

Inconsistencies and things tests must allow for:

18. **Seed dates are fixed in November 2026, "today" is live.** Once those dates pass, the home
    shows "No hay citas próximas.", "Citas esta semana" is 0, follow-up dates turn red and the
    agenda opens on the current month with "Sin citas este mes." Tests should create their own
    appointment instead of relying on the seed.
19. **No routes.** Every tab is `portal.html#admin`; a reload returns to `espacio` and clears
    filters, the open form and the selected brief. The desk windows show decorative addresses
    (`admin/ventas/tablero`, `admin/ventas/seguimientos`, `admin/ventas/briefs`,
    `admin/ventas/agenda`, `admin/ventas/tarifas`, `admin/ventas/comisiones`) that hint at the
    intended routes but do not exist.
20. **Silent changes.** Changing interest, typing the collected amount, changing the payment mode
    and "marcar realizada" give no toast.
21. **Annual payment overwrites the amount** with 12 × the membership price, only for single-item
    leads, and switching back to monthly does not restore it (`portal.html:2126`).
22. **Sticky appointment type.** After "agendar diagnóstico" or "agendar", the type stays
    preselected for later visits to the agenda (`VF.tipoCita` is never cleared).
23. **Unreachable toast** "Primero agrega un prospecto" (see `ventas.agenda`).
24. **Kanban columns have no empty-state text**, and the `carpeta` and `taza` desk windows show a
    blank list when empty.
