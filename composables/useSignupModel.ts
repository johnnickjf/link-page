const STORAGE_KEY = 'll_signup_model'

/**
 * Guarda o modelo de profissão escolhido numa página de venda (`?modelo=barbearia`), para
 * a primeira página já começar por ele depois do cadastro e da confirmação de e-mail.
 * Só o id: o catálogo não entra no JavaScript de todas as páginas do site.
 */
export function useSignupModel() {
  function capture(query: Record<string, unknown>): void {
    if (!import.meta.client || typeof query.modelo !== 'string' || !/^[a-z-]{3,40}$/.test(query.modelo)) return
    try {
      localStorage.setItem(STORAGE_KEY, query.modelo)
    } catch {
      // Sem armazenamento, a pessoa só escolhe a área de novo.
    }
  }

  function get(): string | null {
    if (!import.meta.client) return null
    try {
      return localStorage.getItem(STORAGE_KEY)
    } catch {
      return null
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

  return { capture, get, clear }
}
