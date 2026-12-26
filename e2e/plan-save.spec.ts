import type { APIRequestContext, Page } from '@playwright/test'
import { API, PASSWORD, expect, login, skipOnboarding, test } from './fixtures'

/**
 * Experimentar qualquer visual e assinar só ao salvar. A Stripe fica desligada nos testes:
 * as respostas de oferta e pagamento são simuladas aqui (as regras são testadas no backend,
 * em tests/test_offers.py). Salvar a página é de verdade.
 */
const EMAIL = 'venda@example.com'
let ip = 0

async function reset(request: APIRequestContext) {
  const res = await request.post(`${API}/auth/token`, {
    form: { username: EMAIL, password: PASSWORD },
    headers: { 'X-Forwarded-For': `10.246.${process.pid % 250}.${(ip += 1)}` },
  })
  const headers = { Authorization: `Bearer ${(await res.json()).access_token}` }
  const [page] = await (await request.get(`${API}/page`, { headers })).json()
  await request.put(`${API}/page/${page.id}`, { headers, data: { template: 'minimal', theme: {} } })
  return { headers, id: page.id as string }
}
async function savedLook(request: APIRequestContext, session: { headers: Record<string, string>, id: string }) {
  const p = await (await request.get(`${API}/page/${session.id}`, { headers: session.headers })).json()
  return { template: p.template, theme: p.theme ?? {} }
}

type Offer = { plan: string, percent_off: number, redeemed: boolean, seconds_left: number }
const OFFER: Offer = { plan: 'premium', percent_off: 90, redeemed: false, seconds_left: 600 }

/** Simula o serviço de ofertas e devolve o que o site pediu a ele. */
async function mockOffers(page: Page, offer: Offer | null, options: { signup?: number, redeemFails?: boolean } = {}) {
  const calls: string[] = []
  await page.route(/\/billing\/offer(\/redeem)?$/, (route) => {
    const method = route.request().method()
    const redeem = route.request().url().endsWith('redeem')
    calls.push(redeem ? 'redeem' : method === 'POST' ? `start:${route.request().postDataJSON().plan}` : 'status')
    if (redeem) {
      return options.redeemFails
        ? route.fulfill({ status: 400, json: { error: 'O prazo deste cupom terminou.' } })
        : route.fulfill({ json: { offer: { ...offer, redeemed: true, seconds_left: 86400 } } })
    }
    if (method === 'POST') return route.fulfill({ json: { offer: offer && { ...offer, plan: route.request().postDataJSON().plan } } })
    return route.fulfill({ json: { offer: null, signup_percent: options.signup ?? null } })
  })
  return calls
}

async function openLook(page: Page, category?: string) {
  await skipOnboarding(page)
  await login(page, EMAIL)
  await expect(page).toHaveURL(/\/dashboard$/)
  await page.getByRole('link', { name: /Editar/ }).first().click()
  await page.getByRole('tab', { name: 'Visual' }).click()
  if (category) await page.locator(`[data-look="${category}"]`).click()
}
const preview = (page: Page) => page.locator('.lp-root').locator('visible=true').first()
const modal = (page: Page) => page.getByTestId('plan-save')
const saveBar = (page: Page) => page.getByRole('button', { name: 'Salvar', exact: true }).locator('visible=true').last()

test('experimentar item pago muda a prévia sem alerta e sem salvar nada', async ({ page, request, consoleErrors }) => {
  const session = await reset(request)
  await openLook(page, 'premium')
  await page.getByRole('radio', { name: /Noir/ }).click()
  await expect(page.locator('.noir-root').locator('visible=true').first()).toBeVisible()
  await page.locator('[data-kit="boreal"]').click()
  await expect(preview(page)).toHaveAttribute('data-tone', 'dark')
  await page.locator('[data-look="gamer"]').click()
  await page.locator('[data-background-option="brasas"]').click()
  await expect(page.locator('[data-background-option="brasas"]')).toContainText('Gamer')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  expect(await savedLook(request, session)).toEqual({ template: 'minimal', theme: {} })

  // Desfazer passa por tema e fundo, um toque de cada vez.
  const undo = page.getByRole('button', { name: 'Desfazer' }).first()
  await undo.click()
  await undo.click()
  await undo.click()
  await expect(page.locator('.minimal-root').locator('visible=true').first()).toBeVisible()
  await expect(page.getByText('Alterações não salvas')).toHaveCount(0)
  expect(consoleErrors).toEqual([])
})

test('ao salvar: lista o que é pago, preço, oferta com prazo, e o resgate vai para o pagamento', async ({ page, request }) => {
  const session = await reset(request)
  const calls = await mockOffers(page, OFFER)
  await openLook(page, 'premium')
  await page.getByRole('radio', { name: /Noir/ }).click()
  await page.locator('[data-look="gamer"]').click()
  await page.locator('[data-background-option="brasas"]').click()
  await saveBar(page).click()

  await expect(page.getByRole('dialog', { name: 'Salve com o plano Premium' })).toBeVisible()
  await expect(page.getByTestId('paid-items').getByRole('listitem')).toHaveText([/Tema Noir\s*Premium/, /Fundo Brasas\s*Gamer/])
  await expect(modal(page)).toContainText('R$19,90/mês')
  await expect(modal(page)).toContainText('Cancele quando quiser')
  expect(calls).toEqual(['status'])

  await page.getByTestId('plan-decline').click()
  await expect(page.getByTestId('plan-offer')).toContainText('R$1,99')
  await expect(page.getByTestId('plan-offer')).toContainText('Depois, R$19,90/mês')
  await expect(page.getByTestId('offer-clock')).toHaveText(/^(10:00|9:5\d)$/)
  // O mesmo desconto já é divulgado e a oferta volta: nada de falsa urgência.
  await expect(page.getByRole('dialog')).not.toContainText(/última chance|única vez|exclusiv/i)

  await page.route(/\/billing\/checkout$/, (route) => route.fulfill({ json: { url: `/editor/${session.id}?payment=cancelled` } }))
  const checkout = page.waitForRequest(/\/billing\/checkout$/)
  await page.getByTestId('offer-redeem').click()
  expect((await checkout).postDataJSON()).toEqual({ interval: 'monthly', plan: 'premium', page_id: session.id })
  expect(calls).toEqual(['status', 'start:premium', 'redeem'])

  // Desistiu na página de pagamento: volta para o rascunho, sem perder nada.
  await expect(page.getByText('Nada foi cobrado', { exact: true })).toBeVisible()
  await expect(page.locator('.noir-root').locator('visible=true').first()).toBeVisible()
  await expect(page.getByText('Alterações não salvas')).toBeVisible()
  expect(await savedLook(request, session)).toEqual({ template: 'minimal', theme: {} })
})

test('só itens gamer: o plano e a oferta são do Gamer', async ({ page, request }) => {
  await reset(request)
  const calls = await mockOffers(page, OFFER)
  await openLook(page, 'gamer')
  await page.getByRole('radio', { name: /Quest/ }).click()
  await saveBar(page).click()
  await expect(modal(page)).toContainText('R$9,90/mês')
  await page.getByTestId('plan-decline').click()
  await expect(page.getByTestId('plan-offer')).toContainText('R$0,99')
  expect(calls.at(-1)).toBe('start:gamer')
})

test('recusar: salva o resto sem os itens pagos', async ({ page, request }) => {
  const session = await reset(request)
  await mockOffers(page, null)
  await openLook(page)
  await page.locator('[data-shape="cover"]').click()
  await page.locator('[data-kit="doce"]').click()
  await page.getByRole('button', { name: 'Salvar aparência' }).click()
  await expect(page.getByText('Visual salvo', { exact: true })).toBeVisible()

  await page.locator('[data-look="premium"]').click()
  await page.getByRole('radio', { name: /Neon/ }).click()
  await page.locator('[data-background-option="mare"]').click()
  await page.locator('[data-shape="square"]').click()
  await saveBar(page).click()
  // Sem oferta para mostrar, vai direto para a escolha do que fazer.
  await page.getByTestId('plan-decline').click()
  await expect(modal(page)).toHaveAttribute('data-step', 'keep')
  await expect(modal(page)).toContainText('Tema Neon')
  await page.getByTestId('save-without').click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(page.getByText('Alterações não salvas')).toHaveCount(0)
  // O fundo volta ao que estava salvo, e o formato da foto (grátis) fica.
  expect(await savedLook(request, session)).toMatchObject({
    template: 'minimal',
    theme: { background_type: 'preset', background_preset: 'confete', avatar_shape: 'square', button_color: '#c2296b' },
  })
})

test('prazo termina na tela: volta ao preço normal; resgate fora do prazo é recusado', async ({ page, request }) => {
  await reset(request)
  await mockOffers(page, { ...OFFER, seconds_left: 2 })
  await openLook(page, 'premium')
  await page.locator('[data-kit="coral"]').click()
  await saveBar(page).click()
  await page.getByTestId('plan-decline').click()
  await expect(page.getByRole('dialog', { name: 'O tempo do cupom terminou' })).toBeVisible()
  await expect(page.getByTestId('offer-redeem')).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Assinar por R$19,90/mês' })).toBeVisible()

  // O prazo que vale é o do servidor, mesmo que a tela ainda mostre tempo.
  await page.keyboard.press('Escape')
  await page.unroute(/\/billing\/offer(\/redeem)?$/)
  await mockOffers(page, OFFER, { redeemFails: true })
  await saveBar(page).click()
  await page.getByTestId('plan-decline').click()
  await page.getByTestId('offer-redeem').click()
  await expect(modal(page).getByRole('alert')).toContainText('O prazo deste cupom terminou')
  await expect(page.getByRole('button', { name: 'Assinar por R$19,90/mês' })).toBeVisible()
})

test('quem se cadastrou com cupom já vê o preço dele e não recebe outra oferta', async ({ page, request }) => {
  await reset(request)
  const calls = await mockOffers(page, OFFER, { signup: 90 })
  await openLook(page, 'premium')
  await page.locator('[data-kit="coral"]').click()
  await saveBar(page).click()
  await expect(modal(page)).toContainText('R$1,99 no 1º mês, com seu cupom')
  await expect(page.getByTestId('plan-subscribe')).toHaveText('Assinar por R$1,99 e salvar')
  await page.getByTestId('plan-decline').click()
  await expect(modal(page)).toHaveAttribute('data-step', 'keep')
  expect(calls).toEqual(['status'])
})

test('volta do pagamento: o plano ativa e o visual guardado é salvo sozinho', async ({ page, request }) => {
  const session = await reset(request)
  await mockOffers(page, null)
  await openLook(page, 'premium')
  await page.getByRole('radiogroup', { name: 'Tema da página' }).getByRole('radio', { name: /Aurora/ }).click()
  await page.route(/\/billing\/checkout$/, (route) => route.fulfill({ json: { url: `/editor/${session.id}?payment=success` } }))
  // Conta já com o Premium na volta. A primeira resposta ainda vem Free, como quando o
  // aviso da Stripe chega depois da pessoa.
  let asked = 0
  const saved: unknown[] = []
  await page.route(/\/user\/me$/, async (route) => {
    const res = await route.fetch()
    const me = await res.json()
    asked += 1
    return route.fulfill({ json: asked > 2 ? { ...me, plan: 'premium', features: [...me.features, 'template:aurora'] } : me })
  })
  await page.route(/\/page\/[^/]+$/, (route) => {
    if (route.request().method() !== 'PUT') return route.continue()
    saved.push(route.request().postDataJSON())
    return route.fulfill({ json: { id: session.id, slug: 'venda-page', title: 'Página Venda', template: 'aurora', is_published: true } })
  })
  await saveBar(page).click()
  await page.getByTestId('plan-subscribe').click()
  await expect(page.getByText('Seu plano Premium está ativo e o visual foi salvo!', { exact: true })).toBeVisible({ timeout: 15_000 })
  expect(saved).toEqual([{ template: 'aurora' }])
  await expect(page.getByText('Alterações não salvas')).toHaveCount(0)
  await expect(page).toHaveURL(new RegExp(`/editor/${session.id}$`))
})

test('recarregar recupera o rascunho, mas não por cima de uma página que mudou', async ({ page, request }) => {
  const session = await reset(request)
  await openLook(page, 'premium')
  await page.getByRole('radio', { name: /Pixel/ }).click()
  await expect(page.locator('.pixel-root').locator('visible=true').first()).toBeVisible()
  await page.reload()
  await expect(page.getByText('Recuperamos o visual que você estava montando', { exact: true })).toBeVisible()
  await page.getByRole('tab', { name: 'Visual' }).click()
  await expect(page.locator('.pixel-root').locator('visible=true').first()).toBeVisible()

  await request.put(`${API}/page/${session.id}`, { headers: session.headers, data: { template: 'classic' } })
  await page.reload()
  await page.getByRole('tab', { name: 'Visual' }).click()
  await expect(page.locator('.classic-root').locator('visible=true').first()).toBeVisible()
  await expect(page.getByText('Alterações não salvas')).toHaveCount(0)
})

test('aviso de plano: teclado, foco e celular pequeno', async ({ page, request }) => {
  await reset(request)
  await page.setViewportSize({ width: 320, height: 568 })
  await mockOffers(page, OFFER)
  await openLook(page, 'premium')
  await page.locator('[data-kit="coral"]').click()
  await saveBar(page).focus()
  await page.keyboard.press('Enter')
  const dialog = page.getByRole('dialog')
  await expect(dialog).toBeVisible()
  await page.getByTestId('plan-subscribe').focus()
  await page.keyboard.press('Tab')
  await expect(page.getByTestId('plan-decline')).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(modal(page)).toBeFocused()
  await expect(page.getByTestId('offer-redeem')).toBeInViewport({ ratio: 1 })
  expect(await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true)
  await page.keyboard.press('Escape')
  await expect(dialog).toHaveCount(0)
  await expect(page.getByText('Alterações não salvas')).toBeVisible()
})
