import type { Ref } from 'vue'

/**
 * Persist a form's in-memory state to the browser so a crash, restart or reload
 * doesn't wipe what the user has typed. SSR-safe (no-ops on the server; hydrate
 * only after mount via `restore()` to avoid markup mismatches), debounced, and
 * resilient to a disabled or full localStorage — every access is wrapped, so the
 * form keeps working in memory even when nothing can be saved.
 *
 * Generic on purpose: the Client Brief store is the first user, but any component
 * with free-text fields can reuse it by passing its own `key`, a `get`/`set` for
 * the serializable snapshot, and an `isEmpty` test.
 */
export interface DraftPersistenceOptions<T> {
  /** Storage key. Bump the version suffix after a breaking shape change. */
  key: string
  /** Current serializable snapshot of the form state. */
  get: () => T
  /** Apply a restored snapshot back onto the form state. */
  set: (value: T) => void
  /** Whether a snapshot counts as empty (nothing worth keeping or restoring). */
  isEmpty: (value: T) => boolean
  /** Write debounce in ms — keystrokes coalesce into one write (default 400). */
  debounce?: number
}

export interface DraftPersistence {
  /** Whether a non-empty draft is currently stored. */
  hasDraft: Ref<boolean>
  /** Load a saved draft onto the form. Client-only; call from `onMounted`. */
  restore: () => void
  /** Delete the saved draft. Does not touch the in-memory form. */
  clear: () => void
  /** Force an immediate write, bypassing the debounce. */
  flush: () => void
}

export function useDraftPersistence<T>(options: DraftPersistenceOptions<T>): DraftPersistence {
  const { key, get, set, isEmpty, debounce = 400 } = options
  const hasDraft = ref(false)
  let timer: ReturnType<typeof setTimeout> | null = null

  function flush() {
    if (!import.meta.client) return
    if (timer) {
      clearTimeout(timer)
      timer = null
    }
    try {
      const value = get()
      if (isEmpty(value)) {
        localStorage.removeItem(key)
        hasDraft.value = false
      } else {
        localStorage.setItem(key, JSON.stringify(value))
        hasDraft.value = true
      }
    } catch {
      // localStorage unavailable (private mode / quota): keep working in memory.
    }
  }

  function schedule() {
    if (!import.meta.client) return
    if (timer) clearTimeout(timer)
    timer = setTimeout(flush, debounce)
  }

  function restore() {
    if (!import.meta.client) return
    try {
      const raw = localStorage.getItem(key)
      if (raw) {
        const value = JSON.parse(raw) as T
        if (!isEmpty(value)) {
          set(value)
          hasDraft.value = true
        }
      }
    } catch {
      // Corrupt payload — drop it so it can't wedge the form.
      try {
        localStorage.removeItem(key)
      } catch {
        /* ignore */
      }
    }
  }

  function clear() {
    if (timer) {
      clearTimeout(timer)
      timer = null
    }
    if (import.meta.client) {
      try {
        localStorage.removeItem(key)
      } catch {
        /* ignore */
      }
    }
    hasDraft.value = false
  }

  // Persist on every change. Registered once in the caller's scope (a Pinia store
  // or a component setup). The deep watch never fires during SSR, and only begins
  // saving once a value actually changes — so it can't clobber a stored draft
  // before `restore()` has had the chance to load it.
  if (import.meta.client) {
    watch(get, schedule, { deep: true })
  }

  return { hasDraft, restore, clear, flush }
}
