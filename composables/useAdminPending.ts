import type { AdminPending } from '~/types/api'

/** O que espera o admin: os números do menu e do Início, buscados uma vez só. */
export function useAdminPending() {
  const { getPending } = useAdminApi()
  const pending = useState<AdminPending | null>('admin-pending', () => null)
  // Sem os números, o painel diz que não conseguiu conferir: nunca que está tudo em dia.
  const failed = useState('admin-pending-failed', () => false)

  async function refresh(): Promise<void> {
    try {
      pending.value = await getPending()
      failed.value = false
    } catch {
      failed.value = true
    }
  }

  return { pending, failed, refresh }
}
