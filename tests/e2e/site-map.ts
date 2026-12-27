import { E2E_CLIENTE } from './support/fixtures'
import { exact, messagesAt, t } from './support/i18n'
import { DEMO_CLIENTE_ID } from '../../app/config/demoClient'
import { TARIFAS } from '../../app/config/tarifas'

/**
 * The site as a user walks it: which screens exist, how you get to each one from the
 * main page, and how you know you arrived. Data only. The tests in this folder are
 * generated from it, and `contract/site-map.e2e.ts` checks it against the pages and the
 * sidebar that exist on disk, so a page or a sidebar item nobody mapped fails the suite.
 *
 * Three ideas:
 *
 * - A **checkpoint** is a screen many flows start from (the landing, the price list, the
 *   client portal…). Each has a direct way in (`url`) and one edge from another
 *   checkpoint (`from`). The edge is tested once; every other test starts at the
 *   checkpoint directly, so nobody re-clicks the whole way from the home page.
 * - A **feature** is something a user reaches from a checkpoint in a few steps. Home page
 *   → checkpoint (tested once) plus checkpoint → feature (tested per feature) proves the
 *   feature is reachable from the home page.
 * - `status: 'planned'` marks what the 23 Dec 2026 mocks specify and the app does not
 *   have yet. It shows as a skipped test naming the master-plan PR that brings it, and
 *   the contract test turns red the day its sidebar item ships, so the entry cannot rot.
 *
 * Words on screen come from `locales/es.json` through `t()`. Selectors are the ones a
 * user depends on (roles, names, anchors); CSS appears only where the app has no
 * accessible handle (the sidebar, the desk scene).
 *
 * Narrative version, with the mocks side by side: docs/specs/user-flows.md.
 */

/* ------------------------------------------------------------------ vocabulary */

export type Role = 'publico' | 'cliente' | 'equipo'

type AriaRole =
  | 'alert'
  | 'banner'
  | 'button'
  | 'checkbox'
  | 'contentinfo'
  | 'dialog'
  | 'group'
  | 'heading'
  | 'link'
  | 'navigation'
  | 'radio'
  | 'region'
  | 'row'
  | 'textbox'

interface Scoped {
  /** Look only inside this element. */
  within?: Where
  /** Take the nth match (0-based) when several are expected. */
  nth?: number
}

/** How a control or a landmark is found. */
export type Where =
  | (Scoped & { role: AriaRole; name?: string | RegExp; exact?: boolean; level?: number })
  | (Scoped & { label: string | RegExp; exact?: boolean })
  | (Scoped & { text: string | RegExp; exact?: boolean })
  | (Scoped & { css: string; hasText?: string | RegExp })

export type Step = { click: Where } | { fill: Where; value: string } | { check: Where }

/** How a test knows it is on the right screen. */
export interface Arrival {
  /** Matched against path + query + hash, e.g. `/portal?tab=inicio`. */
  url?: RegExp
  /** Landmarks that must be visible. */
  see: Where[]
  /** For `#anchor` links: this element must have been scrolled to. */
  anchored?: string
}

export type CheckpointId = 'home' | 'planes' | 'brief' | 'login' | 'cliente' | 'equipo' | 'preview'

export interface Checkpoint {
  id: CheckpointId
  title: string
  role: Role
  /** The direct way in, used by every test that is not about getting here. */
  url: string
  arrival: Arrival
  /** How a user gets here. `home` has none: it is where everybody starts. */
  from?: { checkpoint: CheckpointId; steps: Step[] }
  /** Screen id in docs/specs. */
  spec: string
}

export interface Feature {
  id: string
  title: string
  role: Role
  from: CheckpointId
  steps: Step[]
  arrival: Arrival
  status: 'live' | 'planned'
  /** For `planned`: the block of docs/portal-master-plan.md that brings it. */
  plan?: string
  /** The sidebar item this feature is, as written in `app/config/workspaceNav.ts`. */
  navId?: string
  /**
   * Set when the app is known not to get there yet. The test is then expected to fail,
   * and fails for real the day the app is fixed: delete the field then.
   */
  knownGap?: string
  /** Screen id in docs/specs. */
  spec: string
}

/**
 * First seen in CI on 27 Dec 2026: coming from another page, a header link such as
 * "/#equipo" loads the landing with the section about 3,450px below the top of the window,
 * the same distance for five different sections. The address is right, the view is not.
 * Likely cause: the browser jumps to the anchor on load, and the landing's scroll
 * animations then add their pinned length above it.
 */
const PLANES_NAV_GAP =
  'a header section link followed from another page loads the landing far above the section'

/* --------------------------------------------------------------------- handles */

const header: Where = { role: 'banner' }
const footer: Where = { role: 'contentinfo' }
const headerNav: Where = { role: 'navigation', name: 'Secciones' }
const sidebar: Where = { css: 'aside.riel' }
const checkoutDialog: Where = { role: 'dialog', name: t('planes.checkout.paso1'), exact: true }

const h1 = (name: string): Where => ({ role: 'heading', level: 1, name, exact: true })
const sidebarItem = (label: string): Where => ({
  role: 'link',
  name: label,
  exact: true,
  within: sidebar,
})
/** The sidebar item that is marked as the current section. */
const sidebarCurrent = (label: string): Where => ({
  css: 'a.item[aria-current="page"]',
  hasText: exact(label),
  within: sidebar,
})

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const at = (path: string) => new RegExp(`^${escapeRe(path)}$`)

/* ------------------------------------------------------------------ checkpoints */

export const CHECKPOINTS: Record<CheckpointId, Checkpoint> = {
  home: {
    id: 'home',
    title: 'Landing',
    role: 'publico',
    url: '/',
    arrival: {
      url: at('/'),
      see: [headerNav, { css: '#portada' }, footer],
    },
    spec: 'public.home',
  },

  planes: {
    id: 'planes',
    title: 'Planes y precios',
    role: 'publico',
    url: '/planes',
    arrival: {
      url: at('/planes'),
      see: [h1(t('planes.headline')), { css: '#membresias' }, { css: '#servicios' }],
    },
    from: {
      checkpoint: 'home',
      steps: [
        { click: { role: 'link', name: t('footer.planesLink'), exact: true, within: footer } },
      ],
    },
    spec: 'planes.catalogo',
  },

  brief: {
    id: 'brief',
    title: 'Client Brief',
    role: 'publico',
    url: '/brief',
    arrival: {
      url: at('/brief'),
      see: [
        { role: 'heading', level: 1, name: /Client\s*Brief/ },
        { role: 'button', name: t('brief.start') },
      ],
    },
    from: {
      checkpoint: 'home',
      steps: [{ click: { role: 'link', name: t('nav.agendaDiagnostico'), within: header } }],
    },
    spec: 'brief.intro',
  },

  login: {
    id: 'login',
    title: 'Acceso clientes',
    role: 'publico',
    url: '/portal/login',
    arrival: {
      url: at('/portal/login'),
      see: [
        { role: 'heading', name: t('acceso.login.title'), exact: true },
        { label: t('acceso.login.correoLabel'), exact: true },
        { role: 'button', name: t('acceso.login.submit'), exact: true },
      ],
    },
    // Signed out, "acceso clientes" points at /portal and the auth guard sends you here.
    from: {
      checkpoint: 'home',
      steps: [{ click: { role: 'link', name: t('nav.accesoClientes'), within: header } }],
    },
    spec: 'acceso.login',
  },

  cliente: {
    id: 'cliente',
    title: 'Portal del cliente',
    role: 'cliente',
    url: '/portal',
    arrival: {
      url: at('/portal?tab=inicio'),
      see: [
        sidebarCurrent(t('workspace.nav.inicio')),
        { text: t('workspace.desk.title'), exact: true },
      ],
    },
    // With a session the same header link goes straight in.
    from: {
      checkpoint: 'home',
      steps: [{ click: { role: 'link', name: t('nav.accesoClientes'), within: header } }],
    },
    spec: 'cliente.inicio',
  },

  equipo: {
    id: 'equipo',
    title: 'Panel del equipo',
    role: 'equipo',
    url: '/portal',
    arrival: {
      url: at('/portal?tab=espacio'),
      see: [sidebarCurrent(t('workspace.nav.espacio')), h1(t('workspace.admin.espacio.title'))],
    },
    from: {
      checkpoint: 'home',
      steps: [{ click: { role: 'link', name: t('nav.accesoClientes'), within: header } }],
    },
    spec: 'equipo.espacio',
  },

  preview: {
    id: 'preview',
    title: 'Vista previa del portal de un cliente',
    role: 'equipo',
    url: `/preview/${E2E_CLIENTE.id}`,
    arrival: {
      url: at(`/preview/${E2E_CLIENTE.id}`),
      see: [
        {
          text: t('workspace.preview.banner', {
            empresa: E2E_CLIENTE.empresa,
            contacto: E2E_CLIENTE.contacto,
          }),
        },
        { role: 'link', name: t('workspace.preview.backLink') },
      ],
    },
    from: {
      checkpoint: 'equipo',
      steps: [
        { click: sidebarItem(t('workspace.nav.clientes')) },
        {
          click: {
            role: 'link',
            name: t('workspace.admin.clientes.viewPortal'),
            within: { role: 'row', name: new RegExp(escapeRe(E2E_CLIENTE.empresa)) },
          },
        },
      ],
    },
    spec: 'equipo.preview',
  },
}

/* ---------------------------------------------------------------- public: landing */

/** The header's section links, in the order they are shown. */
export const HEADER_SECTIONS = [
  { key: 'nosotros', label: t('nav.nosotros'), anchor: 'equipo' },
  { key: 'servicios', label: t('nav.servicios'), anchor: 'servicios' },
  { key: 'portafolio', label: t('nav.portafolio'), anchor: 'casos' },
  { key: 'planes', label: t('nav.planes'), anchor: 'planes' },
  { key: 'metodologia', label: t('nav.metodologia'), anchor: 'enfoque' },
  { key: 'contacto', label: t('nav.contacto'), anchor: 'contacto' },
] as const

/** The landing's sections, top to bottom, with the heading that names each one. */
export const LANDING_SECTIONS = [
  { anchor: 'enfoque', heading: t('enfoque.headline') },
  { anchor: 'casos', heading: t('casos.headline') },
  { anchor: 'equipo', heading: t('equipo.headline') },
  { anchor: 'servicios', heading: t('servicios.headline') },
  { anchor: 'planes', heading: t('planes.headline') },
  { anchor: 'contacto', heading: t('contacto.eyebrow') },
] as const

/** The portfolio's index of categories: `casos.indice` in es.json carries label and target. */
const CASE_INDEX = messagesAt<{ label: string; href: string }[]>('casos.indice').map((item) => ({
  anchor: item.href.replace(/^#/, ''),
  label: item.label,
}))

const firstMembership = TARIFAS.membresias[0]!

const landingFeatures: Feature[] = [
  ...HEADER_SECTIONS.map(
    (s): Feature => ({
      id: `home.nav.${s.key}`,
      title: `Header "${s.label}" scrolls to #${s.anchor}`,
      role: 'publico',
      from: 'home',
      steps: [{ click: { role: 'link', name: s.label, exact: true, within: headerNav } }],
      arrival: {
        url: at(`/#${s.anchor}`),
        see: [{ css: `#${s.anchor}` }],
        anchored: `#${s.anchor}`,
      },
      status: 'live',
      spec: `public.home#${s.anchor}`,
    })
  ),
  {
    id: 'home.hero.enfoque',
    title: 'Hero "Enfoque y metodología" scrolls to #enfoque',
    role: 'publico',
    from: 'home',
    steps: [{ click: { role: 'link', name: t('hero.posicion.cta'), within: { css: '#portada' } } }],
    arrival: { url: at('/#enfoque'), see: [{ css: '#enfoque' }], anchored: '#enfoque' },
    status: 'live',
    spec: 'public.home#enfoque',
  },
  ...CASE_INDEX.map(
    (c): Feature => ({
      id: `home.casos.${c.anchor}`,
      title: `Portfolio index "${c.label}" scrolls to #${c.anchor}`,
      role: 'publico',
      from: 'home',
      // The pill's name also carries its number and a sublabel, so no exact match.
      steps: [{ click: { role: 'link', name: c.label, within: { css: '#casos nav.cat-indice' } } }],
      arrival: {
        url: at(`/#${c.anchor}`),
        see: [{ css: `#${c.anchor}` }],
        anchored: `#${c.anchor}`,
      },
      status: 'live',
      spec: 'public.home#casos',
    })
  ),
  {
    id: 'home.planes.completos',
    title: 'Landing price summary → full price list',
    role: 'publico',
    from: 'home',
    steps: [
      { click: { role: 'link', name: t('planes.verCompletos'), within: { css: '#planes' } } },
    ],
    arrival: CHECKPOINTS.planes.arrival,
    status: 'live',
    spec: 'planes.catalogo',
  },
  {
    id: 'home.planes.comparativa',
    title: 'Landing "+ N más y qué no incluye" → membership comparison',
    role: 'publico',
    from: 'home',
    steps: [
      {
        click: {
          role: 'link',
          name: new RegExp(escapeRe(t('planes.masYNo'))),
          within: { css: '#planes' },
          nth: 0,
        },
      },
    ],
    arrival: {
      url: at('/planes#membresias'),
      see: [{ role: 'heading', name: t('planes.membresias.title'), exact: true }],
      anchored: '#membresias',
    },
    status: 'live',
    spec: 'planes.catalogo',
  },
  {
    id: 'home.planes.contratar',
    title: `Landing "contratar ${firstMembership.nombre}" → checkout already open`,
    role: 'publico',
    from: 'home',
    steps: [
      {
        click: {
          role: 'link',
          name: `${t('planes.contratar')} ${firstMembership.nombre}`,
          exact: true,
          within: { css: '#planes' },
        },
      },
    ],
    arrival: {
      url: at(`/planes#${firstMembership.cod}`),
      see: [checkoutDialog, { text: firstMembership.nombre, exact: true, within: checkoutDialog }],
    },
    status: 'live',
    spec: 'planes.checkout.datos',
  },
  {
    id: 'home.planes.terminos',
    title: 'Landing "condiciones y términos" → terms on the price list',
    role: 'publico',
    from: 'home',
    steps: [{ click: { role: 'link', name: t('planes.terminos'), within: { css: '#planes' } } }],
    arrival: {
      url: at('/planes#terminos'),
      see: [{ role: 'heading', name: t('planes.terminosTitulo'), exact: true }],
      anchored: '#terminos',
    },
    status: 'live',
    spec: 'planes.terminos',
  },
  {
    id: 'home.contacto.cta',
    title: 'Closing call to action → Client Brief',
    role: 'publico',
    from: 'home',
    steps: [{ click: { role: 'link', name: t('contacto.cta'), within: { css: '#contacto' } } }],
    arrival: CHECKPOINTS.brief.arrival,
    status: 'live',
    spec: 'brief.intro',
  },
  {
    id: 'home.footer.arriba',
    title: 'Footer "volver arriba" scrolls to the top',
    role: 'publico',
    from: 'home',
    steps: [{ click: { role: 'link', name: t('footer.volverArriba'), within: footer } }],
    arrival: { url: at('/#portada'), see: [{ css: '#portada' }], anchored: '#portada' },
    status: 'live',
    spec: 'public.home#portada',
  },
  {
    id: 'home.footer.acceso',
    title: 'Footer "acceso clientes" → login',
    role: 'publico',
    from: 'home',
    steps: [{ click: { role: 'link', name: t('nav.accesoClientes'), within: footer } }],
    arrival: CHECKPOINTS.login.arrival,
    status: 'live',
    spec: 'acceso.login',
  },
]

/* ----------------------------------------------------------------- public: planes */

/** Every plan that can be contracted, memberships first. */
export const PLANS = [
  ...TARIFAS.membresias.map((m) => ({ cod: m.cod, nombre: m.nombre, tipo: 'membresia' as const })),
  ...TARIFAS.servicios.map((s) => ({ cod: s.cod, nombre: s.nombre, tipo: 'servicio' as const })),
]

const planButton = (plan: (typeof PLANS)[number]): Where =>
  plan.tipo === 'membresia'
    ? { role: 'button', name: `${t('planes.contratar')} ${plan.cod}`, exact: true }
    : {
        role: 'button',
        name: t('planes.contratar'),
        exact: true,
        within: { css: `tr#${plan.cod}` },
      }

const planesFeatures: Feature[] = [
  ...PLANS.map(
    (plan): Feature => ({
      id: `planes.contratar.${plan.cod}`,
      title: `"contratar" ${plan.cod} (${plan.nombre}) opens its checkout`,
      role: 'publico',
      from: 'planes',
      steps: [{ click: planButton(plan) }],
      arrival: {
        url: at('/planes'),
        see: [checkoutDialog, { text: plan.nombre, exact: true, within: checkoutDialog }],
      },
      status: 'live',
      spec: 'planes.checkout.datos',
    })
  ),
  // The header is the same component on every page, but away from the landing its links
  // are full page loads to "/#section": the browser has to land on the section after the
  // landing's scroll animations have laid the page out. It does not: see PLANES_NAV_GAP.
  ...HEADER_SECTIONS.map(
    (s): Feature => ({
      id: `planes.nav.${s.key}`,
      title: `Header "${s.label}" from the price list lands on the landing's #${s.anchor}`,
      role: 'publico',
      from: 'planes',
      steps: [{ click: { role: 'link', name: s.label, exact: true, within: headerNav } }],
      arrival: {
        url: at(`/#${s.anchor}`),
        see: [{ css: `#${s.anchor}` }],
        anchored: `#${s.anchor}`,
      },
      status: 'live',
      knownGap: PLANES_NAV_GAP,
      spec: `public.home#${s.anchor}`,
    })
  ),
  {
    id: 'planes.logo',
    title: 'Header logo from the price list → landing',
    role: 'publico',
    from: 'planes',
    steps: [{ click: { role: 'link', name: /, inicio$/, within: header } }],
    arrival: { url: at('/#portada'), see: CHECKPOINTS.home.arrival.see, anchored: '#portada' },
    status: 'live',
    spec: 'public.home',
  },
]

/* ------------------------------------------------------------ public: brief, acceso */

/** The six wizard steps, in order: URL slug and the title key under `brief.steps`. */
export const BRIEF_STEPS = [
  { slug: 'contacto', title: t('brief.steps.contact.title') },
  { slug: 'negocio', title: t('brief.steps.business.title') },
  { slug: 'situacion', title: t('brief.steps.situation.title') },
  { slug: 'necesidades', title: t('brief.steps.needs.title') },
  { slug: 'objetivos', title: t('brief.steps.goals.title') },
  { slug: 'inversion', title: t('brief.steps.investment.title') },
] as const

const briefStepHeading = (index: number): Where => ({
  role: 'heading',
  level: 2,
  name: new RegExp(`^0${index + 1}\\s*${escapeRe(BRIEF_STEPS[index]!.title)}$`),
})

const briefFeatures: Feature[] = [
  {
    id: 'brief.empezar',
    title: '"empezar el brief" opens the first step',
    role: 'publico',
    from: 'brief',
    steps: [{ click: { role: 'button', name: t('brief.start') } }],
    arrival: { url: at('/brief/contacto'), see: [briefStepHeading(0)] },
    status: 'live',
    spec: 'brief.step.contacto',
  },
  {
    id: 'brief.salir',
    title: 'The × leaves the brief for the landing',
    role: 'publico',
    from: 'brief',
    steps: [{ click: { role: 'link', name: t('brief.exit'), exact: true } }],
    arrival: CHECKPOINTS.home.arrival,
    status: 'live',
    spec: 'public.home',
  },
]

const activarHeading: Where = { role: 'heading', name: t('acceso.activar.title'), exact: true }

const accesoFeatures: Feature[] = [
  {
    id: 'acceso.activar',
    title: '"recibí una invitación" → create your password',
    role: 'publico',
    from: 'login',
    steps: [{ click: { role: 'link', name: t('acceso.login.invitationLink') } }],
    arrival: {
      url: at('/portal/activar'),
      see: [activarHeading, { role: 'button', name: t('acceso.activar.submit'), exact: true }],
    },
    status: 'live',
    spec: 'acceso.activar',
  },
  {
    id: 'acceso.activar.volver',
    title: '"ya tengo cuenta" → back to the login',
    role: 'publico',
    from: 'login',
    steps: [
      { click: { role: 'link', name: t('acceso.login.invitationLink') } },
      { click: { role: 'link', name: t('acceso.activar.haveAccountLink') } },
    ],
    arrival: CHECKPOINTS.login.arrival,
    status: 'live',
    spec: 'acceso.login',
  },
]

/* ------------------------------------------------------------------ client portal */

/** What proves each client section is on screen. Keyed by sidebar id. */
const CLIENT_SECTION_SEE: Record<string, { label: string; see: Where[]; spec: string }> = {
  inicio: {
    label: t('workspace.nav.inicio'),
    see: [
      { text: t('workspace.desk.title'), exact: true },
      { text: t('workspace.client.inicio.kpiTareasPendientes'), exact: true },
    ],
    spec: 'cliente.inicio',
  },
  tareas: {
    label: t('workspace.nav.tareas'),
    see: [
      h1(t('workspace.client.tareas.title')),
      { role: 'heading', name: t('workspace.client.tareas.yourTurn'), exact: true },
    ],
    spec: 'cliente.tareas',
  },
  documentos: {
    label: t('workspace.nav.documentos'),
    see: [
      h1(t('workspace.client.documentos.title')),
      { text: t('workspace.client.documentos.dropTitle') },
    ],
    spec: 'cliente.documentos',
  },
  aprobaciones: {
    label: t('workspace.nav.aprobaciones'),
    see: [h1(t('workspace.client.aprobaciones.title'))],
    spec: 'cliente.aprobaciones',
  },
  brief: {
    label: t('workspace.nav.brief'),
    // ClientBriefForm writes these two labels in the template, not in es.json.
    see: [
      { role: 'button', name: 'Guardar progreso', exact: true },
      { role: 'button', name: 'Enviar brief', exact: true },
    ],
    spec: 'cliente.brief',
  },
  facturacion: {
    label: t('workspace.nav.facturacion'),
    see: [
      h1(t('workspace.client.facturacion.title')),
      { role: 'heading', name: t('workspace.client.facturacion.invoices'), exact: true },
    ],
    spec: 'cliente.facturacion',
  },
}

/** The sidebar of the client portal, in order. Must equal `CLIENT_TABS`. */
export const CLIENT_NAV = Object.keys(CLIENT_SECTION_SEE)

const clientSection = (navId: string, from: CheckpointId): Feature => {
  const section = CLIENT_SECTION_SEE[navId]!
  // The portal opens on "inicio", so its own item is only a real click after leaving it.
  const leaveFirst: Step[] =
    navId === 'inicio' ? [{ click: sidebarItem(CLIENT_SECTION_SEE.tareas!.label) }] : []
  return {
    id: `${from}.${navId}`,
    title:
      from === 'preview'
        ? `Preview sidebar "${section.label}"`
        : `Client sidebar "${section.label}"`,
    role: from === 'preview' ? 'equipo' : 'cliente',
    from,
    steps: [...leaveFirst, { click: sidebarItem(section.label) }],
    arrival: {
      // The preview keeps one URL for every section; the portal mirrors it in `?tab=`.
      url: from === 'preview' ? undefined : at(`/portal?tab=${navId}`),
      see: [sidebarCurrent(section.label), ...section.see],
    },
    status: 'live',
    navId: from === 'preview' ? undefined : navId,
    spec: from === 'preview' ? `equipo.preview.${navId}` : section.spec,
  }
}

/** Desk objects of the client's "inicio" and the section each one's button opens. */
export const CLIENT_DESK = [
  { object: 'laptop', target: 'tareas', action: t('workspace.client.deskObjects.laptop.action') },
  {
    object: 'corcho',
    target: 'aprobaciones',
    action: t('workspace.client.deskObjects.corcho.action'),
  },
  {
    object: 'cuaderno',
    target: 'tareas',
    action: t('workspace.client.deskObjects.cuaderno.action'),
  },
  {
    object: 'carpeta',
    target: 'documentos',
    action: t('workspace.client.deskObjects.carpeta.action'),
  },
  { object: 'repisa', target: 'brief', action: t('workspace.client.deskObjects.repisa.action') },
  { object: 'taza', target: 'facturacion', action: t('workspace.client.deskObjects.taza.action') },
  {
    object: 'telefono',
    target: 'facturacion',
    action: t('workspace.client.deskObjects.telefono.action'),
  },
  {
    object: 'camara',
    target: 'documentos',
    action: t('workspace.client.deskObjects.camara.action'),
  },
] as const

const deskShortcut = (object: string): Where => ({ css: `[data-atajo="${object}"]` })
const deskWindow: Where = { css: '.desk-pantalla' }
const deskAction = (label: string): Where => ({
  role: 'button',
  name: label,
  within: deskWindow,
})

const clienteFeatures: Feature[] = [
  ...CLIENT_NAV.map((navId) => clientSection(navId, 'cliente')),
  ...CLIENT_DESK.map((d): Feature => {
    const section = CLIENT_SECTION_SEE[d.target]!
    return {
      id: `cliente.escritorio.${d.object}`,
      title: `Desk object "${d.object}" → "${d.action}" opens ${section.label}`,
      role: 'cliente',
      from: 'cliente',
      steps: [{ click: deskShortcut(d.object) }, { click: deskAction(d.action) }],
      arrival: {
        url: at(`/portal?tab=${d.target}`),
        see: [sidebarCurrent(section.label), ...section.see],
      },
      status: 'live',
      spec: 'cliente.inicio.escritorio',
    }
  }),
]

/* -------------------------------------------------------------------- team console */

const TEAM_SECTION_SEE: Record<string, { label: string; see: Where[]; spec: string }> = {
  espacio: {
    label: t('workspace.nav.espacio'),
    see: [
      h1(t('workspace.admin.espacio.title')),
      { text: t('workspace.admin.espacio.kpiMisTareas'), exact: true },
    ],
    spec: 'equipo.espacio',
  },
  clientes: {
    label: t('workspace.nav.clientes'),
    see: [
      h1(t('workspace.admin.clientes.title')),
      { role: 'row', name: new RegExp(escapeRe(E2E_CLIENTE.empresa)) },
    ],
    spec: 'equipo.clientes',
  },
  invitar: {
    label: t('workspace.nav.invitar'),
    see: [
      h1(t('workspace.admin.invitar.title')),
      { role: 'button', name: t('workspace.admin.invitar.submitButton'), exact: true },
    ],
    spec: 'equipo.invitar',
  },
}

/** The sidebar of the team console, in order. Must equal `ADMIN_SECTIONS`. */
export const TEAM_NAV = Object.keys(TEAM_SECTION_SEE)

/** Desk objects of the team's "Mi espacio". Two of them open a window with no way on. */
export const TEAM_DESK = [
  { object: 'laptop', target: 'clientes', action: t('workspace.admin.deskObjects.laptop.action') },
  { object: 'corcho', target: 'clientes', action: t('workspace.admin.deskObjects.corcho.action') },
  { object: 'cuaderno', target: null, action: null },
  {
    object: 'telefono',
    target: 'invitar',
    action: t('workspace.admin.deskObjects.telefono.action'),
  },
  { object: 'taza', target: null, action: null },
  {
    object: 'carpeta',
    target: 'clientes',
    action: t('workspace.admin.deskObjects.carpeta.action'),
  },
  { object: 'repisa', target: 'clientes', action: t('workspace.admin.deskObjects.repisa.action') },
  { object: 'camara', target: 'demo', action: t('workspace.admin.deskObjects.camara.action') },
] as const

const equipoFeatures: Feature[] = [
  ...TEAM_NAV.map((navId): Feature => {
    const section = TEAM_SECTION_SEE[navId]!
    const leaveFirst: Step[] =
      navId === 'espacio' ? [{ click: sidebarItem(TEAM_SECTION_SEE.clientes!.label) }] : []
    return {
      id: `equipo.${navId}`,
      title: `Team sidebar "${section.label}"`,
      role: 'equipo',
      from: 'equipo',
      steps: [...leaveFirst, { click: sidebarItem(section.label) }],
      arrival: {
        url: at(`/portal?tab=${navId}`),
        see: [sidebarCurrent(section.label), ...section.see],
      },
      status: 'live',
      navId,
      spec: section.spec,
    }
  }),
  ...TEAM_DESK.flatMap((d): Feature[] => {
    if (!d.target || !d.action) return []
    const steps: Step[] = [{ click: deskShortcut(d.object) }, { click: deskAction(d.action) }]
    if (d.target === 'demo') {
      return [
        {
          id: `equipo.escritorio.${d.object}`,
          title: `Desk object "${d.object}" → "${d.action}" opens the demo client's portal`,
          role: 'equipo',
          from: 'equipo',
          steps,
          arrival: {
            url: at(`/preview/${DEMO_CLIENTE_ID}`),
            see: [{ role: 'link', name: t('workspace.preview.backLink') }],
          },
          status: 'live',
          spec: 'equipo.preview',
        },
      ]
    }
    const section = TEAM_SECTION_SEE[d.target]!
    return [
      {
        id: `equipo.escritorio.${d.object}`,
        title: `Desk object "${d.object}" → "${d.action}" opens ${section.label}`,
        role: 'equipo',
        from: 'equipo',
        steps,
        arrival: {
          url: at(`/portal?tab=${d.target}`),
          see: [sidebarCurrent(section.label), ...section.see],
        },
        status: 'live',
        spec: 'equipo.espacio.escritorio',
      },
    ]
  }),
  ...CLIENT_NAV.map((navId) => clientSection(navId, 'preview')),
  {
    id: 'preview.volver',
    title: '"volver al panel" leaves the preview for the team console',
    role: 'equipo',
    from: 'preview',
    steps: [{ click: { role: 'link', name: t('workspace.preview.backLink') } }],
    arrival: CHECKPOINTS.equipo.arrival,
    status: 'live',
    spec: 'equipo.espacio',
  },
]

/* -------------------------------------------------- specified by the mocks, not built */

/**
 * A sidebar item the 23 Dec 2026 mocks have and the app does not. The label is the
 * mock's; when the item ships, move it to the live tables above with its real landmarks.
 */
const planned = (
  role: 'cliente' | 'equipo',
  navId: string,
  label: string,
  plan: string,
  spec: string
): Feature => ({
  id: `${role}.${navId}`,
  title: `${role === 'cliente' ? 'Client' : 'Team'} sidebar "${label}"`,
  role,
  from: role,
  steps: [{ click: sidebarItem(label) }],
  arrival: { url: at(`/portal?tab=${navId}`), see: [sidebarCurrent(label), h1(label)] },
  status: 'planned',
  plan,
  navId,
  spec,
})

const plannedFeatures: Feature[] = [
  // Client portal (docs/specs/mock-portal-client.md, mock-portal-shell.md)
  planned('cliente', 'entregables', 'Entregables', 'PR 0 (GitHub #1)', 'cliente.entregables'),
  planned(
    'cliente',
    'solicitudes',
    'Solicitudes y aprobaciones',
    'PR 0 (GitHub #1)',
    'cliente.solicitudes'
  ),
  planned('cliente', 'progreso', 'Progreso del proyecto', 'PR 2', 'cliente.progreso'),
  planned('cliente', 'reportes', 'Reportes', 'PR 3', 'cliente.reportes'),
  planned('cliente', 'soporte', 'Soporte', 'PR 3', 'cliente.soporte'),
  planned('cliente', 'flujos', 'Flujos', 'PR 3', 'cliente.flujos'),
  planned('cliente', 'pruebas', 'Pruebas', 'PR 3', 'cliente.pruebas'),
  planned('cliente', 'documentacion', 'Documentación técnica', 'PR 3', 'cliente.documentacion'),
  planned('cliente', 'campanas', 'Campañas', 'PR 7', 'cliente.campanas'),

  // Team console (docs/specs/mock-portal-shell.md, -team, -ventas, -produccion)
  planned('equipo', 'modulos', 'Módulos por proyecto', 'PR 1', 'equipo.modulos'),
  planned('equipo', 'tablero', 'Tablero de tareas', 'PR 4', 'equipo.tablero'),
  planned('equipo', 'aprobaciones', 'Aprobaciones', 'PR 4', 'equipo.aprobaciones'),
  planned('equipo', 'cobranza', 'Cobranza y cierres', 'PR 4', 'equipo.cobranza'),
  planned('equipo', 'documentos', 'Documentos', 'PR 5', 'equipo.documentos'),
  planned('equipo', 'pipeline', 'Tablero de interés', 'PR 6', 'ventas.pipeline'),
  planned('equipo', 'briefs', 'Client briefs', 'PR 6', 'ventas.briefs'),
  planned('equipo', 'agenda', 'Agenda', 'PR 6', 'ventas.agenda'),
  planned('equipo', 'tarifas', 'Tarifas', 'PR 6', 'ventas.tarifas'),
  planned('equipo', 'comisiones', 'Comisiones', 'PR 6', 'ventas.comisiones'),
  planned('equipo', 'rodajes', 'Grabación y entrega', 'PR 7', 'produccion.rodajes'),
  planned('equipo', 'guiones', 'Guiones', 'PR 7', 'produccion.guiones'),
  planned('equipo', 'material', 'Material de clientes', 'PR 7', 'produccion.material'),
]

/* --------------------------------------------------------------------- the whole map */

export const FEATURES: Feature[] = [
  ...landingFeatures,
  ...planesFeatures,
  ...briefFeatures,
  ...accesoFeatures,
  ...clienteFeatures,
  ...equipoFeatures,
  ...plannedFeatures,
]

export const featuresFor = (role: Role, status: Feature['status'] = 'live') =>
  FEATURES.filter((f) => f.role === role && f.status === status)

/* -------------------------------------------------------------------------- routes */

/**
 * Every page route, and what gets a user there:
 *
 * - `entry`  where people start (typed or bookmarked).
 * - `link`   a signed-out visitor can click through to it from the home page.
 * - `flow`   only reachable by doing something first (filling a form, signing in).
 * - `orphan` nothing leads to it. A known gap: listed so it is a decision, not a surprise.
 *
 * `via` names what proves it: a checkpoint, a feature, or one of the flow tests in
 * `FLOW_TESTS`. `contract/site-map.e2e.ts` holds this table against `app/pages`.
 */
export interface RouteClaim {
  /** Route pattern as Nuxt builds it from the file name, e.g. `/brief/:step`. */
  route: string
  reach: 'entry' | 'link' | 'flow' | 'orphan'
  via?: string
  /** A real path matching the pattern, for routes with parameters. */
  sample?: string
  note?: string
}

/**
 * Flows written by hand because they carry data from one screen to the next. Signing in
 * needs a real auth server, so that one is in the live suite next door.
 */
export const FLOW_TESTS = {
  'brief.wizard': 'tests/e2e/public/brief.e2e.ts',
  'planes.checkout': 'tests/e2e/public/checkout.e2e.ts',
  'acceso.entrar': 'tests/e2e-live/auth/session.setup.ts',
} as const

export const ROUTES: RouteClaim[] = [
  { route: '/', reach: 'entry', via: 'home' },
  { route: '/planes', reach: 'link', via: 'planes' },
  { route: '/brief', reach: 'link', via: 'brief' },
  { route: '/brief/:step', reach: 'flow', via: 'brief.wizard', sample: '/brief/contacto' },
  { route: '/brief/agenda', reach: 'flow', via: 'brief.wizard' },
  { route: '/brief/gracias', reach: 'flow', via: 'brief.wizard' },
  {
    route: '/portal',
    reach: 'flow',
    via: 'acceso.entrar',
    note: 'Linked from the header and footer, but it needs a session: signed out it redirects to /portal/login.',
  },
  { route: '/portal/login', reach: 'link', via: 'login' },
  {
    route: '/portal/activar',
    reach: 'link',
    via: 'acceso.activar',
    note: 'Also the landing page of the invitation e-mail (?token_hash=…&type=invite).',
  },
  {
    route: '/preview/:clienteId',
    reach: 'flow',
    via: 'preview',
    sample: `/preview/${E2E_CLIENTE.id}`,
  },
  {
    route: '/about',
    reach: 'orphan',
    note: 'Leftover page of the Nuxt template, in English. Nothing links to it; delete it or link it.',
  },
]

/** Paths a signed-out visitor must be able to click through to, starting at `/`. */
export const PUBLIC_LINKED = ROUTES.filter((r) => r.reach === 'link').map(
  (r) => r.sample ?? r.route
)
export const KNOWN_ORPHANS = ROUTES.filter((r) => r.reach === 'orphan').map((r) => r.route)
