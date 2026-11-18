/**
 * Servicios tab folder — ports orpheus-mocks' "la pill bajo el cursor (o con foco/
 * clic) abre su hoja" behavior exactly: hover (desktop-only), click, and focus all
 * open a tab; arrow keys move focus between siblings (wrapping). Mutates
 * aria-selected/tabIndex/panel visibility and the sheet's --sc/--st/--tab-x/--tab-w
 * CSS vars directly on the DOM rather than through Vue reactivity — this is a
 * progressive-enhancement layer over markup that's already correct for tab 0 at SSR
 * time (see ServiciosContacto.vue), the same division of responsibility
 * useHeroDeck/useIsotypeTransition use for their own direct style mutations.
 */
export function useServiceTabs(folderRef: Ref<HTMLElement | null>) {
  onMounted(() => {
    if (!import.meta.client) return
    const folder = folderRef.value
    if (!folder) return

    const tabs = Array.from(folder.querySelectorAll<HTMLElement>('.ftab'))
    const panels = Array.from(folder.querySelectorAll<HTMLElement>('.fpanel'))
    const sheetOrNull = folder.querySelector<HTMLElement>('.folder-sheet')
    if (!sheetOrNull || tabs.length === 0) return
    const sheet = sheetOrNull

    let current = -1
    function abrir(i: number, force = false) {
      if (i === current && !force) return
      current = i
      tabs.forEach((t, j) => {
        t.setAttribute('aria-selected', j === i ? 'true' : 'false')
        t.tabIndex = j === i ? 0 : -1
      })
      panels.forEach((p, j) => {
        p.classList.toggle('on', j === i)
        p.setAttribute('aria-hidden', j === i ? 'false' : 'true')
      })
      const t = tabs[i]!
      sheet.style.setProperty('--sc', t.style.getPropertyValue('--c'))
      sheet.style.setProperty('--st', t.dataset.texto ?? '')
      const r = t.getBoundingClientRect()
      const s = sheet.getBoundingClientRect()
      sheet.style.setProperty('--tab-x', `${r.left - s.left}px`)
      sheet.style.setProperty('--tab-w', `${r.width}px`)
    }

    const canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches
    const cleanups: Array<() => void> = []
    tabs.forEach((t, i) => {
      const onEnter = () => abrir(i)
      const onKeydown = (e: KeyboardEvent) => {
        const k = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
        if (k) {
          e.preventDefault()
          tabs[(i + k + tabs.length) % tabs.length]!.focus()
        }
      }
      if (canHover) t.addEventListener('mouseenter', onEnter)
      t.addEventListener('click', onEnter)
      t.addEventListener('focus', onEnter)
      t.addEventListener('keydown', onKeydown)
      cleanups.push(() => {
        if (canHover) t.removeEventListener('mouseenter', onEnter)
        t.removeEventListener('click', onEnter)
        t.removeEventListener('focus', onEnter)
        t.removeEventListener('keydown', onKeydown)
      })
    })

    abrir(0, true)
    const onResize = () => abrir(current, true)
    window.addEventListener('resize', onResize)
    document.fonts?.ready.then(() => abrir(current, true))

    onUnmounted(() => {
      window.removeEventListener('resize', onResize)
      cleanups.forEach((fn) => fn())
    })
  })
}
