/**
 * Shared scroll-snap carousel behavior — drag-to-swipe (mock's 15%-of-width
 * threshold decides snap direction), arrow-key navigation, and scroll-position
 * sync — used by both the case-study cover carousels and the producción showcase's
 * filterable reel. Unlike useHeroDeck/useIsotypeTransition (continuous scroll-scrub,
 * mutate styles directly for perf), a carousel's "current slide" changes
 * infrequently and discretely, so this exposes it as ordinary reactive state.
 *
 * Simplification vs. the mock: drops the per-slide GSAP parallax layers and hand-
 * positioned "estación" hotspot buttons on the case-study covers (pure decoration);
 * navigation here is track + prev/next + dots, which the mock itself already uses
 * for the producción showcase.
 */
export function useScrollSnapCarousel(trackRef: Ref<HTMLElement | null>, count: Ref<number>) {
  const activeIndex = ref(0)

  function goTo(i: number) {
    const track = trackRef.value
    if (!track) return
    const clamped = Math.max(0, Math.min(count.value - 1, i))
    const child = track.children[clamped] as HTMLElement | undefined
    track.scrollTo({
      left: child ? child.offsetLeft : clamped * track.clientWidth,
      behavior: 'smooth',
    })
    activeIndex.value = clamped
  }
  function next() {
    goTo(activeIndex.value + 1)
  }
  function prev() {
    goTo(activeIndex.value - 1)
  }

  onMounted(() => {
    if (!import.meta.client) return
    const track = trackRef.value
    if (!track) return

    let dragging = false
    let startX = 0
    let startScroll = 0

    const onScroll = () => {
      if (dragging) return
      activeIndex.value = Math.round(track.scrollLeft / Math.max(1, track.clientWidth))
    }
    const onPointerDown = (e: PointerEvent) => {
      dragging = true
      startX = e.clientX
      startScroll = track.scrollLeft
      track.classList.add('arrastrando')
    }
    const onPointerMove = (e: PointerEvent) => {
      if (!dragging) return
      track.scrollLeft = startScroll - (e.clientX - startX)
    }
    const onPointerUp = (e: PointerEvent) => {
      if (!dragging) return
      dragging = false
      track.classList.remove('arrastrando')
      const dx = e.clientX - startX
      const base = Math.round(startScroll / Math.max(1, track.clientWidth))
      goTo(Math.abs(dx) > track.clientWidth * 0.15 ? base + (dx < 0 ? 1 : -1) : base)
    }
    const onKeydown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') {
        e.preventDefault()
        next()
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault()
        prev()
      }
    }

    track.addEventListener('scroll', onScroll, { passive: true })
    track.addEventListener('pointerdown', onPointerDown)
    track.addEventListener('pointermove', onPointerMove)
    track.addEventListener('pointerup', onPointerUp)
    track.addEventListener('pointercancel', onPointerUp)
    track.addEventListener('keydown', onKeydown)

    onUnmounted(() => {
      track.removeEventListener('scroll', onScroll)
      track.removeEventListener('pointerdown', onPointerDown)
      track.removeEventListener('pointermove', onPointerMove)
      track.removeEventListener('pointerup', onPointerUp)
      track.removeEventListener('pointercancel', onPointerUp)
      track.removeEventListener('keydown', onKeydown)
    })
  })

  return { activeIndex, goTo, next, prev }
}
