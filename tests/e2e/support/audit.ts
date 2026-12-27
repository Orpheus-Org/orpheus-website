import type { Dialog, Download, Frame, Locator, Page, Request, Route } from '@playwright/test'

/**
 * Finds controls that do nothing and links that lead nowhere.
 *
 * A screen is audited in the state `enter()` leaves it in:
 * - real links (`<a href="/x">`) are checked without clicking: the target must exist;
 * - everything else (buttons, tabs, `<a href="#">` used as a button) is clicked, and the
 *   click must change something a user could notice (the page, the URL, scroll, focus,
 *   stored state) or cause a request, popup, download, file chooser or browser dialog.
 *
 * Three things would make a dead control look alive, and each is kept out of the
 * comparison: the screen still loading its data, the page scrolling to bring the control
 * into view, and the pointer arriving on it.
 *
 * While a screen is audited every non-GET request is answered here instead of reaching
 * a server, so clicking "aprobar", "pagar" or "cerrar sesión" proves the button is
 * wired without approving, paying or ending the shared session.
 */

export interface ControlInfo {
  /** Structural CSS path, stable across reloads of the same screen. */
  path: string
  tag: string
  role: string
  /** Accessible name as a user or screen reader gets it; empty means unnamed. */
  name: string
  href: string | null
  target: string | null
  disabled: boolean
  /** Already the chosen option (pressed pill, open tab, current nav item): clicking it again is a no-op by design. */
  selected: boolean
}

export interface Rule {
  /** Matches a control's accessible name (exact string, case-insensitive, or a pattern). */
  name: string | RegExp
  /** Restrict the rule to one role (`button`, `link`, `tab`, ...). */
  role?: string
  /** Why this control is not probed, or why it is expected to be dead. */
  reason: string
}

export interface ProbeResult {
  control: ControlInfo
  alive: boolean
  /** What the click changed (`url`, `dom`, `scroll`, ...) or caused (`request POST /api/x`). */
  evidence: string[]
  /** Uncaught exceptions raised while the click was handled. */
  exceptions: string[]
  /** Set when the click itself could not be performed. */
  error?: string
}

export interface LinkProblem {
  control: ControlInfo
  problem: string
}

const CONTROL_SELECTOR = [
  // Every <a>, also the ones without an href: styled as a button, they are a classic
  // dead control. Named anchors have no box and drop out with the invisible ones.
  'a',
  'button',
  'summary',
  '[role="button"]',
  '[role="link"]',
  '[role="tab"]',
  '[role="menuitem"]',
  '[role="switch"]',
  'input[type="submit"]',
  'input[type="button"]',
].join(', ')

/** Every visible interactive control under `root`, in document order. */
export async function listControls(page: Page, root = 'body'): Promise<ControlInfo[]> {
  return page.evaluate(
    ({ root, selector }) => {
      const scope = document.querySelector(root)
      if (!scope) return []

      const text = (el: Element | null) => (el?.textContent ?? '').replace(/\s+/g, ' ').trim()
      const nameOf = (el: Element): string => {
        const label = el.getAttribute('aria-label')
        if (label?.trim()) return label.trim()
        const labelledBy = el.getAttribute('aria-labelledby')
        if (labelledBy) {
          const joined = labelledBy
            .split(/\s+/)
            .map((id) => text(document.getElementById(id)))
            .join(' ')
            .trim()
          if (joined) return joined
        }
        if (el instanceof HTMLInputElement && el.value) return el.value
        const own = text(el)
        if (own) return own
        const alt = el.querySelector('img[alt]')?.getAttribute('alt')
        if (alt?.trim()) return alt.trim()
        const svgTitle = text(el.querySelector('svg title'))
        if (svgTitle) return svgTitle
        return el.getAttribute('title')?.trim() ?? ''
      }
      const roleOf = (el: Element): string => {
        const explicit = el.getAttribute('role')
        if (explicit) return explicit
        const tag = el.tagName.toLowerCase()
        if (tag === 'a') return 'link'
        if (tag === 'summary') return 'summary'
        return 'button'
      }
      const pathOf = (el: Element): string => {
        const parts: string[] = []
        let node: Element | null = el
        while (node && node !== document.documentElement) {
          if (
            node.id &&
            /^[A-Za-z][\w-]*$/.test(node.id) &&
            document.querySelectorAll(`#${CSS.escape(node.id)}`).length === 1
          ) {
            parts.unshift(`#${CSS.escape(node.id)}`)
            break
          }
          const parent: Element | null = node.parentElement
          const index = parent ? Array.prototype.indexOf.call(parent.children, node) + 1 : 1
          parts.unshift(`${node.tagName.toLowerCase()}:nth-child(${index})`)
          node = parent
        }
        return parts.join(' > ')
      }
      // Visible means a person could point at it: it has a box, nothing up the tree makes
      // it transparent or cuts it off, and it takes pointer events. A dock parked outside
      // a clipped stage, or a panel faded to zero, is not on the screen in this state.
      const visible = (el: Element): boolean => {
        let left = -Infinity
        let top = -Infinity
        let right = Infinity
        let bottom = Infinity
        const clip = (rect: DOMRect) => {
          left = Math.max(left, rect.left)
          top = Math.max(top, rect.top)
          right = Math.min(right, rect.right)
          bottom = Math.min(bottom, rect.bottom)
        }
        const rect = el.getBoundingClientRect()
        if (rect.width === 0 || rect.height === 0) return false
        clip(rect)
        const style = getComputedStyle(el)
        if (style.visibility === 'hidden' || style.display === 'none') return false
        if (style.pointerEvents === 'none') return false
        if (el.closest('[hidden], [inert], [aria-hidden="true"]')) return false
        for (let node: Element | null = el; node; node = node.parentElement) {
          const css = getComputedStyle(node)
          if (css.opacity === '0') return false
          if (node !== el && /hidden|clip/.test(`${css.overflowX} ${css.overflowY}`)) {
            clip(node.getBoundingClientRect())
          }
        }
        return right - left > 1 && bottom - top > 1
      }

      return Array.from(scope.querySelectorAll(selector))
        .filter(visible)
        .map((el) => ({
          path: pathOf(el),
          tag: el.tagName.toLowerCase(),
          role: roleOf(el),
          name: nameOf(el),
          href: el.getAttribute('href'),
          target: el.getAttribute('target'),
          disabled:
            (el as HTMLButtonElement).disabled === true ||
            el.getAttribute('aria-disabled') === 'true',
          selected:
            el.getAttribute('aria-pressed') === 'true' ||
            el.getAttribute('aria-selected') === 'true' ||
            (el.hasAttribute('aria-current') && el.getAttribute('aria-current') !== 'false'),
        }))
    },
    { root, selector: CONTROL_SELECTOR }
  )
}

/** `<a>` with no href, `href="#"`, `href=""` or `href="javascript:…"`: it only works through its click handler. */
export function isPseudoLink(control: ControlInfo): boolean {
  if (control.tag !== 'a') return false
  const href = (control.href ?? '').trim()
  return href === '' || href === '#' || /^javascript:/i.test(href)
}

export function matches(control: ControlInfo, rule: Rule): boolean {
  if (rule.role && rule.role !== control.role) return false
  return typeof rule.name === 'string'
    ? control.name.trim().toLowerCase() === rule.name.trim().toLowerCase()
    : rule.name.test(control.name)
}

export function describeControl(control: ControlInfo): string {
  const name = control.name || '(no accessible name)'
  return `${control.role} "${name}"${control.href ? ` → ${control.href}` : ''}`
}

/* ------------------------------------------------------------- page fingerprint */

interface Fingerprint {
  url: string
  title: string
  scroll: string
  storage: string
  media: string
  focus: string
  effects: string
  dom: string
}

const FINGERPRINT_KEYS = [
  'url',
  'title',
  'scroll',
  'storage',
  'media',
  'focus',
  'effects',
  'dom',
] as const satisfies readonly (keyof Fingerprint)[]

/**
 * Records calls that leave no trace in the page: printing, the clipboard, the share
 * sheet. Must be installed before the page loads.
 */
async function installEffectRecorder(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const w = window as unknown as { __e2eEffects?: Record<string, number> }
    const effects: Record<string, number> = (w.__e2eEffects = {})
    const count = (name: string) => {
      effects[name] = (effects[name] ?? 0) + 1
    }
    window.print = () => count('print')
    try {
      const clipboard = navigator.clipboard as Clipboard | undefined
      if (clipboard) {
        clipboard.writeText = async () => count('clipboard')
        clipboard.write = async () => count('clipboard')
      }
      if ('share' in navigator) {
        ;(navigator as Navigator).share = async () => count('share')
      }
    } catch {
      // read-only in this browser: clicks on such controls are then judged by the page alone
    }
  })
}

/**
 * A compact picture of everything a click could visibly change. `dom` is a hash over
 * each element's tag, classes, state attributes, box size, scroll offset and own text,
 * so opening a panel, switching a tab, showing an error or sliding a carousel all count.
 * Elements matching `mask` are left out, with their subtrees.
 */
async function fingerprint(page: Page, mask: string[]): Promise<Fingerprint> {
  return page.evaluate((maskSelectors) => {
    const STATE_ATTRS = [
      'hidden',
      'open',
      'disabled',
      'inert',
      'aria-expanded',
      'aria-selected',
      'aria-pressed',
      'aria-checked',
      'aria-current',
      'aria-hidden',
      'aria-busy',
      'aria-invalid',
      'data-state',
      'data-active',
    ]
    const SKIP = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEMPLATE', 'LINK', 'META'])
    const maskSelector = maskSelectors.join(', ')

    let hash = 0x811c9dc5
    const feed = (value: string) => {
      for (let i = 0; i < value.length; i++) {
        hash ^= value.charCodeAt(i)
        hash = Math.imul(hash, 0x01000193)
      }
    }

    let count = 0
    const visit = (el: Element) => {
      if (SKIP.has(el.tagName)) return
      if (maskSelector && el.matches(maskSelector)) return
      count++
      feed(`<${el.tagName}#${el.id}.${el.getAttribute('class') ?? ''}`)
      for (const attr of STATE_ATTRS) {
        const value = el.getAttribute(attr)
        if (value !== null) feed(`[${attr}=${value}]`)
      }
      if (el instanceof HTMLElement) {
        feed(`|${el.offsetWidth}x${el.offsetHeight}`)
        if (el.scrollLeft || el.scrollTop) {
          feed(`@${Math.round(el.scrollLeft)},${Math.round(el.scrollTop)}`)
        }
      }
      if (el instanceof HTMLInputElement) feed(`=${el.value}/${el.checked}`)
      else if (el instanceof HTMLTextAreaElement || el instanceof HTMLSelectElement) {
        feed(`=${el.value}`)
      }
      // Vector internals move with every animation frame; the <svg> box is enough.
      if (el.tagName.toLowerCase() === 'svg' || el.tagName === 'CANVAS') return
      for (const child of Array.from(el.childNodes)) {
        if (child.nodeType === Node.TEXT_NODE) {
          const value = (child.nodeValue ?? '').trim()
          if (value) feed(`"${value}"`)
        } else if (child.nodeType === Node.ELEMENT_NODE) {
          visit(child as Element)
        }
      }
      feed('>')
    }
    visit(document.body)

    const store = (s: Storage) => {
      try {
        return Object.keys(s)
          .sort()
          .map((k) => `${k}:${s.getItem(k)?.length ?? 0}`)
          .join(',')
      } catch {
        return ''
      }
    }
    const active = document.activeElement
    const effects = (window as unknown as { __e2eEffects?: Record<string, number> }).__e2eEffects

    return {
      url: location.href,
      title: document.title,
      scroll: `${Math.round(window.scrollX)},${Math.round(window.scrollY)}`,
      storage: `${store(localStorage)}|${store(sessionStorage)}|${document.cookie.length}`,
      media: Array.from(document.querySelectorAll<HTMLMediaElement>('video, audio'), (m) =>
        [m.paused, m.muted].join('/')
      ).join(','),
      focus:
        active && active !== document.body
          ? `${active.tagName}#${active.id}|${(active.textContent ?? '').trim().slice(0, 40)}`
          : '',
      effects: JSON.stringify(effects ?? {}),
      dom: `${count}:${(hash >>> 0).toString(16)}`,
    }
  }, mask)
}

function changedKeys(a: Fingerprint, b: Fingerprint): (keyof Fingerprint)[] {
  return FINGERPRINT_KEYS.filter((key) => a[key] !== b[key])
}

/** The data requests (fetch and XHR) a page is still waiting for. */
export interface RequestWatch {
  inFlight: () => number
  stop: () => void
}

/**
 * Keeps count of the page's data requests that have not been answered yet. A screen that
 * fetches its lists after it is shown is not the screen a user works on until they are in.
 * Install it before the page loads.
 */
export function watchRequests(page: Page): RequestWatch {
  const open = new Set<Request>()
  const onRequest = (request: Request) => {
    if (['fetch', 'xhr'].includes(request.resourceType())) open.add(request)
  }
  const onAnswered = (request: Request) => {
    open.delete(request)
  }
  page.on('request', onRequest)
  page.on('requestfinished', onAnswered)
  page.on('requestfailed', onAnswered)
  return {
    inFlight: () => open.size,
    stop: () => {
      page.off('request', onRequest)
      page.off('requestfinished', onAnswered)
      page.off('requestfailed', onAnswered)
    },
  }
}

/**
 * Waits until the page content has stopped changing by itself (data arriving, an opening
 * animation, a loading bar) and, when `requests` is given, until no data request is left
 * unanswered. Returns what still changes with nobody touching it, which is then not
 * accepted as evidence of a click. `null` when the content never holds still. A request
 * that is never answered (a long poll) does not block past the timeout.
 */
async function holdStill(
  page: Page,
  mask: string[],
  quietMs: number,
  timeoutMs: number,
  requests?: RequestWatch
): Promise<(keyof Fingerprint)[] | null> {
  const deadline = Date.now() + timeoutMs
  let previous = await fingerprint(page, mask)
  for (;;) {
    await page.waitForTimeout(quietMs)
    const next = await fingerprint(page, mask)
    const changed = changedKeys(previous, next)
    const quiet = !changed.includes('dom')
    if (quiet && !requests?.inFlight()) return changed
    if (Date.now() > deadline) return quiet ? changed : null
    previous = next
  }
}

/**
 * Resolves once the page has all its data and has finished drawing it: no data request
 * unanswered, and the content unchanged for `quietMs`. For tests that have to act on the
 * loaded screen and not on the one the server rendered.
 */
export async function settle(
  page: Page,
  requests: RequestWatch,
  { quietMs = 300, timeoutMs = 10_000 } = {}
): Promise<void> {
  await holdStill(page, [], quietMs, timeoutMs, requests)
}

/* ------------------------------------------------------------- remembered state */

/** What the page keeps in the browser between visits. */
interface StoredState {
  origin: string
  local: [string, string][]
  session: [string, string][]
}

async function readStored(page: Page): Promise<StoredState> {
  return page.evaluate(() => {
    const entries = (s: Storage) =>
      Object.keys(s)
        .sort()
        .map((key): [string, string] => [key, s.getItem(key) ?? ''])
    return {
      origin: location.origin,
      local: entries(localStorage),
      session: entries(sessionStorage),
    }
  })
}

async function writeStored(page: Page, state: StoredState): Promise<void> {
  await page.evaluate((wanted) => {
    if (location.origin !== wanted.origin) return
    localStorage.clear()
    for (const [key, value] of wanted.local) localStorage.setItem(key, value)
    sessionStorage.clear()
    for (const [key, value] of wanted.session) sessionStorage.setItem(key, value)
  }, state)
}

const sameStored = (a: StoredState, b: StoredState) =>
  JSON.stringify([a.local, a.session]) === JSON.stringify([b.local, b.session])

/* ------------------------------------------------------------- request shield */

export interface BlockedRequest {
  method: string
  url: string
}

function shortUrl(url: string): string {
  try {
    const u = new URL(url)
    return `${u.host}${u.pathname}`
  } catch {
    return url
  }
}

/**
 * Answers every non-GET request itself, in the app's own error envelope, so an audited
 * click can never write to the database, end a session, send an invitation or start a
 * payment. The request still counts as evidence that the control is wired.
 */
export async function blockMutations(page: Page): Promise<BlockedRequest[]> {
  const blocked: BlockedRequest[] = []
  await page.route('**/*', async (route: Route) => {
    const request = route.request()
    const method = request.method()
    if (['GET', 'HEAD', 'OPTIONS'].includes(method)) return route.fallback()
    blocked.push({ method, url: shortUrl(request.url()) })
    const origin = request.headers()['origin']
    await route.fulfill({
      status: 503,
      contentType: 'application/json',
      headers: origin
        ? { 'access-control-allow-origin': origin, 'access-control-allow-credentials': 'true' }
        : {},
      body: JSON.stringify({
        success: false,
        timestamp: new Date().toISOString(),
        error: {
          status: 503,
          code: 'E2E_AUDIT',
          message: 'Blocked by the e2e control audit: nothing was changed.',
        },
      }),
    })
  })
  return blocked
}

/* ------------------------------------------------------------------ click probe */

/** Playwright's first line says only "timeout"; the reason is further down its call log. */
function whyNotClicked(message: string): string {
  const lines = message.split('\n').map((line) => line.replace(/^\s*-\s*/, '').trim())
  const reasons = lines.filter((line) =>
    /intercepts pointer events|not visible|not stable|not enabled|outside of the viewport/.test(
      line
    )
  )
  const why =
    [...new Set(reasons)].slice(-2).join('; ') ||
    (lines.some((line) => /resolved to/.test(line)) ? '' : 'it is no longer in the page')
  return `${lines[0] ?? message}${why ? ` (${why})` : ''}`.slice(0, 300)
}

/**
 * Where to click. The centre of the box is right for a button, but an irregular shape (an
 * object drawn in an SVG scene) can have something else painted over its centre while most
 * of it is in plain view. Returns a point of the control that is really on top, relative
 * to its box, or `undefined` to let Playwright use the centre.
 */
async function clickPoint(target: Locator): Promise<{ x: number; y: number } | undefined> {
  const point = await target.evaluate(
    (el) => {
      const rect = el.getBoundingClientRect()
      const onTop = (x: number, y: number) => {
        const top = document.elementFromPoint(x, y)
        return Boolean(top) && (top === el || el.contains(top))
      }
      if (onTop(rect.left + rect.width / 2, rect.top + rect.height / 2)) return null
      const steps = [0.5, 0.3, 0.7, 0.15, 0.85]
      for (const fy of steps) {
        for (const fx of steps) {
          if (onTop(rect.left + rect.width * fx, rect.top + rect.height * fy)) {
            return { x: rect.width * fx, y: rect.height * fy }
          }
        }
      }
      return null
    },
    undefined,
    { timeout: 4000 }
  )
  return point ?? undefined
}

/** The attributes by which a control says it is the chosen or the open one. */
async function chosenState(target: Locator): Promise<string> {
  return target.evaluate(
    (el) =>
      ['aria-selected', 'aria-pressed', 'aria-current', 'aria-expanded']
        .map((attr) => el.getAttribute(attr) ?? '')
        .join('|'),
    undefined,
    { timeout: 4000 }
  )
}

/** Clicks `control` and reports whether anything observable happened. */
export async function probe(
  page: Page,
  control: ControlInfo,
  { settleMs = 450, mask = [] as string[], ignore = [] as string[] } = {}
): Promise<ProbeResult> {
  // Getting to the control is not the control doing something: the page scrolls to bring
  // it into view and may react to the pointer arriving (a tooltip, a highlight). Both
  // happen first, and only then is the "before" picture taken.
  const target = page.locator(control.path)
  let error: string | undefined
  let position: { x: number; y: number } | undefined
  let chosenByPointer = false
  try {
    await target.scrollIntoViewIfNeeded({ timeout: 4000 })
    const stateBefore = await chosenState(target)
    position = await clickPoint(target)
    await target.hover({ timeout: 4000, position })
    await page.waitForTimeout(120)
    chosenByPointer = (await chosenState(target)) !== stateBefore
  } catch (e) {
    error = e instanceof Error ? whyNotClicked(e.message) : String(e)
  }
  const before = await fingerprint(page, mask)

  const events = new Set<string>()
  const onRequest = (request: Request) => {
    if (['fetch', 'xhr', 'document'].includes(request.resourceType())) {
      events.add(`request ${request.method()} ${shortUrl(request.url())}`)
    }
  }
  const onPopup = (popup: Page) => {
    events.add(`popup ${shortUrl(popup.url())}`)
    void popup.close().catch(() => {})
  }
  const onDialog = (dialog: Dialog) => {
    events.add(`dialog ${dialog.type()}`)
    void dialog.dismiss().catch(() => {})
  }
  const onDownload = (download: Download) => {
    events.add('download')
    void download.cancel().catch(() => {})
  }
  const onFileChooser = () => {
    events.add('file chooser')
  }
  const onNavigated = (frame: Frame) => {
    if (frame === page.mainFrame()) events.add('navigation')
  }
  const exceptions: string[] = []
  const onPageError = (error: Error) => {
    exceptions.push(error.message)
  }

  page.on('request', onRequest)
  page.on('popup', onPopup)
  page.on('dialog', onDialog)
  page.on('download', onDownload)
  page.on('filechooser', onFileChooser)
  page.on('framenavigated', onNavigated)
  page.on('pageerror', onPageError)

  try {
    if (!error) {
      await target.click({ timeout: 4000, position })
      await page.waitForTimeout(settleMs)
      await page.waitForLoadState('domcontentloaded').catch(() => {})
    }
  } catch (e) {
    error = e instanceof Error ? whyNotClicked(e.message) : String(e)
  } finally {
    page.off('request', onRequest)
    page.off('popup', onPopup)
    page.off('dialog', onDialog)
    page.off('download', onDownload)
    page.off('filechooser', onFileChooser)
    page.off('framenavigated', onNavigated)
    page.off('pageerror', onPageError)
  }

  let changed: string[]
  try {
    changed = changedKeys(before, await fingerprint(page, mask)).filter((k) => !ignore.includes(k))
  } catch {
    // The document was replaced while it was being read: that is a change.
    changed = ['document']
  }
  // Clicking moves focus onto the control itself; only focus landing elsewhere counts.
  if (changed.length === 1 && changed[0] === 'focus') {
    const focusOnControl = await page
      .locator(control.path)
      .evaluate((el) => el === document.activeElement || el.contains(document.activeElement))
      .catch(() => false)
    if (focusOnControl) changed = []
  }

  const evidence = [...changed, ...events]
  // The one reaction to the pointer that does count: a tab that opens as soon as the
  // pointer is on it says so itself (aria-selected), and has nothing left to do on click.
  if (!evidence.length && !error && chosenByPointer) evidence.push('chosen by the pointer')
  return { control, alive: evidence.length > 0, evidence, exceptions, error }
}

export interface AuditOptions {
  /** Puts the page on the screen under audit. Called again after every click that changed something. */
  enter: () => Promise<void>
  /** CSS selector the audit is limited to. Defaults to the whole page. */
  root?: string
  /** Regions that change on their own (a typewriter, a clock): left out of the comparison. */
  mask?: string[]
  /** Controls left alone. Each needs a reason. */
  skip?: Rule[]
  /** Controls known to do nothing yet. They must still be dead, or the entry is stale. */
  knownDead?: Rule[]
  /** How long the screen must hold still before it is judged, in ms. */
  quietMs?: number
}

export interface AuditReport {
  controls: ControlInfo[]
  probed: ProbeResult[]
  /** Clicked and nothing happened, and not listed in `knownDead`. */
  dead: ProbeResult[]
  /** Listed in `knownDead` but the click now does something: remove the entry. */
  revived: ProbeResult[]
  /** The click could not be performed (covered, off-screen, detached). */
  unclickable: ProbeResult[]
  /**
   * The click raised an uncaught exception that the audit did not cause itself (a click
   * whose request the audit answered with 503 is expected to complain).
   */
  threw: ProbeResult[]
  /** No accessible name: unusable with a screen reader, and unlocatable by a test. */
  unnamed: ControlInfo[]
  skipped: { control: ControlInfo; reason: string }[]
  /** Requests the audit answered itself instead of letting them through. */
  blocked: BlockedRequest[]
}

/**
 * Clicks every control on a screen that is not a real link and sorts the results.
 * Call it on a fresh page: it installs its request shield and effect recorder first.
 */
export async function auditControls(page: Page, options: AuditOptions): Promise<AuditReport> {
  const { enter, root = 'body', mask = [], skip = [], knownDead = [], quietMs = 900 } = options

  await installEffectRecorder(page)
  const blocked = await blockMutations(page)
  const requests = watchRequests(page)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await enter()

  // A screen that keeps changing with nobody touching it would make every click look
  // alive. The audit waits until its data is in and it holds still; whatever still moves
  // then is not accepted as evidence, and if the content itself never stops, nothing can
  // be judged.
  const ignore = await holdStill(page, mask, quietMs, 10_000, requests)
  if (!ignore) {
    throw new Error(
      `This screen keeps changing on its own (no ${quietMs} ms without a change in 10 s, with ` +
        'reduced motion on), so a click cannot be told apart from the background. Pass `mask` ' +
        'with the selector of the region that animates, or narrow `root`.'
    )
  }

  // A click may be remembered by the page (a hidden panel, a saved draft). Every control
  // has to be judged on the screen as it first was, so what the browser stores is put
  // back before the screen is entered again.
  const stored = await readStored(page)
  const reenter = async () => {
    await writeStored(page, stored).catch(() => {})
    await enter()
    if (!sameStored(await readStored(page), stored)) {
      await writeStored(page, stored)
      await enter()
    }
    // Same reason as above: the click must be compared with a screen that has settled,
    // and made on the screen a user gets once its lists have loaded.
    await holdStill(page, mask, 300, 10_000, requests)
  }

  const controls = await listControls(page, root)
  const report: AuditReport = {
    controls,
    probed: [],
    dead: [],
    revived: [],
    unclickable: [],
    threw: [],
    unnamed: controls.filter((c) => !c.name),
    skipped: [],
    blocked,
  }

  let dirty = false
  for (const control of controls) {
    if (control.tag === 'a' && !isPseudoLink(control)) continue
    if (control.disabled) continue
    if (control.selected) {
      report.skipped.push({ control, reason: 'already the selected option' })
      continue
    }
    const skipRule = skip.find((rule) => matches(control, rule))
    if (skipRule) {
      report.skipped.push({ control, reason: skipRule.reason })
      continue
    }
    if (dirty) {
      await reenter()
      dirty = false
    }
    const blockedBefore = blocked.length
    const result = await probe(page, control, { mask, ignore })
    report.probed.push(result)
    dirty = result.alive || Boolean(result.error)
    if (result.exceptions.length && blocked.length === blockedBefore) report.threw.push(result)

    const expectedDead = knownDead.some((rule) => matches(control, rule))
    if (result.error) report.unclickable.push(result)
    else if (!result.alive && !expectedDead) report.dead.push(result)
    else if (result.alive && expectedDead) report.revived.push(result)
  }
  requests.stop()
  return report
}

/* ------------------------------------------------------------------ link checks */

const EXTERNAL_SCHEMES = /^(https?:|mailto:|tel:|sms:|whatsapp:)/i

/**
 * Checks every real link under `root` without clicking it: internal paths answer below
 * 400 and `#fragment` targets exist on the page they point to. External links are only
 * checked for a well-formed URL; nothing is requested from them.
 */
export async function auditLinks(page: Page, root = 'body'): Promise<LinkProblem[]> {
  const links = (await listControls(page, root)).filter((c) => c.tag === 'a' && !isPseudoLink(c))
  const here = new URL(page.url())
  const problems: LinkProblem[] = []
  const fetched = new Map<string, { status: number; body: string | null }>()

  for (const control of links) {
    const href = (control.href ?? '').trim()

    let url: URL
    try {
      url = new URL(href, here)
    } catch {
      problems.push({ control, problem: `malformed URL "${href}"` })
      continue
    }

    if (url.origin !== here.origin || !/^https?:$/.test(url.protocol)) {
      if (!EXTERNAL_SCHEMES.test(url.href)) {
        problems.push({ control, problem: `unsupported scheme "${url.protocol}"` })
      } else if (
        /^mailto:/i.test(url.href) &&
        !/^mailto:[^@\s]+@[^@\s]+\.[^@\s]+/i.test(url.href)
      ) {
        problems.push({ control, problem: `mailto without an address "${href}"` })
      } else if (/^tel:/i.test(url.href) && url.href.replace(/\D/g, '').length < 7) {
        problems.push({ control, problem: `tel without a number "${href}"` })
      }
      continue
    }

    const fragment = decodeURIComponent(url.hash.replace(/^#/, ''))
    const samePage = url.pathname === here.pathname && url.search === here.search

    if (samePage) {
      if (
        fragment &&
        !(await page.evaluate((id) => Boolean(document.getElementById(id)), fragment))
      ) {
        problems.push({ control, problem: `no element with id "${fragment}" on this page` })
      }
      continue
    }

    const key = `${url.pathname}${url.search}`
    // Media files can be large and only need to exist: ask for headers first, and fetch
    // the body only when a #fragment has to be looked up in it (or HEAD is refused).
    const wanted = fetched.get(key)
    if (!wanted || (fragment && wanted.body === null)) {
      let response = fragment
        ? await page.request.get(key, { failOnStatusCode: false })
        : await page.request.head(key, { failOnStatusCode: false })
      if (!fragment && response.status() >= 400) {
        response = await page.request.get(key, { failOnStatusCode: false })
      }
      const type = response.headers()['content-type'] ?? ''
      fetched.set(key, {
        status: response.status(),
        body: fragment && type.includes('text/html') ? await response.text() : fragment ? '' : null,
      })
    }
    const target = fetched.get(key)!
    if (target.status >= 400) {
      problems.push({ control, problem: `${key} answers ${target.status}` })
    } else if (fragment && target.body && !hasId(target.body, fragment)) {
      problems.push({ control, problem: `no element with id "${fragment}" on ${key}` })
    }
  }
  return problems
}

function hasId(html: string, id: string): boolean {
  const escaped = id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return new RegExp(`\\sid=["']${escaped}["']`).test(html)
}

/** Same-origin paths (no query, no fragment) that the real links under `root` point to. */
export async function internalPaths(page: Page, root = 'body'): Promise<string[]> {
  const here = new URL(page.url())
  const paths = new Set<string>()
  for (const control of await listControls(page, root)) {
    if (control.tag !== 'a' || isPseudoLink(control) || !control.href) continue
    try {
      const url = new URL(control.href, here)
      if (url.origin === here.origin && /^https?:$/.test(url.protocol)) paths.add(url.pathname)
    } catch {
      // malformed hrefs are reported by auditLinks
    }
  }
  return [...paths]
}
