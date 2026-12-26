import type { Page } from '@playwright/test'
import { BACKGROUND_PRESETS } from '../utils/backgrounds'
import { DEMO_PAGES, GAMER_DEMO_PAGES, professionDemo } from '../utils/demoPages'
import { KITS, kitLook } from '../utils/kits'
import { paidItems, planFor } from '../utils/paidLook'
import { PROFESSIONS } from '../utils/professions'
import { SALES_PATHS } from '../utils/salesPages'
import { API, PASSWORD, disableTracking, expect, login, settle, skipOnboarding, test } from './fixtures'

/** Modelos por área: catálogo, páginas de venda, cadastro e editor. */

async function auth(page: Page, email: string) {
  const res = await page.request.post(`${API}/auth/token`, { form: { username: email, password: PASSWORD } })
  expect(res.status()).toBe(200)
  return { Authorization: `Bearer ${(await res.json()).access_token}` }
}

// ---- Catálogo ----

test('cada área tem versão grátis de verdade, Premium de verdade e no máximo 5 serviços', async ({ request }) => {
  const templates = await (await request.get(`${API}/template`)).json()
  const free = new Set(templates.filter((t: { premium?: boolean }) => !t.premium).map((t: { id: string }) => t.id))
  for (const p of PROFESSIONS) {
    for (const look of [p.free, p.premium]) {
      const kit = KITS.find((k) => k.id === look.kit)
      if (look.kit) expect(kit, p.id).toBeTruthy()
      if (!kit) continue
      expect(BACKGROUND_PRESETS.some((b) => b.id === kit.background), kit.background).toBe(true)
    }
    expect(free.has(p.free.template), p.id).toBe(true)
    expect(kitLook(KITS.find((k) => k.id === p.free.kit)!).plan, p.id).toBe('free')
    expect(p.free.font, p.id).toBeUndefined()
    expect(free.has(p.premium.template), p.id).toBe(false)
    expect(p.services.length, p.id).toBeLessThanOrEqual(5)
    expect(p.demo.avatar).toMatch(/^\/demo\//)
  }
})

test('vitrine: o plano escrito embaixo do celular é o que a página precisa', async ({ request }) => {
  const templates = await (await request.get(`${API}/template`)).json()
  const base = { template: 'minimal', theme: {} }
  const demos = [...DEMO_PAGES, ...GAMER_DEMO_PAGES, ...PROFESSIONS.flatMap((p) => [professionDemo(p, 'free'), professionDemo(p, 'premium')])]
  for (const demo of demos) {
    const paid = paidItems({ template: demo.template, theme: demo.theme ?? {} }, base, (f) => f === 'template:minimal' || freeFeature(f, templates), templates)
    const booking = demo.blocks.some((b) => b.type === 'services' && b.config.booking)
    expect(booking ? 'premium' : paid.length ? planFor(paid) : 'free', demo.id).toBe(demo.plan)
    for (const block of demo.blocks) {
      // Nada na vitrine recebe pagamento ou abre conversa com alguém.
      if (block.type === 'pix') expect(block.config.code).toBe('EXEMPLO-SEM-VALOR')
      if (block.type === 'services') expect(block.config.phone).toBe('5500000000000')
    }
  }
  expect(new Set(DEMO_PAGES.map((d) => d.id)).size).toBe(DEMO_PAGES.length)
})
function freeFeature(feature: string, templates: { id: string, premium?: boolean }[]): boolean {
  const [type, id] = feature.split(':')
  if (type === 'template') return templates.some((t) => t.id === id && !t.premium)
  return type === 'background' && BACKGROUND_PRESETS.some((b) => b.id === id && b.plan === 'free')
}

// ---- Páginas de venda ----

test('páginas de venda: título, descrição e endereço próprios, e no sitemap', async ({ request }) => {
  const sitemap = await (await request.get('/sitemap.xml')).text()
  const titles = new Set<string>()
  for (const path of SALES_PATHS) {
    const res = await request.get(path)
    expect(res.status(), path).toBe(200)
    const html = await res.text()
    const title = html.match(/<title>([^<]+)/)![1]!
    titles.add(title)
    expect(html).toContain(`rel="canonical" href="https://linkland.me${path}"`)
    expect((html.match(/<h1/g) ?? []).length, path).toBe(1)
    expect(html).toContain('"@type":"FAQPage"')
    // A página de exemplo não entra no texto indexado.
    expect(html).not.toContain('Barbearia Navalha')
    expect(sitemap, path).toContain(`${path}<`)
  }
  expect(titles.size).toBe(SALES_PATHS.length)
  expect((await request.get('/para/nao-existe')).status()).toBe(404)
})

test('página de venda mostra as duas versões e leva o modelo ao cadastro', async ({ page, consoleErrors }) => {
  await page.goto('/para/barbearia')
  await settle(page)
  const stage = page.getByTestId('template-stage')
  await expect(stage.locator('[data-offset="0"] .noir-root')).toBeAttached()
  await expect(page.getByTestId('stage-note')).toContainText('plano Premium')
  await stage.getByRole('button', { name: 'Versão grátis' }).click()
  await expect(stage.locator('[data-offset="0"] .dark-root')).toBeAttached()
  await expect(page.getByTestId('stage-note')).toContainText('plano grátis')
  await expect(page.getByTestId('sample-message')).toContainText('Oi! Quero marcar um horário: Corte (R$ 45).')
  await expect(page.getByRole('link', { name: 'Experimentar o Premium' })).toHaveAttribute('href', '/register?modelo=barbearia&referral_code=DESCONTO')
  await page.getByTestId('sales-signup').click()
  await expect(page).toHaveURL(/\/register\?modelo=barbearia$/)
  expect(await page.evaluate(() => localStorage.getItem('ll_signup_model'))).toBe('barbearia')
  expect(consoleErrors).toEqual([])
})

// ---- Cadastro ----

test('quem veio de uma página de venda começa com o modelo da área', async ({ page, consoleErrors }, info) => {
  const slug = `navalha-${info.project.name}`
  await page.addInitScript(() => localStorage.setItem('ll_signup_model', 'barbearia'))
  await login(page, 'fresh@example.com')
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('Nome da página').fill('Barba do Zé')
  await dialog.getByLabel('Endereço público').fill(slug)
  await dialog.getByRole('button', { name: 'Continuar' }).click()
  try {
    await expect(dialog.locator('[data-profession="barbearia"]')).toHaveAttribute('aria-checked', 'true')
    await expect(dialog.locator('.dark-root')).toBeAttached()
    await dialog.getByRole('button', { name: 'Continuar' }).click()

    // Nada vem marcado: só entra o que a pessoa faz. E o pedido precisa de um número.
    const cut = dialog.getByRole('button', { name: 'Corte', exact: true })
    await expect(cut).toHaveAttribute('aria-pressed', 'false')
    await cut.click()
    await dialog.getByRole('button', { name: 'Barba', exact: true }).click()
    await dialog.getByRole('button', { name: 'Continuar' }).click()
    await expect(dialog.getByText('Coloque o WhatsApp que recebe os pedidos')).toBeVisible()
    await dialog.getByRole('textbox', { name: 'WhatsApp' }).fill('(32) 98888-7777')
    await dialog.getByRole('button', { name: 'Continuar' }).click()
    await expect(dialog.getByText('Sua página está no ar!')).toBeVisible()

    // A versão Premium abre como rascunho: a página no ar continua na grátis.
    await dialog.getByTestId('try-premium-model').click()
    await expect(page).toHaveURL(/\/editor\/[^?]+$/)
    await expect(page.locator('.noir-root').locator('visible=true').first()).toBeVisible()
    await expect(page.getByText('Alterações não salvas')).toBeVisible()
    await page.goto(`/${slug}`)
    await expect(page.locator('.dark-root')).toBeVisible()
    const services = page.getByTestId('services-block')
    await expect(services).toContainText('Corte')
    await expect(services).toContainText('A combinar')
    await expect(services).not.toContainText('Sobrancelha')
    expect(consoleErrors).toEqual([])
  } finally {
    const headers = await auth(page, 'fresh@example.com')
    for (const p of await (await page.request.get(`${API}/page`, { headers })).json()) {
      await page.request.delete(`${API}/page/${p.id}`, { headers })
    }
  }
})

// ---- Editor ----

test('editor: o modelo troca só o visual, e os serviços passam pela pessoa', async ({ page, consoleErrors }) => {
  await disableTracking(page)
  await skipOnboarding(page)
  await login(page, 'free@example.com')
  await expect(page).toHaveURL(/\/dashboard/)
  const headers = await auth(page, 'free@example.com')
  const [mine] = await (await page.request.get(`${API}/page`, { headers })).json()
  const blocks = async () => (await (await page.request.get(`${API}/page/${mine.id}/block`, { headers })).json()).length
  const before = await blocks()

  await page.getByRole('link', { name: /Editar/ }).first().click()
  await page.getByRole('tab', { name: 'Visual' }).click()
  // Os modelos ficam fora das categorias: o cartão continua lá em qualquer uma delas.
  const models = page.getByTestId('area-models-toggle')
  await expect(models).toHaveAttribute('aria-expanded', 'false')
  await expect(models).toContainText('Profissões')
  for (const id of ['premium', 'gamer', 'standard']) {
    await page.locator(`[data-look="${id}"]`).click()
    await expect(models).toBeVisible()
  }
  await models.click()
  await expect(models).toHaveAttribute('aria-expanded', 'true')
  const preview = page.locator('.lp-root').locator('visible=true').first()
  await page.locator('[data-profession="confeitaria"]').click()
  await expect(preview).toHaveClass(/classic-root/)
  await expect(page.locator('[data-version="free"]')).toHaveAttribute('aria-checked', 'true')
  await page.locator('[data-version="premium"]').click()
  await expect(page.locator('.aurora-root').locator('visible=true').first()).toBeVisible()
  await expect(page.locator('[data-version="premium"]')).toHaveAttribute('aria-checked', 'true')
  await page.getByRole('button', { name: 'Desfazer' }).first().click()
  await expect(page.locator('.classic-root').locator('visible=true').first()).toBeVisible()
  expect(await blocks()).toBe(before)

  // O modelo é só um começo: dá para trocar a combinação e o tema por cima dele.
  await page.locator('[data-kit="pessego"]').click()
  await expect(page.locator('[data-kit="pessego"]')).toHaveAttribute('aria-checked', 'true')
  await expect(page.locator('.classic-root').locator('visible=true').first()).toBeVisible()
  await page.getByRole('button', { name: 'Desfazer' }).first().click()
  await expect(page.locator('[data-kit="doce"]')).toHaveAttribute('aria-checked', 'true')

  // Os serviços abrem no formulário, sem preço, e nada entra se a pessoa desistir.
  await page.getByTestId('profession-services').click()
  const dialog = page.getByRole('dialog').filter({ hasText: 'Novo bloco' })
  await expect(dialog.getByTestId('service-row')).toHaveCount(5)
  await expect(dialog.getByLabel('Nome do serviço 1')).toHaveValue('Bolo de aniversário')
  await expect(dialog.getByLabel('Preço do serviço 1')).toHaveValue('')
  await page.keyboard.press('Escape')
  expect(await blocks()).toBe(before)

  // "Adicionar" normal volta a abrir em branco.
  await page.getByRole('tab', { name: 'Conteúdo' }).click()
  await page.getByRole('button', { name: 'Adicionar', exact: true }).first().click()
  await expect(dialog.getByRole('radio', { name: 'Link' })).toHaveAttribute('aria-checked', 'true')
  expect(consoleErrors).toEqual([])
})

// ---- A gente monta a sua página ----

test('montagem da página: Premium pede pelo suporte; Free vê que é do Premium', async ({ page }) => {
  await skipOnboarding(page)
  await login(page, 'premium@example.com')
  await expect(page).toHaveURL(/\/dashboard/)
  await page.goto('/settings')
  await page.getByTestId('ask-setup').click()
  await expect(page.getByRole('heading', { name: 'A gente monta a sua página' })).toBeVisible()
  await expect(page.getByRole('textbox', { name: /Mensagem/ })).toHaveValue(/Quero que vocês montem a minha página/)
  await expect(page.getByRole('button', { name: 'Pedir a montagem' })).toBeVisible()

  await page.context().clearCookies()
  await page.evaluate(() => localStorage.clear())
  await skipOnboarding(page)
  await login(page, 'free@example.com')
  await expect(page).toHaveURL(/\/dashboard/)
  await page.goto('/support?assunto=montar')
  await expect(page.getByTestId('setup-premium')).toContainText('faz parte do plano Premium')
})
