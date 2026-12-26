export interface PlanOffer {
  plan: 'premium' | 'gamer'
  percent_off: number
  redeemed: boolean
  seconds_left: number
}

/**
 * Desconto de primeiro mês. Quem decide se existe oferta, o prazo e se o resgate vale é o
 * backend (offer_service.py); aqui só mostramos.
 */
export function usePlanOffer() {
  const { request } = useApi()

  /** Desconto que a pessoa já tem, sem abrir oferta nova. */
  function status(): Promise<{ offer: PlanOffer | null, signup_percent: number | null }> {
    return request('/billing/offer')
  }
  async function start(plan: 'premium' | 'gamer'): Promise<PlanOffer | null> {
    const { offer } = await request<{ offer: PlanOffer | null }>('/billing/offer', { method: 'POST', body: { plan } })
    return offer
  }
  async function redeem(): Promise<PlanOffer> {
    const { offer } = await request<{ offer: PlanOffer }>('/billing/offer/redeem', { method: 'POST' })
    return offer
  }

  return { status, start, redeem }
}
