import type {
  AuthToken,
  ChangePasswordPayload,
  ChangePasswordResponse,
  ForgotPasswordPayload,
  RegisterPayload,
  ResendVerificationPayload,
  ResetPasswordPayload,
  User,
  VerifyEmailPayload,
} from '~/types/api'

/**
 * Fluxos de autenticação (seção 4). As telas (login/registro/reset) entram na
 * Fase 2 e consomem estes métodos.
 */
export function useAuth() {
  const auth = useAuthStore()
  const { request } = useApi()

  /**
   * `POST /auth/token` é form-urlencoded (`username`+`password`), não JSON.
   * `null` = senha provisória: não entra, segue para criar a senha em /primeiro-acesso.
   */
  async function login(email: string, password: string): Promise<User | null> {
    const body = new URLSearchParams()
    body.set('username', email)
    body.set('password', password)
    const token = await request<AuthToken>('/auth/token', { method: 'POST', body })
    if (token.first_access) {
      useFirstAccess().token.value = token.access_token
      return null
    }
    auth.setToken(token)
    return fetchMe()
  }

  async function register(payload: RegisterPayload): Promise<void> {
    await request('/auth/register', { method: 'POST', body: payload })
  }

  async function fetchMe(): Promise<User> {
    const me = await request<User>('/user/me')
    auth.setUser(me)
    return me
  }

  async function logout(): Promise<void> {
    auth.clear()
    await navigateTo('/login')
  }

  function verifyEmail(payload: VerifyEmailPayload): Promise<unknown> {
    return request('/auth/verify-email', { method: 'POST', body: payload })
  }

  function resendVerification(
    payload: ResendVerificationPayload,
  ): Promise<unknown> {
    return request('/auth/resend-verification', { method: 'POST', body: payload })
  }

  function forgotPassword(payload: ForgotPasswordPayload): Promise<unknown> {
    return request('/auth/forgot-password', { method: 'POST', body: payload })
  }

  function resetPassword(payload: ResetPasswordPayload): Promise<unknown> {
    return request('/auth/reset-password', { method: 'POST', body: payload })
  }

  async function updateProfile(name: string): Promise<User> {
    const me = await request<User>('/user/me', { method: 'PUT', body: { name } })
    auth.setUser(me)
    return me
  }

  async function changePassword(payload: ChangePasswordPayload): Promise<void> {
    const res = await request<ChangePasswordResponse>('/user/me/change-password', {
      method: 'POST',
      body: payload,
    })
    // O backend invalida todos os tokens antigos na troca; este token novo
    // mantém a sessão atual logada.
    auth.setToken({ access_token: res.access_token, token_type: res.token_type })
  }

  async function deleteAccount(): Promise<void> {
    await request('/user/me', { method: 'DELETE' })
    auth.clear()
    await navigateTo('/login')
  }

  return {
    user: computed(() => auth.user),
    isAuthenticated: computed(() => auth.isAuthenticated),
    login,
    register,
    fetchMe,
    logout,
    verifyEmail,
    resendVerification,
    forgotPassword,
    resetPassword,
    updateProfile,
    changePassword,
    deleteAccount,
  }
}
