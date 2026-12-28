import type { Theme } from '~/types/api'
import type { Look } from '~/utils/paidLook'

const MAX_AGE = 7 * 24 * 60 * 60 * 1000
const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value))
/** Compara sem depender da ordem em que os campos foram mexidos. */
const print = (theme: Theme): string =>
  JSON.stringify(Object.entries(clone(theme)).sort(([a], [b]) => a.localeCompare(b)))
const printLook = (look: Look): string => `${look.template}|${print(look.theme)}`

interface StoredDraft {
  look: Look
  /** Visual salvo na página quando o rascunho começou. */
  base: string
  at: number
  /** A pessoa tocou em Salvar e foi pagar: na volta, salva sozinho. */
  saveOnReturn?: boolean
}

/**
 * Rascunho do visual (tema + aparência). Nada muda na página publicada até salvar. O
 * rascunho também fica guardado neste aparelho, para não se perder quando a pessoa sai
 * para o pagamento, fecha a aba ou recarrega. `keep: false` não guarda (nem lê) nada: é a
 * página de outra pessoa.
 */
export function useLookDraft(pageId: Ref<string>, keep = true) {
  const template = ref('minimal')
  const theme = ref<Theme>({})
  const saved = ref<Look>({ template: 'minimal', theme: {} })
  const history = ref<Look[]>([])
  const ready = ref(false)

  const look = computed<Look>(() => ({ template: template.value, theme: theme.value }))
  const templateDirty = computed(() => template.value !== saved.value.template)
  const themeDirty = computed(() => print(theme.value) !== print(saved.value.theme))
  const dirty = computed(() => templateDirty.value || themeDirty.value)

  function set(next: Look): void {
    template.value = next.template
    theme.value = clone(next.theme)
  }

  /** Guarda como está agora, para o Desfazer voltar um toque de cada vez. */
  function step(): void {
    history.value = [...history.value.slice(-19), clone(look.value)]
  }
  function undo(): void {
    const before = history.value.at(-1)
    if (!before) return
    history.value = history.value.slice(0, -1)
    set(before)
  }

  // ---- Rascunho guardado no aparelho ----
  const key = computed(() => `ll_look_${pageId.value}`)
  function read(): StoredDraft | null {
    if (!keep) return null
    try {
      const draft = JSON.parse(localStorage.getItem(key.value) ?? 'null') as StoredDraft | null
      return draft?.look?.template && draft.look.theme && Date.now() - draft.at < MAX_AGE ? draft : null
    } catch {
      return null
    }
  }
  function store(saveOnReturn = false): void {
    if (!keep) return
    try {
      if (!dirty.value) {
        localStorage.removeItem(key.value)
        return
      }
      const draft: StoredDraft = { look: look.value, base: printLook(saved.value), at: Date.now(), saveOnReturn }
      localStorage.setItem(key.value, JSON.stringify(draft))
    } catch {
      // Sem armazenamento, o rascunho só não sobrevive a sair da página.
    }
  }
  watch([look, saved], () => {
    if (ready.value) store()
  }, { deep: true })

  /**
   * Página carregada do servidor. Devolve o que aconteceu com o rascunho deste aparelho:
   * ele só volta se a página não mudou desde então (por exemplo, em outro aparelho).
   */
  function load(current: Look): 'none' | 'restored' | 'save' {
    saved.value = clone(current)
    set(current)
    history.value = []
    const draft = read()
    let result: 'none' | 'restored' | 'save' = 'none'
    if (draft && draft.base === printLook(saved.value)) {
      set(draft.look)
      if (dirty.value) result = draft.saveOnReturn ? 'save' : 'restored'
    }
    ready.value = true
    return result
  }

  function markSaved(): void {
    saved.value = clone(look.value)
  }
  function revert(): void {
    if (dirty.value) step()
    set(saved.value)
  }

  return {
    template, theme, look, saved, history,
    templateDirty, themeDirty, dirty,
    set, step, undo, load, markSaved, revert,
    keepForCheckout: () => store(true),
  }
}
