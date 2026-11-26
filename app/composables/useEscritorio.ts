/**
 * The portal mock's desk camera/pan/zoom/genie-panel engine (`initEscritorio`,
 * orpheus-mocks-pr2 portal.html lines ~1498-1642), ported near-verbatim.
 * Deliberately keeps the mock's own imperative-DOM style (direct
 * `querySelector`/`innerHTML`/WAAPI `.animate()` on template refs) rather than
 * re-deriving the cascade-entrance/genie-open sequencing as Vue transitions —
 * that sequencing is exactly what this engine already does correctly.
 *
 * The scene's data (`objects`) is a one-time snapshot taken when the desk
 * mounts, not a live-reactive prop — same as the mock itself, which only
 * ever re-renders the desk on a full section navigation, never mid-session.
 */
export type DeskObjectId =
  | 'camara'
  | 'repisa'
  | 'corcho'
  | 'laptop'
  | 'carpeta'
  | 'taza'
  | 'telefono'
  | 'cuaderno'

export interface DeskObjectDef {
  n: number
  nombre: string
  dark?: boolean
  body: string
  actions: { label: string; target: string; primary?: boolean }[]
}

/** The per-object render data `DeskScene.vue`'s `dkDibujo` builders read. */
export interface DeskDatos {
  quien: string
  pct: number
  proyecto: string
  pantallaLabel: string
  pie: string
  lineaCol: string
  notas: number
  bolsas: number
  cuaderno: number
  cuadernoLabel: string
  carpeta: number
  carpetaLabel: string
  telefono: string | number
  tazaLabel: string
  camara: string
}

export const DESK_ZONA: Record<DeskObjectId, [number, number, number, number]> = {
  camara: [90, 482, 190, 126],
  repisa: [150, 95, 620, 180],
  corcho: [1080, 80, 380, 260],
  laptop: [606, 414, 388, 248],
  carpeta: [18, 752, 322, 140],
  taza: [378, 690, 194, 170],
  telefono: [1112, 704, 118, 190],
  cuaderno: [1262, 690, 236, 206],
}

export const DESK_TAG: Record<DeskObjectId, [number, number]> = {
  camara: [185, 474],
  repisa: [460, 88],
  corcho: [1270, 68],
  laptop: [800, 392],
  carpeta: [180, 742],
  taza: [470, 676],
  telefono: [1171, 698],
  cuaderno: [1380, 688],
}

export const DESK_COL: Record<number, string> = {
  1: '#e63323',
  2: '#f2711c',
  3: '#d8eb47',
  4: '#0e5838',
  5: '#69e7f2',
  6: '#f4c3c2',
}

export function escDesk(s: string): string {
  return s.replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] ?? c
  )
}

function parseTransform(t: string) {
  const m = t.match(/translate\(([-\d.]+)px,\s*([-\d.]+)px\)\s*scale\(([-\d.]+)\)/)
  return m ? { tx: +m[1]!, ty: +m[2]!, k: +m[3]! } : { tx: 0, ty: 0, k: 1 }
}

export function useEscritorio(opts: {
  rootEl: Ref<HTMLElement | null>
  stageEl: Ref<HTMLElement | null>
  camEl: Ref<HTMLElement | null>
  panelEl: Ref<HTMLElement | null>
  objects: Partial<Record<DeskObjectId, DeskObjectDef>>
  onNavigate: (target: string) => void
  backButtonLabel: string
}) {
  const { rootEl, stageEl, camEl, panelEl, objects, onNavigate, backButtonLabel } = opts
  const abierto = ref<DeskObjectId | null>(null)
  const BASE = 'translate(0px,0px) scale(1)'
  let ocupado = false
  let actual = BASE
  let tipeo: ReturnType<typeof setInterval> | undefined

  const quieto = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const movil = () => window.innerWidth <= 700

  function anim(el: HTMLElement, keyframes: Keyframe[], options: KeyframeAnimationOptions) {
    return new Promise<void>((resolve) => {
      if (quieto() || !el.animate) return resolve()
      const a = el.animate(keyframes, options)
      a.onfinish = () => {
        resolve()
        a.cancel()
      }
      a.oncancel = () => resolve()
    })
  }

  function encuadre(id: DeskObjectId) {
    const stage = stageEl.value!
    const W = stage.clientWidth
    const H = stage.clientHeight
    const s0 = Math.max(W / 1600, H / 900)
    const ox = (W - 1600 * s0) / 2
    const oy = (H - 900 * s0) / 2
    const [x, y, w, h] = DESK_ZONA[id]
    const k = Math.max(1.15, Math.min(4.2, (W * 0.84) / (w * s0), (H * 0.8) / (h * s0)))
    let tx = W / 2 - (ox + (x + w / 2) * s0) * k
    let ty = H / 2 - (oy + (y + h / 2) * s0) * k
    tx = Math.min(0, Math.max(W - W * k, tx))
    ty = Math.min(0, Math.max(H - H * k, ty))
    return {
      k,
      tx,
      ty,
      W,
      H,
      zona: { l: tx + (ox + x * s0) * k, t: ty + (oy + y * s0) * k, w: w * s0 * k, h: h * s0 * k },
      fin: `translate(${tx}px,${ty}px) scale(${k})`,
    }
  }

  function colocar(e: ReturnType<typeof encuadre>) {
    const panel = panelEl.value!
    if (movil()) {
      panel.style.transformOrigin = '50% 100%'
      return
    }
    const minW = Math.min(e.W - 24, 460)
    const minH = Math.min(e.H - 90, 300)
    const w = Math.max(minW, Math.min(e.W - 24, e.zona.w))
    const h = Math.max(minH, Math.min(e.H - 84, e.zona.h))
    let l = e.zona.l + (e.zona.w - w) / 2
    let t = e.zona.t + (e.zona.h - h) / 2
    l = Math.max(12, Math.min(e.W - 12 - w, l))
    t = Math.max(12, Math.min(e.H - 72 - h, t))
    Object.assign(panel.style, { left: `${l}px`, top: `${t}px`, width: `${w}px`, height: `${h}px` })
  }

  function origenDock(id: DeskObjectId) {
    if (movil()) return '50% 100%'
    const root = rootEl.value!
    const panel = panelEl.value!
    const b = root.querySelector<HTMLElement>(`.dk-app[data-app="${id}"]`)
    const pr = panel.getBoundingClientRect()
    if (!b || !pr.width) return '50% 100%'
    const r = b.getBoundingClientRect()
    return `${(((r.left + r.width / 2 - pr.left) / pr.width) * 100).toFixed(1)}% ${(
      ((r.top + r.height / 2 - pr.top) / pr.height) *
      100
    ).toFixed(1)}%`
  }

  function genio(): Keyframe[] {
    return movil()
      ? [
          { transform: 'translateY(105%)', opacity: 0.4 },
          { transform: 'translateY(-2%)', opacity: 1, offset: 0.7 },
          { transform: 'none', opacity: 1 },
        ]
      : [
          {
            transform: 'perspective(1400px) rotateX(16deg) scale(.06,.03)',
            clipPath: 'polygon(40% 100%,60% 100%,60% 100%,40% 100%)',
            opacity: 0,
            borderRadius: '40px',
          },
          {
            transform: 'perspective(1400px) rotateX(9deg) scale(.62,.5)',
            clipPath: 'polygon(16% 0,84% 0,64% 100%,36% 100%)',
            opacity: 1,
            offset: 0.42,
          },
          {
            transform: 'perspective(1400px) rotateX(-1.5deg) scale(1.015)',
            clipPath: 'polygon(0 0,100% 0,100% 100%,0 100%)',
            opacity: 1,
            offset: 0.8,
          },
          {
            transform: 'none',
            clipPath: 'polygon(0 0,100% 0,100% 100%,0 100%)',
            opacity: 1,
            borderRadius: '12px',
          },
        ]
  }

  function pintarPanel(id: DeskObjectId) {
    const o = objects[id]!
    const panel = panelEl.value!
    const ruta = `orpheus.studio/portal/${id}`
    panel.className = `desk-pantalla${o.dark ? ' osc' : ''}`
    const textRole = o.n === 1 || o.n === 4 ? 'var(--ws-paper)' : 'var(--ws-ink)'
    panel.innerHTML = `<div class="dk-barra"><span class="dk-carga"></span>
        <div class="dk-tabs"><span class="dk-luces" aria-hidden="true"><i></i><i></i><i></i></span>
          <span class="dk-tab on nueva"><span class="bala" style="--c:${DESK_COL[o.n]};--t:${textRole}">${o.n}</span><span>${escDesk(o.nombre)}</span></span>
          <span style="flex:1"></span><button type="button" class="btn-chico" data-desk-cerrar style="margin-bottom:6px">&larr; ${escDesk(backButtonLabel)}</button></div>
        <div class="dk-dir"><span class="dk-flechas" aria-hidden="true"><span>&larr;</span><span>&rarr;</span><span>&#8635;</span></span><span class="dk-url" aria-label="${escDesk(ruta)}"></span></div></div>
      <div class="dk-cuerpo"><h2 class="sr">${escDesk(o.nombre)}</h2>${o.body}<div class="dk-acc">${o.actions
        .map(
          (a) =>
            `<button type="button" class="btn-chico${a.primary ? ' prim' : ''}" data-desk-ir="${escDesk(a.target)}">${escDesk(a.label)} &rarr;</button>`
        )
        .join('')}</div></div>`
    panel.querySelector<HTMLElement>('[data-desk-cerrar]')!.onclick = () => cerrar()
    panel.querySelectorAll<HTMLElement>('[data-desk-ir]').forEach((b) => {
      b.onclick = () => {
        const target = b.dataset.deskIr!
        cerrar(true)
        onNavigate(target)
      }
    })
    rootEl
      .value!.querySelectorAll<HTMLElement>('.dk-app')
      .forEach((b) => b.classList.toggle('on', b.dataset.app === id))
    return ruta
  }

  function escribir(ruta: string) {
    clearInterval(tipeo)
    const u = panelEl.value?.querySelector<HTMLElement>('.dk-url')
    if (!u) return
    const [dom, ...rest] = ruta.split('/')
    const cola = `/${rest.join('/')}`
    if (quieto()) {
      u.innerHTML = `${escDesk(dom!)}<b>${escDesk(cola)}</b>`
      return
    }
    let i = 0
    u.innerHTML = `${escDesk(dom!)}<b></b><span class="caret"></span>`
    const b = u.querySelector('b')!
    setTimeout(() => {
      tipeo = setInterval(() => {
        b.textContent = cola.slice(0, ++i)
        if (i >= cola.length) {
          clearInterval(tipeo)
          setTimeout(() => u.querySelector('.caret')?.remove(), 900)
        }
      }, 28)
    }, 380)
  }

  function contar() {
    if (quieto()) return
    panelEl.value?.querySelectorAll<HTMLElement>('.dk-pct').forEach((el) => {
      const m = el.textContent?.match(/^(\D*)([\d.,]+)(.*)$/)
      if (!m) return
      const fin = Number.parseFloat(m[2]!.replace(/,/g, ''))
      const dec = (m[2]!.split('.')[1] ?? '').length
      if (!Number.isFinite(fin)) return
      const t0 = performance.now() + 450
      const dur = 900
      const paso = (now: number) => {
        const p = Math.max(0, Math.min(1, (now - t0) / dur))
        const e = 1 - (1 - p) ** 3
        el.textContent =
          m[1] +
          (fin * e).toLocaleString('es-MX', {
            minimumFractionDigits: dec,
            maximumFractionDigits: dec,
          }) +
          m[3]
        if (p < 1) requestAnimationFrame(paso)
      }
      requestAnimationFrame(paso)
    })
  }

  async function guardarVentana(id: DeskObjectId) {
    const panel = panelEl.value!
    panel.style.transformOrigin = origenDock(id)
    await anim(
      panel,
      genio()
        .slice()
        .reverse()
        .map((f) => ({ ...f, offset: undefined })),
      { duration: movil() ? 320 : 460, easing: 'cubic-bezier(.55,0,.75,.2)', fill: 'forwards' }
    )
    panel.hidden = true
    panel.classList.remove('entra', 'cargando')
  }

  async function abrir(id: DeskObjectId) {
    if (ocupado || !objects[id] || rootEl.value?.classList.contains('oculto')) return
    if (abierto.value === id) return
    ocupado = true
    if (abierto.value) {
      await guardarVentana(abierto.value)
      rootEl.value?.querySelectorAll('.obj.activo').forEach((o) => o.classList.remove('activo'))
    }
    abierto.value = id
    capas(0, 0)
    const e = encuadre(id)
    const cam = camEl.value!
    const stage = stageEl.value!
    stage.classList.add('zoom')
    rootEl.value?.querySelector(`.obj[data-o="${id}"]`)?.classList.add('activo')
    const prev = parseTransform(actual)
    const mid = `perspective(1800px) translate(${(e.tx + prev.tx) * 0.5}px,${(e.ty + prev.ty) * 0.5}px) scale(${((e.k + prev.k) / 2) * 1.02}) rotateX(5deg) rotateZ(-.6deg)`
    await anim(
      cam,
      [
        { transform: `perspective(1800px) ${actual}` },
        { transform: mid, offset: 0.55 },
        { transform: `perspective(1800px) ${e.fin}` },
      ],
      {
        duration: actual === BASE ? 1150 : 900,
        easing: 'cubic-bezier(.65,0,.25,1)',
        fill: 'forwards',
      }
    )
    cam.style.transform = e.fin
    actual = e.fin
    const ruta = pintarPanel(id)
    colocar(e)
    const panel = panelEl.value!
    panel.hidden = false
    panel.style.transformOrigin = origenDock(id)
    panel.classList.add('entra', 'cargando')
    escribir(ruta)
    contar()
    const focusTarget =
      panel.querySelector<HTMLElement>('[data-desk-ir]') ??
      panel.querySelector<HTMLElement>('[data-desk-cerrar]')
    if (movil()) stage.scrollIntoView({ block: 'nearest', behavior: quieto() ? 'auto' : 'smooth' })
    await anim(panel, genio(), {
      duration: movil() ? 520 : 760,
      easing: 'cubic-bezier(.2,.8,.25,1)',
    })
    focusTarget?.focus({ preventScroll: true })
    ocupado = false
  }

  async function cerrar(rapido?: boolean) {
    if (!abierto.value) return
    const id = abierto.value
    abierto.value = null
    clearInterval(tipeo)
    const cam = camEl.value!
    const stage = stageEl.value!
    const panel = panelEl.value!
    const fin = () => {
      panel.hidden = true
      panel.classList.remove('entra', 'cargando')
      stage.classList.remove('zoom')
      rootEl.value?.querySelectorAll('.obj.activo').forEach((o) => o.classList.remove('activo'))
      rootEl.value?.querySelectorAll('.dk-app.on').forEach((b) => b.classList.remove('on'))
    }
    if (rapido || quieto()) {
      cam.style.transform = ''
      actual = BASE
      fin()
      ocupado = false
      return
    }
    ocupado = true
    await guardarVentana(id)
    stage.classList.remove('zoom')
    await anim(cam, [{ transform: actual }, { transform: BASE }], {
      duration: 800,
      easing: 'cubic-bezier(.65,0,.25,1)',
      fill: 'forwards',
    })
    cam.style.transform = ''
    actual = BASE
    fin()
    ocupado = false
    rootEl.value?.querySelector<HTMLElement>(`.obj[data-o="${id}"]`)?.focus({ preventScroll: true })
  }

  function capas(x: number, y: number) {
    rootEl.value?.querySelectorAll<HTMLElement>('.dk-capa').forEach((g) => {
      const f = g.dataset.capa === 'fondo' ? 8 : 16
      g.style.transform = `translate(${-x * f}px,${-y * f * 0.6}px)`
    })
  }

  function onPointerMove(ev: PointerEvent) {
    if (abierto.value) return
    const r = stageEl.value!.getBoundingClientRect()
    capas((ev.clientX - r.left) / r.width - 0.5, (ev.clientY - r.top) / r.height - 0.5)
  }
  function onPointerLeave() {
    capas(0, 0)
  }
  function onResize() {
    if (abierto.value && !ocupado) {
      const e = encuadre(abierto.value)
      actual = e.fin
      camEl.value!.style.transform = actual
      colocar(e)
    }
  }
  function onKeydown(ev: KeyboardEvent) {
    if (ev.key === 'Escape' && abierto.value) cerrar()
  }

  function bindHandlers() {
    rootEl.value?.querySelectorAll<HTMLElement>('.obj').forEach((o) => {
      const id = o.dataset.o as DeskObjectId
      o.addEventListener('click', () => abrir(id))
      o.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          abrir(id)
        }
      })
    })
    rootEl.value?.querySelectorAll<HTMLElement>('[data-atajo]').forEach((b) => {
      b.onclick = () => abrir(b.dataset.atajo as DeskObjectId)
    })
    rootEl.value?.querySelectorAll<HTMLElement>('.dk-app').forEach((b) => {
      b.onclick = () => abrir(b.dataset.app as DeskObjectId)
    })
    const closeDock = rootEl.value?.querySelector<HTMLElement>('[data-desk-cerrar-dock]')
    if (closeDock) closeDock.onclick = () => cerrar()
  }

  onMounted(() => {
    bindHandlers()
    window.addEventListener('resize', onResize)
    if (!quieto() && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
      stageEl.value?.addEventListener('pointermove', onPointerMove)
      stageEl.value?.addEventListener('pointerleave', onPointerLeave)
    }
    rootEl.value?.addEventListener('keydown', onKeydown)
  })
  onBeforeUnmount(() => {
    window.removeEventListener('resize', onResize)
    clearInterval(tipeo)
  })

  return { abierto, abrir, cerrar }
}
