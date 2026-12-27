# Mock · Public site (landing, Client Brief, plans and contracting)

> Source: `mocks/pagina-web-actualizada-3/index.html:766-2304`, `planes.html:204-524`,
> `js/tarifas.js:1-43` · mock version `1798060652-a437` (23 Dec 2026), `orpheus-mocks` commit `5ef9f33`

Line numbers are those of the files in the mocks repo. All screens in this file are visible to
`publico` (nobody is signed in on these pages; there is no session logic in either file).

## 1. Overview

The public site is two static pages that share one price catalog (`js/tarifas.js`):

- `index.html` is a one-page landing: a sticky header, a full-screen menu overlay, seven sections
  (`#portada`, `#enfoque`, `#casos`, `#equipo`, `#servicios`, `#planes`, `#contacto`) and a footer
  that lives inside `#contacto`. It also holds the **Client Brief**, a full-screen overlay with an
  intro, six form steps, an agenda step and a thank-you screen. The brief is the only lead form of
  the site and it posts to a real Make webhook.
- `planes.html` is the full plans catalog (memberships, services, conditions, terms) plus the
  **contracting dialog** (`<dialog id="dlg">`), a three-step checkout: customer data, payment
  window, invitation. Confirming posts to the same Make webhook and writes to `localStorage`.

Both pages link to `portal.html` (login and account activation, documented in the portal spec).
Target ids used here for the portal: `acceso.acceso` (`portal.html`, which shows the login when
there is no session, `portal.html:1261-1262`) and `acceso.activar` (`portal.html#activar`).

External dependencies loaded at run time: Google Fonts, and on the landing GSAP 3.12.5 plus
ScrollTrigger from cdnjs (`index.html:2017-2018`). Without GSAP, or with
`prefers-reduced-motion: reduce`, the landing is fully static and every control still works
(`index.html:2024`).

## 2. Screens

### `public.home` · Landing page (shell and header)

- **Role(s):** publico.
- **Reached from:** direct URL `index.html`; `planes.catalogo` via logo "Orpheus Studio, inicio" and
  via "sitio" (footer); `planes.checkout.listo` via "volver al sitio". The header nav of
  `planes.html` lands directly on sections (listed under each section).
- **Identifying content:** `<title>` "Orpheus Studio Portafolio (Copy)" (`index.html:2`); visually
  hidden h1 "Orpheus Studio. Rooted in creativity, driven by innovation."; header button "menú";
  header pill "agenda tu diagnóstico".
- **Sections:** in page order
  - `#portada` hero and positioning (`index.html:789-901`).
  - `.transicion` decorative scroll transition, `aria-hidden`, texts "sigue bajando", "Del
    diagnóstico a la ejecución", "Enfoque y metodología". Only displayed when GSAP is running
    (`.transicion{display:none}` unless `html.js-motion`, `index.html:148-149`, `904-912`).
  - `#enfoque` (`915-959`), `#casos` (`962-1391`), `#equipo` (`1394-1448`), `#servicios`
    (`1451-1519`), `#planes` (`1522-1545`), `#contacto` with the footer (`1547-1570`).
  - Overlays, hidden by default: `#menu-principal` (`774-785`) and `#brief` (`1573-1585`).
- **Controls:** header `header.topbar`, sticky, present over every section.

  | Control (exact label or aria-label)                                      | Element                                                              | What it does                                                                                                               | Leads to                                          |
  | ------------------------------------------------------------------------ | -------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------- |
  | Logo, img alt "Orpheus Studio, inicio"                                   | `a.marca[href="#portada"]`                                           | Scrolls to the top section                                                                                                 | `public.home#portada`                             |
  | "menú" (accessible name "Abrir menú"; the visible word is `aria-hidden`) | `button.menu-btn`, `aria-controls="menu-principal"`, `aria-expanded` | Opens the menu overlay, sets `aria-expanded="true"`, locks page scroll (`html.mn-bloq`), focuses "Cerrar menú" after 60 ms | `public.menu`                                     |
  | "acceso clientes"                                                        | `a.acceso-link[href="portal.html"]`                                  | Navigates to the portal                                                                                                    | `acceso.acceso`                                   |
  | "agenda tu diagnóstico"                                                  | `a.pill.pill--cta[data-brief][href="#contacto"]`                     | Click is intercepted (`preventDefault`), opens the Client Brief overlay. The URL hash does not change                      | `brief.intro` (or the step the brief was left on) |

- **States and rules:**
  - Width ≤ 520px: the header link "acceso clientes" is hidden (`.top-acc .acceso-link{display:none}`,
    `index.html:759`). The portal stays reachable from the menu and the footer.
  - Width ≤ 560px: the word "menú" is hidden and only the two-line icon shows (`index.html:760`);
    the accessible name stays "Abrir menú". Width ≤ 860px: the menu button moves to the right end
    (`index.html:758`).
  - There is no inline navigation in the landing header at any width. The CSS still has `.nav` and
    `.planes-link` rules (`index.html:64-76`) but no element uses them. All section navigation goes
    through `public.menu`.
  - Anchor navigation is smooth-scrolled (`html{scroll-behavior:smooth}`, `index.html:28`). The
    element targeted by the hash gets a temporary outline when it is a case, project or the
    production showcase (`.caso:target,.proy:target,.showcase:target`, `index.html:493`).
  - With GSAP active the hero deck is pinned while scrolling (ScrollTrigger `end: "+=224%"`) and so
    is the transition block (`end: "+=160%"`) (`index.html:2046-2047`, `2057-2060`), so the page
    needs more scrolling than without it. Anchors still resolve.
- **Source:** `index.html:766-772` (header), `787-1571` (`<main>`), `2019-2207` (motion).

### `public.menu` · Menú principal (overlay)

- **Role(s):** publico.
- **Reached from:** `public.home` via "menú" (accessible name "Abrir menú").
- **Identifying content:** `role="dialog"`, `aria-label="Menú principal"`; column labels "Menú",
  "Accesos rápidos", "Casos recientes"; footer pills "01 · Querétaro, México", "02 · Build today, to
  inspire tomorrow.", "03 · © 2026 Orpheus Studio".
- **Sections:**
  - Top row: logo (clone of the header image, alt "Orpheus Studio") and the close button.
  - "Menú": six large links. "Accesos rápidos": four links. "Casos recientes": five links.
  - Footer: three static pills (not interactive).
- **Controls:**

  | Control (exact label or aria-label)       | Element                                 | What it does                                          | Leads to                                 |
  | ----------------------------------------- | --------------------------------------- | ----------------------------------------------------- | ---------------------------------------- |
  | "Cerrar menú"                             | `button.mn-x[data-mn-cerrar]`           | Closes the menu, returns focus to the menu button     | `public.home` (same scroll position)     |
  | Dark veil behind the panel (no label)     | `div.mn-velo[data-mn-cerrar]`           | Same as "Cerrar menú"                                 | `public.home`                            |
  | Key `Escape`                              | document keydown                        | Same as "Cerrar menú"                                 | `public.home`                            |
  | Key `Tab` / `Shift+Tab`                   | document keydown                        | Focus is trapped inside the menu (wraps first ↔ last) | —                                        |
  | Logo, aria-label "Orpheus Studio, inicio" | `a.mn-marca[href="#portada"]`           | Closes the menu, scrolls to top                       | `public.home#portada`                    |
  | "Nosotros"                                | `a[href="#equipo"]`                     | Closes the menu, scrolls                              | `public.home#equipo`                     |
  | "Servicios"                               | `a[href="#servicios"]`                  | Closes the menu, scrolls                              | `public.home#servicios`                  |
  | "Portafolio"                              | `a[href="#casos"]`                      | Closes the menu, scrolls                              | `public.home#casos`                      |
  | "Planes"                                  | `a[href="planes.html"]`                 | Navigates                                             | `planes.catalogo`                        |
  | "Metodología"                             | `a[href="#enfoque"]`                    | Closes the menu, scrolls                              | `public.home#enfoque`                    |
  | "Contacto"                                | `a[href="#contacto"]` (no `data-brief`) | Closes the menu, scrolls. Does not open the brief     | `public.home#contacto`                   |
  | "Agenda tu diagnóstico"                   | `a[data-brief][href="#contacto"]`       | Closes the menu and opens the Client Brief            | `brief.intro`                            |
  | "Acceso clientes"                         | `a[href="portal.html"]`                 | Navigates                                             | `acceso.acceso`                          |
  | "Planes y membresías"                     | `a[href="planes.html"]`                 | Navigates                                             | `planes.catalogo`                        |
  | "Términos y condiciones"                  | `a[href="planes.html#terminos"]`        | Navigates to the terms section                        | `planes.terminos`                        |
  | "Hergom Chimenea"                         | `a[href="#caso-hergom"]`                | Closes the menu, scrolls to the case                  | `public.home#casos` (`#caso-hergom`)     |
  | "La Zona"                                 | `a[href="#caso-lazona"]`                | idem                                                  | `public.home#casos` (`#caso-lazona`)     |
  | "Eurocantos"                              | `a[href="#caso-eurocantos"]`            | idem                                                  | `public.home#casos` (`#caso-eurocantos`) |
  | "DopMe"                                   | `a[href="#proy-dopme"]`                 | idem                                                  | `public.home#casos` (`#proy-dopme`)      |
  | "TrainOn"                                 | `a[href="#proy-trainon"]`               | idem                                                  | `public.home#casos` (`#proy-trainon`)    |

- **States and rules:**
  - Closed state: `.mn` has `visibility:hidden; pointer-events:none` and `aria-hidden="true"`
    (`index.html:715-717`, `774`), so its links exist in the DOM but cannot be clicked or focused.
    Open state: class `abierto`, `aria-hidden="false"`, `html.mn-bloq` (page scroll locked).
  - Every `<a>` inside the menu closes it on click (`index.html:2255`). The large links are in
    title case in the DOM ("Nosotros"); the small links are upper-cased by CSS only.
  - Closing plays a 560 ms animation (class `cerrando`) unless reduced motion is on.
  - `window.lenis` is referenced (`index.html:2242`, `2249`) but never defined in the mock: no effect.
- **Source:** markup `index.html:774-785`; script `index.html:2230-2266`; CSS `709-761`.

### `public.home#portada` · Portada y posicionamiento

- **Role(s):** publico.
- **Reached from:** page load of `index.html`; `public.home` via logo "Orpheus Studio, inicio";
  `public.menu` via logo; `public.home#contacto` via "volver arriba".
- **Identifying content:** labels "Portafolio conjunto · 2026" and "Querétaro, México · remoto en
  todo el país"; lead "Somos estrategia de marketing e innovación curada y humana."; "La IA es
  herramienta. El criterio es nuestro."; ledger headings "Estudio", "Clientes seleccionados",
  "Líneas de servicio".
- **Sections:**
  - Hero wordmark (decorative, `aria-hidden`): "Rooted in creativity, driven by innovation." with
    three photo tags "estrategia", "contenido", "ia".
  - Project deck, `aria-label="Proyectos destacados"`: eight stacked cards, a left label
    "Proyecto" + client name (starts as "Hergom Chimenea") and a right counter "Proyectos"
    "01 / 08".
  - Ledger "Estudio": "Ana Sofía Urrutia", "CEO y brand strategist", "Daniel Colin · socio
    desarrollador", "Renzu Media · producción audiovisual", "En operación desde nov 2025".
  - Ledger "Clientes seleccionados": "Hergom Chimenea", "Eurocantos", "La Zona Bienes Raíces",
    "Grupo BLOCK", "Coliving para adultos mayores".
  - Ledger "Líneas de servicio" (static pills): "1 Estrategia", "2 Contenido", "3 IA",
    "4 Automatización", "5 Desarrollo", "6 Marca".
  - Positioning text: "Unimos creatividad con herramientas de IA para que tu negocio dé el siguiente
    paso sin perder su esencia."
- **Controls:**

  | Control (exact label or aria-label)                           | Element                                                                    | What it does                       | Leads to                                  |
  | ------------------------------------------------------------- | -------------------------------------------------------------------------- | ---------------------------------- | ----------------------------------------- |
  | Deck card "Caso 01 · Hergom Chimenea · venta asistida por IA" | `a.deck-card[href="#caso-hergom"]`, `data-cliente="Hergom Chimenea"`       | Scrolls to the case                | `public.home#casos` (`#caso-hergom`)      |
  | Deck card "Caso 02 · La Zona · reels con muebles por IA"      | `a.deck-card[href="#caso-lazona"]`, `data-cliente="La Zona Bienes Raíces"` | idem                               | `public.home#casos` (`#caso-lazona`)      |
  | Deck card "Caso 03 · Eurocantos · almacén ⇄ ventas en monday" | `a.deck-card[href="#caso-eurocantos"]`                                     | idem                               | `public.home#casos` (`#caso-eurocantos`)  |
  | Deck card "Producción 04 · Producción · video · fotografía"   | `a.deck-card[href="#produccion"]`, `data-cliente="Renzu Media"`            | Scrolls to the production showcase | `public.home#casos` (`#produccion`)       |
  | Deck card "App 05 · DopMe · app · adopción de perros"         | `a.deck-card[href="#proy-dopme"]`                                          | Scrolls to the project             | `public.home#casos` (`#proy-dopme`)       |
  | Deck card "App 06 · TicketSaver · app"                        | `a.deck-card[href="#proy-ticketsaver"]`                                    | idem                               | `public.home#casos` (`#proy-ticketsaver`) |
  | Deck card "App 07 · CandyLabs · app"                          | `a.deck-card[href="#proy-candylabs"]`                                      | idem                               | `public.home#casos` (`#proy-candylabs`)   |
  | Deck card "App 08 · TrainOn · app · fitness"                  | `a.deck-card[href="#proy-trainon"]`                                        | idem                               | `public.home#casos` (`#proy-trainon`)     |
  | "Enfoque y metodología"                                       | `a.senal.senal--link[href="#enfoque"]`                                     | Scrolls to the next section        | `public.home#enfoque`                     |

- **States and rules:**
  - The card titles are split with `<br>` inside the word ("Hergom<br>Chimenea", "Euro<br>cantos",
    "Produc<br>ción"), so `textContent` has no space ("HergomChimenea"). Select cards by `href`.
  - The cards are absolutely positioned on top of each other. Each one is shifted down 30% of its
    height per position and fades out: a card more than about 3.9 positions from the front has
    `opacity:0` but stays in the DOM and in the tab order (`index.html:124-126`). Only the front card
    is fully uncovered.
  - With GSAP: the deck is pinned while scrolling and the front card advances from 01 to 08; the
    left label and the counter follow (`cards[k].dataset.cliente`, "0N", `index.html:2030-2048`).
    Without GSAP the order is fixed with "Hergom Chimenea" in front.
  - Width ≤ 860px: the deck switches to a normal-flow grid and is not resized by script
    (`index.html:139-145`, `1593`).
- **Source:** `index.html:789-901`; deck sizing script `1587-1604`; deck motion `2029-2048`.

### `public.home#enfoque` · Enfoque y metodología

- **Role(s):** publico.
- **Reached from:** `public.home#portada` via "Enfoque y metodología"; `public.menu` via
  "Metodología"; scroll.
- **Identifying content:** h2 "Primero entendemos tu negocio. Después creamos."; signal
  "Enfoque y metodología" with note "4 estaciones"; quote "Con raíces, sin miedo al cambio."
- **Sections:**
  - Two modes: "Pensamiento estratégico" and "Ejecución", each with one paragraph.
  - Ordered route of four stations: "01 Diagnóstico" ("métricas · flujo del cliente · entrevistas"),
    "02 Estrategia" ("propuesta · prioridades · ruta"), "03 Ejecución" ("contenido · IA · Make ·
    apps"), "04 Acompañamiento" ("membresía mensual").
- **Controls:** none. The section has no links or buttons.

  | Control (exact label or aria-label) | Element | What it does | Leads to |
  | ----------------------------------- | ------- | ------------ | -------- |
  | —                                   | —       | —            | —        |

- **States and rules:** none.
- **Source:** `index.html:915-959`.

### `public.home#casos` · Casos de estudio ("Trabajo reciente")

- **Role(s):** publico.
- **Reached from:** `public.menu` via "Portafolio" and via the five "Casos recientes" links;
  `public.home#portada` via the eight deck cards; `planes.catalogo` via "portafolio" (header nav);
  scroll.
- **Identifying content:** h2 "Trabajo reciente"; signal "Casos de estudio"; caption "Proyectos que
  combinan estrategia, contenido, IA, automatización y desarrollo. Cada uno lleva las líneas que
  usó."; the four line headings below.
- **Sections:**
  - Index `nav[aria-label="Líneas de trabajo"]` with four links (`index.html:972-977`).
  - **Línea 1** `#cat-estrategia` (`979-1067`): label "Línea 1 · 3 casos", h3 "Estrategia,
    innovación y transformación empresarial". Three case cards (`article.caso`), each with a media
    cover, h3, label, line tags, a lead and a "Reto / Solución / Resultado" list:
    - `#caso-hergom` "Hergom Chimenea" · "Grupo BLOCK · 2026" · tags estrategia, IA, automatización.
      Cover: four phone screenshots "Bandeja", "Primera respuesta", "Filtro", "Paso al equipo".
    - `#caso-lazona` "La Zona" · "Bienes raíces · 2026" · tags contenido, IA, automatización.
      Cover: three videos "Patio", "Sala", "Comedor" and a sound button.
    - `#caso-eurocantos` "Eurocantos" · "2026" · tags estrategia, automatización, desarrollo.
      Cover: a five-photo carousel.
  - **Línea 2** `#cat-marketing` (`1069-1209`): label "Línea 2 · 9 disciplinas", h3 "Marketing,
    contenido y posicionamiento". Static list of nine disciplines ("01 Estrategia de marketing y
    comunicación" … "09 Animación y recursos visuales"). Then the showcase `#produccion`
    (`1086-1208`): label "Producción · Renzu Media", h3 "Producción y trabajos", filter buttons, a
    definition list of the five categories, a band ("Hecho para negocios que ya decidieron crecer",
    "Para: video fotografía contenido campañas") and a horizontal row of 23 photos.
  - **Línea 3** `#cat-ia` (`1211-1266`): label "Línea 3 · 4 proyectos", h3 "Inteligencia artificial
    y automatización". Four static project cards (`article.proy`): `#proy-pathos` "PATHOS",
    `#proy-prospectos` "Pipeline de generación de prospectos", `#proy-comfyui` "Automatización con
    ComfyUI", `#proy-mcp` "Agentes de IA e integraciones MCP". Each shows an image marked "imagen
    ilustrativa", a label, a lead and a list ("Para quién", "Participación", "Stack", "Resultado").
  - **Línea 4** `#cat-desarrollo` (`1268-1389`): label "Línea 4 · 9 proyectos", h3 "Desarrollo de
    software e integraciones". Three sub-groups of static project cards:
    - "Desarrollo de apps": `#proy-dopme` "DopMe", `#proy-ticketsaver` "TicketSaver",
      `#proy-candylabs` "CandyLabs", `#proy-trainon` "TrainOn", `#proy-yoga` "Aplicación web para
      negocio de yoga".
    - "Software e integraciones": `#proy-kdenlive` "Integraciones Kdenlive", `#proy-apis` "APIs y
      sistemas personalizados".
    - "Experiencia y trayectoria": `#proy-blockchain` "Soluciones blockchain", `#proy-embebido`
      "Software embebido".
- **Controls:**

  | Control (exact label or aria-label)                                                                                                                                                                                                                                                                             | Element                                                   | What it does                                                                                                                                                                        | Leads to                                                                                                                      |
  | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
  | "Estrategia e innovación" + note "3 casos"                                                                                                                                                                                                                                                                      | `a.senal[href="#cat-estrategia"]`                         | Scrolls to line 1                                                                                                                                                                   | `public.home#casos` (`#cat-estrategia`)                                                                                       |
  | "Marketing y contenido" + note "9 disciplinas"                                                                                                                                                                                                                                                                  | `a.senal[href="#cat-marketing"]`                          | Scrolls to line 2                                                                                                                                                                   | `public.home#casos` (`#cat-marketing`)                                                                                        |
  | "IA y automatización" + note "4 proyectos"                                                                                                                                                                                                                                                                      | `a.senal[href="#cat-ia"]`                                 | Scrolls to line 3                                                                                                                                                                   | `public.home#casos` (`#cat-ia`)                                                                                               |
  | "Software e integraciones" + note "9 proyectos"                                                                                                                                                                                                                                                                 | `a.senal[href="#cat-desarrollo"]`                         | Scrolls to line 4                                                                                                                                                                   | `public.home#casos` (`#cat-desarrollo`)                                                                                       |
  | Hergom screenshots, aria-label "Ver captura completa: Bandeja", "Ver captura completa: Primera respuesta", "Ver captura completa: Filtro", "Ver captura completa: Paso al equipo"                                                                                                                               | 4 × `a[target="_blank"]` around each image                | Opens the full image in a new tab                                                                                                                                                   | external file `img/hergom-1-chats.jpg`, `img/hergom-2-consulta.jpg`, `img/hergom-3-filtro.jpg`, `img/hergom-4-cotizacion.jpg` |
  | La Zona sound toggle, aria-label "Activar sonido" (off) / "Silenciar" (on)                                                                                                                                                                                                                                      | `button.cv-btn.cv-sonido`, `aria-pressed`                 | Toggles `muted` on the three videos, flips `aria-pressed` and the label, and plays the videos that are fully inside the cover                                                       | stays                                                                                                                         |
  | La Zona videos, aria-label "Transformación del patio: recorrido real con ambientación por IA" (and "de la sala", "del comedor")                                                                                                                                                                                 | 3 × `video[muted][loop][playsinline]`, no native controls | Not clickable. Auto-play muted when more than 60% visible, pause otherwise                                                                                                          | stays                                                                                                                         |
  | Eurocantos photo strip, aria-label "Fotos del caso Eurocantos. Desliza para ver más"                                                                                                                                                                                                                            | `div.slides[tabindex="0"]`                                | Horizontal scroll-snap strip. Keys `ArrowRight` / `ArrowLeft` move one photo. Mouse drag of more than 15% of the width moves one photo. Touch swipe scrolls natively                | stays                                                                                                                         |
  | "ver diagrama completo ↗" (on photo 1 only)                                                                                                                                                                                                                                                                     | `a.cv-ampliar[target="_blank"]`                           | Opens the diagram in a new tab                                                                                                                                                      | external file `img/eurocantos-0-planeacion.jpg`                                                                               |
  | Eurocantos stations, aria-label "Ver foto 1: Planeación", "Ver foto 2: Inventario · tabla principal", "Ver foto 3: Catálogo y stock", "Ver foto 4: Construcción de pedido", "Ver foto 5: Rutas y entregas" (notes "Planeación", "Inventario", "Catálogo", "Pedido", "Rutas"; only the current one is displayed) | 5 × `button.est`, `aria-pressed`                          | Jumps to that photo. The current one has class `on` and `aria-pressed="true"`                                                                                                       | stays                                                                                                                         |
  | "Foto anterior"                                                                                                                                                                                                                                                                                                 | `button.cv-btn.cv-prev`                                   | Previous photo. `disabled` on photo 1                                                                                                                                               | stays                                                                                                                         |
  | "Foto siguiente"                                                                                                                                                                                                                                                                                                | `button.cv-btn.cv-next`                                   | Next photo. `disabled` on photo 5                                                                                                                                                   | stays                                                                                                                         |
  | Production filters "Todo", "Retratos", "Empresarial", "Inmobiliaria", "Eventos deportivos", "Producto" (group aria-label "Filtrar trabajos por categoría")                                                                                                                                                      | 6 × `button.sc-filtro[data-tipo]`, `aria-pressed`         | Sets `aria-pressed="true"` on the clicked filter only, sets `hidden` on every photo of another category ("Todo" shows all), resets the row scroll to the start and redraws the dots | stays                                                                                                                         |
  | "Ver trabajos anteriores"                                                                                                                                                                                                                                                                                       | `button.sc-btn.sc-prev`                                   | Scrolls the photo row one frame to the left                                                                                                                                         | stays                                                                                                                         |
  | "Ver más trabajos"                                                                                                                                                                                                                                                                                              | `button.sc-btn.sc-next`                                   | Scrolls the photo row one frame to the right                                                                                                                                        | stays                                                                                                                         |
  | Production row, aria-label "Trabajos de producción"                                                                                                                                                                                                                                                             | `div.sc-row[tabindex="0"]`                                | Horizontal scroll-snap row (native scroll, swipe, keyboard scroll when focused)                                                                                                     | stays                                                                                                                         |
  | Production photos, aria-label pattern "Ver foto completa: <Categoría> NN", for example "Ver foto completa: Retratos 01"                                                                                                                                                                                         | 23 × `a.sc-foto[target="_blank"]`                         | Opens the full photo in a new tab                                                                                                                                                   | external file `img/produccion/renzu-<tipo>-NN-<nombre>.jpg`                                                                   |

- **States and rules:**
  - Photo counts per category: Retratos 5 (01 to 05), Empresarial 4, Inmobiliaria 4, Eventos
    deportivos 4, Producto 6 (01 to 06). Each frame has a chip with the category name and a caption
    "<Categoría> · NN" ("Retratos · 01").
  - Eurocantos counter shows "01 / 05" and updates to the current photo ("0N").
  - `.sc-dots` under the production row is one dot per visible photo, `aria-hidden`, indicator only.
  - Width ≤ 700px: the production arrows "Ver trabajos anteriores" / "Ver más trabajos" are hidden
    (`.sc-btn{display:none}`, `index.html:300`); the row is then moved by swipe only.
  - Eurocantos stations: only the note of the current photo is displayed
    (`.cover--capturas .est:not(.on) .est-nota{display:none}`, `index.html:227`); at width ≤ 600px no
    note is displayed (`index.html:231`). The `aria-label` of each station is always there.
  - Videos: with `prefers-reduced-motion: reduce` they do not auto-play until sound is turned on
    (`index.html:2218`).
  - Case and project cards have no expand/collapse, no detail page and no outbound link to the
    client or project. Line tags (`span.tag`) and line bullets (`span.bala`, with `title` such as
    "Línea 1 · Estrategia") are not interactive.
- **Source:** markup `index.html:962-1391`; production carousel and filters `1605-1641`; photo
  carousel `1642-1680`; videos `2209-2229`.

### `public.home#equipo` · Capacidades y colaboradores

- **Role(s):** publico.
- **Reached from:** `public.menu` via "Nosotros"; `planes.catalogo` via "nosotros" (header nav);
  scroll.
- **Identifying content:** h2 "Un equipo chico con alcance completo"; signal "Capacidades y
  colaboradores" with note "3 perfiles"; label "Con qué trabajamos".
- **Sections:**
  - Three profiles, each with a decorative poster (`aria-hidden`), a role label, h3, a paragraph and
    line tags: "Estrategia y marca" / "Ana Sofía Urrutia"; "Desarrollo" / "Daniel Colin";
    "Producción" / "Renzu Media".
  - Tools line: "Make · WhatsApp Business · Contpaqi · CRMs y ERPs · Meta Ads · Google Ads ·
    Supermetrics · Figma".
- **Controls:** none.

  | Control (exact label or aria-label) | Element | What it does | Leads to |
  | ----------------------------------- | ------- | ------------ | -------- |
  | —                                   | —       | —            | —        |

- **States and rules:** poster texts ("Hola, soy Ana Sofía", "Hola, soy Daniel", "Hola, somos Renzu
  Media") are inside `aria-hidden` blocks: visible, but not exposed to role-based queries.
- **Source:** `index.html:1394-1448`.

### `public.home#servicios` · Servicios ("Seis líneas, una ruta")

- **Role(s):** publico.
- **Reached from:** `public.menu` via "Servicios"; `planes.catalogo` via "servicios" (header nav);
  scroll.
- **Identifying content:** h2 "Seis líneas, una ruta"; signal "Servicios"; tablist
  `aria-label="Líneas de servicio"`; panel label "01 · Línea de servicio".
- **Sections:** a folder with six tabs and six panels. Each panel has a label "0N · Línea de
  servicio", an h3, one paragraph and a list of items with a code:
  - "Estrategia": "Diagnóstico de negocio" ES·01, "Estrategia de publicidad física y en línea"
    ES·02, "Campañas por perfil de cliente" ES·03, "Propuesta y ruta por etapas" ES·04.
  - "Contenido": "Gestión de redes sociales" CO·01, "Video híbrido, producción más IA" CO·02,
    "Reels y recorridos narrados" CO·03, "Fotografía" CO·04.
  - "IA": "Chatbots de WhatsApp" IA·01, "Agentes que filtran y dan seguimiento" IA·02,
    "Recomendación de productos" IA·03, "Guías de prompts para tu equipo" IA·04.
  - "Automatización": "CRM para pedidos y clientes" AU·01, "Flujos en Make" AU·02, "Integración con
    ERPs como Contpaqi" AU·03, "Respuestas automáticas por palabra clave" AU·04.
  - "Desarrollo": "Apps a la medida" DE·01, "Integraciones con tus sistemas" DE·02, "Bases de datos
    de clientes" DE·03, "Ficha técnica para mantenimiento" DE·04, "Plataformas web a la medida"
    DE·05.
  - "Marca": "Naming" MA·01, "Identidad visual" MA·02, "Voz y tono" MA·03, "Manual de marca" MA·04.
- **Controls:**

  | Control (exact label or aria-label)                                                                                                                   | Element                                                                            | What it does                                                                                                                                                                              | Leads to                 |
  | ----------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------ |
  | Tabs "1 Estrategia", "2 Contenido", "3 IA", "4 Automatización", "5 Desarrollo", "6 Marca" (markup `<b>1</b>Estrategia`, so the text is "1Estrategia") | 6 × `button.ftab[role="tab"]`, ids `ftab-0` … `ftab-5`, `aria-controls="fpanel-N"` | Shows its panel: on click, on keyboard focus, and on mouse hover when the device has a fine pointer. Sets `aria-selected="true"` and `tabIndex=0` on itself, `false` / `-1` on the others | stays (panel `fpanel-N`) |
  | Keys `ArrowRight` / `ArrowLeft` on a tab                                                                                                              | keydown                                                                            | Moves focus to the next / previous tab, wrapping around; focus opens that tab                                                                                                             | stays                    |

- **States and rules:**
  - Tab 1 "Estrategia" is selected on load (`abrir(0, true)`, `index.html:1710`).
  - Inactive panels stay in the DOM and keep their layout box: they are hidden with
    `visibility:hidden; opacity:0` and `aria-hidden="true"` (`index.html:666`, `1692`). Assert on
    visibility or on `aria-hidden`, not on presence.
  - The list inside each panel has class `menu` but it is plain text, not a menu.
- **Source:** markup `index.html:1451-1519`; script `1681-1714`.

### `public.home#planes` · Planes (summary on the landing)

- **Role(s):** publico.
- **Reached from:** scroll only. No link in the mock points to `index.html#planes`: the menu entry
  "Planes" goes to `planes.html` (see Observations).
- **Identifying content:** h2 "Elige cómo trabajamos juntos"; signal "Planes" with note
  "Precios 2026.1" (first part of `TARIFAS.version`; the static fallback is "Precios 2026"); intro
  "Una membresía para acompañarte mes a mes, o un servicio puntual con alcance cerrado. Al contratar
  te llega una invitación a tu portal privado."; block headings "Membresías" (label "Acompañamiento
  mes a mes") and "Servicios" (label "Un proyecto, un entregable").
- **Sections:** both tables are rendered by script from `js/tarifas.js`.
  - Memberships table `#pn-mem`, inside a focusable scroll region
    (`role="region"`, `aria-label="Comparativa de membresías"`). One column per membership (code and
    name in the header; the middle one, MEM-02, is highlighted). Rows: "Precio" ("$9,500" + "al mes
    · MXN más IVA"), "En resumen", "Incluye" (first four items of `incluye`, then a link), and a
    last row with a "contratar" link per column.
  - Note `#pn-nota-mem`: `TARIFAS.notaMembresias` + " " + `TARIFAS.notaOIA`.
  - Services table `#pn-srv`. Columns "Servicio" (code and name), "Incluye", "Desde", and a
    "contratar" link. Ten rows: SRV-01 to SRV-07, SRV-08, SRV-09-1, SRV-09-2. "Desde" shows
    "$7,500" + "hasta $9,500 · MXN más IVA"; SRV-09-1 and SRV-09-2 add "· estimado"; SRV-08 shows
    two prices, "$6,500" + "remoto · MXN más IVA" and "$10,500" + "presencial · MXN más IVA".
  - Note `#pn-nota-srv`: `TARIFAS.notaServicios` + " En servicios pagas un anticipo del 50% para
    arrancar y el resto contra entrega." + " " + `TARIFAS.notaOIA`.
  - Footer row of the section with two links.
- **Controls:**

  | Control (exact label or aria-label)                                                                                                                                                                              | Element                                             | What it does                                                                       | Leads to                               |
  | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------- | ---------------------------------------------------------------------------------- | -------------------------------------- |
  | Region "Comparativa de membresías"                                                                                                                                                                               | `div.pn-scroll[tabindex="0"][role="region"]`        | Focusable horizontal scroll container for the memberships table                    | stays                                  |
  | "+ 3 más y qué no incluye" (MEM-01), "+ 4 más y qué no incluye" (MEM-02), "+ 3 más y qué no incluye" (MEM-03). Pattern "+ N más y qué no incluye", N = items of `incluye` minus 4                                | 3 × `a[href="planes.html#membresias"]`              | Navigates to the memberships section of the catalog                                | `planes.catalogo` (`#membresias`)      |
  | "contratar", aria-label "Contratar Strategy & Growth Direction"                                                                                                                                                  | `a.pill.pill--solid[href="planes.html#MEM-01"]`     | Navigates to the catalog, which opens the contracting dialog for that code on load | `planes.checkout.datos` (plan MEM-01)  |
  | "contratar", aria-label "Contratar Marketing, Content & Positioning"                                                                                                                                             | `a.pill.pill--cta[href="planes.html#MEM-02"]`       | idem                                                                               | `planes.checkout.datos` (plan MEM-02)  |
  | "contratar", aria-label "Contratar Commercial Growth, CRM & Automation"                                                                                                                                          | `a.pill.pill--solid[href="planes.html#MEM-03"]`     | idem                                                                               | `planes.checkout.datos` (plan MEM-03)  |
  | "contratar", aria-label "Contratar <nombre del servicio>", one per service row: SRV-01, SRV-02, SRV-03, SRV-04, SRV-05, SRV-06, SRV-07, SRV-08, SRV-09-1, SRV-09-2. Example: "Contratar Diagnóstico estratégico" | 10 × `a.pill.pill--solid[href="planes.html#<cod>"]` | idem                                                                               | `planes.checkout.datos` (plan `<cod>`) |
  | "ver planes completos"                                                                                                                                                                                           | `a.pill.pill--solid[href="planes.html"]`            | Navigates                                                                          | `planes.catalogo`                      |
  | "condiciones y términos"                                                                                                                                                                                         | `a.pn-link[href="planes.html#terminos"]`            | Navigates                                                                          | `planes.terminos`                      |

- **States and rules:**
  - If `js/tarifas.js` fails to load, the script returns early (`index.html:2272`) and both tables
    and both notes stay empty; only the two footer links remain.
  - Width ≤ 860px: the hint "Desliza para comparar las tres membresías →" appears above the
    memberships table (`aria-hidden`, `index.html:401-403`, `1532`). Width ≤ 760px: the header row of
    the services table is hidden (`index.html:410`).
  - The OIA row links to `planes.html#SRV-08`, the parent code, not to one of its two modalities
    (see Observations).
- **Source:** markup `index.html:1522-1545`; script `2268-2303`; data `js/tarifas.js:1-43`.

### `public.home#contacto` · Siguiente paso and footer

- **Role(s):** publico.
- **Reached from:** `public.menu` via "Contacto"; `planes.catalogo` via "contacto" (header nav);
  scroll. The header pill "agenda tu diagnóstico" has `href="#contacto"` but opens the brief instead
  of scrolling here.
- **Identifying content:** h2 "Siguiente paso"; large link "agenda tu diagnóstico"; note "Un brief
  de 10 minutos y eliges el día de tu diagnóstico."; footer statement "Build today, to inspire
  tomorrow."; "Rooted in creativity, driven by innovation."
- **Sections:**
  - Final call to action.
  - Footer `footer.pie`, inside this section: data list "Correo", "WhatsApp", "Base" ("Querétaro,
    México. Trabajamos remoto en todo el país."), the two statements, and the caption "© 2026
    Orpheus Studio · planes · acceso clientes".
- **Controls:**

  | Control (exact label or aria-label) | Element                                                 | What it does                   | Leads to                                          |
  | ----------------------------------- | ------------------------------------------------------- | ------------------------------ | ------------------------------------------------- |
  | "agenda tu diagnóstico"             | `a.senal.senal--salida[data-brief][href="#contacto"]`   | Opens the Client Brief overlay | `brief.intro` (or the step the brief was left on) |
  | "admin@orpheustudio.com"            | `a[href="mailto:admin@orpheustudio.com"]`               | Opens the mail client          | external `mailto:admin@orpheustudio.com`          |
  | "442 282 0766"                      | `a[href="https://wa.me/524422820766"][target="_blank"]` | Opens WhatsApp in a new tab    | external `https://wa.me/524422820766`             |
  | "planes"                            | `a[href="planes.html"]`                                 | Navigates                      | `planes.catalogo`                                 |
  | "acceso clientes"                   | `a[href="portal.html"]`                                 | Navigates                      | `acceso.acceso`                                   |
  | "volver arriba"                     | `a.senal.senal--link[href="#portada"]`                  | Scrolls to the top             | `public.home#portada`                             |

- **States and rules:** there is no contact form in this section. The only way to send data is the
  Client Brief.
- **Source:** `index.html:1547-1570`.

### `brief.intro` · Client Brief, intro (and the overlay frame shared by all `brief.*` screens)

- **Role(s):** publico.
- **Reached from:** `public.home` via "agenda tu diagnóstico" (header); `public.menu` via "Agenda tu
  diagnóstico"; `public.home#contacto` via "agenda tu diagnóstico"; `brief.step.contacto` via
  "volver al inicio". These are the three `[data-brief]` elements (`index.html:770`, `780`, `1551`).
- **Identifying content:** overlay `#brief` (`role="dialog"`, `aria-modal="true"`); top-bar label
  "Client Brief"; small label "Agenda tu diagnóstico"; h1 "Client" + "Brief" (markup
  `Client<span class="l2">Brief</span>`, so `textContent` is "ClientBrief"); intro "Este brief nos
  ayuda a entender tu negocio antes de la primera sesión. Respóndelo con calma y con tus propias
  palabras: entre más claro lo tengamos, mejor será la propuesta."; help "Son 6 secciones cortas y
  al final eliges el día de tu diagnóstico. Te toma unos 10 minutos."
- **Sections:**
  - Frame, same on every brief screen: sticky top bar with "Orpheus Studio", a section label
    `#brief-seccion` and the close button; the content area `#brief-app`; a footer with "Orpheus
    Studio · Client Brief" and "Tus respuestas solo las ve el equipo de Orpheus Studio."
  - `#brief-seccion` text per screen: "Client Brief" (intro), "Client Brief · <título del paso>"
    (steps), "Client Brief · Agenda", "Client Brief · Listo".
- **Controls:**

  | Control (exact label or aria-label)           | Element                           | What it does                                                                                                                                       | Leads to              |
  | --------------------------------------------- | --------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------- |
  | "Cerrar el brief" (frame, every brief screen) | `button.brief-cerrar`             | Hides the overlay after 250 ms, unlocks page scroll, returns focus to the control that opened it. Keeps the current step and all answers in memory | `public.home`         |
  | Key `Escape` (frame, every brief screen)      | keydown on `#brief`               | Same as "Cerrar el brief"                                                                                                                          | `public.home`         |
  | Key `Tab` / `Shift+Tab` (frame)               | keydown on `#brief`               | Focus trap over the visible links, enabled buttons, inputs and textareas                                                                           | —                     |
  | "empezar el brief →"                          | `button#brief-empezar.b-btn.prim` | Goes to step 1                                                                                                                                     | `brief.step.contacto` |

- **States and rules:**
  - Opening: removes `hidden`, adds class `abierto`, adds `html.brief-on` (page scroll locked),
    renders the current step and focuses `#brief-empezar`, or the first input, after 60 ms.
  - **Draft persistence:** answers (`respuestas`), the current step (`paso`) and the chosen slot
    (`cita`) live in script variables only. They survive closing and reopening the overlay, so
    reopening resumes on the same screen with the fields filled. Nothing is written to
    `localStorage` or `sessionStorage`; reloading the page resets the brief to the intro.
  - There is no backdrop click to close: the overlay covers the whole viewport.
- **Source:** markup `index.html:1573-1585`; config `1718-1726`; open/close `1775-1800`; intro render
  `1893-1902`.

### `brief.step.contacto` · Paso 1, "Contacto"

- **Role(s):** publico.
- **Reached from:** `brief.intro` via "empezar el brief →"; `brief.step.negocio` via "← anterior".
- **Identifying content:** section label "Client Brief · Contacto"; progress text "Paso 1 de 6" and
  "Contacto"; h2 "01" + "Contacto" (`textContent` "01Contacto"); help "Para saber con quién hablamos
  y por dónde escribirte."
- **Sections:** the step layout is the same for the six steps: a progress route (`div.b-ruta`,
  `aria-hidden`: six stations plus a seventh for the agenda), the progress text "Paso N de 6" + step
  title, the h2 with the two-digit number, a help line, the form `#b-form` (`novalidate`), an error
  line `#b-error` (`role="alert"`) and the two action buttons.
- **Controls:**

  | Control (exact label or aria-label)                          | Element                                                  | What it does                                                              | Leads to             |
  | ------------------------------------------------------------ | -------------------------------------------------------- | ------------------------------------------------------------------------- | -------------------- |
  | "Nombre completo \*"                                         | `input#f-nombre[type="text"][name="nombre"]`             | Required                                                                  | —                    |
  | "Puesto"                                                     | `input#f-puesto[type="text"]`                            | Optional                                                                  | —                    |
  | "Empresa \*"                                                 | `input#f-empresa[type="text"]`                           | Required                                                                  | —                    |
  | "Ciudad"                                                     | `input#f-ciudad[type="text"]`                            | Optional                                                                  | —                    |
  | "Correo"                                                     | `input#f-correo[type="email"][autocomplete="email"]`     | Required unless "WhatsApp" is filled; format checked when filled          | —                    |
  | "WhatsApp"                                                   | `input#f-whatsapp[type="tel"][autocomplete="tel"]`       | Required unless "Correo" is filled; format not checked                    | —                    |
  | "Sitio web o redes" (placeholder "@tunegocio o tusitio.com") | `input#f-web[type="text"]`                               | Optional                                                                  | —                    |
  | "volver al inicio"                                           | `button#b-atras.b-btn.link`                              | Saves the fields in memory and goes back to the intro, without validating | `brief.intro`        |
  | "siguiente →"                                                | `button#b-sig[type="submit"]` (also `Enter` in an input) | Saves, validates, then advances                                           | `brief.step.negocio` |

- **States and rules:** validation runs only on this step (`valido()`, `index.html:1928-1938`).
  Values are trimmed first. Messages appear in `#b-error`:
  - Missing fields: "Para continuar falta " + the missing parts joined with ", " + ".". The parts
    are "tu nombre", "el nombre de tu empresa", "un correo o un WhatsApp". With everything empty:
    "Para continuar falta tu nombre, el nombre de tu empresa, un correo o un WhatsApp."
  - Mail filled but not matching `/^[^\s@]+@[^\s@]+\.[^\s@]+$/`: "Revisa el correo: parece
    incompleto."
  - The form has `novalidate`, so the browser shows no native messages.
- **Source:** step definition `index.html:1729-1734`; render `1905-1919`; save `1921-1927`;
  validation `1928-1938`.

### `brief.step.negocio` · Paso 2, "Tu negocio"

- **Role(s):** publico.
- **Reached from:** `brief.step.contacto` via "siguiente →"; `brief.step.situacion` via "← anterior".
- **Identifying content:** "Client Brief · Tu negocio"; "Paso 2 de 6"; h2 "02" + "Tu negocio"; help
  "Lo básico para entender qué haces y para quién."
- **Sections:** same layout as step 1.
- **Controls:**

  | Control (exact label or aria-label)                                                    | Element                                                                                                                             | What it does                                                                               | Leads to               |
  | -------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ | ---------------------- |
  | "Giro o industria"                                                                     | `input#f-giro[type="text"]`                                                                                                         | Optional                                                                                   | —                      |
  | "Años operando"                                                                        | `input#f-anios[type="text"]`                                                                                                        | Optional                                                                                   | —                      |
  | Group "Tamaño del equipo": "solo yo", "2 a 5 personas", "6 a 20 personas", "más de 20" | `fieldset.b-grupo[data-id="equipo"][data-multi="false"]` with 4 × `button.b-pill` (`aria-pressed`, ids `p-equipo-0` … `p-equipo-3`) | Single choice: pressing one releases the others; pressing the selected one again clears it | —                      |
  | "Ticket promedio" (placeholder "Lo que gasta un cliente en una compra")                | `input#f-ticket[type="text"]`                                                                                                       | Optional                                                                                   | —                      |
  | "Productos o servicios principales"                                                    | `textarea#f-productos`                                                                                                              | Optional                                                                                   | —                      |
  | "¿Quién es tu cliente ideal?"                                                          | `textarea#f-cliente_ideal`                                                                                                          | Optional                                                                                   | —                      |
  | "← anterior"                                                                           | `button#b-atras`                                                                                                                    | Saves and goes back                                                                        | `brief.step.contacto`  |
  | "siguiente →"                                                                          | `button#b-sig[type="submit"]`                                                                                                       | Saves and advances; no validation                                                          | `brief.step.situacion` |

- **States and rules:** no validation; the step can be sent empty.
- **Source:** `index.html:1735-1741`; pills `1822-1827`, `1837-1846`.

### `brief.step.situacion` · Paso 3, "Situación actual"

- **Role(s):** publico.
- **Reached from:** `brief.step.negocio` via "siguiente →"; `brief.step.necesidades` via "← anterior".
- **Identifying content:** "Client Brief · Situación actual"; "Paso 3 de 6"; h2 "03" + "Situación
  actual"; help "Cómo trabajas hoy y qué canales ya usas."
- **Sections:** same layout as step 1.
- **Controls:**

  | Control (exact label or aria-label)                                                                                                                              | Element                                                                           | What it does                                  | Leads to                 |
  | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- | --------------------------------------------- | ------------------------ |
  | "¿Qué te trajo con nosotros?"                                                                                                                                    | `textarea#f-motivo`                                                               | Optional                                      | —                        |
  | Group "Canales que usas hoy · puedes elegir varias": "Instagram", "Facebook", "TikTok", "WhatsApp Business", "sitio web", "tienda física", "marketplace", "otro" | `fieldset.b-grupo[data-id="canales"][data-multi="true"]` with 8 × `button.b-pill` | Multiple choice: each pill toggles on its own | —                        |
  | "Herramientas que ya usas" (placeholder "CRM, ERP, punto de venta, hojas de cálculo")                                                                            | `input#f-herramientas[type="text"]`                                               | Optional                                      | —                        |
  | "← anterior"                                                                                                                                                     | `button#b-atras`                                                                  | Saves and goes back                           | `brief.step.negocio`     |
  | "siguiente →"                                                                                                                                                    | `button#b-sig[type="submit"]`                                                     | Saves and advances; no validation             | `brief.step.necesidades` |

- **States and rules:** no validation. Multi-choice legends get the suffix " · puedes elegir varias".
- **Source:** `index.html:1742-1746`.

### `brief.step.necesidades` · Paso 4, "Necesidades"

- **Role(s):** publico.
- **Reached from:** `brief.step.situacion` via "siguiente →"; `brief.step.objetivos` via "← anterior".
- **Identifying content:** "Client Brief · Necesidades"; "Paso 4 de 6"; h2 "04" + "Necesidades";
  help "Marca todo lo que te interese, aunque no estés seguro."
- **Sections:** same layout as step 1.
- **Controls:**

  | Control (exact label or aria-label)                                                                                                     | Element                                                                             | What it does                      | Leads to               |
  | --------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- | --------------------------------- | ---------------------- |
  | Group "¿En qué te podemos ayudar? · puedes elegir varias": "estrategia", "contenido", "IA", "automatización", "desarrollo web", "marca" | `fieldset.b-grupo[data-id="servicios"][data-multi="true"]` with 6 × `button.b-pill` | Multiple choice                   | —                      |
  | "El problema principal que quieres resolver"                                                                                            | `textarea#f-problema`                                                               | Optional                          | —                      |
  | "¿Qué has intentado antes y cómo te fue?"                                                                                               | `textarea#f-intentado`                                                              | Optional                          | —                      |
  | "← anterior"                                                                                                                            | `button#b-atras`                                                                    | Saves and goes back               | `brief.step.situacion` |
  | "siguiente →"                                                                                                                           | `button#b-sig[type="submit"]`                                                       | Saves and advances; no validation | `brief.step.objetivos` |

- **States and rules:** no validation.
- **Source:** `index.html:1747-1751`.

### `brief.step.objetivos` · Paso 5, "Objetivos"

- **Role(s):** publico.
- **Reached from:** `brief.step.necesidades` via "siguiente →"; `brief.step.inversion` via
  "← anterior".
- **Identifying content:** "Client Brief · Objetivos"; "Paso 5 de 6"; h2 "05" + "Objetivos"; help
  "Dónde quieres estar y cómo lo vamos a medir."
- **Sections:** same layout as step 1.
- **Controls:**

  | Control (exact label or aria-label)                                                       | Element                        | What it does                      | Leads to                 |
  | ----------------------------------------------------------------------------------------- | ------------------------------ | --------------------------------- | ------------------------ |
  | "Objetivo a 3 meses"                                                                      | `input#f-obj_3m[type="text"]`  | Optional                          | —                        |
  | "Objetivo a 12 meses"                                                                     | `input#f-obj_12m[type="text"]` | Optional                          | —                        |
  | "¿Cómo sabremos que funcionó?" (placeholder "Ventas, citas, seguidores, tiempo ahorrado") | `input#f-exito[type="text"]`   | Optional                          | —                        |
  | "← anterior"                                                                              | `button#b-atras`               | Saves and goes back               | `brief.step.necesidades` |
  | "siguiente →"                                                                             | `button#b-sig[type="submit"]`  | Saves and advances; no validation | `brief.step.inversion`   |

- **States and rules:** no validation.
- **Source:** `index.html:1752-1755`.

### `brief.step.inversion` · Paso 6, "Inversión y tiempos" (sends the brief)

- **Role(s):** publico.
- **Reached from:** `brief.step.objetivos` via "siguiente →"; `brief.agenda` via "← revisar brief".
- **Identifying content:** "Client Brief · Inversión y tiempos"; "Paso 6 de 6"; h2 "06" + "Inversión
  y tiempos"; help "Nos ayuda a proponerte algo que sí puedas arrancar."; submit button "enviar y
  elegir horario →".
- **Sections:** same layout as step 1.
- **Controls:**

  | Control (exact label or aria-label)                                                                                                          | Element                                                                              | What it does                                                                                                | Leads to               |
  | -------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------- | ---------------------- |
  | Group "Rango de inversión mensual (MXN)": "menos de $10,000", "$10,000 a $20,000", "$20,000 a $40,000", "más de $40,000", "aún no lo defino" | `fieldset.b-grupo[data-id="inversion"][data-multi="false"]` with 5 × `button.b-pill` | Single choice                                                                                               | —                      |
  | "Fecha ideal de arranque"                                                                                                                    | `input#f-arranque[type="text"]`                                                      | Optional, free text (not a date picker)                                                                     | —                      |
  | "¿Quién toma la decisión?"                                                                                                                   | `input#f-decision[type="text"]`                                                      | Optional                                                                                                    | —                      |
  | "← anterior"                                                                                                                                 | `button#b-atras`                                                                     | Saves and goes back                                                                                         | `brief.step.objetivos` |
  | "enviar y elegir horario →"                                                                                                                  | `button#b-sig[type="submit"]`                                                        | Saves, fires the webhook event `brief_enviado`, goes to the agenda at once without waiting for the response | `brief.agenda`         |

- **States and rules:**
  - **Send:** `enviar()` calls `avisar("brief_enviado")`: `fetch(BRIEF_CONFIG.WEBHOOK_URL,
{method:"POST", mode:"no-cors", body:new URLSearchParams(...)})` to
    `https://hook.us2.make.com/<redacted>`. The body is form-encoded:
    `formulario=client_brief`, `evento=brief_enviado`, `enviado` (ISO date), `zona`,
    `invitado_orpheus`, one key per answer (multi-choice answers joined with ", ") and `resumen`.
    Errors are swallowed and there is no success or failure message.
  - The event is fired every time this button is pressed, so going back from the agenda and
    pressing it again sends `brief_enviado` a second time.
- **Source:** step definition `index.html:1756-1759`; payload `1939-1952`; send `1953-1960`.

### `brief.agenda` · Paso 7, "Agenda tu diagnóstico"

- **Role(s):** publico.
- **Reached from:** `brief.step.inversion` via "enviar y elegir horario →".
- **Identifying content:** section label "Client Brief · Agenda"; progress text "Último paso" and
  "Agenda"; h2 "07" + "Agenda tu diagnóstico"; help "<Nombre>, gracias por el brief. Elige día y
  hora para tu sesión de 60 minutos por videollamada. Horario de Querétaro." (first word of
  "Nombre completo"; starts with "Gracias por el brief. " when the name is empty); legends "Día" and
  "Hora".
- **Sections:**
  - "Día": ten pills, one per offered day.
  - "Hora": six pills, "10:00", "11:00", "12:00", "13:00", "16:00", "17:00".
  - Slot box `#b-cita` (`aria-live="polite"`). Before choosing: "Elige un día y una hora." After
    choosing both: label "Tu cita", the line "<día largo> · HH:MM a HH:MM h" (for example "lunes, 28
    de diciembre · 10:00 a 11:00 h") and "Al guardar el evento en Google Calendar, tus respuestas
    del brief van en la descripción."
- **Controls:**

  | Control (exact label or aria-label)                                                                                                                                      | Element                                                                 | What it does                                                                                                                                                                                                                                                             | Leads to                                                                               |
  | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------- |
  | Day pills, label = short weekday, day and short month in `es-MX` with the dots removed. The exact text depends on the browser's ICU data (Node 22 gives "lun 28 de dic") | 10 × `button.b-pill[data-i]` inside `#b-dias`, `aria-pressed`           | Single choice; sets `cita.dia`; refreshes the slot box and the calendar link                                                                                                                                                                                             | stays                                                                                  |
  | Hour pills "10:00", "11:00", "12:00", "13:00", "16:00", "17:00"                                                                                                          | 6 × `button.b-pill[data-h]` inside `#b-horas`, `aria-pressed`           | Single choice; sets `cita.hora`; refreshes the slot box and the calendar link                                                                                                                                                                                            | stays                                                                                  |
  | "← revisar brief"                                                                                                                                                        | `button#b-atras.b-btn.link`                                             | Goes back to step 6 with the answers kept                                                                                                                                                                                                                                | `brief.step.inversion`                                                                 |
  | "agendar en Google Calendar →"                                                                                                                                           | `a#b-gcal.b-btn.prim[target="_blank"][rel="noopener"]`, `aria-disabled` | Disabled (`aria-disabled="true"`, no `href`) until a day and an hour are chosen; clicking it then shows an error. Enabled: opens the pre-filled Google Calendar event in a new tab, fires the webhook event `cita_agendada`, and 300 ms later shows the thank-you screen | `brief.gracias` + external `https://calendar.google.com/calendar/render?...` (new tab) |

- **States and rules:**
  - **Days offered** (`diasHabiles()`, `index.html:1853-1861`): today's date is taken in the
    `America/Mexico_City` zone; starting from tomorrow, the next 10 days that are not Saturday or
    Sunday (`DIAS_A_MOSTRAR: 10`). Today is never offered. Holidays are not excluded.
  - **Hours offered:** the fixed list `BRIEF_CONFIG.HORARIOS`; the session lasts `DURACION_MIN: 60`.
    Every hour is offered for every day; there is no availability check.
  - Clicking the disabled link replaces the slot box with "Elige un día y una hora para agendar."
  - **Calendar link** (`linkCalendario()`, `index.html:1875-1888`): `https://calendar.google.com/
calendar/render?` with `action=TEMPLATE`, `text` = "Diagnóstico · Orpheus Studio" plus
    " × <Empresa>" when filled, `dates=YYYYMMDDTHHMM00/YYYYMMDDTHHMM00`, `ctz=America/Mexico_City`,
    `details` = "Sesión de diagnóstico con Orpheus Studio. Te enviamos el enlace de la
    videollamada." followed by "— Client Brief —" and the summary of answers (up to 1,800
    characters), `location=Videollamada`, `add=admin@orpheustudio.com`.
  - **Webhook:** `cita_agendada` goes to the same URL and in the same format as `brief_enviado`, with
    the extra keys `cita`, `cita_inicio`, `cita_fin` and `duracion_min`.
  - `BRIEF_CONFIG.AGENDA_URL` is empty, so the optional line "¿Prefieres ver mis horarios libres?
    abre la agenda de Orpheus Studio." is not rendered (`index.html:1720`, `1979`).
  - The chosen day and hour are kept when leaving and coming back to this screen.
- **Source:** `index.html:1848-1865` (dates), `1875-1888` (link), `1961-2004` (screen).

### `brief.gracias` · "Gracias" (the mock calls this state "Listo")

- **Role(s):** publico.
- **Reached from:** `brief.agenda` via "agendar en Google Calendar →" (enabled).
- **Identifying content:** section label "Client Brief · Listo"; small label "Diagnóstico en
  camino"; h1 "Gracias," + first name, or "Gracias," + "de verdad" when the name is empty (markup
  `Gracias,<span class="l2">…</span>`, no space in `textContent`); paragraph "Guarda el evento en tu
  Google Calendar para confirmar la cita del <día largo> a las <HH:MM>. Con tu brief preparamos el
  diagnóstico."; statement "Build today, to inspire tomorrow."
- **Sections:** a single message block with two actions. No progress route.
- **Controls:**

  | Control (exact label or aria-label) | Element                                    | What it does                                                               | Leads to                                                   |
  | ----------------------------------- | ------------------------------------------ | -------------------------------------------------------------------------- | ---------------------------------------------------------- |
  | "abrir Google Calendar otra vez"    | `a.b-btn[target="_blank"][rel="noopener"]` | Opens the same calendar link again in a new tab. Does not fire the webhook | external `https://calendar.google.com/calendar/render?...` |
  | "volver al portafolio →"            | `button#b-cerrar2.b-btn.prim`              | Closes the overlay (same as "Cerrar el brief")                             | `public.home`                                              |

- **States and rules:** the brief stays on this screen for the rest of the page session. Reopening
  it from any "agenda tu diagnóstico" control shows this screen again; there is no control to start
  a new brief (see Observations).
- **Source:** `index.html:2005-2014`.

### `planes.catalogo` · Planes (catalog page)

- **Role(s):** publico.
- **Reached from:** direct URL `planes.html`; `public.menu` via "Planes" and "Planes y membresías";
  `public.home#planes` via "ver planes completos" and via "+ N más y qué no incluye" (anchor
  `#membresias`); `public.home#contacto` via "planes" (footer); `planes.checkout.*` via "Cerrar";
  `portal.html` (see the portal spec).
- **Identifying content:** `<title>` "Planes · Orpheus Studio"; label "Planes · Precios 2026"; h1
  "Elige cómo trabajamos juntos" (markup "Elige cómo<br>trabajamos juntos"); intro "Una membresía
  para acompañarte mes a mes, o un servicio puntual con alcance cerrado. Al contratar te llega una
  invitación a tu portal privado, donde ves tu proyecto, tus pendientes y tus entregables."; the
  four "Cómo funciona" steps "01 Eliges tu plan", "02 Nos dejas tus datos", "03 Pagas en la
  ventanilla", "04 Recibes tu invitación al portal".
- **Sections:**
  - `#membresias`: label "Acompañamiento mes a mes", h2 "Membresías". Table inside a focusable
    region `aria-label="Comparativa de membresías"`; one column per membership, MEM-02 highlighted.
    Rows "Precio" (price + "al mes · MXN más IVA"), "En resumen", "Incluye" (full list, ✓), "No
    incluye" (full list, ×; MEM-03 adds a note starting "Un ajuste menor es…"), and a footer row
    with one button per column. Note `#n-mem`: `notaMembresias` + " " + `notaOIA`.
  - `#servicios`: label "Un proyecto, un entregable", h2 "Servicios". Table inside a focusable
    region `aria-label="Servicios"`; columns "Servicio", "Incluye" (the `incluye` sentence split on
    commas and " y ", each part capitalised), "Desde", and the contract button. Footer row "No
    incluye en ningún servicio" with four items. Note `#n-srv`: `notaServicios` + " En servicios
    pagas un anticipo del 50% para arrancar y el resto contra entrega. " + `notaOIA`.
  - Conditions (no id): label "Antes de contratar", h2 "Condiciones"; a definition list with the
    nine entries of `TARIFAS.condiciones` ("Herramientas", "Consumo de IA", "Herramientas externas",
    "Producción externa", "Cambios de alcance", "Juntas de cambios", "Agentes de IA", "Plataformas
    web", "OIA obligatorio").
  - `#terminos`: see `planes.terminos`.
  - Catalog shown (from `js/tarifas.js`). "Pay today" is what the checkout charges: the monthly
    price for a membership, 50% for a service, plus 16% IVA (derived from `montoHoy` and `IVA`,
    `planes.html:412`, `456`).

    | Code     | Name                                        | Price shown                        | Contract button(s) in this page              | Pay today       | OIA rule                                                  |
    | -------- | ------------------------------------------- | ---------------------------------- | -------------------------------------------- | --------------- | --------------------------------------------------------- |
    | MEM-01   | Strategy & Growth Direction                 | $9,500 al mes                      | "contratar MEM-01"                           | $11,020         | —                                                         |
    | MEM-02   | Marketing, Content & Positioning            | $12,000 al mes                     | "contratar MEM-02"                           | $13,920         | —                                                         |
    | MEM-03   | Commercial Growth, CRM & Automation         | $12,500 al mes                     | "contratar MEM-03"                           | $14,500         | OIA presencial included                                   |
    | SRV-01   | Diagnóstico estratégico                     | $7,500, hasta $9,500               | "contratar"                                  | $4,350          | —                                                         |
    | SRV-02   | Estrategia de marca y posicionamiento       | $26,000, hasta $35,000             | "contratar"                                  | $15,080         | —                                                         |
    | SRV-03   | Estrategia y producción de contenido        | $12,000, hasta $15,000             | "contratar"                                  | $6,960          | —                                                         |
    | SRV-04   | CRM y seguimiento comercial                 | $25,000, hasta $32,000             | "contratar"                                  | $14,500         | requires OIA                                              |
    | SRV-05   | Automatización e integración                | $15,000, hasta $25,000             | "contratar"                                  | $8,700          | requires OIA                                              |
    | SRV-06   | Growth strategy                             | $9,000, hasta $12,000              | "contratar"                                  | $5,220          | —                                                         |
    | SRV-07   | Agentes de IA y asistentes conversacionales | $25,000, hasta $45,000             | "contratar"                                  | $14,500         | requires OIA                                              |
    | SRV-08   | Operational Intelligence Assessment (OIA)   | $6,500 remoto, $10,500 presencial  | "remoto" (SRV-08-R), "presencial" (SRV-08-P) | $3,770 / $6,090 | is the OIA; small text "obligatorio antes de implementar" |
    | SRV-09-1 | Plataforma web a la medida · nivel bajo     | $40,000, hasta $55,000 · estimado  | "contratar"                                  | $23,200         | requires OIA                                              |
    | SRV-09-2 | Plataforma web a la medida · nivel medio    | $80,000, hasta $120,000 · estimado | "contratar"                                  | $46,400         | requires OIA                                              |

- **Controls:**

  | Control (exact label or aria-label)                                                           | Element                                                         | What it does                                                                | Leads to                |
  | --------------------------------------------------------------------------------------------- | --------------------------------------------------------------- | --------------------------------------------------------------------------- | ----------------------- |
  | Logo, img alt "Orpheus Studio, inicio"                                                        | `a.marca[href="index.html"]`                                    | Navigates to the landing                                                    | `public.home`           |
  | "nosotros"                                                                                    | `nav.nav a[href="index.html#equipo"]`                           | Navigates                                                                   | `public.home#equipo`    |
  | "servicios"                                                                                   | `nav.nav a[href="index.html#servicios"]`                        | Navigates                                                                   | `public.home#servicios` |
  | "portafolio"                                                                                  | `nav.nav a[href="index.html#casos"]`                            | Navigates                                                                   | `public.home#casos`     |
  | "planes"                                                                                      | `nav.nav a[href="planes.html"][aria-current="page"]`            | Reloads this page                                                           | `planes.catalogo`       |
  | "contacto"                                                                                    | `nav.nav a[href="index.html#contacto"]`                         | Navigates                                                                   | `public.home#contacto`  |
  | "acceso clientes" (header)                                                                    | `a.acceso-link[href="portal.html"]`                             | Navigates                                                                   | `acceso.acceso`         |
  | Region "Comparativa de membresías"                                                            | `div.pl-tabla-wrap[tabindex="0"][role="region"]`                | Focusable horizontal scroll container                                       | stays                   |
  | "contratar MEM-01", "contratar MEM-02", "contratar MEM-03"                                    | 3 × `button.pill[data-plan="MEM-0N"]`                           | Opens the contracting dialog on step 1 for that membership                  | `planes.checkout.datos` |
  | Region "Servicios"                                                                            | `div.pl-tabla-wrap[tabindex="0"][role="region"]`                | Focusable horizontal scroll container                                       | stays                   |
  | "contratar" (rows SRV-01, SRV-02, SRV-03, SRV-04, SRV-05, SRV-06, SRV-07, SRV-09-1, SRV-09-2) | 9 × `button.pill.pill--solid[data-plan="<cod>"]`, no aria-label | Opens the contracting dialog for that service                               | `planes.checkout.datos` |
  | "remoto" (row SRV-08)                                                                         | `button.pill.pill--solid[data-plan="SRV-08-R"]`                 | Opens the dialog for "OIA remoto"                                           | `planes.checkout.datos` |
  | "presencial" (row SRV-08)                                                                     | `button.pill.pill--solid[data-plan="SRV-08-P"]`                 | Opens the dialog for "OIA presencial"                                       | `planes.checkout.datos` |
  | "sitio" (footer)                                                                              | `a[href="index.html"]`                                          | Navigates                                                                   | `public.home`           |
  | "acceso clientes" (footer)                                                                    | `a[href="portal.html"]`                                         | Navigates                                                                   | `acceso.acceso`         |
  | URL hash with a plan code, for example `planes.html#MEM-02`                                   | script on page load                                             | Scrolls to `#membresias` or `#servicios` and opens the dialog for that code | `planes.checkout.datos` |

- **States and rules:**
  - **Deep link by hash** (`planes.html:470-471`): read once, when the page loads. Valid codes are
    the keys of `planes`: MEM-01, MEM-02, MEM-03, SRV-01 to SRV-07, SRV-08, SRV-08-R, SRV-08-P,
    SRV-09-1, SRV-09-2. Any other hash (`#membresias`, `#servicios`, `#terminos`) is a plain anchor.
    There is no `hashchange` listener, so changing the hash on an open page does nothing.
  - Any element with `data-plan` opens the dialog (delegated click handler, `planes.html:468`).
  - Width ≤ 860px: the header nav is hidden (`.nav{display:none}`, `planes.html:68`) and this page
    has no menu button; the header then has only the logo and "acceso clientes". Width ≤ 520px: the
    header link reads "acceso" (`.acc-x{display:none}`, `planes.html:77`).
  - The service buttons all read "contratar": tell them apart by `data-plan` or by their table row.
  - Footer text: "© 2026 Orpheus Studio · sitio · acceso clientes · Precios en MXN antes de IVA."
- **Source:** markup `planes.html:204-245`, `404`; tables and notes `planes.html:418-451`; open
  dialog and deep link `462-471`.

### `planes.terminos` · Términos y condiciones (section of the catalog page)

- **Role(s):** publico.
- **Reached from:** `public.menu` via "Términos y condiciones"; `public.home#planes` via
  "condiciones y términos"; scroll inside `planes.catalogo`; `portal.html` (see the portal spec).
- **Identifying content:** label "Versión TyC 2026.11"; h2 "Términos y condiciones"; first clause
  "1. Condiciones de pago"; last clause "12. Vigencia y aceptación"; closing line "Orpheus Studio ·
  Tecnología e innovación al servicio de las personas."
- **Sections:** twelve numbered clauses as h3: "1. Condiciones de pago", "2. Alcance del servicio",
  "3. Servicios y costos adicionales", "4. Modificaciones y solicitudes adicionales",
  "5. Membresías y servicios recurrentes", "6. Retrasos en los pagos, suspensión de actividades y
  cancelación por falta de pago", "7. Client Offboarding y acceso al portal", "8. Comunicaciones y
  notificaciones", "9. Recuperación de cuenta y recontratación", "10. Aprobaciones y entregables",
  "11. Impuestos y comprobantes fiscales", "12. Vigencia y aceptación".
- **Controls:** none.

  | Control (exact label or aria-label) | Element | What it does | Leads to |
  | ----------------------------------- | ------- | ------------ | -------- |
  | —                                   | —       | —            | —        |

- **States and rules:** the same twelve clauses are repeated inside the payment step of the dialog
  (`planes.html:340-382`).
- **Source:** `planes.html:247-293`.

### `planes.checkout.datos` · Contracting dialog, step 1 "Tus datos"

- **Role(s):** publico.
- **Reached from:** `planes.catalogo` via "contratar MEM-01/02/03", "contratar" (service rows),
  "remoto", "presencial"; `public.home#planes` via "contratar" (deep link `planes.html#<cod>`);
  `planes.checkout.cobro` via "regresar".
- **Identifying content:** modal `dialog#dlg`; step list "Tus datos" (active), "Ventanilla de
  cobro", "Invitación"; plan summary, pattern "<cod> · membresía" or "<cod> · servicio", the plan
  name, and "$12,000 al mes + IVA" (membership) or "desde $7,500 + IVA" (service); h2 "Tus datos";
  caption "A este correo llega la invitación a tu portal."
- **Sections:**
  - Dialog frame, same on the three steps: close button, step list `ol.pl-steps` (current step has
    class `on`, earlier steps `ok`; not clickable), plan summary `#dlg-plan`.
  - Form `#f-datos` (`novalidate`), error line `#e-datos` (`role="alert"`).
- **Controls:**

  | Control (exact label or aria-label)                                                               | Element                                             | What it does                                             | Leads to                |
  | ------------------------------------------------------------------------------------------------- | --------------------------------------------------- | -------------------------------------------------------- | ----------------------- |
  | "Cerrar" (visible "×"; frame, every step)                                                         | `button.pl-x` inside `form[method="dialog"]`        | Closes the dialog. Field values are kept                 | `planes.catalogo`       |
  | Click on the backdrop (frame, every step)                                                         | click on `dialog#dlg` itself                        | Closes the dialog                                        | `planes.catalogo`       |
  | Key `Escape` (frame, every step)                                                                  | native `<dialog>` behaviour, not in the mock's code | Closes the dialog                                        | `planes.catalogo`       |
  | "Empresa o marca"                                                                                 | `input#d-emp[autocomplete="organization"]`          | Required                                                 | —                       |
  | "Nombre de contacto"                                                                              | `input#d-con[autocomplete="name"]`                  | Required                                                 | —                       |
  | "Correo"                                                                                          | `input#d-mail[type="email"]`                        | Required, format checked                                 | —                       |
  | "WhatsApp" (placeholder "10 dígitos")                                                             | `input#d-tel[type="tel"][inputmode="tel"]`          | Optional; when filled it needs at least 10 digits        | —                       |
  | "Giro del negocio" (placeholder "Ej. cafetería, inmobiliaria, distribuidora")                     | `input#d-giro`                                      | Optional                                                 | —                       |
  | "Ciudad"                                                                                          | `input#d-ciu`                                       | Optional                                                 | —                       |
  | "¿Qué quieres lograr? opcional"                                                                   | `textarea#d-obj`                                    | Optional                                                 | —                       |
  | "Necesito factura"                                                                                | `input#d-fac[type="checkbox"]`                      | Shows or hides the fiscal block `#fiscal`                | stays                   |
  | "Razón social"                                                                                    | `input#d-razon` (inside `#fiscal`)                  | Required when "Necesito factura" is checked              | —                       |
  | "RFC"                                                                                             | `input#d-rfc[maxlength="13"]`                       | Required and format checked when invoicing               | —                       |
  | "Código postal fiscal"                                                                            | `input#d-cp[inputmode="numeric"][maxlength="5"]`    | Required (5 digits) when invoicing                       | —                       |
  | "Uso de CFDI": "G03 · Gastos en general", "I04 · Equipo de cómputo", "S01 · Sin efectos fiscales" | `select#d-uso`                                      | Choice, first option by default                          | —                       |
  | "¿Te atendió alguien de ventas? opcional" (placeholder "Nombre de tu ejecutivo o asesor")         | `input#d-vend`                                      | Optional; stored as `vendedor`                           | —                       |
  | "Leí qué incluye y qué no incluye el plan"                                                        | `input#d-acepto[type="checkbox"]`                   | Required                                                 | —                       |
  | "continuar a la ventanilla de cobro"                                                              | `button.pill.pill--solid[type="submit"]`            | Validates, builds the price breakdown and goes to step 2 | `planes.checkout.cobro` |

- **States and rules:**
  - Opening (`abrir(cod)`, `planes.html:462-467`): sets the plan, fills the summary, clears both
    error lines, shows step 1 and calls `showModal()`. Field values from a previous opening are not
    cleared.
  - Validation (`planes.html:474-481`), first failing rule wins, message in `#e-datos`:
    1. "Empresa o marca" or "Nombre de contacto" empty: "Falta el nombre de la empresa o del
       contacto."
    2. Mail not matching `/^[^\s@]+@[^\s@]+\.[^\s@]+$/`: "Revisa el correo: ahí llega tu
       invitación." (focus goes to "Correo").
    3. WhatsApp filled with fewer than 10 digits: "El WhatsApp debe tener 10 dígitos." (focus goes
       to "WhatsApp").
    4. "Necesito factura" checked and "Razón social" empty, or RFC not matching
       `/^[A-ZÑ&]{3,4}\d{6}[A-Z0-9]{3}$/i`, or postal code not 5 digits: "Para facturar necesitamos
       razón social, un RFC válido y el código postal fiscal."
    5. "Leí qué incluye y qué no incluye el plan" unchecked: "Confirma que leíste las condiciones
       del plan."
  - The `required` attributes are not enforced by the browser because the form has `novalidate`.
- **Source:** markup `planes.html:296-327`; script `planes.html:454-483`.

### `planes.checkout.cobro` · Contracting dialog, step 2 "Ventanilla de cobro"

- **Role(s):** publico.
- **Reached from:** `planes.checkout.datos` via "continuar a la ventanilla de cobro" (valid form).
- **Identifying content:** step list with "Ventanilla de cobro" active; h2 "Ventanilla de cobro";
  breakdown lines "IVA 16%" and "Total a pagar hoy"; legend "Forma de pago"; caption "Prototipo: la
  pasarela todavía no está conectada. El botón simula un pago aprobado."
- **Sections:**
  - Breakdown `#desglose`: first line "<nombre> · primer mes" (membership) or "<nombre> · anticipo
    50%" (service) with a note and the amount; "IVA 16%"; "Total a pagar hoy". Notes:
    - Membership: "Se renueva cada mes." MEM-03 adds " Incluye el OIA presencial (Operational
      Intelligence Assessment) al iniciar; fuera de Querétaro, los viáticos se cobran aparte, a
      costo."
    - Service: "Precio base $7,500. Si tu alcance requiere más, lo confirmamos contigo antes de
      empezar." (with the plan's base price).
    - SRV-08-R: "Sesiones remotas." SRV-08-P: "Incluye 2 visitas dentro de Querétaro o 1 visita
      fuera de Querétaro. Fuera de Querétaro, transporte, hospedaje y alimentos se cobran aparte, a
      costo."
    - **OIA prerequisite** (`requiereOIA`, codes SRV-04, SRV-05, SRV-07, SRV-09-1, SRV-09-2,
      `planes.html:422`, `485`): the note gets the extra sentence " Antes de arrancar se realiza el
      OIA obligatorio (remoto $6,500 o presencial $10,500 MXN más IVA), que se contrata por separado
      si aún no lo tienes." This is the whole effect of the rule: it does not block the purchase,
      does not add the OIA to the total and does not check whether the customer already has one.
  - Payment methods, SPEI block, scope disclosure, terms box and acceptance checkbox, error line
    `#e-cobro` (`role="alert"`), actions.
- **Controls:**

  | Control (exact label or aria-label)                                                                                      | Element                                                                    | What it does                                                                                                                            | Leads to                |
  | ------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- | ----------------------- |
  | "Pago en línea" ("Tarjeta de crédito o débito en la pasarela segura. Tus datos de tarjeta nunca pasan por esta página.") | `input[type="radio"][name="metodo"][value="en-linea"]`, checked by default | Hides the SPEI block; the submit button reads "pagar $13,920" (pattern "pagar " + total)                                                | stays                   |
  | "Transferencia SPEI" ("Te damos la CLABE y confirmamos tu pago en 1 día hábil.")                                         | `input[type="radio"][name="metodo"][value="spei"]`                         | Shows the SPEI block `#spei`; the submit button reads "ya transferí"                                                                    | stays                   |
  | "Qué incluye y qué no incluye <nombre del plan>"                                                                         | `details#alcance > summary`                                                | Expands a two-column table "Incluye" / "No incluye" for the plan                                                                        | stays                   |
  | Region "Términos y condiciones"                                                                                          | `div.pl-tyc[tabindex="0"][role="region"]`                                  | Scrollable box (max height 220px) with the twelve clauses                                                                               | stays                   |
  | "Acepto los Términos y condiciones (TyC 2026.11). Los avisos y documentos llegan a <correo>."                            | `input#c-tyc[type="checkbox"]`                                             | Required to pay. Unchecked each time step 2 is built                                                                                    | —                       |
  | "regresar"                                                                                                               | `button#b-atras.pill[type="button"]`                                       | Goes back to step 1 with the fields kept                                                                                                | `planes.checkout.datos` |
  | "pagar $13,920" (online) / "ya transferí" (SPEI)                                                                         | `button#b-pagar.pill.pill--cta[type="submit"]`                             | Checks the terms box, stores the contract in `localStorage`, posts it to the Make webhook and waits for the response, then shows step 3 | `planes.checkout.listo` |

- **States and rules:**
  - **Payment options:** "Pago en línea" is a simulation. `PAGO_URL` is empty and marked "POR
    DEFINIR: link de la pasarela de pago" (`planes.html:410`); if it had a value, the button would
    redirect there with `location.href` and nothing else would run (`planes.html:510`). No option is
    disabled.
  - **SPEI block:** "CLABE para transferir", the placeholder "POR DEFINIR: CLABE de Orpheus Studio",
    "Referencia: OS-<cod sin el primer guion>-<5 dígitos>" (for example "OS-MEM02-48213") and "Fecha
    límite de pago: <fecha>. Después de esa fecha aplica el proceso de pagos vencidos de los
    términos." (today plus 7 days, long `es-MX` format such as "3 de enero de 2027").
  - Terms box unchecked on submit: "Para continuar acepta los Términos y condiciones." (focus goes
    to the checkbox).
  - **On confirm** (`planes.html:505-522`):
    1. Builds `registro` with `id`, `fecha`, `plan`, `cliente`, `terminos` (version "TyC 2026.11"),
       `pago` (`metodo`, `referencia`, `vence`, `subtotal`, `iva`, `total`, `estado` = "pagado" for
       online or "en revisión" for SPEI) and `procesado:false`.
    2. Appends it to the array in `localStorage["orpheus-contrataciones"]`.
    3. `POST` to `https://hook.us2.make.com/<redacted>` with
       `Content-Type: application/json` and body `{evento:"plan.contratado", ...registro}`. The call
       is awaited.
    4. If the request throws, `#e-cobro` is set to "El pago quedó registrado, pero no pudimos avisar
       al equipo. Te contactamos en breve." and the flow continues to step 3 anyway.
- **Source:** markup `planes.html:329-387`; breakdown and step build `planes.html:484-497`; method
  switch `499-502`; confirm `505-522`.

### `planes.checkout.listo` · Contracting dialog, step 3 "Invitación"

- **Role(s):** publico.
- **Reached from:** `planes.checkout.cobro` via "pagar $…" or "ya transferí" (terms accepted).
- **Identifying content:** step list with "Invitación" active; h2 "Pago aprobado" (online) or
  "Recibimos tu solicitud" (SPEI); the static default "Listo" is never shown; list "Abre la
  invitación y crea tu contraseña.", "En tu portal empieza por el brief del negocio: con eso
  preparamos tu diagnóstico.", "Agendamos contigo la primera sesión."; caption "Prototipo: en el
  sitio real la invitación llega por correo."
- **Sections:** confirmation text `#l-txt`:
  - Online: "Ya contrataste <plan>. Te enviamos la invitación al portal de <empresa> a <correo>."
  - SPEI: "En cuanto confirmemos tu transferencia te enviamos la invitación al portal a <correo>.
    Referencia: <referencia>."
- **Controls:**

  | Control (exact label or aria-label) | Element                                          | What it does                                             | Leads to         |
  | ----------------------------------- | ------------------------------------------------ | -------------------------------------------------------- | ---------------- |
  | "abrir mi invitación"               | `a.pill.pill--solid[href="portal.html#activar"]` | Navigates to the account activation screen of the portal | `acceso.activar` |
  | "volver al sitio"                   | `a.pill[href="index.html"]`                      | Navigates to the landing                                 | `public.home`    |

- **States and rules:** there is no back button on this step. "Cerrar", the backdrop and `Escape`
  still close the dialog.
- **Source:** markup `planes.html:389-401`; texts `planes.html:517-521`.

## 3. Navigation edges

Conventions: every role is `publico`. When the target is an element inside a section, the anchor is
given in parentheses after the id. Targets outside the site start with `ext:`. `acceso.*` ids belong
to the portal spec.

```
public.home -> public.home#portada | via: logo "Orpheus Studio, inicio" | role: publico | when: always
public.home -> public.menu | via: "menú" (accessible name "Abrir menú") | role: publico | when: always
public.home -> acceso.acceso | via: "acceso clientes" (header) | role: publico | when: viewport wider than 520px
public.home -> brief.intro | via: "agenda tu diagnóstico" (header) | role: publico | when: always; resumes on the last brief screen if the brief was already started
public.menu -> public.home | via: "Cerrar menú", click on the veil, or Escape | role: publico | when: always
public.menu -> public.home#portada | via: logo "Orpheus Studio, inicio" | role: publico | when: always
public.menu -> public.home#equipo | via: "Nosotros" | role: publico | when: always
public.menu -> public.home#servicios | via: "Servicios" | role: publico | when: always
public.menu -> public.home#casos | via: "Portafolio" | role: publico | when: always
public.menu -> planes.catalogo | via: "Planes" | role: publico | when: always
public.menu -> public.home#enfoque | via: "Metodología" | role: publico | when: always
public.menu -> public.home#contacto | via: "Contacto" | role: publico | when: always
public.menu -> brief.intro | via: "Agenda tu diagnóstico" | role: publico | when: always
public.menu -> acceso.acceso | via: "Acceso clientes" | role: publico | when: always
public.menu -> planes.catalogo | via: "Planes y membresías" | role: publico | when: always
public.menu -> planes.terminos | via: "Términos y condiciones" | role: publico | when: always
public.menu -> public.home#casos (#caso-hergom) | via: "Hergom Chimenea" | role: publico | when: always
public.menu -> public.home#casos (#caso-lazona) | via: "La Zona" | role: publico | when: always
public.menu -> public.home#casos (#caso-eurocantos) | via: "Eurocantos" | role: publico | when: always
public.menu -> public.home#casos (#proy-dopme) | via: "DopMe" | role: publico | when: always
public.menu -> public.home#casos (#proy-trainon) | via: "TrainOn" | role: publico | when: always
public.home#portada -> public.home#casos (#caso-hergom) | via: deck card "Hergom Chimenea" | role: publico | when: card is in front of the deck
public.home#portada -> public.home#casos (#caso-lazona) | via: deck card "La Zona" | role: publico | when: card is in front of the deck
public.home#portada -> public.home#casos (#caso-eurocantos) | via: deck card "Eurocantos" | role: publico | when: card is in front of the deck
public.home#portada -> public.home#casos (#produccion) | via: deck card "Producción" | role: publico | when: card is in front of the deck
public.home#portada -> public.home#casos (#proy-dopme) | via: deck card "DopMe" | role: publico | when: card is in front of the deck
public.home#portada -> public.home#casos (#proy-ticketsaver) | via: deck card "TicketSaver" | role: publico | when: card is in front of the deck
public.home#portada -> public.home#casos (#proy-candylabs) | via: deck card "CandyLabs" | role: publico | when: card is in front of the deck
public.home#portada -> public.home#casos (#proy-trainon) | via: deck card "TrainOn" | role: publico | when: card is in front of the deck
public.home#portada -> public.home#enfoque | via: "Enfoque y metodología" | role: publico | when: always
public.home#casos -> public.home#casos (#cat-estrategia) | via: "Estrategia e innovación" | role: publico | when: always
public.home#casos -> public.home#casos (#cat-marketing) | via: "Marketing y contenido" | role: publico | when: always
public.home#casos -> public.home#casos (#cat-ia) | via: "IA y automatización" | role: publico | when: always
public.home#casos -> public.home#casos (#cat-desarrollo) | via: "Software e integraciones" | role: publico | when: always
public.home#casos -> ext:img/hergom-N-*.jpg (new tab) | via: "Ver captura completa: Bandeja" (and "Primera respuesta", "Filtro", "Paso al equipo") | role: publico | when: always
public.home#casos -> ext:img/eurocantos-0-planeacion.jpg (new tab) | via: "ver diagrama completo ↗" | role: publico | when: photo 1 of the Eurocantos carousel is showing
public.home#casos -> ext:img/produccion/renzu-*.jpg (new tab) | via: "Ver foto completa: <Categoría> NN" (23 photos) | role: publico | when: the photo is not hidden by the category filter
public.home#planes -> planes.checkout.datos | via: "contratar" (aria-label "Contratar <nombre>"), 3 memberships and 10 services | role: publico | when: always; deep link planes.html#<cod>
public.home#planes -> planes.catalogo (#membresias) | via: "+ N más y qué no incluye" | role: publico | when: always
public.home#planes -> planes.catalogo | via: "ver planes completos" | role: publico | when: always
public.home#planes -> planes.terminos | via: "condiciones y términos" | role: publico | when: always
public.home#contacto -> brief.intro | via: "agenda tu diagnóstico" | role: publico | when: always; resumes on the last brief screen if the brief was already started
public.home#contacto -> ext:mailto:admin@orpheustudio.com | via: "admin@orpheustudio.com" | role: publico | when: always
public.home#contacto -> ext:https://wa.me/524422820766 (new tab) | via: "442 282 0766" | role: publico | when: always
public.home#contacto -> planes.catalogo | via: "planes" (footer) | role: publico | when: always
public.home#contacto -> acceso.acceso | via: "acceso clientes" (footer) | role: publico | when: always
public.home#contacto -> public.home#portada | via: "volver arriba" | role: publico | when: always
brief.intro -> brief.step.contacto | via: "empezar el brief →" | role: publico | when: always
brief.intro -> public.home | via: "Cerrar el brief" or Escape (same on every brief.* screen) | role: publico | when: always; state is kept
brief.step.contacto -> brief.intro | via: "volver al inicio" | role: publico | when: always
brief.step.contacto -> brief.step.negocio | via: "siguiente →" | role: publico | when: name, company and (mail or WhatsApp) filled, mail well formed
brief.step.negocio -> brief.step.contacto | via: "← anterior" | role: publico | when: always
brief.step.negocio -> brief.step.situacion | via: "siguiente →" | role: publico | when: always
brief.step.situacion -> brief.step.negocio | via: "← anterior" | role: publico | when: always
brief.step.situacion -> brief.step.necesidades | via: "siguiente →" | role: publico | when: always
brief.step.necesidades -> brief.step.situacion | via: "← anterior" | role: publico | when: always
brief.step.necesidades -> brief.step.objetivos | via: "siguiente →" | role: publico | when: always
brief.step.objetivos -> brief.step.necesidades | via: "← anterior" | role: publico | when: always
brief.step.objetivos -> brief.step.inversion | via: "siguiente →" | role: publico | when: always
brief.step.inversion -> brief.step.objetivos | via: "← anterior" | role: publico | when: always
brief.step.inversion -> brief.agenda | via: "enviar y elegir horario →" | role: publico | when: always; fires webhook event brief_enviado
brief.agenda -> brief.step.inversion | via: "← revisar brief" | role: publico | when: always
brief.agenda -> brief.gracias | via: "agendar en Google Calendar →" | role: publico | when: a day and an hour are chosen; fires webhook event cita_agendada and opens ext:https://calendar.google.com/calendar/render in a new tab
brief.gracias -> ext:https://calendar.google.com/calendar/render (new tab) | via: "abrir Google Calendar otra vez" | role: publico | when: always
brief.gracias -> public.home | via: "volver al portafolio →" | role: publico | when: always
planes.catalogo -> public.home | via: logo "Orpheus Studio, inicio" | role: publico | when: always
planes.catalogo -> public.home#equipo | via: "nosotros" | role: publico | when: viewport wider than 860px
planes.catalogo -> public.home#servicios | via: "servicios" | role: publico | when: viewport wider than 860px
planes.catalogo -> public.home#casos | via: "portafolio" | role: publico | when: viewport wider than 860px
planes.catalogo -> planes.catalogo | via: "planes" | role: publico | when: viewport wider than 860px
planes.catalogo -> public.home#contacto | via: "contacto" | role: publico | when: viewport wider than 860px
planes.catalogo -> acceso.acceso | via: "acceso clientes" (header; reads "acceso" at 520px or less) | role: publico | when: always
planes.catalogo -> planes.checkout.datos | via: "contratar MEM-01", "contratar MEM-02", "contratar MEM-03" | role: publico | when: always
planes.catalogo -> planes.checkout.datos | via: "contratar" (rows SRV-01 to SRV-07, SRV-09-1, SRV-09-2) | role: publico | when: always
planes.catalogo -> planes.checkout.datos | via: "remoto" or "presencial" (row SRV-08) | role: publico | when: always
planes.catalogo -> planes.checkout.datos | via: URL hash planes.html#<cod> | role: publico | when: on page load, hash is a known plan code
planes.catalogo -> planes.terminos | via: scroll (no control inside planes.html) | role: publico | when: always
planes.catalogo -> public.home | via: "sitio" (footer) | role: publico | when: always
planes.catalogo -> acceso.acceso | via: "acceso clientes" (footer) | role: publico | when: always
planes.checkout.datos -> planes.checkout.cobro | via: "continuar a la ventanilla de cobro" | role: publico | when: form valid
planes.checkout.datos -> planes.catalogo | via: "Cerrar" (×), backdrop click or Escape (same on every planes.checkout.* screen) | role: publico | when: always
planes.checkout.cobro -> planes.checkout.datos | via: "regresar" | role: publico | when: always
planes.checkout.cobro -> planes.checkout.listo | via: "pagar $<total>" (online) or "ya transferí" (SPEI) | role: publico | when: terms checkbox checked; writes localStorage and fires webhook event plan.contratado
planes.checkout.listo -> acceso.activar | via: "abrir mi invitación" | role: publico | when: always
planes.checkout.listo -> public.home | via: "volver al sitio" | role: publico | when: always
```

## 4. Data touched

- **`TARIFAS`** (`js/tarifas.js:2-43`), read by both pages:
  - `version` ("Precios 2026.1 · MXN antes de IVA").
  - `servicios[]`: `cod`, `nombre`, `incluye`, `min`, `max`, `linea`, and optionally `obligatorio`,
    `estimado`, `modalidades[]` (`cod`, `nombre`, `precio`, `nota`).
  - `membresias[]`: `cod`, `nombre`, `precio`, `resumen`, `linea`, `incluye[]`, `no[]`, `nota`.
  - `notaOIA`, `notaServicios`, `notaMembresias`, `condiciones[]` (pairs title, text).
- **Client Brief** (`index.html`):
  - `BRIEF_CONFIG`: `WEBHOOK_URL`, `AGENDA_URL` (empty), `CORREO_ORPHEUS`, `DURACION_MIN`,
    `HORARIOS`, `DIAS_A_MOSTRAR`, `ZONA`.
  - `respuestas` (in memory): `nombre`, `puesto`, `empresa`, `ciudad`, `correo`, `whatsapp`, `web`,
    `giro`, `anios`, `equipo`, `ticket`, `productos`, `cliente_ideal`, `motivo`, `canales[]`,
    `herramientas`, `servicios[]`, `problema`, `intentado`, `obj_3m`, `obj_12m`, `exito`,
    `inversion`, `arranque`, `decision`.
  - `cita` (in memory): `dia`, `hora`.
  - Webhook payload (`plano(evento)`, form-encoded): `formulario` = "client_brief", `evento` =
    "brief_enviado" or "cita_agendada", `enviado`, `zona`, `invitado_orpheus`, the answers,
    `resumen`, and for the second event `cita`, `cita_inicio`, `cita_fin`, `duracion_min`.
- **Contracting** (`planes.html`):
  - Constants `PAGO_URL` (empty), `MAKE_WEBHOOK_URL`, `IVA` = 0.16.
  - `planes{}`: one entry per membership, service and OIA modality, with `cod`, `tipo`
    ("membresia" or "servicio"), `nombre`, `resumen`, `precio`, `max`, `linea`, `incluye`, `no`,
    `nota`, `modalidades`, `obligatorio`, `oia`.
  - `datos`: `empresa`, `contacto`, `correo` (lower-cased), `whatsapp`, `giro`, `ciudad`,
    `objetivo`, `vendedor` (or `null`), `factura` (`razon`, `rfc` upper-cased, `cp`, `uso`, or
    `null`).
  - `registro`: `id` ("k" + timestamp), `fecha`, `plan` (`cod`, `tipo`, `nombre`, `precio`,
    `linea`, `incluye`), `cliente` (= `datos`), `terminos` (`version`, `aceptado`, `correo`), `pago`
    (`metodo` "en-linea" or "spei", `referencia`, `vence`, `subtotal`, `iva`, `total`, `estado`),
    `procesado`.
  - `localStorage["orpheus-contrataciones"]`: JSON array of `registro`. `portal.html` reads this key
    (`portal.html:3730`), which is how a contract made here shows up in the portal mock.
  - Webhook body (JSON): `{evento:"plan.contratado", ...registro}`.

## 5. Observations

Dead or placeholder controls and values:

1. **Both forms post to a live Make webhook** (`https://hook.us2.make.com/<redacted>`,
   `index.html:1719`, `planes.html:411`). Events: `brief_enviado`, `cita_agendada`,
   `plan.contratado`. The mock README says "Los formularios envían datos reales a Make". Browser
   tests must intercept that host before pressing "enviar y elegir horario →", "agendar en Google
   Calendar →" or "pagar".
2. "Pago en línea" is a placeholder: `PAGO_URL = ""` with the comment "POR DEFINIR: link de la
   pasarela de pago" (`planes.html:410`), and the on-screen caption "Prototipo: la pasarela todavía
   no está conectada. El botón simula un pago aprobado." (`planes.html:384`). Pressing "pagar" marks
   the payment as "pagado" with no payment.
3. SPEI shows "POR DEFINIR: CLABE de Orpheus Studio" instead of an account number
   (`planes.html:337`). "ya transferí" is accepted with no proof.
4. "abrir mi invitación" is a prototype shortcut to `portal.html#activar`; the caption says
   "Prototipo: en el sitio real la invitación llega por correo." (`planes.html:399-400`).
5. `BRIEF_CONFIG.AGENDA_URL` is empty (`index.html:1720`), so the link "abre la agenda de Orpheus
   Studio" never renders.
6. The agenda offers every hour of every weekday with no availability check and no holidays. The
   booking is only a pre-filled Google Calendar link that the visitor must save; the thank-you
   screen appears 300 ms after the click whether or not the event is saved (`index.html:1997-2001`).
7. Indicators that look like controls but are not: the dots under the production row (`.sc-dots`,
   `index.html:1207`), the brief progress route (`.b-ruta`), the dialog step list (`ol.pl-steps`,
   `planes.html:298-300`), the line pills and tags, the three pills in the menu footer.
8. Page title "Orpheus Studio Portafolio (Copy)" is a leftover (`index.html:2`).

Screens or sections with weak or missing ways in:

9. `public.home#planes` has no inbound link. The menu entry "Planes" and the footer link "planes"
   go to `planes.html`, and nothing links to `index.html#planes`. It is reached only by scrolling.
10. On `planes.html` at 860px or less the header nav is hidden and there is no menu button
    (`planes.html:68`). The only links left are the logo, "acceso clientes" and the footer.
11. The sections `#membresias`, `#servicios`, `#terminos` and "Condiciones" of `planes.html` have no
    navigation inside that page; "Condiciones" has no id at all (`planes.html:242`).
12. The landing header has no inline nav and no direct "planes" link; `.nav` and `.planes-link`
    styles exist without elements (`index.html:64-76`).

Inconsistencies and likely bugs (read from the code, not run):

13. The OIA "contratar" link of the landing goes to `planes.html#SRV-08`, which opens the checkout
    for the parent code with "desde $6,500 + IVA" and the generic note "Precio base $6,500…". The
    catalog page itself never offers that code: it offers "remoto" (SRV-08-R) and "presencial"
    (SRV-08-P) (`index.html:2298`, `planes.html:420-421`, `446`).
14. The OIA prerequisite is informative only: `requiereOIA` adds one sentence to the breakdown and
    blocks nothing (`planes.html:422`, `485`).
15. If the webhook call fails, the message "El pago quedó registrado, pero no pudimos avisar al
    equipo. Te contactamos en breve." is written into step 2 and step 3 is shown immediately, so the
    visitor never sees it (`planes.html:516-521`).
16. `srvNo` rewrites the "Consumo de IA" text in place (`planes.html:438-439`) and the conditions
    list is rendered afterwards from the same array (`planes.html:451`). So "Condiciones" shows
    "lo que exceda el límite de 100 créditos o tokens se cotiza aparte." instead of the sentence in
    `tarifas.js:34`.
17. After "regresar" and "continuar…" again with "Transferencia SPEI" still selected, the submit
    label is reset to "pagar $…" while the SPEI block stays visible (`planes.html:489` against
    `499-502`).
18. The dialog keeps field values between openings and between plans; only the two error lines and
    the terms checkbox are reset (`planes.html:465`, `493`).
19. In step 1 of the dialog only two labels carry "opcional", but "WhatsApp", "Giro del negocio" and
    "Ciudad" are also optional in the validation (`planes.html:311-313`, `476-480`).
20. Client Brief: closing never resets it. After the thank-you screen every "agenda tu diagnóstico"
    control reopens "Gracias, …" and a new brief needs a page reload (`index.html:1771`,
    `1785-1790`).
21. Client Brief: "← revisar brief" then "enviar y elegir horario →" sends `brief_enviado` again
    (`index.html:1917`, `1957-1960`, `2002`).
22. Client Brief: only step 1 is validated; steps 2 to 6 can be sent empty, and the WhatsApp number
    is not checked (`index.html:1930`).
23. Client Brief: the webhook date uses local-time getters on a date built in UTC, while the
    calendar link uses the UTC date (`index.html:1944`, `1864`). The two can differ by a day in
    browsers far from UTC. Unclear whether this is intended.
24. "Contacto" in the menu scrolls to `#contacto`, while the header pill with the same `href` opens
    the brief. Two different results for the same target (`index.html:770`, `779`).
25. The heading "Elige cómo trabajamos juntos" is used both for the landing section `#planes` (h2)
    and for `planes.html` (h1). Tests should tell the two apart by URL.
26. Copy: the method section says "Una junta semanal de una hora" for "Acompañamiento"
    (`index.html:953`), while the memberships list "1 sesión mensual" (`tarifas.js:21-27`).
27. Hero deck: the eight links overlap; back cards are partly covered or fully transparent but stay
    focusable (`index.html:124-126`). Click by `href` on the front card, or assert the `href` values.
28. Several headings concatenate without a space in the DOM ("ClientBrief", "01Contacto",
    "Gracias,Ana", "1Estrategia", "HergomChimenea") because of `<span>`, `<b>` or `<br>` splits.
    Match them with partial text or by element.

Demo-only scaffolding and environment notes:

29. GSAP and ScrollTrigger come from cdnjs (`index.html:2017-2018`). Offline, or with reduced
    motion, the deck is not pinned and the transition block is not rendered; page height and scroll
    positions differ between the two modes.
30. The calendar link, the WhatsApp link, the image links and the production photos open new tabs
    (`target="_blank"`).
31. Case and project cards have no detail pages; "imagen ilustrativa" marks placeholder imagery on
    nine project cards (`index.html:1219`, `1231`, `1242`, `1254`, `1328`, `1343`, `1354`, `1369`,
    `1379`).
