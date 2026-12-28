/**
 * Volta para a lista como ela estava: com a busca, os filtros e a página. Cada lista
 * guarda o próprio endereço, e a tela aberta a partir dela usa esse endereço no "voltar".
 */
export function useAdminReturn(list: string) {
  const urls = useState<Record<string, string>>('admin-list-urls', () => ({}))
  return {
    back: computed(() => urls.value[list] ?? list),
    remember: (url: string): void => {
      urls.value = { ...urls.value, [list]: url }
    },
  }
}
