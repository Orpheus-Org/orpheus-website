# Mock · Document templates (`docs/*-orpheus-sitio.html`)

> Source: `orpheus-mocks/mocks/pagina-web-actualizada-3/docs/` — 16 files, each one page with one
> inline `<script>` (two in `propuesta` and `oia`): `automatizacion-orpheus-sitio.html:176-641`,
> `contenido-…:183-612`, `crecimiento-…:174-583`, `diagnostico-…:262-1013`, `diseno-…:213-647`,
> `estimador-…:84-386`, `estrategia-marketing-…:136-416`, `gestion-…:184-677`, `marca-…:179-702`,
> `oia-…:172-1355`, `onboarding-…:137-468`, `precios-…:149-314`, `propuesta-…:151-458`,
> `resultados-…:170-579`, `seleccion-…:164-435`, `sow-…:103-405`; plus the portal side that links to
> them, `portal.html:2183-2362` (`DOC_DIR`, `DOCCAT`, `docURL`, document cards and library) and
> `portal.html:1149, 2059-2076, 2620-2622, 2942, 2990-2999, 3105-3110` · mock-v3
> (`pagina-web-actualizada-3`, 23 Dec 2026)

**Coverage of this spec.** Script read in full (CSS skipped): `sow`, `propuesta`, `estimador`,
`precios`, `seleccion`. Read almost in full: `gestion`, `automatizacion`, `onboarding` (kit view and
click handler from the extracted headings and buttons only), `estrategia-marketing` (view slides
313-371 from headings only), `diagnostico` (methodology constants and the `v*` chart helpers at
373-405 and 651-756 only skimmed), `oia` (the calculation and SVG/BPMN helpers at 302-860 and the
client report body at 874-1003 only skimmed; storage, steps, controls, events, start-up and the send
block read in full).
Sampled (header comment, `DOCS`, controls bar, portal panel, `armarEnvio`, section headings, click
handler, start-up; field labels and view slides **not** read line by line): `contenido`,
`crecimiento`, `diseno`, `marca`, `resultados`. For these five the button labels were extracted
mechanically from every `<button>` literal and every `mas()` / `quitar()` helper call (with the
editor function each call sits in), so the control lists are complete for buttons. Statements about
sampled files that go beyond those parts are marked "sampled".

## 1. Overview

The mock ships 16 standalone HTML pages under `docs/`. Each is an internal working tool ("uso
interno" in its top bar) where the Orpheus team fills a document for one client and gets a
print-ready version of it. 9 files hold one document; 7 files hold several documents behind tabs
(selected with `?doc=<key>`). Together they implement the 40 document kinds of the portal's `DOCCAT`
catalog, plus the price sheet (`precios`), which is not in `DOCCAT`.

They are opened from the team portal (`portal.html`) in a new browser tab; two links are also shown
to clients. Nothing identifies the client in the URL: a template lists the _diagnósticos_ saved in
storage as client pills and the user picks one. The "client" of every document is a saved
diagnóstico; all other documents are stored under the same id.

Storage is a small adapter (`ALMACEN`). In the mock `API_URL = ""` in all 16 files, so everything is
kept in the browser's `localStorage` under `orpheus-<colección>`; with `API_URL` set the same calls
become `GET/PUT {API_URL}/<colección>[/<id>]`. With no saved diagnóstico, 13 of the templates show a
built-in example client ("[Ejemplo] Panadería La Espiga") that is not saved.

14 templates can "subir al portal" (and `precios` can "publicar en el sitio"): a `POST` of the whole
document as JSON to a hard-coded Make webhook
(`https://hook.us2.make.com/<redacted>`). **That request leaves the browser
for a third-party service; e2e tests must intercept it.** The portal mock does not read
anything back from the templates (see §5).

Roles used below: `direccion` (Ana Sofía Urrutia, mock id "ana"), `desarrollo` (Daniel Colin, mock
id "socio"), `produccion` (Renzu Media, mock id "prod"), `ventas` (mock id "ventas", "Equipo de
ventas"), `cliente`.

## 2. Screens

### `docs.shell` · Shared frame of the templates

Not a screen of its own: the frame every template is built on. Three variants exist; the per-template
entries below only describe what differs.

| Variant                                                 | Files                                                                                                                                                                             | Frame                                                                                                       |
| ------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| **B · panel `#portal`**                                 | `sow`, `onboarding`, `estrategia-marketing`, `seleccion`, and the 7 multi-document files `automatizacion`, `contenido`, `crecimiento`, `diseno`, `gestion`, `marca`, `resultados` | `header.barra-sup` · `nav#controles` · `#aviso` · `#portal` · `main#vista`                                  |
| **A · block `#subir-portal`** (second `<script>`, "SP") | `propuesta`, `oia`                                                                                                                                                                | `propuesta`: same frame with `section#subir-portal` instead of `#portal`. `oia`: own frame (see `docs.oia`) |
| **Inline / none**                                       | `estimador` (send controls inside its section 06), `precios` (no send; its own "publicar en el sitio"), `diagnostico` (no send at all)                                            | see each entry                                                                                              |

- **Role(s):** no sign-in or role check in any template; whoever has the URL sees everything. The
  portal links to them from team panels (`direccion`, `desarrollo`, `ventas`, `produccion` — which
  role sees which panel is the portal spec's concern) and from two client-facing places (§3).
- **Reached from:** the portal, always `target="_blank" rel="noopener"`, URL
  `docs/<file>` + (`?doc=<key>` for multi-document files) built by `docURL` (`portal.html:2258`).
  See the entry points in §3 and the kind → file table at the end of §2.
- **Identifying content:** top bar `Orpheus Studio` + `<name> · uso interno` (exact text per
  template below); `<title>` = "`<Name>` Orpheus" (e.g. "Scope of Work Orpheus"); `nav#controles`
  with `aria-label` "Clientes y vista" (single-document files), "Clientes, documento y vista"
  (multi-document files), "Clientes" (`estimador`), "Vista" (`precios`).
- **Sections:**
  - _Top bar_ — static text, no controls.
  - _Controls bar_ (`#controles`) — client pills, document tabs (multi-document files), mode
    buttons, "guardar PDF", per-document export buttons, save status `#estado`.
  - _Notice_ (`#aviso`) — example-mode notice or load error.
  - _Portal panel_ (`#portal` / `#subir-portal`) — state, assignee, send button, pending list,
    confirmation, result of the last send.
  - _Work area_ (`#vista`) — editor (numbered sections `sec(n, título, ayuda, cuerpo)`) or the
    rendered document (slides `16:9`, or letter pages for some documents).
- **Controls (variant B, read in full in `sow-…:218-238, 362-385`):**

  | Control (exact label or aria-label)                                                                                     | Element                                                                                                          | What it does                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | Leads to                    |
  | ----------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------- |
  | `{cliente}` — one per saved diagnóstico, newest first; "sin nombre" when the diagnóstico has no name                    | `button.pill[data-act="cliente"][data-id]`, `aria-pressed`                                                       | `abrir(id)`: loads that client's record of this template or creates a new one in memory; clears any pending confirmation and send result                                                                                                                                                                                                                                                                                                                                                   | same template, other client |
  | Document tabs (multi-document files only), group `aria-label="Documento"`; labels in each entry                         | `button[data-act="doc"][data-v]`, `aria-pressed`                                                                 | switches the sub-document; editor, view, portal panel and extra buttons follow it. Does **not** change the URL                                                                                                                                                                                                                                                                                                                                                                             | `docs.<stem>.<tab>`         |
  | "editar"                                                                                                                | `button.pill.chica[data-act="modo"][data-v="editar"]`                                                            | shows the editor                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | same                        |
  | "ver documento" ("ver propuesta" in `propuesta`, "ver kit" in `onboarding`, "ver estrategia" in `estrategia-marketing`) | `button[data-act="modo"][data-v="ver"]`                                                                          | shows the rendered document                                                                                                                                                                                                                                                                                                                                                                                                                                                                | same                        |
  | "guardar PDF"                                                                                                           | `button[data-act="imprimir"]`                                                                                    | switches to view mode if needed, then `window.print()` after 50 ms (`sow`, `propuesta`, `onboarding`, `estrategia-marketing`), 300 ms (`automatizacion`, `contenido`, `crecimiento`, `gestion`, `resultados`, `seleccion`, `precios`) or 400 ms (`diseno`, `marca`)                                                                                                                                                                                                                        | browser print dialog        |
  | (status)                                                                                                                | `span#estado`                                                                                                    | "cambios sin guardar" → "guardado en este navegador" (local) / "guardado" (API) / "no se pudo guardar; revisa la conexión"; in example mode "ejemplo · no se guarda"                                                                                                                                                                                                                                                                                                                       | —                           |
  | "borrador" / "revisión" / third state                                                                                   | `button.pill.chica[data-act="estado"][data-v]` in the portal panel                                               | sets the document state, saves. Third label: "listo para activar" (`sow`, `onboarding`, `estrategia-marketing`), "listo para el cliente" (`seleccion`, `crecimiento`, external docs of `automatizacion`, `contenido`, `diseno`, `gestion`, `resultados`), "listo para entregar" (`marca`), "listo" (internal docs of `automatizacion`, `gestion`, `resultados`), "listo para producción" (internal docs of `contenido`, `diseno`). The third pill is `disabled` while there are pendientes | same                        |
  | "Lo llena"                                                                                                              | `select[data-k="asignado"]`, options = roles "fundadora", "cofundador", "produccion" (+ "ventas" in `seleccion`) | sets who fills the document; also decides the reviewer (below)                                                                                                                                                                                                                                                                                                                                                                                                                             | same                        |
  | "subir como {estado}" (e.g. "subir como borrador", "subir como revisión", "subir como listo para activar")              | `button.pill.prim[data-act="enviar"]`                                                                            | borrador / revisión: sends at once. listo: blocked with pendientes; otherwise asks for confirmation (external documents only)                                                                                                                                                                                                                                                                                                                                                              | Make webhook                |
  | "cancelar"                                                                                                              | `button[data-act="confirmar-no"]`                                                                                | closes the confirmation                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | same                        |
  | "sí, enviar"                                                                                                            | `button[data-act="confirmar-si"]`                                                                                | sends                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | Make webhook                |
  | "descargar JSON"                                                                                                        | `button[data-act="descargar"]` (only after a failed or unconfigured send)                                        | downloads the last payload as `{cliente}-{doc}-v{n}-{estado}.json`                                                                                                                                                                                                                                                                                                                                                                                                                         | file download               |
  | every field of the editor                                                                                               | `input` / `textarea` / `select` with `data-k="<path>"`                                                           | on `input` writes the value into the record (`setP`) and schedules an autosave                                                                                                                                                                                                                                                                                                                                                                                                             | same                        |

- **States and rules:**
  - _Start-up._ `pintar()` first, then all needed collections are loaded in parallel. Load failure
    → `#aviso`: "No pudimos cargar los datos del sitio. Revisa tu sesión o la conexión y recarga la
    página." The most recently updated diagnóstico is opened.
  - _Empty state (no client selected)._ "Todavía no hay diagnósticos. Llena primero el diagnóstico
    del cliente." (`sow`: "…Llena primero el diagnóstico y la propuesta del cliente."; `propuesta`:
    "…Llena primero el diagnóstico del cliente y la propuesta se arma sola."). In practice it is
    only visible for an instant, because of the example mode.
  - _Example mode._ With no saved diagnóstico the template sets `ejemplo = true`, injects the client
    "[Ejemplo] Panadería La Espiga" and shows in `#aviso`: "Vista de ejemplo: todavía no hay
    diagnósticos guardados en este navegador. En cuanto llenes el diagnóstico de un cliente, aparece
    aquí." (tail varies: `sow` "…el diagnóstico y la propuesta de un cliente, aparece aquí.";
    `onboarding` "…el diagnóstico, la propuesta y el SOW de un cliente…"; `propuesta` "En cuanto
    llenes uno en el formulario de diagnóstico, aparece aquí."; `automatizacion` "…con su ficha
    técnica."; `contenido` "…con su ficha de contenido."; `gestion` "…con su ficha de proyecto.";
    `crecimiento`, `diseno` "…con su ficha."; `marca` "…con su ficha de marca vacía."; `diseno`
    starts "Vista de ejemplo con imágenes dibujadas de muestra: …"; `resultados` "Vista de ejemplo
    con números inventados para mostrar el formato: …"; `seleccion` ends after "…en este
    navegador."; `estimador` reads "En cuanto llenes el de un cliente, aparece aquí." — a word is
    missing). " en este navegador" is only printed in local mode. Edits in example mode are not
    saved (`programar()` returns at once).
  - _Autosave._ Debounced: 800 ms (most), 700 ms (`estimador`, `seleccion`, `precios`), 900 ms
    (`diagnostico`), 600 ms (`oia`). Local mode writes `localStorage["orpheus-<colección>"][id]`;
    API mode `PUT {API_URL}/<colección>/<id>` with `AUTH_HEADERS` (`{}` in the mock).
  - _Versions._ Each document (or sub-document) keeps `estado`, `version`, `enviado_v`, `asignado`.
    Editing after a send (`enviado_v === version`) raises `version` by one. The panel shows "versión
    N" and, once sent, " · última enviada: vN".
  - _Pendientes._ Each template computes a list of missing data. With pendientes the panel shows
    "Faltan N datos para marcarlo como listo:" + list (`sow`: "…para poder marcarlo como listo:";
    `seleccion`, `estrategia-marketing`: "…para marcarla como lista:"), otherwise "Sin pendientes.
    Puede subirse como listo." ("…como lista." in those two). Trying to send as listo with
    pendientes: "No se puede subir como listo con pendientes. Súbelo como revisión." ("…como lista…
    Súbela…" in `seleccion`, `estrategia-marketing`).
  - _Confirmation (listo)._ "Esto lo va a ver {cliente} en su portal y le llega un aviso. ¿Lo
    envío?" with "cancelar" / "sí, enviar". The five files that have internal documents skip
    it for those (`DOCS[doc].tipo === "externo"` check in `automatizacion`, `contenido`, `diseno`,
    `gestion`, `resultados`).
  - _Send._ `fetch(MAKE_WEBHOOK_URL, {method:"POST", headers:{"Content-Type":"application/json"},
body})`, panel shows "Enviando…". Success = HTTP `ok` (body read as text, not inspected):
    `enviado_v = version`, record saved, message such as "Subí el Scope of Work como borrador (v1).
    Make lo guarda como borrador en la carpeta del cliente." / "…Make crea la tarea de revisión para
    Ana Sofía." (or "Daniel Colin") / "…Make lo publica en Aprobaciones del portal de {cliente} y le
    avisa." Failure: "Make no recibió el envío: {mensaje}. No se reenvió. Descarga el JSON y cárgalo
    a mano en Make, o revisa la URL del webhook." + "descargar JSON".
  - _Webhook not configured_ (`MAKE_WEBHOOK_URL` empty — not the case in the mock): "Todavía no hay
    webhook de Make configurado (MAKE_WEBHOOK_URL), así que no se envió. Este es el envío que
    recibiría Make:" + the JSON in a `<pre>` + "descargar JSON".
  - _What is sent_ (`armarEnvio`, `sow-…:239-249`): `evento:"documento.subir"`,
    `id_envio:"{cliente_id}-{doc}-v{version}-{estado}"`, `estado`, `cliente_id` (slug of the client
    name), `cliente`, `documento_id`, `titulo`, `plantilla` (file name), `tipo`
    ("externo"/"interno"), `destino`, `visible_cliente` (true only for external + listo),
    `publicar_cliente` (`{titulo, destino, campos}` when external + listo, else `null`), `asignado`,
    `rol`, `autor`, `revisor` (only in revisión: "socio" when the assignee is "ana", otherwise
    "ana"), `version`, `fecha` (Mexico time, `-06:00`), `pendientes`, `contenido` (the whole
    document plus derived data), `archivo_nombre`.
  - _Example mode does not block sending._ `enviar()` has no `ejemplo` check and the button is not
    disabled (read in `sow`, `estrategia-marketing`, `seleccion`, `estimador`; no `ejemplo`
    reference in `enviar()` of the other variant-B files): the example document would be posted to
    Make and a record with id `ejemplo` saved. See §5.
  - _Empty `API_URL`._ All of the above works offline against `localStorage`; only the webhook and
    Google Fonts need the network.
  - _Printing._ `beforeprint` scales any slide that overflows its page (`ajustarImpresion`),
    `afterprint` undoes it. `<style id="pagina">` holds `@page{size:16in 9in}` and is swapped to
    `8.5in 11in` in view mode for letter documents: `gestion` minutas and offboarding,
    `automatizacion` runbook, `contenido` guiones, `diseno` motion, `marca` identidad.
- **Controls (variant A · "SP", `propuesta-…:387-458`, identical in `oia-…:1284-1355` except the
  `SP` constant):**

  | Control (exact label or aria-label)               | Element                                                                                                                               | What it does                                                                  | Leads to     |
  | ------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- | ------------ |
  | "borrador" / "revisión" / "listo para el cliente" | `button[data-sp="estado"][data-v]`; the third is `disabled` with `title="Completa los pendientes primero"` while there are pendientes | sets `d.portal.estado`; bumps the version if the current one was already sent | same         |
  | "Lo llena"                                        | `select[data-sp="asignado"]`, options are **names**: "Ana Sofía Urrutia", "Daniel Colin", "Equipo de ventas"                          | sets `d.portal.asignado`                                                      | same         |
  | "enviar al portal"                                | `button[data-sp="enviar"]`; `disabled` with `title="El ejemplo no se envía"` in example mode                                          | sends at once, **no confirmation step**                                       | Make webhook |
  - Texts: heading "Subir al portal", "versión N · última enviada: vN" or "versión N · aún no se ha
    enviado"; "Pendientes antes de marcarlo listo: …"; hint "Al enviarlo, {cliente} lo verá en su
    portal y podrá aprobarlo." (`propuesta`; `oia` omits " y podrá aprobarlo") / "Al enviarlo, le
    llega a {nombre} para revisión." / "Como borrador solo lo ve el equipo."
  - Pendientes are generic: "Falta el nombre del cliente" and "N dato(s) marcado(s) como POR DEFINIR
    o PENDIENTE" (count of `[POR DEFINIR` / `[PENDIENTE` in the JSON).
  - Success needs HTTP `ok` **and** a JSON body with `ok: true`; message "Enviado al portal como
    {estado} (vN)." Failure: "No se pudo enviar. Si estás viendo esto dentro de claude.ai, la página
    no puede conectarse a Make: ábrela desde el sitio de Orpheus." No "descargar JSON".
  - Payload: same event; `fecha` is `new Date().toISOString()` (UTC), `publicar_cliente` also
    carries `aprobacion`, no `archivo_nombre`. State lives in the document under `portal`.

- **Source:** `sow-orpheus-sitio.html:103-111, 127-137, 203-272, 362-405` (variant B);
  `propuesta-orpheus-sitio.html:387-458` (variant A); `portal.html:2183-2258`.

### `docs.diagnostico` · Diagnóstico (Discovery & Commercial Diagnostic)

- **Role(s):** team; `DOCCAT`: externo, assigned to `direccion` ("ana"). The page itself has an
  internal view and a client view; nothing sends it to the client.
- **Reached from:** `DOCCAT` kind `diagnostico` (§3). It is the first document: every other template
  needs a diagnóstico to exist.
- **Identifying content:** top bar "Discovery & Commercial Diagnostic · uso interno"; `h1`
  "Diag–nóstico"; "Business Growth Intelligence"; footer "Orpheus Studio · Discovery & Commercial
  Diagnostic" / "Build today, to inspire tomorrow."; `<title>` "Diagnóstico Orpheus".
- **Sections (view "Diagnóstico interno", in page order):** a result strip (`aria-label`
  "Clasificación del cliente": "Escala y tipo", "Etapa de crecimiento", "Perfil de cliente (ICP)",
  "Asignación Orpheus", "Calidad de los datos: …") and a collapsible alert list ("N pendientes para
  que el diagnóstico sea trazable" / "sin pendientes"), then 13 numbered sections:
  1. "01 Datos del cliente" — 12 fields (Nombre de la empresa, Industria, Ubicación, Antigüedad,
     Modelo de negocio, Productos y servicios, Número de empleados, Tamaño de la empresa,
     Responsable del diagnóstico, Fecha, Link al Client Brief, Estado del diagnóstico).
  2. "02 Contexto empresarial" — per topic: two textareas ("Lo que declara el cliente", "Lo que se
     comprobó y con qué evidencia") + "Estado del dato".
  3. "03 Evaluación de madurez comercial" — 6 collapsible dimensions "A · Marca y posicionamiento"
     … "F · Inteligencia comercial", 6 to 9 criteria each, scored 1-5 with dot buttons + note;
     "Conclusión de la dimensión", evidence.
  4. "04 Indicadores actuales (KPIs)" — rows of 6 fields + "No disponible", "Confiabilidad",
     evidence; live table.
  5. "05 Embudo comercial" — Periodo de medición, Fuente, stage rows (Etapa, Cuántos, Cómo se
     cuenta), live funnel, "Qué explica el embudo", evidence.
  6. "06 Clasificación de madurez y etapa empresarial" — Tipo de empresa, Financiamiento, Valuación,
     Greiner and Adizes signal checkboxes, "Etapa de crecimiento probable", "Capacidad de
     crecimiento" (1-5), 6 textareas.
  7. "07 Problemas detectados" — per problem ≈9 fields + evidence.
  8. "08 Oportunidades" — per opportunity 7 fields; impact/effort matrix.
  9. "09 KPIs esperados" — per KPI 10 fields.
  10. "10 Recomendación de servicios Orpheus" — per recommendation: problem, service or membership
      from the catalog (or "Fuera de catálogo · propuesta de desarrollo"), 4 textareas, Prioridad,
      checkbox "Asignar a este cliente"; catalog card with price range.
  11. "11 Perfil de cliente ideal (ICP)" — marked "solo equipo"; criteria with 4-way choice + note,
      "Clasificación final del equipo", "Justificación".
  12. "12 Ruta recomendada y siguientes pasos" — per initiative 9 fields; route map; "Siguientes
      pasos comerciales", "Notas internas".
  13. "13 Resumen ejecutivo" — "El diagnóstico en una frase", 3 hallazgos, 7 questions
      ("¿Dónde está la empresa actualmente?" … "¿Qué debería suceder después?").
- **Sections (view "Entregable al cliente", `reporteCliente`):** up to 10 numbered sections, each
  omitted when empty: "Resumen ejecutivo", "Ficha empresarial", "Madurez comercial", "Etapa de
  crecimiento y perfil", "Indicadores", "Embudo comercial", "Problemas y oportunidades",
  "Recomendación de servicios", "KPIs esperados", "Ruta estratégica". No ICP, no internal notes, no
  prices ("Los precios se presentan en la propuesta comercial.").
- **Controls:**

  | Control (exact label or aria-label)                                                                                                                         | Element                                                                                                 | What it does                                                                                                                                                                                                                                                     | Leads to                        |
  | ----------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------- |
  | `{cliente}` / "sin nombre"                                                                                                                                  | `button.pill[data-act="abrir"]` in `nav#clientes` (`aria-label="Diagnósticos"`)                         | saves pending changes, opens that diagnóstico, scrolls to top                                                                                                                                                                                                    | same                            |
  | "+ nuevo diagnóstico"                                                                                                                                       | `button.pill.prim[data-act="nuevo"]` (bar and empty state)                                              | creates a record with id `d<timestamp><random>`, saves it at once, focuses "Nombre de la empresa"                                                                                                                                                                | same                            |
  | "Diagnóstico interno" / "Entregable al cliente"                                                                                                             | `button[data-act="vista"]`, group `aria-label="Vista"`                                                  | switches view, scrolls to top                                                                                                                                                                                                                                    | same                            |
  | "Copiar datos (JSON)"                                                                                                                                       | `button[data-act="copiar-json"]`                                                                        | copies `{id, …}` to the clipboard; "Datos del diagnóstico copiados en JSON."                                                                                                                                                                                     | clipboard                       |
  | "Copiar entregable"                                                                                                                                         | `button[data-act="copiar-entregable"]`                                                                  | copies the client report as plain text; "Texto del entregable copiado; pégalo en un documento."                                                                                                                                                                  | clipboard                       |
  | "Imprimir o PDF"                                                                                                                                            | `button[data-act="imprimir"]`                                                                           | switches to the client view, `window.print()`, then always shows "Si no se abrió la ventana de impresión, abre este documento en su propia pestaña del navegador y usa Imprimir (Ctrl o Cmd + P) sobre la vista Entregable al cliente; o usa Copiar entregable." | print dialog                    |
  | score dots, `aria-label="{n}: {escala}"` (e.g. "3: Parcialmente estructurado"); "{n} de 5" for "Capacidad de crecimiento"                                   | `button[data-act="score"]`                                                                              | sets the score; clicking the current value clears it                                                                                                                                                                                                             | same                            |
  | choice pills (e.g. "borrador" / "en revisión" / "listo para presentar"; "alto" / "medio" / "bajo")                                                          | `button[data-act="elegir"]`, `aria-pressed`                                                             | selects; clicking again clears                                                                                                                                                                                                                                   | same                            |
  | "Estado del dato" (`aria-label`)                                                                                                                            | `select.etq`: "estado del dato", "Confirmado", "Inferido", "Propuesto", "Desconocido", "Desactualizado" | tags the data quality                                                                                                                                                                                                                                            | same                            |
  | "+ agregar indicador", "+ agregar etapa", "+ agregar problema", "+ agregar oportunidad", "+ agregar KPI", "+ agregar recomendación", "+ agregar iniciativa" | `button[data-act="agregar"]`                                                                            | appends a row                                                                                                                                                                                                                                                    | same                            |
  | "quitar"                                                                                                                                                    | `button.quitar[data-act="quitar"]`                                                                      | removes the row (and its uploaded evidence); removing a problem re-indexes the references to it                                                                                                                                                                  | same                            |
  | "+ archivo"                                                                                                                                                 | `button[data-act="subir"]` → hidden `input#archivo[type=file][multiple]`                                | uploads evidence; local mode stores a data URL, max 3 MB                                                                                                                                                                                                         | same                            |
  | "Link de evidencia" (`aria-label`, placeholder "pega un link de Drive o de la red social") + "+ link"                                                       | `input[type=url]` + `button[data-act="link"]`                                                           | adds a link as evidence; rejects anything not starting with http(s)                                                                                                                                                                                              | same                            |
  | evidence item (file name)                                                                                                                                   | `a[target=_blank]`                                                                                      | opens the file or link                                                                                                                                                                                                                                           | external / data URL             |
  | "Quitar {nombre}" (`aria-label`), shown as "×"                                                                                                              | `button[data-act="quitar-evid"]`                                                                        | removes one evidence                                                                                                                                                                                                                                             | same                            |
  | "usar como desafíos típicos"                                                                                                                                | `button[data-act="usar-desafios"]`                                                                      | appends the suggested Greiner/Adizes text to "Desafíos típicos asociados"                                                                                                                                                                                        | same                            |
  | "No disponible", "Asignar a este cliente", stage signals                                                                                                    | `input[type=checkbox][data-act="toggle"]`                                                               | toggles and re-renders                                                                                                                                                                                                                                           | same                            |
  | "borrar este diagnóstico" → "sí, borrar" / "cancelar"                                                                                                       | `button[data-act="borrar" \| "borrar-si" \| "borrar-no"]`                                               | two-step delete: "¿Borrar el diagnóstico de {cliente}? No se puede deshacer."                                                                                                                                                                                    | next diagnóstico or empty state |

- **States and rules:**
  - Loading: "Cargando…". Empty: "Sin diagnósticos todavía" / `h2` "Empieza el primero" / "Cada
    empresa tiene su propio diagnóstico. Se guarda solo mientras escribes, únicamente en este
    navegador." + "+ nuevo diagnóstico". **No example mode.**
  - Local-mode notice (always, in `#aviso`): "Guardado local: los diagnósticos se guardan solo en
    este navegador y no se sincronizan con nadie más. Para compartirlos con el equipo, conecta la
    página al backend del sitio (ver API_URL en el código) o exporta el JSON."
  - Status: "cargando diagnósticos…", "cambios sin guardar", "guardando…", "guardado solo en este
    navegador" / "guardado", "no se pudo guardar; revisa tu conexión", "el navegador ya no tiene
    espacio; usa links en vez de archivos o conecta el sitio", "no se pudo borrar; inténtalo otra
    vez".
  - Leaving with unsaved changes triggers the browser's "leave page?" prompt (`beforeunload`).
  - Formulas: dimension score = mean of scored criteria (rounded for the level; "preliminar" under
    50 % coverage); suggested size from employees (≤10 micro, ≤50 pequeña, ≤250 mediana, else
    grande); stage suggestion = stage with most signals (needs ≥2; "transición" for adjacent ties,
    "contradictorio" otherwise); problem priority = impacto × frecuencia × confianza (≥6 alta, ≥3
    media); ICP class from yes/partial/no points (needs ≥4 criteria; "fuera" if compatibility or
    investment is "no").
  - Validation list (`alertas`, `diagnostico-…:547-584`), e.g. "Falta el nombre de la empresa.",
    "Ruta: hay más de tres líneas estratégicas; el máximo es tres.", "Está listo para presentar pero
    no tiene servicio ni membresía asignada." It only informs; it blocks nothing.
  - Upload errors: "{archivo} es muy pesado para el modo prueba (máximo 3 MB); comprímelo o pega un
    link de Drive.", "No se pudo subir {archivo}. Inténtalo otra vez.", "Pega un link completo que
    empiece con https://". Clipboard refusal: "El navegador no permitió copiar automáticamente." +
    a read-only textarea "Copia manual: selecciona todo y copia".
  - Embeds the price catalog (`CATALOGO_BASE`, `diagnostico-…:317-350`) and overlays
    `config/precios` when present.
- **Source:** `diagnostico-orpheus-sitio.html:262-275, 276-314, 547-600, 615-650, 757-1013`.

### `docs.oia` · OIA (Operational Intelligence Assessment)

- **Role(s):** team; `DOCCAT`: externo, `direccion` ("ana"). Secondary to the diagnóstico in the
  portal ("Segundo diagnóstico, de procesos internos…", `portal.html:2235`).
- **Reached from:** `DOCCAT` kind `oia` (§3). The page also accepts `?cliente=<id or name>`,
  `?vista=cliente` and `?ejemplo=1` (`oia-…:1274-1277`); the portal uses none of them.
- **Identifying content:** top bar "Operational Intelligence Assessment · uso interno"; `h1` "OIA";
  lead "El equipo captura aquí el levantamiento de procesos. La herramienta dibuja los diagramas
  BPMN AS-IS y TO-BE, calcula los KPIs, prioriza las oportunidades y arma el documento final para el
  cliente."; `nav#docs` `aria-label="OIA guardados"`; `<title>` "OIA · Orpheus Studio".
- **Sections (view "Captura del equipo"):** a step list (`nav.pasos`, `aria-label="Pasos"`) with 14
  steps, each showing its count of pendientes: "01 Datos y alcance", "02 Áreas y participantes", "03
  Procesos y diagramas", "04 Madurez de la organización", "05 Sistemas y flujos", "06 Evidencias",
  "07 Problemas y causas", "08 Oportunidades", "09 Soluciones", "10 KPIs y brechas", "11 Roadmap",
  "12 Servicios Orpheus", "13 Supuestos y pendientes", "14 Resumen y conclusiones"; under it
  "Pendientes · N" with up to 14 links and "y N más en los pasos marcados". The right side shows the
  current step. Step 01: 9 fields + "Modalidad y fechas" (9) + "Objetivo y alcance" (5) + "Dirección
  del cambio" (2). Step 03: process tabs, inventory (≈16 fields), "Dependencia de personas" (4) and,
  for processes marked "Levantado a detalle": "A · Identificación", "Diagrama BPMN", "B ·
  Actividades" (≈17 fields + TO-BE per activity), "C · Decisiones", "D · Información", "E ·
  Incidencias", "Madurez del proceso", "Datos para KPIs" (≈18), "Definición del TO-BE". Other steps
  are editable lists ("Áreas funcionales", "Participantes del levantamiento", "Inventario
  tecnológico", "Flujos de información", "Registro de evidencias", "Hallazgos", "Causas",
  "Oportunidades", "Arquitectura de soluciones", "Indicadores adicionales y de control", "Brechas
  contra objetivos", "Iniciativas", "Recomendaciones", "Supuestos", "Pendientes de validación",
  "Discrepancias entre fuentes", "Decisiones", "Siguientes pasos") with live charts (capacity,
  matrix, flows, Gantt).
- **Sections (view "Documento para el cliente", `reporte`):** cover ("OIA INTELIGENCIA OPERATIVA",
  "CONFIDENCIAL", `h1` "Operational Intelligence Assessment"), "CARTA DE PRESENTACIÓN", "CONTENIDO"
  and 17 chapters + 2 annexes: "01 Executive Summary", "02 Perfil organizacional", "03 Inventario de
  procesos", "04 Mapa de arquitectura de procesos", "05 Fichas de levantamiento", "06 Diagramas BPMN
  AS-IS", "07 Madurez operativa, dependencias y disposición al cambio", "08 Inventario tecnológico",
  "09 Mapa de flujos de información", "10 Registro de problemas y causas", "11 Matriz de
  oportunidades", "12 Diagramas BPMN TO-BE", "13 Arquitectura de soluciones", "14 Matriz de
  priorización", "15 KPIs operativos", "16 Roadmap de implementación", "17 Recomendaciones de
  servicios Orpheus", "A Trazabilidad, supuestos y pendientes de validación", "G Glosario". Shows
  scope and exclusions of the recommended services, never prices.
- **Controls:**

  | Control (exact label or aria-label)                           | Element                                                                                                                  | What it does                                                                                                                                    | Leads to                |
  | ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------- |
  | `{cliente}` / "sin nombre"                                    | `button.pill[data-doc]`                                                                                                  | opens that saved OIA                                                                                                                            | same                    |
  | "Ejemplo (caso ficticio)"                                     | `button[data-act="ejemplo"]`, `aria-pressed`                                                                             | loads the fictitious case; status "ejemplo · no se guarda"                                                                                      | same                    |
  | "+ nuevo OIA"                                                 | `button[data-act="nuevo"]` (bar and empty state)                                                                         | creates `oia-<timestamp>`, saves, goes to step 01                                                                                               | same                    |
  | "ver el ejemplo"                                              | `button[data-act="ejemplo"]` (empty state)                                                                               | same as "Ejemplo (caso ficticio)"                                                                                                               | same                    |
  | "Captura del equipo" / "Documento para el cliente"            | `button[data-vista]`, group `aria-label="Vista"`                                                                         | switches view                                                                                                                                   | same                    |
  | "copiar JSON"                                                 | `button[data-act="copiar-json"]`                                                                                         | copies the OIA as JSON; "JSON copiado"                                                                                                          | clipboard               |
  | "importar JSON" → "importar"                                  | `button[data-act="importar"]` opens a dialog "Importar JSON de un OIA" with a textarea; `button[data-act="importar-ok"]` | parses and saves it as a new or existing OIA; invalid: "No es un JSON válido."                                                                  | same                    |
  | "copiar documento (HTML)" (client view only)                  | `button[data-act="copiar-html"]`                                                                                         | copies a standalone HTML page of the report; "documento HTML copiado"                                                                           | clipboard               |
  | "imprimir / PDF" (client view only)                           | `button[data-act="imprimir"]`                                                                                            | `window.print()`; then "si no se abre la impresión, usa copiar documento (HTML) y ábrelo en tu navegador"                                       | print dialog            |
  | "usar como base" (example only)                               | `button[data-act="usar-ejemplo"]`                                                                                        | saves the example as a real OIA named "… (copia)"                                                                                               | same                    |
  | "borrar" → "confirmar: borrar este OIA" (saved OIA only)      | `button[data-act="borrar"]`                                                                                              | two clicks within 4 s delete it                                                                                                                 | next OIA or empty state |
  | step buttons "01 Datos y alcance" … and each pendiente        | `button[data-paso]`                                                                                                      | opens that step and scrolls to it                                                                                                               | same                    |
  | process tabs `{id} {nombre}` / "+ proceso" / "quitar proceso" | `button[data-psel]`, `button[data-add="procesos"]`, `button[data-del]`                                                   | select, add, remove a process                                                                                                                   | same                    |
  | "AS-IS" / "TO-BE"                                             | `button[data-mdiag]`                                                                                                     | switches the live BPMN diagram                                                                                                                  | same                    |
  | "copiar .bpmn"                                                | `button[data-bpmn]`                                                                                                      | copies BPMN 2.0 XML of the current process and mode                                                                                             | clipboard               |
  | "+ agregar"                                                   | `button[data-add][data-tpl]` on every list                                                                               | appends an item, opened                                                                                                                         | same                    |
  | "Subir" (↑) / "Bajar" (↓) / "Quitar" (×) (`aria-label`s)      | `button.ico` in each list item                                                                                           | reorder (activities only) / remove                                                                                                              | same                    |
  | "cerrar"; `Escape` key                                        | `button[data-act="cerrar"]`; `keydown`                                                                                   | closes the dialog                                                                                                                               | same                    |
  | send block                                                    | variant A of `docs.shell`                                                                                                | `SP = {doc:"oia", titulo:"Operational Intelligence Assessment", nombre:"OIA · diagnóstico operativo", destino:"entregables", aprobacion:false}` | Make webhook            |

- **States and rules:**
  - Empty (no saved OIA and no `?cliente`): the example is loaded automatically. The explicit empty
    state "Todavía no hay OIA guardados en este navegador." + "+ nuevo OIA" / "ver el ejemplo" only
    appears after deleting the last one.
  - `?cliente=x`: opens the OIA whose id or name slug matches, or **creates and saves** a new one
    named `x` with id `oia-<slug>`.
  - Status: "cambios sin guardar", "guardado en este navegador" / "guardado", "no se pudo guardar",
    "no se pudo guardar: el navegador está lleno", "no se pudieron leer los OIA guardados".
  - Its records are **not** keyed by diagnóstico id; the OIA has its own client name field.
  - Live calculations never block; a failed one prints "No se pudo calcular: revisa los datos (…)".
  - Embeds the price catalog (`oia-…:214-247`) and a scope/exclusion table per service
    (`ALCANCE_VAULT`, 252-259); overlays `config/precios`.
  - The exported HTML report links Google Fonts (`oia-…:1228`).
- **Source:** `oia-orpheus-sitio.html:172-184, 193-211, 1028-1036, 1058-1142, 1143-1283, 1284-1355`.

### `docs.seleccion` · Recomendación y selección de servicios

- **Role(s):** team; `DOCCAT` kind `seleccion-servicios`: externo, `ventas`.
- **Reached from:** §3; `docs.estimador` via "Ver la selección" / "selección de servicios".
- **Identifying content:** top bar "Recomendación y selección de servicios · uso interno"; `<title>`
  "Selección de Servicios Orpheus"; portal panel label "Subir al portal · Recomendación de
  servicios" + "lo ve el cliente · versión N".
- **Sections (editor):** "00 Recomendación para {cliente}" (Introducción; tiles "Recomendado ·
  proyecto", "Recomendado · al mes", "Seleccionado · proyecto", "Seleccionado · al mes"; Mínimo de
  meses de la membresía, Fecha de la decisión, Quién decidió) · "01 Servicios por proyecto" (one
  `<details>` per option) · "02 Membresías" · "— Notas internas". Per option ≈10 fields: Servicio
  or Membresía, Escenario (A / B / "precio especial"), Fase, Prioridad (Esencial / Recomendado /
  Opcional), Precio especial MXN, "Por qué se recomienda (lo lee el cliente)", 4 complexity
  checkboxes, modification rows (Tipo Agregar/Quitar/Cambiar, Qué cambia, Impacto MXN (+ o −)),
  "Decisión del cliente" (Recomendado / Seleccionado / Descartado), Comentario del cliente.
- **Sections (view):** cover "Reco–mienda"; "01 · Lo que recomendamos" (Por dónde empezar); "NN ·
  Servicios por proyecto" (3 cards per slide); "Membresías" (Lo que sostenemos cada mes); "Tu
  selección" (only if something is selected); "Siguiente paso" (Cómo seguimos).
- **Controls (beyond `docs.shell` variant B):**

  | Control (exact label or aria-label) | Element                                                        | What it does                                  | Leads to         |
  | ----------------------------------- | -------------------------------------------------------------- | --------------------------------------------- | ---------------- |
  | "ir al estimador"                   | `a.pill.chica[href="estimador-orpheus-sitio.html"]` (same tab) | navigates                                     | `docs.estimador` |
  | "+ servicio" / "+ membresía"        | `button`                                                       | adds an option                                | same             |
  | "agregar OIA"                       | `button` in the OIA notice                                     | adds SRV-08 when a chosen service requires it | same             |
  | "+ modificación" / "quitar"         | `button`                                                       | adds / removes a modification row             | same             |
  | "quitar opción"                     | `button`                                                       | removes the option                            | same             |

- **States and rules:** price of an option = catalog price of the scenario (or the special price) +
  Σ modification impacts; services add to "proyecto", memberships to "al mes". Panel line:
  "Selección: N opciones · $ de proyecto · $ al mes. El estimador ya puede cotizarla." / "El cliente
  todavía no elige; el estimador usará la ruta del diagnóstico." Option alerts: "Tiene complejidad:
  el catálogo pide escenario B o cotizar por fases.", "Varias complejidades: conviene cotizarlo por
  fases.", "Hay modificaciones sin impacto en precio: confirma si son sin costo.", "Elige una opción
  del catálogo." Default assignee "ventas"; "Lo llena" has 4 options. Send messages: "Subí la
  recomendación como … Queda como borrador." / "Make crea la tarea de revisión." / "Make la publica
  en el portal de {cliente} para que elija y le avisa." Payload `documento_id:"seleccion-servicios"`,
  `destino:"aprobaciones"`, published title "Servicios recomendados". **Embeds the price catalog**
  (`seleccion-…:198`).
- **Source:** `seleccion-orpheus-sitio.html:164-171, 172-300, 301-356, 357-435`.

### `docs.estimador` · Estimador (Pricing & Project Estimator)

- **Role(s):** team only; `DOCCAT` kind `estimacion`: **interno**, `ventas`. Never visible to the
  client (`visible_cliente:false`).
- **Reached from:** §3; `docs.seleccion` via "ir al estimador".
- **Identifying content:** top bar "Pricing & Project Estimator · uso interno"; `h1` "Estimador";
  lead "Arma el precio de cada cliente con el catálogo de servicios y membresías. Las horas sirven
  para revisar que el margen sea sano antes de mandarlo a la propuesta."; `<title>` "Estimador
  Orpheus".
- **Sections:** summary tiles "Proyecto por fases", "Membresía mensual", "Margen del proyecto",
  "Horas estimadas", then: "01 Servicios del proyecto" (table Iniciativa / Servicio / Fase /
  Escenario / Complejidad / Precio; per row ≈9 inputs incl. checkboxes "Más de una integración",
  "Migración compleja", "Varios canales", "Producción intensiva") · "02 Extras" (Horas de juntas de
  cambios, Se cobran en la fase; table Concepto / Fase / Precio MXN) · "03 Precio por fase"
  (computed) · "04 Membresías" (checkbox + scenario "A · $ al mes" / "B · $ al mes" per membership;
  Mínimo de meses; Total mensual; Contrato mínimo) · "05 Revisión de margen por horas" (cost per
  hour for "Diseño y estrategia", "Desarrollo", "Producción"; "Margen mínimo %"; checkbox "Los
  costos por hora son reales y están confirmados"; hours per role per item) · "06 Mandar a la
  propuesta y subir al portal".
- **Controls:**

  | Control (exact label or aria-label)                                                             | Element                                                            | What it does                                                                                              | Leads to         |
  | ----------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------- | ---------------- |
  | `{cliente}`                                                                                     | `button.pill[data-act="cliente"]`                                  | opens that client's estimate                                                                              | same             |
  | "catálogo de precios"                                                                           | `a.pill.chica[href="precios-orpheus-sitio.html"]` (same tab)       | navigates                                                                                                 | `docs.precios`   |
  | "Ver la selección" / "selección de servicios"                                                   | `a[href="seleccion-orpheus-sitio.html"]` inside notices (same tab) | navigates                                                                                                 | `docs.seleccion` |
  | "cotizar con su selección" / "cargar la selección del cliente" / "volver a cargar la selección" | `button`                                                           | rebuilds the items from the client's saved selection                                                      | same             |
  | "volver a cargar desde la ruta"                                                                 | `button`                                                           | rebuilds the items from the diagnóstico's route                                                           | same             |
  | "agregar OIA"                                                                                   | `button`                                                           | adds SRV-08                                                                                               | same             |
  | "+ agregar servicio" / "+ agregar extra" / "quitar"                                             | `button`                                                           | add / remove rows                                                                                         | same             |
  | "mandar precios a la propuesta"                                                                 | `button[data-act="a-propuesta"]`                                   | writes phase amounts, membership, minimum and the chosen catalog codes into the client's propuesta record | data only        |
  | "borrador" / "revisión" / "listo"                                                               | state pills under "Subir al portal · vN"                           | sets the state                                                                                            | same             |
  | "subir como …"                                                                                  | `button[data-act="subir"]`                                         | sends at once (no confirmation); listo blocked with pendientes                                            | Make webhook     |

- **States and rules:**
  - **No editar/ver modes, no "guardar PDF", no "Lo llena"** (assignee fixed to `ventas`, author
    "Equipo de ventas", reviewer "ana").
  - Formulas: item price = (special price if scenario is "por fases o especial", else catalog A or
    B) + adjustment; juntas = hours × `hora_extra` (2,500); phase price = services + extras (+
    juntas in the chosen phase); phase cost = Σ hours × cost per hour; margin = (price − cost) /
    price; membership total = Σ (A or B) + adjustment; with IVA × 1.16; minimum contract = monthly ×
    max(1, months). Example hourly costs 450 / 450 / 250, minimum margin 30 %.
  - OIA rule: SRV-08 is required by SRV-04, SRV-05, SRV-07, SRV-09-1, SRV-09-2 and MEM-03 and
    included in MEM-03.
  - Notices: "Los costos internos por hora (sección 05) son de ejemplo. El precio ya sale del
    catálogo real; el margen se vuelve confiable cuando confirmes esos costos."; "El cliente ya
    eligió servicios en la selección."; "La selección cambió después de cargarla aquí."
  - Messages: "Listo: la propuesta ahora dice … (más IVA)." / "No se guarda en el ejemplo. Llena
    primero el diagnóstico de un cliente." / "No se pudo actualizar la propuesta. Revisa la
    conexión."; "Para marcarla como lista falta: …" / "Sin pendientes."; "No se puede subir como
    lista con pendientes. Súbela como revisión."; "Subí la estimación como … Make le crea a Daniel
    Colin la tarea de revisarla." / "Queda como documento interno final." / "Queda como borrador; no
    avisa a nadie." Save error is the short "no se pudo guardar".
  - Payload `documento_id:"estimacion"`, `tipo:"interno"`, `destino:"documentos_internos"`,
    `publicar_cliente:null`. **Embeds the price catalog** (`estimador-…:120`).
- **Source:** `estimador-orpheus-sitio.html:84-93, 94-233, 234-320, 321-386`.

### `docs.precios` · Precios (catálogo y hoja de precios)

- **Role(s):** team. **Not in `DOCCAT`.**
- **Reached from:** portal rows "Catálogo y hoja de precios" via "abrir" (`portal.html:2074`, small
  text "Versión editable de las tarifas"; `portal.html:2356`, "Servicios SRV-01–09 y membresías
  MEM-01–03"); `docs.estimador` via "catálogo de precios".
- **Identifying content:** top bar "Precios · uso interno"; `<title>` "Precios Orpheus Studio";
  sheet cover "Pre–cios", "MXN antes de IVA", "Proyectos y membresías".
- **Sections (editor):** "00 Catálogo de precios" (Versión, Vigentes hasta, IVA %, Hora de junta de
  cambios MXN, "Cómo mostrar los servicios" [Rango de A a B / Solo escenario A / Solo escenario B],
  "Cómo mostrar las membresías" [Solo escenario A / Escenario A y B]) · "01 Servicios por proyecto"
  (per service 6 fields: Código, Servicio, Alcance, Escenario A, Escenario B, Palabras clave
  (separadas por coma); Nota de alcance (sale en la hoja)) · "02 Membresías" (per membership 9
  fields; Nota de membresías) · "03 Condiciones" · "04 Reglas internas".
- **Sections (sheet):** cover; "01 · Servicios por proyecto" (Un proyecto, un entregable); "02 ·
  Membresías" (Acompañamiento mes a mes); one slide per membership; "Condiciones" (Lo que conviene
  saber); "Siguiente paso" (Cómo empezamos).
- **Controls:**

  | Control (exact label or aria-label)                                           | Element                       | What it does                                                                                       | Leads to      |
  | ----------------------------------------------------------------------------- | ----------------------------- | -------------------------------------------------------------------------------------------------- | ------------- |
  | "editar catálogo" / "ver hoja de precios"                                     | mode buttons                  | editor / sheet                                                                                     | same          |
  | "guardar PDF"                                                                 | `button`                      | view mode, then print after 300 ms                                                                 | print dialog  |
  | "descargar catálogo"                                                          | `button`                      | downloads `orpheus-precios-{versión}.json`                                                         | file download |
  | "publicar en el sitio" (only rendered when `MAKE_WEBHOOK_URL` is set — it is) | `button[data-act="publicar"]` | `POST` to Make `{evento:"precios.actualizar", fecha, precios}` (catalog without `reglas_internas`) | Make webhook  |
  | "+ servicio" / "quitar servicio" / "+ membresía" / "quitar membresía"         | `button`                      | add / remove catalog entries                                                                       | same          |

- **States and rules:** no client pills, no portal panel, no example mode. Pending box "Antes de
  compartir la hoja falta:" + list / "La hoja está completa." Publish with pendientes: "completa la
  hoja antes de publicarla"; otherwise "enviado a Make para publicar" / "Make no recibió el envío".
  Load failure: "No pudimos cargar el catálogo guardado; se muestra el catálogo base." Saved catalog
  is merged over the built-in one (`unirCatalogo`). **Owns the price catalog** (`precios-…:178`).
- **Source:** `precios-orpheus-sitio.html:149-155, 156-240, 241-314`.

### `docs.propuesta` · Propuesta comercial (Proposal Kit)

- **Role(s):** team; `DOCCAT`: externo, `direccion` ("ana"). Published for client approval
  (`destino:"aprobaciones"`, `aprobacion:true`).
- **Reached from:** §3. Opens in **view mode** by default (all other templates open in the editor).
- **Identifying content:** top bar "Proposal Kit · uso interno"; `<title>` "Propuesta Orpheus"; deck
  cover "N.º 03 · Comercial y ventas", `h1` "Pro–puesta"; slide footer "Propuesta comercial ·
  {cliente}" + "NN / 11".
- **Sections (editor, unnumbered `h2`):** "Datos que vienen del diagnóstico" (read-only) · "Datos de
  la propuesta" (Fecha, Vigencia (días), Contacto en el cierre) · "Modalidad e inversión" (Membresía
  mensual (MXN), Mínimo de meses; per Fase 1-3: Inversión (MXN), Duración; Condiciones) · "Módulos
  de servicio" (per service line of the route: Nombre del módulo, Tiempo, Incluye (una línea por
  punto), Entregable) · "Equipo" (Nombre del cofundador).
- **Sections (deck, 11 slides):** cover; "01 · Lo que entendimos" (Tu negocio hoy); "02 · Resumen
  del diagnóstico" (Dónde está hoy); "03 · Problemas y oportunidades" (matrix "Quick wins" /
  "Proyectos clave" / "Mejoras menores" / "Para después"); "04 · La ruta" (Tu mapa de crecimiento);
  "05 · Qué incluye" (Qué vamos a hacer); "06 · Formas de trabajar" (Elige cómo avanzamos; chip
  "recomendada"); "07 · Inversión" (Lo que cuesta); "08 · KPIs" (Lo que vamos a mover); "09 · Cómo
  trabajamos" (El proceso; Tu equipo); "10 · Siguientes pasos" (¿Arrancamos?).
- **Controls (beyond the shell):**

  | Control (exact label or aria-label)        | Element                                                                                                                                           | What it does                  | Leads to     |
  | ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------- | ------------ |
  | "editar" / "ver propuesta"                 | mode buttons                                                                                                                                      | switch mode and scroll to top | same         |
  | "membresía mensual" / "proyecto por fases" | `button[data-act="modalidad"]`, `aria-pressed`                                                                                                    | sets the recommended modality | same         |
  | send block                                 | variant A of `docs.shell`, `SP = {doc:"propuesta", titulo:"Proposal Kit", nombre:"Propuesta comercial", destino:"aprobaciones", aprobacion:true}` | —                             | Make webhook |

- **States and rules:** "Completa la ruta recomendada en el diagnóstico para ver los módulos." when
  the route is empty. Total of the phased project sums only phases that have initiatives. Load
  error: "No pudimos cargar los diagnósticos del sitio. …". The last slide ends with "acepta la
  propuesta →", which is a `<span class="cta">`, **not a control**.
- **Source:** `propuesta-orpheus-sitio.html:151-159, 160-229, 230-386, 387-458`.

### `docs.sow` · Alcance del proyecto (Scope of Work)

- **Role(s):** team; `DOCCAT`: externo, `direccion` ("ana"). Published to "aprobaciones" as "Alcance
  del proyecto (Scope of Work)".
- **Reached from:** §3.
- **Identifying content:** top bar "Scope of Work · uso interno"; `<title>` "Scope of Work Orpheus";
  document "N.º 04 · Comercial y ventas", `h1` "Scope of Work"; folio `OS-SOW-{año}-{4 caracteres}`.
- **Sections (editor):** "00 Lo que viene del diagnóstico y la propuesta" (read-only; "Se actualiza
  solo. Para corregirlo, edita el diagnóstico o la propuesta.") · "01 Datos del documento y partes"
  (7 fields: Folio, Fecha del documento, Fecha en que aceptó la propuesta, RFC de Orpheus Studio,
  Razón social del cliente, RFC del cliente, Quién firma por el cliente (nombre y puesto)) · "02
  Objetivo" (1) · "04 Entregables" (rows: Entregable, Fase [Fase 1-3], Fecha, Criterio de
  aceptación) · "05 Fuera del alcance" · "06 Responsabilidades" (Orpheus Studio / Cliente) · "07
  Supuestos y dependencias" · "08 Calendario" (Fecha de inicio (kickoff)) · "09–11 Pago, revisiones
  y terminación" (6 fields) · "— Notas internas" ("No se publican para el cliente."). There is no
  "03" in the editor; "03 Alcance" is derived and only exists in the document.
- **Sections (document, letter format):** "01 Partes", "02 Antecedentes y objetivo", "03 Alcance",
  "04 Entregables", "05 Fuera del alcance", "06 Responsabilidades", "07 Supuestos y dependencias",
  "08 Calendario e hitos", "09 Inversión y forma de pago", "10 Cambios al alcance", "11 Revisión y
  aprobación", "12 Condiciones generales", "13 Firmas".
- **Controls (beyond the shell):** "+ agregar entregable" (`data-act="agregar"`), "quitar" (per
  row), "volver a generar desde la ruta" (`data-act="regenerar"`, replaces all rows with the ones
  derived from the diagnóstico's route).
- **States and rules:** empty data prints as `[POR DEFINIR: …]` and counts as a pendiente. Phase end
  dates accumulate the propuesta's phase durations from the kickoff date. Investment text: monthly
  membership × minimum months, or the sum of used phases with "Cada fase se paga 50% al iniciar y
  50% al entregar." Without a propuesta it falls back to built-in amounts (membership 15,000 × 6;
  phases 15,000 / 18,000 / 12,000).
- **Source:** `sow-orpheus-sitio.html:103-111, 112-202, 203-293, 294-361, 362-405`.

### `docs.onboarding` · Kit de bienvenida (Client Onboarding Kit)

- **Role(s):** team; `DOCCAT`: externo, `direccion` ("ana"). Published to "formularios" as
  "Bienvenida y primeros pasos".
- **Reached from:** §3.
- **Identifying content:** top bar "Client Onboarding Kit · uso interno"; `<title>` "Onboarding
  Orpheus"; kit cover "N.º 05 · Comercial y ventas", "Bien–venida", "Al club,".
- **Sections (editor):** "00 Lo que viene de los otros documentos" · "01 Bienvenida y kickoff"
  (Fecha de kickoff, Días hábiles para entregar accesos, derived deadline) · "02 Tu equipo" (3 rows
  × 3 fields + Responsable del lado del cliente, Quién aprueba entregables) · "03 Lo que necesitamos
  de ti" (rows: Tipo [acceso/material], Qué necesitamos, Cómo nos lo das) · "04 Cómo nos
  comunicamos" (5 fields; weekly meeting: Día, Hora (centro de México), Duración en minutos, Link de
  videollamada, Correos de invitados; 30-day calendar) · "05 Tus primeros 30 días" (4 weeks × 2) ·
  "06 Tu portal" (Link del portal del cliente) · "07 Mensaje de bienvenida por WhatsApp" (WhatsApp
  del cliente, Mensaje, preview) · "— Notas internas".
- **Sections (kit):** cover + "01 · Tu equipo", "02 · Lo que necesitamos de ti", "03 · Cómo nos
  comunicamos", "04 · Tus primeros 30 días", "05 · Tu portal".
- **Controls (beyond the shell):**

  | Control (exact label or aria-label)                             | Element                                                                                        | What it does                                          | Leads to      |
  | --------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- | ----------------------------------------------------- | ------------- |
  | "ver kit"                                                       | mode button                                                                                    | rendered kit                                          | same          |
  | "+ agregar" / "quitar"                                          | `button`                                                                                       | checklist rows                                        | same          |
  | "volver a generar desde la ruta"                                | `button`                                                                                       | rebuilds the checklist                                | same          |
  | "volver a generar desde la ruta y el SOW"                       | `button`                                                                                       | rebuilds the 30-day plan                              | same          |
  | "kickoff a Google Calendar" / "junta semanal a Google Calendar" | `a.pill.chica[target=_blank]` → `https://calendar.google.com/calendar/render?action=TEMPLATE…` | opens a prefilled Google Calendar event               | external      |
  | "descargar .ics"                                                | `button`                                                                                       | downloads `{cliente}-calendario-orpheus.ics`          | file download |
  | "abrir en WhatsApp"                                             | `a#wa-abrir[target=_blank]` → `https://wa.me/52{10 dígitos}?text=…`                            | opens WhatsApp with the message                       | external      |
  | "copiar mensaje"                                                | `button`                                                                                       | copies the message; label becomes "copiado" for 1.5 s | clipboard     |
  | "volver al mensaje automático"                                  | `button` (only after editing the message; otherwise the label "mensaje automático" is shown)   | restores the generated message                        | same          |

- **States and rules:** "El calendario aparece al poner la fecha de kickoff."; preview caption
  "vista previa · aún no se envía". Deadline = kickoff + N business days (weekends skipped). Payload
  adds `fecha_limite`, `checklist`, `calendario`, `whatsapp`. The kit view (384-418) and the click
  handler (431-449) were read only through the extracted button list.
- **Source:** `onboarding-orpheus-sitio.html:137-145, 146-236, 237-278, 279-383, 384-468`.

### `docs.estrategia-marketing` · Estrategia de marketing (Marketing Strategy)

- **Role(s):** team; `DOCCAT`: externo, `direccion` ("ana"). Published to "entregables" as
  "Estrategia de marketing".
- **Reached from:** §3.
- **Identifying content:** top bar "Marketing Strategy · uso interno"; `<title>` "Estrategia de
  Marketing Orpheus"; mode button "ver estrategia".
- **Sections (editor):** "00 Lo que viene del diagnóstico" · "02 Objetivos" (per objective 8 fields:
  Tipo [Negocio/Marketing], Objetivo, KPI, Hoy, Meta 3 meses, Meta 6 meses, Dónde se mide, Cada
  cuándo) · "03 Audiencia" (per segment 5) · "04 Posicionamiento y mensaje" (Propuesta de valor,
  Mensaje principal, one message per segment) · "05 Competencia" (per competitor 3) · "06 Embudo"
  (per stage 4) · "07 Canales y tácticas" (per channel 4) · "08 Presupuesto de anuncios" (per
  platform: Plataforma + Mes 1…; live "Total") · "09 Plan por fases" (Foco de la fase 1-3) · "11
  Siguientes pasos" · "— Notas internas". Numbers 01 and 10 are skipped in the editor (they exist
  only in the view).
- **Sections (view, 11 slides + cover, sampled from headings):** "01 · Punto de partida" (Dónde
  estamos hoy), "02 · Objetivos" (A dónde vamos), "03 · Audiencia" (A quién le hablamos), "04 ·
  Posicionamiento y mensaje" (Qué decimos), "05 · Competencia" (Contra quién competimos), "06 ·
  Embudo" (Del primer vistazo a la recompra), "07 · Canales y tácticas" (Qué hacemos en cada canal),
  "08 · Presupuesto" (Cuánto invertimos), "09 · Plan por fases" (Cómo lo ejecutamos), "10 ·
  Medición" (Cómo sabemos que funciona), "11 · Siguientes pasos" (Lo que sigue).
- **Controls (beyond the shell):** "+ agregar objetivo", "+ agregar segmento", "+ agregar
  competidor", "+ agregar canal", "+ agregar plataforma" (`data-act="agregar"`), "quitar" on each
  row; both keep the scroll position.
- **States and rules:** pendientes include "Propuesta de valor", "Mensaje principal", "Al menos un
  competidor", "Objetivo N", "Meta a 6 meses del objetivo N". Third state "listo para activar".
  Missing diagnóstico summary shows "falta el resumen del diagnóstico". The header comment lists
  `/propuestas` as a source but start-up only loads `diagnosticos` and `estrategias` (401).
- **Source:** `estrategia-marketing-orpheus-sitio.html:136-144, 145-229, 230-272, 273-371, 372-416`.

### `docs.marca` · Sistema de marca — `docs.marca.estrategia`, `.identidad`, `.manual`

- **Role(s):** team; all three `DOCCAT` kinds externo, `direccion` ("ana"). Sampled.
- **Reached from:** §3 with `?doc=estrategia|identidad|manual`; tabs inside the page.
- **Identifying content:** top bar "Sistema de marca · uso interno"; `<title>` "Sistema de Marca
  Orpheus"; tabs "estrategia", "identidad", "manual"; every editor section title ends with "aparece
  en: …".
- **Sub-documents:**

  | Id                                | Tab label    | `nombre` / `titulo`                                     | Sent as                          |
  | --------------------------------- | ------------ | ------------------------------------------------------- | -------------------------------- |
  | `docs.marca.estrategia` (default) | "estrategia" | "Estrategia de marca" / "Brand Strategy"                | `estrategia-marca` → entregables |
  | `docs.marca.identidad`            | "identidad"  | "Identidad de marca" / "Brand Identity" (letter format) | `identidad-marca` → entregables  |
  | `docs.marca.manual`               | "manual"     | "Manual de marca" / "Brand Manual"                      | `manual-marca` → entregables     |

- **Sections:** one shared brand record; the editor shows the sections that the current document
  uses (E/I/M), renumbered: "00 Ficha de marca de {cliente}" (Versión de la marca, Fecha, Hecho
  por), Esencia (E, M), Valores (E, M), Audiencia (E), Posicionamiento (E, I, M), Competencia (E),
  Personalidad (E, I, M), Voz y tono (E, I, M), Mensajes (E, I, M), Concepto de la identidad (I, M),
  Logo (I, M), Reglas del logo (M), Color (I, M), Tipografía (I, M), Lenguaje gráfico y fotografía
  (I, M), Layout y movimiento (M), Aplicaciones (M), Reglas generales (M), Siguientes pasos (E).
  Estrategia view: slides "01 · Esencia" … "09 · Siguientes pasos". Identidad view: "01 · Esencia y
  concepto", "02 · Color y tipografía", "03 · Lenguaje y voz". Manual view: not read.
- **Controls (beyond the shell):**

  | Control (exact label or aria-label)                                                                                                                                     | Element                                                     | What it does                                               | Leads to      |
  | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------- | ---------------------------------------------------------- | ------------- |
  | "descargar DESIGN.md" (identidad and manual tabs)                                                                                                                       | `button[data-act="md"]`                                     | downloads the brand rules as Markdown (file name not read) | file download |
  | "+ agregar valor", "+ agregar segmento", "+ agregar competidor", "+ agregar pilar", "+ agregar color", "+ agregar tipografía", "+ agregar pieza", "+ agregar principio" | `button.mas[data-act="agregar"][data-l]`                    | appends a row to that list                                 | same          |
  | "quitar"                                                                                                                                                                | `button.quitar[data-act="quitar"]`                          | removes the row                                            | same          |
  | "Subir {nombre del logo}" (`aria-label`)                                                                                                                                | `input[type=file][data-logo]`, accepts SVG, PNG, WebP, JPEG | stores the logo in the record                              | same          |
  | "quitar" (logo)                                                                                                                                                         | `button[data-act="quitar-logo"]`                            | removes that logo                                          | same          |

- **States and rules:** third state "listo para entregar"; all three always ask for confirmation on
  listo. Save error "no se pudo guardar; revisa la conexión o el tamaño de los logos". Loads the
  client's typefaces from Google Fonts at runtime (external request).
- **Source:** `marca-orpheus-sitio.html:179-187, 188-242, 295-322, 384-446, 447-702`.

### `docs.crecimiento` · Estrategia y consultoría — `docs.crecimiento.campana`, `.journey`, `.roadmap`

- **Role(s):** team; all three `DOCCAT` kinds externo, `direccion` ("ana"). Sampled.
- **Reached from:** §3 with `?doc=campana|journey|roadmap`; tabs.
- **Identifying content:** top bar "Estrategia y consultoría · uso interno"; `<title>` "Crecimiento
  Orpheus"; tabs "campaña pagada", "journey", "roadmap".
- **Sub-documents:**

  | Id                                   | Tab label        | `nombre` / `titulo`                                           | Editor sections                                                                                                         | View cover |
  | ------------------------------------ | ---------------- | ------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- | ---------- |
  | `docs.crecimiento.campana` (default) | "campaña pagada" | "Estrategia y brief de campaña" / "Campaign Strategy & Brief" | one section per paid campaign, with tiles "Días", "Diario", "Impresiones", "Clics", "Resultados", "Costo por resultado" | "Cam–paña" |
  | `docs.crecimiento.journey`           | "journey"        | "Customer journey map" / "Customer Journey Map"               | "00 Del diagnóstico" + one section "Journey · {segmento}" per journey (5 stages × 6 rows + emotion)                     | "Jour–ney" |
  | `docs.crecimiento.roadmap`           | "roadmap"        | "Hoja de ruta de crecimiento" / "Growth Roadmap"              | "01 Métrica norte", "02 Metas por trimestre", "03 Iniciativas", "04 Hitos y riesgos"                                    | "Road–map" |

- **Controls (beyond the shell):**

  | Control (exact label or aria-label)                     | Element                                  | What it does                           | Leads to      |
  | ------------------------------------------------------- | ---------------------------------------- | -------------------------------------- | ------------- |
  | "CSV de anuncios y UTMs" (campaña tab only)             | `button[data-act="csv-utm"]`             | downloads `{cliente}-anuncios-utm.csv` | file download |
  | "+ agregar campaña" / "quitar campaña"                  | `button[data-act="agregar" \| "quitar"]` | paid campaigns                         | same          |
  | "+ audiencia", "+ anuncio" / "quitar anuncio", "quitar" | `button`                                 | rows inside a campaign                 | same          |
  | "+ journey para otro segmento" / "quitar journey"       | `button`                                 | journeys                               | same          |
  | "+ etapa" / "quitar etapa"                              | `button`                                 | journey stages                         | same          |
  | "+ iniciativa" / "quitar iniciativa", "+ hito"          | `button`                                 | roadmap rows                           | same          |

- **States and rules:** all three are external (no `tipo` in `DOCS`), `destino:"entregables"`, third
  state "listo para el cliente". Formulas: impressions = budget / CPM × 1000; clicks = impressions ×
  CTR; results = clicks × conversion; cost per click and per result = budget ÷ each; daily = budget
  ÷ days; UTM `utm_source={plataforma}&utm_medium=paid&utm_campaign={slug}&utm_content={slug del
anuncio}`; ICE = impacto × confianza × (6 − esfuerzo).
- **Source:** `crecimiento-orpheus-sitio.html:174-182, 183-232, 312-393, 394-524, 525-583`.

### `docs.contenido` · Contenido — `docs.contenido.campanas`, `.guiones`, `.calendario`

- **Role(s):** team; `campanas` and `calendario` externo (`direccion`), `guiones` **interno**
  (`produccion`, "prod"). Sampled.
- **Reached from:** §3 with `?doc=campanas|guiones|calendario`; tabs.
- **Identifying content:** top bar "Contenido · uso interno"; `<title>` "Contenido Orpheus"; tabs
  "campañas", "guiones", "calendario".
- **Sub-documents:**

  | Id                                  | Tab label    | `nombre` / `titulo` in the template             | Type · destino · default assignee    | Editor sections                                                                                                        |
  | ----------------------------------- | ------------ | ----------------------------------------------- | ------------------------------------ | ---------------------------------------------------------------------------------------------------------------------- |
  | `docs.contenido.campanas` (default) | "campañas"   | "Campañas de contenido" / "Content Campaigns"   | externo · entregables · ana          | "00 Contenido de {cliente}", "01 Campañas" (≈14 fields each), "02 Piezas"                                              |
  | `docs.contenido.guiones`            | "guiones"    | "Guiones y frameworks" / "Scripts & Frameworks" | interno · documentos_internos · prod | "00 …" (+ "Voz de la marca (para guionistas)"), "01 Piezas" with framework, gancho, duración and scenes; letter format |
  | `docs.contenido.calendario`         | "calendario" | "Calendario de contenido" / "Content Calendar"  | externo · calendario · ana           | "00 …", "01 Grabación y entregas", "02 Piezas"                                                                         |

- **Controls (beyond the shell):**

  | Control (exact label or aria-label)                    | Element                           | What it does                                                                                | Leads to      |
  | ------------------------------------------------------ | --------------------------------- | ------------------------------------------------------------------------------------------- | ------------- |
  | ".ics" / "CSV" (calendario tab only)                   | `button[data-act="ics" \| "csv"]` | download `{cliente}-calendario.ics` / `.csv`                                                | file download |
  | "+ agregar campaña" / "quitar campaña y sus piezas"    | `button`                          | add / remove a campaign; the last one cannot be removed: "debe quedar al menos una campaña" | same          |
  | `todas (N)` + one pill per campaign                    | filter pills                      | filter the piece list                                                                       | same          |
  | "abrir todo" / "cerrar todo"                           | `button`                          | expand / collapse all pieces                                                                | same          |
  | "+ agregar pieza" / "duplicar" / "quitar pieza"        | `button`                          | piece rows                                                                                  | same          |
  | "usar la estructura del framework"                     | `button` (guiones)                | fills the scenes from the chosen framework; without one: "elige primero un framework"       | same          |
  | "+ escena" / "quitar"                                  | `button`                          | scene rows                                                                                  | same          |
  | "+ agregar día de grabación" / "quitar"                | `button` (calendario)             | recording days                                                                              | same          |
  | "poner fecha a las que no tienen" / "recalcular todas" | `button` (calendario)             | delivery date = publication date − "Días antes de publicar"; status "N entregas calculadas" | same          |

- **States and rules:** third state "listo para producción" for guiones, "listo para el cliente"
  otherwise; guiones skips the confirmation. Client approval of each piece is shown read-only
  ("pendiente" / "aprobada" / "pidió cambios", "Comentario del cliente:"). 9 frameworks: "Gancho ·
  historia · oferta", "AIDA", "Problema · agitación · solución", "Antes · después · puente",
  "Tutorial en pasos", "Detrás de cámaras", "Testimonio", "Lista o top", "Carrusel educativo".
- **Source:** `contenido-orpheus-sitio.html:183-191, 192-253, 321-417, 418-541, 542-612`.

### `docs.diseno` · Diseño — `docs.diseno.direccion`, `.presentacion`, `.uxui`, `.sistema`, `.motion`

- **Role(s):** team; four externo (`direccion`; `sistema` → `desarrollo`), `motion` **interno**
  (`produccion`). Sampled.
- **Reached from:** §3 with `?doc=direccion|presentacion|uxui|sistema|motion`; tabs.
- **Identifying content:** top bar "Diseño · uso interno"; `<title>` "Diseño Orpheus"; tabs
  "dirección", "presentación", "UX/UI", "design system", "motion".
- **Sub-documents:**

  | Id                                | Tab label       | `nombre` / `titulo`                                     | Type · default assignee | Editor sections                                                                                   |
  | --------------------------------- | --------------- | ------------------------------------------------------- | ----------------------- | ------------------------------------------------------------------------------------------------- |
  | `docs.diseno.direccion` (default) | "dirección"     | "Dirección creativa" / "Creative Direction"             | externo · ana           | "01 Brief", "02 Territorios creativos", "03 Reglas y referencias"                                 |
  | `docs.diseno.presentacion`        | "presentación"  | "Presentación de diseño" / "Design Presentation"        | externo · ana           | "01 Proyecto", "02 Piezas"                                                                        |
  | `docs.diseno.uxui`                | "UX/UI"         | "Presentación UX/UI" / "Website/App UX/UI Presentation" | externo · ana           | "01 Producto", "02 Arquitectura", "03 Flujos", "04 Pantallas", "05 Criterios"                     |
  | `docs.diseno.sistema`             | "design system" | "Design system" / "Design System"                       | externo · socio         | "01 Color", "02 Tipografía", "03 Espaciado, radios y sombra", "04 Componentes", "05 Vista previa" |
  | `docs.diseno.motion`              | "motion"        | "Brief de motion design" / "Motion Design Brief"        | interno · prod          | "01 Pieza", "02 Especificaciones", "03 Storyboard", "04 Entrega"; letter format                   |

- **Controls (beyond the shell):**

  | Control (exact label or aria-label)                     | Element                                                                                                  | What it does                                                    | Leads to      |
  | ------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------- | ------------- |
  | "DESIGN.md" / "tokens.css" (design system tab only)     | `button[data-act="md" \| "css"]`                                                                         | download `DESIGN-{cliente}-sistema.md` / `{cliente}-tokens.css` | file download |
  | "Subir imágenes" (`aria-label`; visible text "+ subir") | `label.subir` wrapping `input[type=file][accept="image/*"]` (`multiple` unless the slot takes one image) | uploads images into that slot                                   | same          |
  | "quitar" (image)                                        | `button[data-act="quitar-img"]`                                                                          | removes the image                                               | same          |
  | "+ territorio" / "quitar territorio"                    | `button` (dirección)                                                                                     | creative territories                                            | same          |
  | "+ pieza" / "quitar pieza", "nueva ronda de esta pieza" | `button` (presentación)                                                                                  | design pieces and their review rounds                           | same          |
  | "+ flujo", "+ pantalla" / "quitar pantalla"             | `button` (UX/UI)                                                                                         | flows and screens                                               | same          |
  | "+ color", "+ nivel", "+ componente"                    | `button` (design system)                                                                                 | colours, scale levels (`sistema.escala`) and components         | same          |
  | "+ cuadro"                                              | `button` (motion)                                                                                        | storyboard frames                                               | same          |
  | "quitar"                                                | `button.quitar[data-act="quitar"]`                                                                       | removes a row of any of the lists above                         | same          |

- **States and rules:** images are downscaled to 1600 px and stored as data URLs in local mode (max
  1.5 MB; with `API_URL`, `POST {API_URL}/archivos`); failure: "N imagen(es) no se pudo subir
  (máximo 1.5 MB sin el sitio conectado)". Panel also shows the client's answer when present:
  "Respuesta del cliente: N aprobadas · N con cambios · N pendientes." and "El cliente eligió:
  {territorio}." Third state "listo para producción" for motion, "listo para el cliente" otherwise.
  `destino` = "entregables" (external) / "documentos_internos" (motion).
- **Source:** `diseno-orpheus-sitio.html:213-221, 222-273, 337-448, 449-583, 584-647`.

### `docs.automatizacion` · Automatización, IA y CRM — `docs.automatizacion.blueprint`, `.crm`, `.agente`, `.flujo`, `.qa`, `.runbook`

- **Role(s):** team; five externo, `qa` **interno**; default assignee `desarrollo` ("socio") except
  `agente` → `direccion` ("ana").
- **Reached from:** §3 with `?doc=blueprint|crm|agente|flujo|qa|runbook`; tabs. Client-facing: the
  client's "Documentación técnica" module links to the external ones once "listo" (§3).
- **Identifying content:** top bar "Automatización, IA y CRM · uso interno"; `<title>`
  "Automatización Orpheus"; tabs "blueprint", "CRM", "agente IA", "flujo de datos", "QA", "runbook".
- **Sub-documents:**

  | Id                                        | Tab label        | `nombre` / `titulo`                                               | Editor sections                                                                                                                                 | View cover                                                                       |
  | ----------------------------------------- | ---------------- | ----------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
  | `docs.automatizacion.blueprint` (default) | "blueprint"      | "Blueprint de automatización" / "Automation Design Blueprint"     | "01 Sistemas del cliente", "02 Escenarios" (tiles "Operaciones de Make al mes", "Capacidad del plan", "Uso del plan", "Horas ahorradas al mes") | "Auto–matiza"                                                                    |
  | `docs.automatizacion.crm`                 | "CRM"            | "Arquitectura del CRM" / "CRM Architecture"                       | "01 CRM", "02 Objetos y campos", "03 Pipelines", "04 Roles y reportes"                                                                          | "Arqui–tectura"                                                                  |
  | `docs.automatizacion.agente`              | "agente IA"      | "Especificación del agente de IA" / "AI Agent Specification"      | one section per agent (≈25 fields; `<details>` "Borrador de instrucciones del agente")                                                          | "Agen–te"                                                                        |
  | `docs.automatizacion.flujo`               | "flujo de datos" | "Mapa de integraciones y datos" / "Integration & Data Flow Map"   | "01 Sistemas del cliente", "02 Conexiones" (derived), "03 Datos"                                                                                | "Flu–jo"                                                                         |
  | `docs.automatizacion.qa`                  | "QA"             | "Pruebas de automatización" / "Automation QA / Testing" (interno) | "01 Casos de prueba"                                                                                                                            | —                                                                                |
  | `docs.automatizacion.runbook`             | "runbook"        | "Entrega técnica y runbook" / "Technical Handover / Runbook"      | "01 Sistemas del cliente", "02 Operación", "03 Qué hacer si falla", "04 Entrega"                                                                | letter: "01 · Qué te entregamos", "02 · Cómo operarlo", "03 · Accesos y entrega" |

- **Controls (beyond the shell):**

  | Control (exact label or aria-label)                                    | Element                                   | What it does                                                                                                  | Leads to      |
  | ---------------------------------------------------------------------- | ----------------------------------------- | ------------------------------------------------------------------------------------------------------------- | ------------- |
  | "instrucciones .md" (agente tab)                                       | `button[data-act="prompt"]`               | downloads `{cliente}-instrucciones-agente.md`                                                                 | file download |
  | "CSV" (QA tab)                                                         | `button[data-act="csv-qa"]`               | downloads `{cliente}-qa.csv`                                                                                  | file download |
  | "+ sistema" / "quitar sistema"                                         | `button`                                  | systems list; removal blocked when in use: "ese sistema se usa en escenarios o datos; quítalo de ahí primero" | same          |
  | "+ escenario" / "quitar escenario", "+ paso", "↑", "quitar"            | `button` (`↑` is `data-act="subir-paso"`) | scenarios and their steps; "↑" moves a step up                                                                | same          |
  | "+ objeto" / "quitar objeto", "+ campo", "+ pipeline", "+ rol"         | `button` (CRM)                            | CRM objects, fields, pipelines, roles                                                                         | same          |
  | "+ dato"                                                               | `button` (flujo de datos)                 | data rows                                                                                                     | same          |
  | "+ agente" / "quitar agente", "+ fuente", "+ acción", "+ caso"         | `button`                                  | agent spec lists                                                                                              | same          |
  | "generar casos" / "agregar casos de lo nuevo", "+ caso", "quitar caso" | `button` (QA)                             | builds test cases from scenarios and agents; status "N casos nuevos"                                          | same          |
  | "+ falla"                                                              | `button` (runbook)                        | failure playbook rows                                                                                         | same          |
  | "evidencia"                                                            | `a[href="{evidencia}"]` in the QA view    | opens the evidence URL typed by the team                                                                      | external      |

- **States and rules:**
  - Credential scan: if a saved field looks like a secret, the panel shows "Encontré algo que parece
    una credencial y no se puede enviar así: … Bórralo y escribe solo dónde vive (por ejemplo,
    “Bitwarden del cliente”)." and the send button is `disabled`; forcing it: "No se envió: hay algo
    que parece una credencial."
  - The runbook cannot be marked listo until every QA case passes.
  - Formulas: Make operations per month = runs × (steps + 1); hours saved = runs × minutes ÷ 60.
  - Third state "listo" for QA, "listo para el cliente" otherwise; QA skips the confirmation.
- **Source:** `automatizacion-orpheus-sitio.html:176-184, 185-233, 338-423, 424-577, 578-641`.

### `docs.resultados` · Resultados y optimización — `docs.resultados.dashboard`, `.reporte`, `.experimentos`, `.qbr`, `.caso`

- **Role(s):** team; four externo, `experimentos` **interno**; all `direccion` ("ana"). Sampled.
- **Reached from:** §3 with `?doc=dashboard|reporte|experimentos|qbr|caso`; tabs.
- **Identifying content:** top bar "Resultados y optimización · uso interno"; `<title>` "Resultados
  Orpheus"; tabs "dashboard", "reporte mensual", "experimentos", "QBR", "caso de estudio".
- **Sub-documents:**

  | Id                                    | Tab label         | `nombre` / `titulo`                                          | Type · destino                | Editor sections                                     |
  | ------------------------------------- | ----------------- | ------------------------------------------------------------ | ----------------------------- | --------------------------------------------------- |
  | `docs.resultados.dashboard` (default) | "dashboard"       | "Tablero de KPIs" / "KPI Dashboard"                          | externo · dashboard           | "KPIs", "Valores por mes"                           |
  | `docs.resultados.reporte`             | "reporte mensual" | "Reporte mensual" / "Monthly Performance Report"             | externo · entregables         | "KPIs", "Valores por mes", "Reporte de {mes}"       |
  | `docs.resultados.experimentos`        | "experimentos"    | "Bitácora de experimentos" / "Optimization & Experiment Log" | interno · documentos_internos | "01 Experimentos"                                   |
  | `docs.resultados.qbr`                 | "QBR"             | "Revisión trimestral" / "Quarterly Business Review"          | externo · entregables         | "01 Trimestre", "02 Siguiente trimestre"            |
  | `docs.resultados.caso`                | "caso de estudio" | "Caso de estudio" / "Case Study"                             | externo · entregables         | "01 Historia", "02 Resultados", "03 Cita y permiso" |

  Which of "KPIs" / "Valores por mes" appear in the QBR and caso tabs: unclear
  (`resultados-…:410-460`, not read line by line).

- **Controls (beyond the shell):**

  | Control (exact label or aria-label)            | Element                                          | What it does                                   | Leads to      |
  | ---------------------------------------------- | ------------------------------------------------ | ---------------------------------------------- | ------------- |
  | "CSV de datos" (every tab)                     | `button[data-act="csv"]`                         | downloads `{cliente}-kpis.csv`                 | file download |
  | "+ agregar KPI" / "quitar KPI"                 | `button[data-act="agregar-kpi" \| "quitar"]`     | KPI rows                                       | same          |
  | `{mes corto} {año}` (e.g. "nov 2026")          | `button[data-act="mes"]`                         | selects the month being edited                 | same          |
  | "+ mes" / "quitar {mes largo}"                 | `button[data-act="agregar-mes" \| "quitar-mes"]` | adds the next month / removes the selected one | same          |
  | "+ agregar experimento" / "quitar experimento" | `button`                                         | experiment rows                                | same          |

- **States and rules:** KPI progress = (value − base) ÷ (goal − base): "meta alcanzada" with icon ✓ (≥ 1),
  "avanzando" with ↗ (> 0), "atrás de la base" with ↘, "sin datos" with ·. A/B experiments use a two-proportion
  z-test: p < .05 "significativo (95 %)", p < .1 "indicio (90 %)", else "no concluyente". The case
  study has the pendiente "Permiso del cliente para publicar el caso". `documento_id` gets a suffix
  for the monthly report (`-{mes}`) and the QBR (`-{trimestre}`). Third state "listo" for
  experimentos, "listo para el cliente" otherwise.
- **Source:** `resultados-orpheus-sitio.html:170-178, 179-224, 301-381, 382-518, 519-579`.

### `docs.gestion` · Gestión y operación — `docs.gestion.kickoff`, `.timeline`, `.minutas`, `.cambios`, `.aprobaciones`, `.retro`, `.offboarding`

- **Role(s):** team; six externo, `retro` **interno**; default assignee `direccion` ("ana") except
  `offboarding` → `desarrollo` ("socio"). `cliente` reaches the offboarding tab through one portal
  link (§3).
- **Reached from:** §3 with `?doc=kickoff|timeline|minutas|cambios|aprobaciones|retro|offboarding`;
  tabs.
- **Identifying content:** top bar "Gestión y operación · uso interno"; `<title>` "Gestión de
  Proyecto Orpheus"; tabs "kickoff", "timeline", "minutas", "cambios", "aprobaciones", "retro",
  "offboarding"; panel label "Subir al portal · {nombre}" + "lo ve el cliente" or "interno · no lo
  ve el cliente".
- **Sub-documents** (every editor starts with "00 {nombre} · {cliente}" and ends with "— Notas
  internas"):

  | Id                               | Tab label      | `nombre` / `titulo`                                         | Type · destino                                                  | Editor sections                                                                                                                                                                                          | View                                                                               |
  | -------------------------------- | -------------- | ----------------------------------------------------------- | --------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
  | `docs.gestion.kickoff` (default) | "kickoff"      | "Arranque del proyecto" / "Project Kickoff"                 | externo · entregables                                           | "01 Objetivo y alcance" (5), "02 Equipo" (rows × 4), "03 Quién hace qué", "04 Cómo trabajamos" (5)                                                                                                       | 5 slides, cover "Arran–que"                                                        |
  | `docs.gestion.timeline`          | "timeline"     | "Calendario del proyecto" / "Project Roadmap & Timeline"    | externo · entregables                                           | "01 Tareas e hitos" (Fecha de corte (vacío = hoy); per task: Tarea, Fase, Responsable, Estado [Por iniciar / En curso / Hecha / Bloqueada], Inicio, Fin, Depende de, "Es un hito")                       | 3 slides with Gantt                                                                |
  | `docs.gestion.minutas`           | "minutas"      | "Minutas y decisiones" / "Meeting Notes / Decision Log"     | externo · minutas                                               | "01 Juntas" (per meeting: Fecha, Tipo, Asistentes, Temas, Acuerdos, Decisiones, Siguiente junta)                                                                                                         | letter: "Decisiones y pendientes", "Junta del …"                                   |
  | `docs.gestion.cambios`           | "cambios"      | "Solicitudes de cambio" / "Change Request"                  | externo · aprobaciones                                          | "01 Solicitudes de cambio" (Folio `CR-00N`, Fecha, Lo pide, Prioridad, Qué se pide, Por qué, Impacto en el alcance, Días extra, Costo extra (MXN), Estado [Propuesto / Aprobado / Rechazado], Respondió) | cover "Cam–bios"                                                                   |
  | `docs.gestion.aprobaciones`      | "aprobaciones" | "Aprobaciones y comentarios" / "Client Approval & Feedback" | externo · aprobaciones (`documento_id` "aprobaciones-feedback") | "01 Entregables enviados" (Rondas incluidas, Días para responder; per item 8 fields)                                                                                                                     | 2 slides                                                                           |
  | `docs.gestion.retro`             | "retro"        | "Retrospectiva" / "Project Retrospective"                   | interno · documentos_internos                                   | "01 Qué aprendimos", "02 Números del proyecto", "03 Acciones"                                                                                                                                            | 3 slides                                                                           |
  | `docs.gestion.offboarding`       | "offboarding"  | "Cierre y entrega al cliente" / "Client Offboarding"        | externo · entregables                                           | "01 Entrega", "02 Contraseñas", "03 Accesos y permisos", "04 Dominios, archivos y renovaciones", "05 Soporte y pendientes"                                                                               | letter: "Todo queda en tus manos", "Archivos, dominios y costos", "Lo que te toca" |

- **Controls (beyond the shell):**

  | Control (exact label or aria-label)                                                              | Element                                                                                                  | What it does                                                                                                                                                                             | Leads to      |
  | ------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------- |
  | ".ics" (timeline tab)                                                                            | `button[data-act="ics"]`                                                                                 | downloads `{cliente}-proyecto.ics`                                                                                                                                                       | file download |
  | "+ persona" / "+ tarea" / "quitar" / "quitar tarea"                                              | `button`                                                                                                 | kickoff and timeline rows                                                                                                                                                                | same          |
  | "+ junta" / "quitar junta" / "+ acuerdo" / "+ decisión"                                          | `button`                                                                                                 | minutes                                                                                                                                                                                  | same          |
  | "+ nueva solicitud" / "quitar solicitud"                                                         | `button`                                                                                                 | change requests                                                                                                                                                                          | same          |
  | "traerlas"                                                                                       | `button` (aprobaciones), next to "Hay N piezas de diseño, UX/UI o calendario que todavía no están aquí." | imports deliverables from the design, UX/UI and content records                                                                                                                          | same          |
  | "+ entregable"                                                                                   | `button`                                                                                                 | approval rows                                                                                                                                                                            | same          |
  | "+ acción"                                                                                       | `button` (retro)                                                                                         | action rows                                                                                                                                                                              | same          |
  | "+ contraseña" / "usar la lista de accesos" / "mostrar u ocultar"                                | `button` (offboarding, section 02)                                                                       | in-memory password list: add, prefill from the access list, toggle visibility                                                                                                            | same          |
  | "descargar paquete cifrado"                                                                      | `button`, `disabled` until one password exists                                                           | encrypts the passwords (AES-GCM 256, PBKDF2 310,000 × SHA-256) into `{cliente}-accesos-cifrado.html`, downloads it and shows "Clave del paquete. Cópiala ahora: no se vuelve a mostrar." | file download |
  | "+ acceso" / "quitar acceso" (5 checkboxes per access), "+ dominio", "+ archivo", "+ renovación" | `button`                                                                                                 | offboarding lists                                                                                                                                                                        | same          |

- **States and rules:**
  - Passwords are never saved or sent: they live in memory and are wiped on `beforeunload`.
    Encryption needs a secure context; otherwise "este navegador no permite cifrar; abre la página
    desde el sitio (https)".
  - Credential scan on saved fields: "Encontré algo que parece una contraseña o llave en un campo
    que se guarda y se envía: … Bórralo de ahí; las contraseñas van solo en el paquete cifrado del
    offboarding." (send button `disabled`; "No se envió: hay algo que parece una contraseña o
    llave.").
  - Progress of the timeline = done ÷ total tasks that are not milestones; change totals add days
    and cost of "Aprobado" requests only; phases come from the SOW deliverables and the propuesta
    durations.
  - Third state "listo" for retro (no confirmation), "listo para el cliente" otherwise.
- **Source:** `gestion-orpheus-sitio.html:184-192, 193-244, 333-448, 449-606, 607-677`.

### `DOCCAT` kind → template

The portal specs name a template by its catalog key (`docs.<catalog id>`, e.g. `docs.estimacion`,
`docs.seleccion-servicios`, `docs.offboarding`). This spec names it by file and tab, because that is
what the page is; the last column is the final id (`docs.estimacion` = `docs.estimador`,
`docs.seleccion-servicios` = `docs.seleccion`, `docs.offboarding` = `docs.gestion.offboarding`, …).

`DOCCAT` (`portal.html:2184-2231`) has **40 kinds** in 6 groups (comercial 7, estrategia 7, contenido
8, técnico 6, resultados 5, gestión 7; counted from the source). `n` = Spanish name, `t` = title
shown in the portal. URL = `docs/` + file + `?doc=` key.

| #   | `DOCCAT` id             | `n` · `t`                                                         | File (`-orpheus-sitio.html`) | `?doc=`        | Tipo · asignado  | Screen id                       |
| --- | ----------------------- | ----------------------------------------------------------------- | ---------------------------- | -------------- | ---------------- | ------------------------------- |
| 1   | `diagnostico`           | Diagnóstico · Discovery & Diagnostic Report                       | `diagnostico`                | —              | externo · ana    | `docs.diagnostico`              |
| 2   | `oia`                   | OIA · diagnóstico operativo · Operational Intelligence Assessment | `oia`                        | —              | externo · ana    | `docs.oia`                      |
| 3   | `seleccion-servicios`   | Selección de servicios · Service Recommendation & Selection       | `seleccion`                  | —              | externo · ventas | `docs.seleccion`                |
| 4   | `estimacion`            | Estimador de cotización · Pricing & Project Estimator             | `estimador`                  | —              | interno · ventas | `docs.estimador`                |
| 5   | `propuesta`             | Propuesta comercial · Proposal Kit                                | `propuesta`                  | —              | externo · ana    | `docs.propuesta`                |
| 6   | `sow`                   | Alcance del proyecto · Scope of Work                              | `sow`                        | —              | externo · ana    | `docs.sow`                      |
| 7   | `onboarding`            | Kit de bienvenida · Client Onboarding Kit                         | `onboarding`                 | —              | externo · ana    | `docs.onboarding`               |
| 8   | `estrategia-marketing`  | Estrategia de marketing · Marketing Strategy                      | `estrategia-marketing`       | —              | externo · ana    | `docs.estrategia-marketing`     |
| 9   | `estrategia-marca`      | Estrategia de marca · Brand Strategy                              | `marca`                      | `estrategia`   | externo · ana    | `docs.marca.estrategia`         |
| 10  | `identidad-marca`       | Identidad de marca · Brand Identity                               | `marca`                      | `identidad`    | externo · ana    | `docs.marca.identidad`          |
| 11  | `manual-marca`          | Manual de marca · Brand Manual                                    | `marca`                      | `manual`       | externo · ana    | `docs.marca.manual`             |
| 12  | `campaign-brief`        | Estrategia y brief de campaña · Campaign Strategy & Brief         | `crecimiento`                | `campana`      | externo · ana    | `docs.crecimiento.campana`      |
| 13  | `customer-journey`      | Customer journey map · Customer Journey Map                       | `crecimiento`                | `journey`      | externo · ana    | `docs.crecimiento.journey`      |
| 14  | `growth-roadmap`        | Hoja de ruta de crecimiento · Growth Roadmap                      | `crecimiento`                | `roadmap`      | externo · ana    | `docs.crecimiento.roadmap`      |
| 15  | `campanas-contenido`    | Campañas de contenido · Content Strategy                          | `contenido`                  | `campanas`     | externo · ana    | `docs.contenido.campanas`       |
| 16  | `calendario-contenido`  | Calendario de contenido · Content Calendar                        | `contenido`                  | `calendario`   | externo · ana    | `docs.contenido.calendario`     |
| 17  | `guiones-produccion`    | Guiones y frameworks · Content Production Brief                   | `contenido`                  | `guiones`      | interno · prod   | `docs.contenido.guiones`        |
| 18  | `direccion-creativa`    | Dirección creativa · Creative Direction                           | `diseno`                     | `direccion`    | externo · ana    | `docs.diseno.direccion`         |
| 19  | `presentacion-diseno`   | Presentación de diseño · Design Presentation                      | `diseno`                     | `presentacion` | externo · ana    | `docs.diseno.presentacion`      |
| 20  | `presentacion-uxui`     | Presentación UX/UI · Website/App UX/UI Presentation               | `diseno`                     | `uxui`         | externo · ana    | `docs.diseno.uxui`              |
| 21  | `design-system`         | Design system · Design System                                     | `diseno`                     | `sistema`      | externo · socio  | `docs.diseno.sistema`           |
| 22  | `motion-brief`          | Brief de motion design · Motion Design Brief                      | `diseno`                     | `motion`       | interno · prod   | `docs.diseno.motion`            |
| 23  | `automation-blueprint`  | Blueprint de automatización · Automation Design Blueprint         | `automatizacion`             | `blueprint`    | externo · socio  | `docs.automatizacion.blueprint` |
| 24  | `crm-architecture`      | Arquitectura del CRM · CRM Architecture                           | `automatizacion`             | `crm`          | externo · socio  | `docs.automatizacion.crm`       |
| 25  | `ai-agent-spec`         | Especificación del agente de IA · AI Agent Specification          | `automatizacion`             | `agente`       | externo · ana    | `docs.automatizacion.agente`    |
| 26  | `data-flow-map`         | Mapa de integraciones y datos · Integration & Data Flow Map       | `automatizacion`             | `flujo`        | externo · socio  | `docs.automatizacion.flujo`     |
| 27  | `automation-qa`         | Pruebas de automatización · Automation QA / Testing               | `automatizacion`             | `qa`           | interno · socio  | `docs.automatizacion.qa`        |
| 28  | `runbook`               | Entrega técnica y runbook · Technical Handover / Runbook          | `automatizacion`             | `runbook`      | externo · socio  | `docs.automatizacion.runbook`   |
| 29  | `kpi-dashboard`         | Tablero de KPIs · KPI Dashboard                                   | `resultados`                 | `dashboard`    | externo · ana    | `docs.resultados.dashboard`     |
| 30  | `reporte-mensual`       | Reporte mensual · Monthly Performance Report                      | `resultados`                 | `reporte`      | externo · ana    | `docs.resultados.reporte`       |
| 31  | `experiment-log`        | Bitácora de experimentos · Optimization & Experiment Log          | `resultados`                 | `experimentos` | interno · ana    | `docs.resultados.experimentos`  |
| 32  | `qbr`                   | Revisión trimestral · Quarterly Business Review                   | `resultados`                 | `qbr`          | externo · ana    | `docs.resultados.qbr`           |
| 33  | `caso-estudio`          | Caso de estudio · Case Study                                      | `resultados`                 | `caso`         | externo · ana    | `docs.resultados.caso`          |
| 34  | `kickoff`               | Arranque del proyecto · Project Kickoff                           | `gestion`                    | `kickoff`      | externo · ana    | `docs.gestion.kickoff`          |
| 35  | `timeline`              | Calendario del proyecto · Project Roadmap & Timeline              | `gestion`                    | `timeline`     | externo · ana    | `docs.gestion.timeline`         |
| 36  | `minutas`               | Minutas y decisiones · Meeting Notes / Decision Log               | `gestion`                    | `minutas`      | externo · ana    | `docs.gestion.minutas`          |
| 37  | `cambios`               | Solicitudes de cambio · Change Request                            | `gestion`                    | `cambios`      | externo · ana    | `docs.gestion.cambios`          |
| 38  | `aprobaciones-feedback` | Aprobaciones y comentarios · Client Approval & Feedback           | `gestion`                    | `aprobaciones` | externo · ana    | `docs.gestion.aprobaciones`     |
| 39  | `retro`                 | Retrospectiva · Project Retrospective                             | `gestion`                    | `retro`        | interno · ana    | `docs.gestion.retro`            |
| 40  | `offboarding`           | Cierre y entrega al cliente · Client Offboarding                  | `gestion`                    | `offboarding`  | externo · socio  | `docs.gestion.offboarding`      |
| —   | (not in `DOCCAT`)       | Catálogo y hoja de precios                                        | `precios`                    | —              | —                | `docs.precios`                  |

## 3. Navigation edges

Portal screen ids and their roles are taken from the sibling specs (`mock-portal-team.md`,
`mock-portal-ventas.md`, `mock-portal-produccion.md`, `mock-portal-client.md`), not re-derived here;
the link labels and line numbers were checked against `portal.html`. Those specs write the target as
`docs.<catalog id>`; the final id is the "Screen id" column of the table above (`docs.{kind}` below).
Every portal → template edge opens a **new tab**; edges between templates stay in the same tab.

```
equipo.documentos -> docs.{kind} | via: "abrir" (card "Comercial y arranque": diagnostico, seleccion-servicios, estimacion, propuesta, sow, onboarding and the secondary oia) | role: direccion, desarrollo, produccion | when: always
equipo.documentos -> docs.precios | via: "abrir" (row "Catálogo y hoja de precios") | role: direccion, desarrollo, produccion | when: always
equipo.documentos -> docs.{kind} | via: "{DOCCAT[kind].t}" (link text in tables "01 · Servicios" and "02 · Membresías", e.g. "Brand Strategy") | role: direccion, desarrollo, produccion | when: always
equipo.documentos -> docs.gestion.{tab} | via: "abrir" (card "03 · Transversales de gestión y operación") | role: direccion, desarrollo, produccion | when: always
equipo.documentos -> docs.resultados.{tab} | via: "abrir" (card "04 · Resultados y portafolio") | role: direccion, desarrollo, produccion | when: always
ventas.tarifas -> docs.{kind} | via: "abrir" (card "Documentos comerciales", same 7 rows as "Comercial y arranque") | role: ventas | when: always
ventas.tarifas -> docs.precios | via: "abrir" (row "Catálogo y hoja de precios") | role: ventas | when: always
equipo.carpeta.documentos -> docs.{kind} | via: "abrir plantilla" (document card) | role: direccion, desarrollo, produccion | when: the document card has a template (d.formato)
equipo.carpeta.documentos -> docs.{kind} | via: "ver" (optional and library rows, next to "incluir") | role: direccion, desarrollo, produccion | when: the document is not yet in the client's list
equipo.carpeta.documentos -> docs.oia | via: "ver plantilla" (secondary card, next to "incluir en este cliente") | role: direccion, desarrollo, produccion | when: oia not yet included
produccion.carpeta.archivos -> docs.{kind} | via: "abrir" (team document tile, portal.html:2942) | role: direccion, desarrollo, produccion | when: the document is past "por llenar" (per mock-portal-produccion.md)
equipo.cobranza -> docs.gestion.offboarding | via: "abrir plantilla" (portal.html:1210) | role: direccion | when: a client is cancelled and its offboarding is not delivered (per mock-portal-team.md)
cliente.documentacion -> docs.automatizacion.{tab} | via: "abrir" | role: cliente | when: technical document is external and its estado is listo (portal.html:2622)
cliente.aviso.cancelado -> docs.gestion.offboarding | via: "abrir Client Offboarding" | role: cliente | when: service cancelled and offboarding delivered (portal.html:1149)
docs.estimador -> docs.precios | via: "catálogo de precios" | role: team | when: always
docs.estimador -> docs.seleccion | via: "Ver la selección" | role: team | when: the estimate was built from the client's selection
docs.estimador -> docs.seleccion | via: "selección de servicios" | role: team | when: the estimate was built from the diagnóstico's route
docs.seleccion -> docs.estimador | via: "ir al estimador" | role: team | when: always
docs.{stem} -> docs.{stem}.{tab} | via: tab label (e.g. "minutas", "QA", "design system") | role: team | when: multi-document files; the URL does not change
docs.{any} -> docs.{any} (other client) | via: "{cliente}" pill | role: team | when: more than one diagnóstico saved
docs.diagnostico -> docs.diagnostico (new record) | via: "+ nuevo diagnóstico" | role: team | when: always
docs.oia -> docs.oia (new record) | via: "+ nuevo OIA" | role: team | when: always
docs.onboarding -> external (calendar.google.com) | via: "kickoff a Google Calendar" / "junta semanal a Google Calendar" | role: team | when: kickoff date set
docs.onboarding -> external (wa.me) | via: "abrir en WhatsApp" | role: team | when: WhatsApp number set
docs.{14 sendable templates, docs.precios} -> external (hook.us2.make.com) | via: "subir como …" / "sí, enviar" / "enviar al portal" / "publicar en el sitio" | role: team | when: see docs.shell
docs.{any} -> portal | via: (none) | role: — | when: never — no template links back to the portal
```

"team" on template-internal edges = whoever opened the page; the templates have no roles.

## 4. Data touched

**Storage keys (local mode) / endpoints (API mode).** Record id = diagnóstico id unless noted.

| Collection (`orpheus-<name>` · `{API_URL}/<name>`)                                  | Written by                                                       | Read by                                                    |
| ----------------------------------------------------------------------------------- | ---------------------------------------------------------------- | ---------------------------------------------------------- |
| `diagnosticos`                                                                      | `diagnostico` (also `DELETE`)                                    | every template except `precios` and `oia`                  |
| `oia` (own ids `oia-…`)                                                             | `oia` (also `DELETE`)                                            | `oia`                                                      |
| `selecciones`                                                                       | `seleccion`                                                      | `estimador`                                                |
| `estimaciones`                                                                      | `estimador`                                                      | `estimador`                                                |
| `propuestas`                                                                        | `propuesta`; `estimador` ("mandar precios a la propuesta")       | `sow`, `onboarding`, `gestion`, `estimador`                |
| `sows`                                                                              | `sow`                                                            | `onboarding`, `gestion`, `diseno`                          |
| `onboardings`                                                                       | `onboarding`                                                     | `gestion`                                                  |
| `estrategias`                                                                       | `estrategia-marketing`                                           | `marca`, `crecimiento`, `contenido`, `diseno`              |
| `marcas`                                                                            | `marca`                                                          | `automatizacion`, `contenido`, `diseno`                    |
| `crecimiento`                                                                       | `crecimiento`                                                    | `resultados`                                               |
| `contenidos`                                                                        | `contenido`                                                      | `crecimiento`, `diseno`, `gestion`                         |
| `disenos`                                                                           | `diseno`                                                         | `gestion`                                                  |
| `tecnicos`                                                                          | `automatizacion`                                                 | `gestion`                                                  |
| `resultados`                                                                        | `resultados`                                                     | `resultados`                                               |
| `proyectos`                                                                         | `gestion`                                                        | `gestion`                                                  |
| `config` — ids `precios`, `tarifas`                                                 | `precios` (`precios`), `estimador` (`tarifas`)                   | `estimador`, `seleccion`, `diagnostico`, `oia` (`precios`) |
| `{API_URL}/archivos` (API mode only; local mode stores data URLs inside the record) | `diagnostico` (evidence, also `DELETE ?url=`), `diseno` (images) | —                                                          |

**Fields common to sendable documents:** `estado` ("borrador" / "revision" / "listo"), `version`,
`enviado_v`, `asignado` ("ana" / "socio" / "prod" / "ventas"), `autor`, `actualizado`, `notas`. In
multi-document files they live per sub-document under `docs.<key>`; in `propuesta` and `oia` under
`portal`.

**Webhook payload** (`documento.subir`): `evento`, `id_envio`, `estado`, `cliente_id`, `cliente`,
`documento_id`, `titulo`, `plantilla`, `tipo`, `destino` ("aprobaciones", "entregables",
"formularios", "minutas", "calendario", "dashboard", "documentos_internos"), `visible_cliente`,
`publicar_cliente`, `asignado`, `rol`, `autor`, `revisor`, `version`, `fecha`, `pendientes`,
`contenido`, `archivo_nombre`. `precios` sends `precios.actualizar` with `fecha` and `precios`.

**Price catalog** (`CATALOGO_BASE`, version "2026.1", IVA 16, `hora_extra` 2500; MXN before IVA,
scenario A – B): SRV-01 Diagnóstico estratégico 7,500 – 9,500 · SRV-02 Estrategia de marca y
posicionamiento 26,000 – 35,000 · SRV-03 Estrategia y producción de contenido 12,000 – 15,000 ·
SRV-04 CRM y seguimiento comercial 25,000 – 32,000 · SRV-05 Automatización e integración 15,000 –
25,000 · SRV-06 Growth Strategy 9,000 – 12,000 · SRV-07 Agentes de IA y asistentes conversacionales
25,000 – 45,000 · SRV-08 Operational Intelligence Assessment (OIA) 6,500 (remoto) / 10,500
(presencial) · SRV-09-1 Plataforma web a la medida · nivel bajo 40,000 – 55,000 · SRV-09-2
Plataforma web a la medida · nivel medio 80,000 – 120,000 · MEM-01 Strategy & Growth Direction 9,500
– 12,000 al mes · MEM-02 Marketing, Content & Positioning 12,000 – 16,000 · MEM-03 Commercial
Growth, CRM & Automation 12,500 – 17,000. **Five files repeat it:** `precios:178` (the editable
source), `estimador:120`, `seleccion:198`, `diagnostico:317`, `oia:214`.

## 5. Observations

1. **Templates and portal share no data in the mock.** The portal keeps its demo state in
   `localStorage["orpheus-portal-demo-v12"]` and never reads `orpheus-diagnosticos` or any other
   template key; no template uses `postMessage`, `window.opener` or the URL hash. Opening "abrir
   plantilla" from a client's folder does **not** open that client: the template lists whatever
   diagnósticos exist in the browser (normally none → the example). A document's state in the portal
   only changes with the portal's own buttons "mandar a revisión" / "marcar listo"
   (`portal.html:2297, 3105-3110`). The header comments describe the intended loop (template → Make
   webhook → portal); nothing in the mock implements the return leg.
2. **Real external webhook, hard-coded.** 15 files (all but `diagnostico`) and the portal carry the
   same live URL `https://hook.us2.make.com/<redacted>`. Any click on "subir
   como …", "sí, enviar", "enviar al portal" or "publicar en el sitio" posts document data to it.
   Tests must stub that host. Other outbound requests: Google Fonts (`<link>` in every file; dynamic
   in `marca`), Google Calendar and wa.me links (`onboarding`).
3. **The example can be sent.** In variant B and in `estimador` the send button stays enabled in
   example mode and `enviar()` / `subir()` have no `ejemplo` guard, so "[Ejemplo] Panadería La
   Espiga" would be posted to Make and a record with id `ejemplo` written. Variant A (`propuesta`,
   `oia`) disables the button ("El ejemplo no se envía").
4. **Three send implementations that disagree.** Variant B confirms before publishing to the client,
   offers "descargar JSON" and treats any HTTP 2xx as success; variant A has no confirmation, no
   download and needs `{ok:true}` in the response; `estimador` has no confirmation and no assignee.
   "Lo llena" lists roles ("fundadora", "cofundador", "produccion") in variant B and names ("Ana
   Sofía Urrutia", "Daniel Colin", "Equipo de ventas") in variant A; `prod` is missing in A,
   `ventas` is missing in B (except `seleccion`). The third state has five labels ("listo para
   activar", "listo para el cliente", "listo para entregar", "listo para producción", "listo").
5. **`diagnostico` cannot be sent to the portal** although `DOCCAT` marks it externo: no webhook, no
   state/version panel; it only offers copy and print. It also has no example mode, a different
   status wording ("guardado solo en este navegador") and a different client-pill attribute
   (`data-act="abrir"` instead of `data-act="cliente"`). `oia` is the only template with URL
   parameters for the client (`?cliente=`, `?vista=cliente`, `?ejemplo=1`) and the portal does not
   use them; `?cliente=x` silently creates and saves a new OIA.
6. **Dead or decorative controls.** `propuesta`: "acepta la propuesta →" on the last slide is a
   `<span>`. `estimador`: no way to print or export. `precios` is reachable only from two portal
   rows and from `estimador`; it is not a `DOCCAT` kind, so it never appears in a client's folder.
   No template has a link back to the portal or to the other templates of its own flow (only
   `estimador` ↔ `seleccion` and `estimador` → `precios`, all in the same tab).
7. **Titles differ between portal and template.** `campanas-contenido`: portal "Content Strategy",
   template "Content Campaigns". `guiones-produccion`: portal "Content Production Brief", template
   "Scripts & Frameworks". `diagnostico`: portal "Discovery & Diagnostic Report", page "Discovery &
   Commercial Diagnostic". Skipped section numbers: `sow` editor has no "03";
   `estrategia-marketing` editor has no "01" or "10".
8. **Price catalog copied into five files** (§4). `estimador`, `seleccion` and `diagnostico` hold
   identical copies; `precios` adds `estimado:true` to SRV-09-1 and SRV-09-2; `oia` words the
   SRV-02 scope differently ("…posicionamiento y mensajes clave" without "e identidad visual"). The
   same codes also appear in `planes.html` and in the portal (`MATRIZ`, `TARIFAS`). A price change
   has to touch all of them; `estimador`, `seleccion`, `diagnostico` and `oia` soften this by
   overlaying the saved `config/precios`.
9. **Small inconsistencies.** `estimador`'s example notice lost a word ("En cuanto llenes el de un
   cliente"). `estimador` says the review task goes to "Daniel Colin" while its payload sets
   `revisor:"ana"`. `seleccion`'s header comment lists `/estrategias` and `estrategia-marketing`'s
   lists `/propuestas`, but neither loads them. Autosave delays differ (600 / 700 / 800 / 900 ms)
   and so do print delays (0 / 50 / 300 / 400 ms). Save-error text differs ("no se pudo guardar",
   "…; revisa la conexión", "…; revisa tu conexión", "…o el tamaño de los logos").
10. **Things an e2e test has to handle:** `window.print()` (stub it), clipboard writes with a manual
    fallback (`diagnostico`, `oia`, `onboarding`), file downloads (JSON, CSV, `.ics`, `.md`, `.css`,
    encrypted HTML), file inputs (`diagnostico`, `diseno`, `marca`), the `beforeunload` prompt of
    `diagnostico` with unsaved changes, and `crypto.subtle` needing a secure context
    (`gestion` offboarding). To leave example mode a test must first create a diagnóstico in
    `docs.diagnostico` (or seed `localStorage["orpheus-diagnosticos"]`).
11. **Demo scaffolding:** the built-in example client in 13 templates, the fictitious OIA case
    ("Ejemplo (caso ficticio)"), example hourly costs in `estimador`, drawn sample images in
    `diseno`, invented numbers in `resultados`, and `API_URL = ""` / `AUTH_HEADERS = {}` everywhere.
12. **`DOCCAT` count.** The brief for this spec expected about 28 kinds; the source has 40 keys
    (`portal.html:2186-2230`), one row each in the table of §2. 8 kinds have a file of their own; the
    other 32 are tabs of 7 files.
