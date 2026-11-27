import { ref, type Ref } from 'vue'

/**
 * Wraps an async action with inline loading state for buttons.
 * Prevents double-submits and keeps the UI responsive without
 * any full-screen loading.
 *
 * const save = useAction(async () => { ... })
 * <button :disabled="save.loading" @click="save.run">…<InlineLoader v-if="save.loading"/>
 */
export function useAction<T extends (...args: any[]) => Promise<any>>(action: T) {
  const loading = ref(false)
  const error: Ref<string | null> = ref(null)

  async function run(...args: Parameters<T>): Promise<ReturnType<T> | undefined> {
    if (loading.value) return undefined
    loading.value = true
    error.value = null
    try {
      return await action(...args) as ReturnType<T>
    } catch (e: any) {
      error.value = e?.message || 'خطا'
      throw e
    } finally {
      loading.value = false
    }
  }

  return { loading, error, run }
}
