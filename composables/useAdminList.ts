import type { AdminListParams, Paginated } from '~/types/api'

/**
 * Lista do admin com busca, filtros e páginas. A busca espera a pessoa parar
 * de digitar, e uma resposta atrasada nunca passa por cima da mais nova.
 */
export function useAdminList<R extends Paginated<unknown>>(
  fetcher: (params: AdminListParams) => Promise<R>,
  filters: () => AdminListParams,
) {
  const PAGE_SIZE = 20
  const search = ref('')
  const page = ref(1)
  const data = shallowRef<R | null>(null)
  const loading = ref(true)
  const error = ref<string | null>(null)
  let last = 0

  async function load(): Promise<void> {
    const current = ++last
    loading.value = true
    error.value = null
    try {
      const result = await fetcher({
        ...filters(),
        q: search.value.trim() || undefined,
        page: page.value,
        page_size: PAGE_SIZE,
      })
      if (current === last) data.value = result as R
    } catch (e) {
      if (current === last) error.value = getApiErrorMessage(e)
    } finally {
      if (current === last) loading.value = false
    }
  }

  function restart(): void {
    page.value = 1
    load()
  }

  let timer: ReturnType<typeof setTimeout> | undefined
  watch(search, () => {
    clearTimeout(timer)
    timer = setTimeout(restart, 350)
  })
  watch(filters, restart, { deep: true })
  onMounted(load)
  onBeforeUnmount(() => clearTimeout(timer))

  const totalPages = computed(() => Math.max(1, Math.ceil((data.value?.total ?? 0) / PAGE_SIZE)))
  function goTo(value: number): void {
    page.value = value
    load()
  }

  return { search, page, data, loading, error, load, totalPages, goTo }
}
