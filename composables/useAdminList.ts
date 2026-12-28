import type { AdminListParams, Paginated } from '~/types/api'

export const ADMIN_PAGE_SIZE = 20

/**
 * Lista do admin com busca, filtros e páginas. Tudo fica no endereço (?q=&plan=&page=):
 * voltar de uma pessoa, atualizar a tela ou guardar o link devolve a mesma lista.
 *
 * `options`: os valores aceitos de cada filtro no endereço; o primeiro é o padrão, que não
 * aparece nele. A busca espera a pessoa parar de digitar, e uma resposta atrasada nunca
 * passa por cima da mais nova.
 */
export function useAdminList<R extends Paginated<unknown>, F extends Record<string, string> = Record<never, string>>(
  fetcher: (params: AdminListParams) => Promise<R>,
  options: { [K in keyof F]: readonly F[K][] },
  toParams: (filters: F) => AdminListParams = (filters) =>
    Object.fromEntries(Object.entries(filters).map(([key, value]) => [key, value === options[key]![0] ? undefined : value])),
) {
  const route = useRoute()
  const router = useRouter()
  const path = route.path
  const { remember } = useAdminReturn(path)
  const keys = Object.keys(options) as (keyof F & string)[]

  function text(key: string): string {
    const value = route.query[key]
    return typeof value === 'string' ? value : ''
  }
  function readFilters(): F {
    return Object.fromEntries(keys.map((key) => {
      const found = options[key].find((value) => value === text(key))
      return [key, found ?? options[key][0]]
    })) as unknown as F
  }
  const readPage = (): number => Math.max(1, Math.floor(Number(text('page'))) || 1)

  const search = ref(text('q'))
  const page = ref(readPage())
  const filters = reactive(readFilters()) as F
  const data = shallowRef<R | null>(null)
  const loading = ref(true)
  const error = ref<string | null>(null)
  let last = 0

  async function load(): Promise<void> {
    const current = ++last
    let moved = false
    loading.value = true
    error.value = null
    try {
      const result = await fetcher({
        ...toParams({ ...filters }),
        q: text('q').trim() || undefined,
        page: page.value,
        page_size: ADMIN_PAGE_SIZE,
      })
      if (current !== last) return
      const pages = Math.max(1, Math.ceil(result.total / ADMIN_PAGE_SIZE))
      // A página do endereço pode não existir mais: vai para a última.
      if (!result.items.length && page.value > pages) {
        moved = true
        go({}, pages)
      } else {
        data.value = result
      }
    } catch (e) {
      if (current === last) error.value = getApiErrorMessage(e)
    } finally {
      if (current === last && !moved) loading.value = false
    }
  }

  // ---- A tela muda o endereço, e o endereço manda na lista ----
  let timer: ReturnType<typeof setTimeout> | undefined
  /** A busca que esta tela pôs no endereço: enquanto isso, o que está sendo digitado fica. */
  let written: string | null = null

  function go(change: Partial<F> = {}, toPage = 1): void {
    clearTimeout(timer)
    const q = search.value.trim()
    const next: Record<string, string> = {}
    if (q) next.q = q
    for (const key of keys) {
      const value = (change[key] ?? filters[key]) as string
      if (value !== options[key][0]) next[key] = value
    }
    if (toPage > 1) next.page = String(toPage)
    written = q
    router.replace({ query: next })
  }

  watch(() => route.query, () => {
    if (route.path !== path) return
    if (text('q') !== written) search.value = text('q')
    written = null
    page.value = readPage()
    Object.assign(filters, readFilters())
    remember(route.fullPath)
    load()
  })
  watch(search, (value) => {
    clearTimeout(timer)
    timer = setTimeout(() => {
      if (value.trim() !== text('q')) go()
    }, 350)
  })

  /** Para v-model: escolher um filtro volta para a primeira página. */
  function filter<K extends keyof F & string>(key: K) {
    return computed<F[K]>({
      get: () => filters[key],
      set: (value) => go({ [key]: value } as unknown as Partial<F>),
    })
  }
  /** Vários filtros de uma vez. */
  const setFilters = (change: Partial<F>): void => go(change)
  function goTo(value: number): void {
    window.scrollTo({ top: 0 })
    go({}, value)
  }
  /** Tira a busca e os filtros de uma vez. */
  function clear(): void {
    search.value = ''
    go(Object.fromEntries(keys.map((key) => [key, options[key][0]])) as unknown as Partial<F>)
  }

  onMounted(() => {
    remember(route.fullPath)
    load()
  })
  // Sair no meio da digitação: a busca não pode puxar a pessoa de volta.
  onBeforeRouteLeave(() => clearTimeout(timer))
  onBeforeUnmount(() => clearTimeout(timer))

  const totalPages = computed(() => Math.max(1, Math.ceil((data.value?.total ?? 0) / ADMIN_PAGE_SIZE)))
  const filtered = computed(() => !!search.value.trim() || keys.some((key) => filters[key] !== options[key][0]))

  return { search, filter, filters, setFilters, filtered, clear, page, data, loading, error, load, totalPages, goTo }
}
