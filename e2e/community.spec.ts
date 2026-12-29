import type { APIRequestContext } from '@playwright/test'
import { API, PASSWORD, expect, login, settle, skipOnboarding, test } from './fixtures'

/** Compartilhar, convidar, denunciar e as medidas de moderação. */

async function adminHeaders(request: APIRequestContext, ip: string) {
  const res = await request.post(`${API}/auth/token`, {
    form: { username: 'admin@example.com', password: PASSWORD },
    headers: { 'X-Forwarded-For': ip },
  })
  return { Authorization: `Bearer ${(await res.json()).access_token}` }
}

// ---- Compartilhar e convidar ----

test('compartilhar: opções, copiar o link e nenhum clique contado', async ({ page, context, consoleErrors }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  const clicks: string[] = []
  page.on('request', (r) => { if (/\/public\/[^/]+\/click\//.test(r.url())) clicks.push(r.url()) })
  await page.goto('/tpl-minimal')
  await settle(page)
  await page.getByRole('button', { name: 'Compartilhar esta página' }).click()
  const sheet = page.getByTestId('share-sheet')
  await expect(sheet).toBeVisible()
  const whatsapp = sheet.locator('[data-share="whatsapp"]')
  await expect(whatsapp).toHaveAttribute('href', /wa\.me\/\?text=.*tpl-minimal/)
  await sheet.getByRole('button', { name: 'Copiar link' }).click()
  await expect(sheet.getByText('Copiado!')).toBeVisible()
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('http://127.0.0.1:3100/tpl-minimal')
  await page.keyboard.press('Escape')
  await expect(sheet).toHaveCount(0)
  expect(clicks).toEqual([])
  expect(consoleErrors).toEqual([])
})

test('os botões do topo não cobrem o conteúdo', async ({ page }) => {
  for (const slug of ['tpl-minimal', 'tpl-hud', 'tpl-terminal', 'tabs-demo', 'gf-quest']) {
    await page.goto(`/${slug}`)
    await settle(page)
    const overlap = await page.evaluate(() => {
      const buttons = [...document.querySelectorAll('.lp-top__btn')].map((b) => b.getBoundingClientRect())
      const content = [...document.querySelectorAll('h1, .lp-avatar, .lp-link, .lp-social')].map((el) => el.getBoundingClientRect())
      return buttons.some((b) => content.some((c) => b.left < c.right && b.right > c.left && b.top < c.bottom && b.bottom > c.top))
    })
    expect(overlap, slug).toBe(false)
  }
})

test('toque antes de a página ficar pronta não se perde', async ({ page }) => {
  // Celular lento: o HTML já está na tela e o JavaScript ainda não chegou.
  let release = () => {}
  const ready = new Promise<void>((resolve) => (release = resolve))
  await page.route('**/_nuxt/*.js', async (route) => {
    await ready
    await route.continue()
  })
  await page.goto('/tpl-minimal', { waitUntil: 'commit' })
  await page.getByRole('button', { name: 'Convidar para o LinkLand' }).click()
  await expect(page.getByTestId('share-sheet')).toHaveCount(0)
  release()
  await expect(page.getByTestId('invite-message')).toContainText('Template Minimal está te convidando')
  // Fechou, ficou fechada: o toque anotado só vale uma vez.
  await page.keyboard.press('Escape')
  await expect(page.getByTestId('share-sheet')).toHaveCount(0)
})

test('convite sem cupom ativo não promete desconto', async ({ page }) => {
  await page.goto('/tpl-minimal')
  await settle(page)
  await page.getByRole('button', { name: 'Convidar para o LinkLand' }).click()
  const message = page.getByTestId('invite-message')
  await expect(message).toContainText('Template Minimal está te convidando para usar o LinkLand')
  await expect(message).not.toContainText('%')
  await expect(page.locator('[data-share="email"]')).toHaveAttribute('href', /^mailto:\?subject=.*convite%3Dtpl-minimal/)
})

test('convite com cupom ativo diz o desconto e que é só no mensal', async ({ page }) => {
  await page.route('**/public/tpl-minimal/invite', (route) =>
    route.fulfill({ json: { slug: 'tpl-minimal', title: 'Template Minimal', coupon: 'CONVITE', discount: '90% de desconto no primeiro mês' } }))
  await page.goto('/tpl-minimal')
  await settle(page)
  await page.getByRole('button', { name: 'Convidar para o LinkLand' }).click()
  await expect(page.getByTestId('invite-message')).toContainText('90% de desconto no primeiro mês')
  await expect(page.getByTestId('invite-message')).toContainText('mensal')
  await page.goto('/register?convite=tpl-minimal')
  await expect(page.getByTestId('invite-banner')).toContainText('Template Minimal te convidou')
  await expect(page.getByTestId('invite-banner')).toContainText('só no plano mensal')
})

test('página de quem divulga convida com o cupom da pessoa, já no link', async ({ page }) => {
  await page.route('**/public/tpl-minimal/invite', (route) =>
    route.fulfill({ json: { slug: 'tpl-minimal', title: 'Template Minimal', coupon: 'LIVROS', discount: '90% de desconto no 1º mês', own_coupon: true } }))
  await page.goto('/tpl-minimal')
  await settle(page)
  await page.getByRole('button', { name: 'Convidar para o LinkLand' }).click()
  const sheet = page.getByTestId('share-sheet')
  await expect(sheet).toContainText('/?referral_code=LIVROS&convite=tpl-minimal')
  await expect(sheet.locator('[data-share="whatsapp"]')).toHaveAttribute('href', /referral_code%3DLIVROS%26convite%3Dtpl-minimal/)

  // Quem abre o link e se cadastra depois fica com o cupom e com a página de origem.
  await page.goto('/?referral_code=LIVROS&convite=tpl-minimal')
  await expect(page.getByTestId('invite-banner')).toContainText('Template Minimal te convidou')
  await page.goto('/register')
  await page.waitForLoadState('networkidle')
  await page.getByPlaceholder('Seu nome').fill('Leitora')
  await page.getByPlaceholder('voce@email.com').fill('leitora@example.com')
  await page.getByPlaceholder('••••••••').first().fill('Senha123')
  await page.route('**/auth/register', (route) => route.fulfill({ status: 400, json: { detail: 'parou aqui' } }))
  const sent = page.waitForRequest((r) => r.url().endsWith('/auth/register') && r.method() === 'POST')
  await page.getByRole('button', { name: /Criar conta/i }).click()
  expect((await sent).postDataJSON()).toMatchObject({ referral_code: 'LIVROS', invited_by: 'tpl-minimal' })
})

test('cadastro por convite aparece no admin, sem apagar o código de influenciador', async ({ page, request }, info) => {
  const email = `convidado-${info.project.name}@example.com`
  await page.goto('/?convite=free-page')
  await expect(page.getByTestId('invite-banner')).toContainText('Página Free')
  await page.goto('/register?referral_code=INFLU')
  await page.waitForLoadState('networkidle')
  await page.getByPlaceholder('Seu nome').fill('Pessoa Convidada')
  await page.getByPlaceholder('voce@email.com').fill(email)
  await page.getByPlaceholder('••••••••').first().fill('Senha123')
  const sent = page.waitForRequest((r) => r.url().endsWith('/auth/register') && r.method() === 'POST')
  await page.getByRole('button', { name: /Criar conta/i }).click()
  const body = (await sent).postDataJSON()
  expect(body).toMatchObject({ invited_by: 'free-page', referral_code: 'INFLU' })
  expect(body.terms_version).toMatch(/^\d{4}-\d{2}-\d{2}$/)
  await expect(page.getByText(/confirm|verifi/i).first()).toBeVisible()

  await login(page, 'admin@example.com')
  await expect(page).toHaveURL(/\/admin$/)
  await page.goto('/admin/indicacoes')
  await expect(page.getByTestId('invite-rank').filter({ hasText: '/free-page' })).toContainText('1 cadastro')

  const headers = await adminHeaders(request, `10.247.1.${info.project.name.length}`)
  const found = await (await request.get(`${API}/system/users?q=${email}`, { headers })).json()
  expect(found.items[0].referral_code).toBe('INFLU')
  await page.goto(`/admin/users/${found.items[0].id}?aba=conta`)
  await expect(page.getByTestId('user-origin')).toContainText('Veio pelo convite de /free-page')
  await expect(page.getByTestId('user-origin')).toContainText('Aceitou os Termos de')
})

// ---- Denúncia e moderação ----

test('denúncia, página fora do ar, aviso ao dono e liberação', async ({ page, context, request }, info) => {
  test.setTimeout(90_000)
  await page.goto('/mod-page')
  await page.getByRole('link', { name: 'Denunciar' }).click()
  await expect(page).toHaveURL(/\/denunciar\?pagina=mod-page$/)
  await page.waitForLoadState('networkidle')
  await expect(page.getByLabel('Endereço da página')).toHaveValue('mod-page')
  await page.getByRole('button', { name: 'Enviar denúncia' }).click()
  await expect(page.getByText('Escolha um motivo')).toBeVisible()
  await page.getByRole('radio', { name: 'Apostas, cassino ou jogos de azar' }).click()
  const detail = `Link para cassino (${info.project.name})`
  await page.getByRole('textbox', { name: /Quer contar mais/ }).fill(detail)
  await page.getByRole('button', { name: 'Enviar denúncia' }).click()
  await expect(page.getByTestId('report-done')).toContainText(/[0-9A-F]{8}/)

  await login(page, 'admin@example.com')
  await expect(page).toHaveURL(/\/admin$/)
  await page.getByTestId('open-reports').click()
  const report = page.getByTestId('report').filter({ hasText: detail })
  await report.getByRole('button', { name: 'Tirar do ar' }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog.getByRole('textbox')).toHaveValue(/seção 4\.2/)
  await dialog.getByRole('button', { name: 'Tirar do ar' }).click()
  await expect(dialog).toHaveCount(0)
  await expect(report).toHaveCount(0) // resolvida: saiu das abertas

  try {
    expect((await request.get('/mod-page')).status()).toBe(404)

    const owner = await context.browser()!.newPage({ extraHTTPHeaders: { 'X-Forwarded-For': `10.247.2.${info.project.name.length}` } })
    await skipOnboarding(owner)
    await login(owner, 'mod@example.com')
    await expect(owner).toHaveURL(/\/dashboard$/)
    await expect(owner.getByTestId('page-blocked')).toContainText('seção 4.2')
    await owner.getByRole('link', { name: /Editar/ }).first().click()
    await expect(owner.getByTestId('page-blocked')).toBeVisible()
    await owner.close()
  } finally {
    await page.getByRole('button', { name: 'Resolvidas' }).click()
    await page.getByTestId('report').filter({ hasText: detail }).getByRole('button', { name: 'Liberar página' }).click()
    await expect(page.getByTestId('report').filter({ hasText: detail }).getByRole('button', { name: 'Tirar do ar' })).toBeVisible()
  }
  expect((await request.get('/mod-page')).status()).toBe(200)
})

test('conta suspensa: páginas fora do ar e login recusado com o motivo', async ({ page, context, request }, info) => {
  test.setTimeout(90_000)
  const headers = await adminHeaders(request, `10.247.3.${info.project.name.length}`)
  const found = await (await request.get(`${API}/system/users?q=mod@example.com`, { headers })).json()
  const id = found.items[0].id

  await login(page, 'admin@example.com')
  await expect(page).toHaveURL(/\/admin$/)
  await page.goto(`/admin/users/${id}?aba=conta`)
  await page.getByRole('button', { name: 'Suspender', exact: true }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog.getByRole('button', { name: 'Suspender' })).toBeDisabled()
  await dialog.getByRole('textbox').fill('Golpe confirmado')
  await dialog.getByRole('button', { name: 'Suspender' }).click()
  await expect(page.getByText(/Conta suspensa em/)).toBeVisible()

  try {
    expect((await request.get('/mod-page')).status()).toBe(404)
    const owner = await context.browser()!.newPage({ extraHTTPHeaders: { 'X-Forwarded-For': `10.247.4.${info.project.name.length}` } })
    await login(owner, 'mod@example.com')
    await expect(owner.getByText(/Golpe confirmado/).first()).toBeVisible()
    await expect(owner).toHaveURL(/\/login/)
    await owner.close()
  } finally {
    await request.patch(`${API}/system/users/${id}/status`, { headers, data: { is_active: true } })
  }
  expect((await request.get('/mod-page')).status()).toBe(200)
})

test('termos proíbem apostas e o rodapé leva à denúncia', async ({ page }) => {
  await page.goto('/termos')
  await expect(page.getByRole('heading', { name: '4.2 Apostas, cassino e jogos de azar' })).toBeVisible()
  await page.getByRole('contentinfo').getByRole('link', { name: 'Denunciar' }).click()
  await expect(page.getByRole('heading', { name: 'Denunciar uma página' })).toBeVisible()
})
