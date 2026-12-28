/**
 * Primeiro acesso de quem foi cadastrado pela equipe (/primeiro-acesso). O código vem
 * depois do `#` do link, ou do login com a senha provisória. Fica só na memória da aba: não
 * vira sessão, porque só serve para criar a senha.
 */
export function useFirstAccess() {
  const token = useState('first-access-token', () => '')
  const { request } = useApi()

  return {
    token,
    check: () =>
      request<{ name: string, email: string }>('/auth/first-access/check', {
        method: 'POST',
        body: { token: token.value },
      }),
    complete: (newPassword: string) =>
      request<{ access_token: string | null, token_type: string, email: string }>('/auth/first-access', {
        method: 'POST',
        body: { token: token.value, new_password: newPassword, terms_version: TERMS_VERSION },
      }),
  }
}

/**
 * Páginas que levam um código no endereço não carregam o Tag Manager, que leria o
 * endereço inteiro. A chave é a mesma do script em nuxt.config.ts.
 */
export function useNoTagManager(): void {
  useHead({ script: [{ key: 'gtm', innerHTML: '' }] })
}
