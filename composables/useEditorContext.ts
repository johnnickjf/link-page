import type { InjectionKey } from 'vue'
import type { Block, CreateBlockPayload, CreateTabPayload, ID, PageTab, UpdateBlockPayload } from '~/types/api'

/**
 * De quem é a página aberta no editor e o que acontece quando algo muda.
 *
 * No editor comum é a própria pessoa: vale o plano dela e cada bloco grava na hora. Quando
 * o admin edita a página de outra pessoa (pages/admin/paginas), valem o plano DELA e um
 * rascunho: nada vai para o servidor antes da confirmação.
 */
export interface EditorContext {
  /** Admin na página de outra pessoa. */
  assisted: boolean
  ownerName: () => string
  hasFeature: (feature: string) => boolean
  /** Recurso de outro plano: oferta no editor comum, só um aviso no do admin. */
  offer: (plan?: 'premium' | 'gamer') => void
  /**
   * `true` = não deixa escolher. No editor comum dá para experimentar tudo (o aviso vem ao
   * salvar); no do admin, o que está fora do plano fica bloqueado.
   */
  deny: (locked: boolean) => boolean
  uploadAvatar: (pageId: ID, file: File) => Promise<string>
  createBlock: (pageId: ID, payload: CreateBlockPayload) => Promise<Block>
  updateBlock: (blockId: ID, payload: UpdateBlockPayload) => Promise<Block>
  createTab: (pageId: ID, payload: CreateTabPayload) => Promise<PageTab>
  updateTab: (tabId: ID, payload: CreateTabPayload) => Promise<PageTab>
  deleteTab: (tabId: ID) => Promise<void>
}

const KEY: InjectionKey<EditorContext> = Symbol('editor-context')

function ownEditor(): EditorContext {
  const auth = useAuthStore()
  const store = usePagesStore()
  const { open } = usePremiumUpsell()
  return {
    assisted: false,
    ownerName: () => auth.user?.name ?? '',
    hasFeature: auth.hasFeature,
    offer: (plan = 'premium') => open(plan),
    deny: () => false,
    uploadAvatar: store.uploadAvatar,
    createBlock: store.createBlock,
    updateBlock: store.updateBlock,
    createTab: store.createTab,
    updateTab: store.updateTab,
    deleteTab: store.deleteTab,
  }
}

export function useEditorContext(): EditorContext {
  return inject(KEY, ownEditor, true)
}

export function provideEditorContext(context: EditorContext): void {
  provide(KEY, context)
}
