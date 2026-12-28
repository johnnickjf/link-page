import type { Block, CreateBlockPayload, CreateTabPayload, GamerProfile, ID, PageKind, PageTab, Theme, UpdateBlockPayload } from '~/types/api'
import type { AssistedPage, PageDocument } from '~/types/assist'

const MAX_TABS = 3
const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value))

/** Erro no mesmo formato dos da API, para as telas mostrarem a mensagem. */
function refuse(message: string): Error {
  return Object.assign(new Error(message), { data: { error: message } })
}

/** Sem vazios e em ordem fixa: "campo ausente" e "campo vazio" são a mesma coisa. */
function tidy(value: Theme | GamerProfile | null): [string, unknown][] {
  return Object.entries(value ?? {})
    .filter(([, v]) => v !== undefined && v !== null && v !== '' && v !== false)
    .sort(([a], [b]) => a.localeCompare(b))
}
function fingerprint(doc: PageDocument): string {
  return JSON.stringify({ ...doc, theme: tidy(doc.theme), profile_meta: tidy(doc.profile_meta) })
}

/**
 * Rascunho da página de OUTRA pessoa, editada pelo admin. Vive só nesta tela: não passa
 * pelas páginas do próprio admin (usePagesStore) nem fica guardado no aparelho, e nada vai
 * para o servidor antes da confirmação. Conferir um bloco e enviar uma imagem não mudam a
 * página: a imagem vira um arquivo novo, que só entra nela ao salvar.
 */
export function useAssistedEditor(userId: ID, pageId: ID) {
  const api = useAssistApi()
  const { uploadImage } = useImageUpload()
  const toast = useToast()

  const source = shallowRef<AssistedPage | null>(null)
  const base = ref('')

  const title = ref('')
  const bio = ref('')
  const avatarUrl = ref('')
  const kind = ref<PageKind>('standard')
  const profileMeta = ref<GamerProfile>({})
  const lookDraft = useLookDraft(ref(pageId), false)
  const tabs = ref<PageTab[]>([])
  const blocks = ref<Block[]>([])
  const activeTabId = ref<ID | null>(null)
  /** Blocos da seção aberta, na ordem (os mesmos objetos de `blocks`). */
  const activeBlocks = ref<Block[]>([])

  // Itens criados aqui ainda não têm id no servidor.
  let created = 0
  const newId = (): ID => `novo-${(created += 1)}`
  const isNew = (id: ID): boolean => id.startsWith('novo-')

  const inTab = (tabId: ID | null): Block[] =>
    blocks.value.filter((b) => b.tab_id === tabId).sort((a, b) => a.position - b.position)
  function refreshActiveBlocks(): void {
    if (!tabs.value.some((t) => t.id === activeTabId.value)) activeTabId.value = tabs.value[0]?.id ?? null
    activeBlocks.value = inTab(activeTabId.value)
  }

  const document = computed<PageDocument>(() => ({
    title: title.value.trim(),
    bio: bio.value || null,
    avatar_url: avatarUrl.value || null,
    template: lookDraft.template.value,
    theme: lookDraft.theme.value,
    kind: kind.value,
    profile_meta: profileMeta.value,
    tabs: tabs.value.map((t) => ({ [isNew(t.id) ? 'key' : 'id']: t.id, name: t.name, icon: t.icon || null })),
    blocks: [...tabs.value.map((t) => t.id), null].flatMap(inTab).map((b) => ({
      ...(!isNew(b.id) && { id: b.id }),
      tab: b.tab_id,
      type: b.type,
      config: b.config,
      is_active: b.is_active,
    })),
  }))
  const dirty = computed(() => source.value !== null && fingerprint(document.value) !== base.value)

  function load(data: AssistedPage): void {
    const { page } = data
    title.value = page.title
    bio.value = page.bio ?? ''
    avatarUrl.value = page.avatar_url ?? ''
    kind.value = page.kind ?? 'standard'
    profileMeta.value = { ...(page.profile_meta ?? {}) }
    lookDraft.load({ template: page.template || 'minimal', theme: page.theme ?? {} })
    tabs.value = clone(data.tabs)
    // A ordem é a da lista: posições repetidas ou com buracos não importam aqui.
    blocks.value = clone(data.blocks).map((b, position) => ({ ...b, position }))
    refreshActiveBlocks()
    source.value = data
    base.value = fingerprint(document.value)
  }
  async function open(): Promise<void> {
    load(await api.openEditor(userId, pageId))
  }

  const hasFeature = (feature: string): boolean => source.value?.owner.features.includes(feature) ?? false
  let planWarning = ''
  /** Um aviso por vez: no celular, uma pilha deles cobriria a tela. */
  function warnPlan(): void {
    if (toast.toasts.value.some((t) => t.id === planWarning && t.open)) return
    planWarning = String(toast.add({
      title: 'Fora do plano da pessoa',
      description: 'Para liberar, mude o plano na tela dela.',
      color: 'warning',
      icon: 'i-lucide-lock',
    }).id)
  }

  function indexOf(id: ID): number {
    const i = blocks.value.findIndex((b) => b.id === id)
    if (i < 0) throw refuse('Este bloco não está mais no rascunho.')
    return i
  }
  async function createBlock(_page: ID, payload: CreateBlockPayload): Promise<Block> {
    const limit = source.value?.owner.limits.max_blocks_per_page ?? null
    if (limit !== null && blocks.value.length >= limit) {
      throw refuse(`O plano da pessoa permite até ${limit} blocos por página.`)
    }
    const { config } = await api.checkBlock(userId, pageId, { type: payload.type, config: payload.config })
    return {
      id: newId(),
      page_id: pageId,
      tab_id: payload.tab_id ?? null,
      type: payload.type,
      config,
      position: payload.position ?? inTab(payload.tab_id ?? null).length,
      is_active: payload.is_active ?? true,
    } as Block
  }
  async function updateBlock(id: ID, payload: UpdateBlockPayload): Promise<Block> {
    const { type } = blocks.value[indexOf(id)]!
    const checked = payload.config
      ? await api.checkBlock(userId, pageId, { ...(!isNew(id) && { id }), type, config: payload.config })
      : {}
    const i = indexOf(id)
    const next = { ...blocks.value[i]!, ...checked, is_active: payload.is_active ?? blocks.value[i]!.is_active } as Block
    blocks.value[i] = next
    return next
  }
  function removeBlock(id: ID): void {
    blocks.value.splice(indexOf(id), 1)
    refreshActiveBlocks()
  }

  function newTab(name: string, icon?: string | null): PageTab {
    return { id: newId(), page_id: pageId, name, icon: icon ?? null, position: tabs.value.length }
  }
  async function createTab(_page: ID, payload: CreateTabPayload): Promise<PageTab> {
    if (tabs.value.length >= MAX_TABS) throw refuse(`Limite de ${MAX_TABS} seções por página atingido.`)
    if (!tabs.value.length) {
      // Como no editor comum: o que já existe vira a seção "Início".
      const first = newTab('Início')
      tabs.value.push(first)
      for (const b of blocks.value) b.tab_id = first.id
    }
    const tab = newTab(payload.name, payload.icon)
    tabs.value.push(tab)
    return tab
  }
  async function updateTab(id: ID, payload: CreateTabPayload): Promise<PageTab> {
    const tab = tabs.value.find((t) => t.id === id)
    if (!tab) throw refuse('Esta seção não está mais no rascunho.')
    return Object.assign(tab, { name: payload.name, icon: payload.icon ?? null })
  }
  async function deleteTab(id: ID): Promise<void> {
    if (tabs.value.length <= 1) throw refuse('Não é possível excluir a única seção da página.')
    tabs.value = tabs.value.filter((t) => t.id !== id)
    blocks.value = blocks.value.filter((b) => b.tab_id !== id)
  }

  provideEditorContext({
    assisted: true,
    ownerName: () => source.value?.owner.name ?? '',
    hasFeature,
    offer: warnPlan,
    deny: (locked) => {
      if (locked) warnPlan()
      return locked
    },
    uploadAvatar: (_page, file) => uploadImage(file),
    createBlock,
    updateBlock,
    createTab,
    updateTab,
    deleteTab,
  })

  return {
    source, document, dirty, open, load,
    title, bio, avatarUrl, kind, profileMeta, lookDraft,
    tabs, blocks, activeTabId, activeBlocks,
    refreshActiveBlocks, createBlock, removeBlock, hasFeature, warnPlan,
  }
}
