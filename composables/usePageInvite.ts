import type { PageInvite } from '~/types/api'

const STORAGE_KEY = 'll_page_invite'
/** Convite esquecido no aparelho não vale para sempre. */
const MAX_AGE_MS = 60 * 24 * 60 * 60 * 1000

/**
 * Convite feito pelo botão "Convidar" de uma página (`?convite=slug`). Fica guardado no
 * aparelho até o cadastro, separado do cupom (`useReferralCode`): um diz de qual página a
 * pessoa veio, o outro qual desconto ela usa, e nenhum apaga o outro.
 */
export function usePageInvite() {
  const config = useRuntimeConfig()

  function capture(query: Record<string, unknown>): void {
    if (!import.meta.client || useAuthStore().isAuthenticated) return
    const raw = Array.isArray(query.convite) ? query.convite[0] : query.convite
    const slug = typeof raw === 'string' ? raw.trim().toLowerCase() : ''
    if (!/^[a-z0-9-]{3,40}$/.test(slug)) return
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ slug, at: Date.now() }))
    } catch {
      // Sem armazenamento, só a origem do cadastro se perde.
    }
  }

  function get(): string {
    if (!import.meta.client) return ''
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null')
      return saved && Date.now() - saved.at < MAX_AGE_MS ? String(saved.slug) : ''
    } catch {
      return ''
    }
  }

  function clear(): void {
    if (!import.meta.client) return
    try {
      localStorage.removeItem(STORAGE_KEY)
    } catch {
      // Nada a limpar.
    }
  }

  /** Quem convida e o desconto valendo agora. Null = página não existe ou API fora. */
  async function fetchInvite(slug: string): Promise<PageInvite | null> {
    try {
      return (await $fetch(`/public/${encodeURIComponent(slug)}/invite`, {
        baseURL: config.public.apiBase,
      })) as PageInvite
    } catch {
      return null
    }
  }

  return { capture, get, clear, fetchInvite }
}
