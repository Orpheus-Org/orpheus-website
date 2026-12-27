import type { ProductionState } from '~/config/production'

/**
 * One write to the content and production workspace. Every endpoint answers
 * with the whole workspace again, which goes to `onState`; a refusal becomes a
 * line the screen shows.
 */
export function useProductionSave(onState: (state: ProductionState) => void) {
  const { t } = useLocale()
  const busy = ref(false)
  const error = ref('')

  async function save<T extends ProductionState = ProductionState>(
    url: string,
    method: 'POST' | 'PATCH',
    body?: object
  ): Promise<T | null> {
    if (busy.value) return null
    busy.value = true
    error.value = ''
    try {
      const { data } = await $fetch<{ data: T }>(url, { method, body })
      onState(data)
      return data
    } catch {
      error.value = t('workspace.produccion.saveError') as string
      return null
    } finally {
      busy.value = false
    }
  }

  return { busy, error, save }
}
