import AxeBuilder from '@axe-core/playwright'
import type { APIRequestContext, Browser, Page } from '@playwright/test'
import { API, PASSWORD, expect, login, settle, test } from './fixtures'

/**
 * O admin cadastra uma pessoa, entrega o acesso e monta a página dela. O que mais importa:
 * a página de alguém nunca muda sem a confirmação. Cada teste cria as próprias contas.
 */
type Plan = 'free' | 'gamer' | 'premium' | 'custom'
interface Person { id: string, email: string, name: string, password: string, pageId: string, slug: string }

// Um computador só: as partes de run-parallel.sh dividem os testes deste arquivo.
test.describe.configure({ mode: 'parallel' })

let count = 0
let adminToken = ''
async function token(request: APIRequestContext, email: string, password = PASSWORD): Promise<string> {
  count += 1
  const res = await request.post(`${API}/auth/token`, {
    form: { username: email, password },
    headers: { 'X-Forwarded-For': `10.240.${process.pid % 250}.${count % 250}` },
  })
  return (await res.json()).access_token
}
async function admin(request: APIRequestContext) {
  adminToken ||= await token(request, 'admin@example.com')
  const headers = { Authorization: `Bearer ${adminToken}` }
  return async (method: string, path: string, data?: unknown) => {
    const res = await request.fetch(`${API}${path}`, { method, headers, data })
    expect(res.ok(), `${method} ${path}: ${await res.text()}`).toBe(true)
    return res.json()
  }
}
const LINK = (label: string) => ({ label, url: 'https://example.com' })

/** Pessoa cadastrada pelo admin, com uma página no ar e três links. */
async function person(request: APIRequestContext, plan: Plan = 'premium', name = 'Clara Souza'): Promise<Person> {
  const call = await admin(request)
  const id = `${Date.now().toString(36)}${(count += 1)}`
  const email = `p-${id}@example.com`
  const { user, password } = await call('POST', '/system/accounts', { name, email, plan: plan === 'custom' ? 'free' : plan })
  if (plan === 'custom') {
    await call('PATCH', `/system/users/${user.id}/plan`, {
      plan: 'custom',
      custom_features: {
        max_pages: 2, max_blocks_per_page: 20, block_types: ['text'], templates: ['neon'],
        custom_background: false, custom_font: true, hide_branding: false, qr_code: false, multi_tab: true,
      },
    })
  }
  const slug = `p-${id}`
  const base = `/system/users/${user.id}/pages`
  const page = await call('POST', base, { slug, title: name })
  const editor = await call('GET', `${base}/${page.id}/editor`)
  const saved = await call('PUT', `${base}/${page.id}/document`, {
    base_revision: editor.revision,
    document: {
      title: name, template: 'minimal', kind: 'standard', bio: 'Oi', tabs: [],
      blocks: ['Um', 'Dois', 'Três'].map((l) => ({ type: 'link', config: LINK(l) })),
    },
  })
  await call('PATCH', `${base}/${page.id}/publish`, { base_revision: saved.revision, is_published: true })
  return { id: user.id, email, name, password, pageId: page.id, slug }
}
const live = async (request: APIRequestContext, p: Person) => (await request.get(`${API}/public/${p.slug}`)).json()

async function openEditor(page: Page, p: Person): Promise<void> {
  await login(page, 'admin@example.com')
  await expect(page).toHaveURL(/\/admin$/)
  await page.goto(`/admin/paginas/${p.id}/${p.pageId}`)
  await expect(page.getByTestId('assist-banner')).toContainText(p.name)
  await settle(page)
}
async function save(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Revisar e salvar' }).click()
  await page.getByTestId('assist-confirm').click()
  await expect(page.getByTestId('assist-bar')).toContainText('Nenhuma mudança')
}
async function noViolations(page: Page): Promise<void> {
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    // Lista de avisos da biblioteca (Nuxt UI), igual em todo o site.
    .exclude('[data-slot="viewport"]').exclude('[role="region"][aria-label^="Notifications"]').analyze()
  expect(violations.map((v) => `${v.id}: ${v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(' | ')}`)).toEqual([])
  const wide = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  expect(wide, 'a tela rola para o lado').toBeLessThanOrEqual(1)
}
async function blockAction(page: Page, label: string, action: 'Editar' | 'Duplicar' | 'Excluir'): Promise<void> {
  const row = page.locator('.drag-handle').locator('..').filter({ hasText: label }).first()
  const direct = row.getByRole('button', { name: `${action} bloco` })
  if (await direct.isVisible()) await direct.click()
  else {
    await row.getByRole('button', { name: 'Ações do bloco' }).click()
    await page.getByRole('menuitem', { name: action }).click()
  }
}
/** Assunto da tela da pessoa. */
async function tab(page: Page, name: string): Promise<void> {
  await page.getByRole('navigation', { name: /^O que ver de/ }).getByRole('link', { name: new RegExp(`^${name}`) }).click()
  await expect(page.getByRole('region', { name, exact: true })).toBeVisible()
  await page.waitForTimeout(250) // a cor do assunto aberto termina de trocar
}
async function fresh(browser: Browser): Promise<Page> {
  const context = await browser.newContext({
    extraHTTPHeaders: { 'X-Forwarded-For': `10.241.${process.pid % 250}.${(count += 1) % 250}` },
  })
  return context.newPage()
}

test('cadastra uma pessoa, sem enviar nada, e não duplica o e-mail', async ({ page, consoleErrors }) => {
  const email = `nova-${Date.now()}@example.com`
  await login(page, 'admin@example.com')
  await expect(page).toHaveURL(/\/admin$/)
  await page.goto('/admin/users')
  await settle(page)
  await page.getByRole('button', { name: 'Cadastrar pessoa' }).click()
  const modal = page.getByRole('dialog')
  await modal.getByRole('button', { name: 'Cadastrar', exact: true }).click()
  await expect(modal).toContainText('Informe o nome')
  await modal.getByLabel('Nome').fill('Beatriz Lima')
  await modal.getByLabel('E-mail da pessoa').fill(email)
  await modal.getByRole('button', { name: 'Gamer' }).click()
  await noViolations(page)
  await modal.getByRole('button', { name: 'Cadastrar', exact: true }).click()
  const password = modal.getByTestId('temp-password-value')
  await expect(password).toHaveText(/^\S{10,}$/)
  await expect(modal).toContainText('Nada foi enviado')
  const first = await password.textContent()
  await modal.getByRole('button', { name: 'Gerar outra' }).click()
  await expect(password).not.toHaveText(first!)
  await modal.getByRole('button', { name: 'Fechar' }).click()

  await page.getByPlaceholder('Buscar por nome ou e-mail…').fill(email)
  const row = page.getByRole('link', { name: /Beatriz Lima/ })
  await expect(row).toContainText('Cadastrada por você')
  await expect(row).toContainText('Acesso não enviado')

  await page.getByRole('button', { name: 'Cadastrar pessoa' }).click()
  await modal.getByLabel('Nome').fill('Outra')
  await modal.getByLabel('E-mail da pessoa').fill(email.toUpperCase())
  await modal.getByRole('button', { name: 'Cadastrar', exact: true }).click()
  await expect(modal).toContainText('Este e-mail já tem conta')
  await expect(modal).toContainText('Beatriz Lima')
  await modal.getByRole('link', { name: 'Abrir a tela da pessoa' }).click()
  await expect(page.getByRole('heading', { name: 'Beatriz Lima' })).toBeVisible()
  await tab(page, 'Conta')
  await expect(page.getByText('Ainda não aceitou os Termos')).toBeVisible()
  await tab(page, 'Acesso')
  await expect(page.getByTestId('access-status')).toHaveText('Acesso não enviado')
  // A senha e o e-mail dela não se resolvem pelas ações antigas.
  await expect(page.getByRole('heading', { name: 'Redefinir senha' })).toHaveCount(0)
  await expect(page.getByRole('button', { name: /Confirmar o e-mail/ })).toHaveCount(0)
  await settle(page)
  await noViolations(page)
  await tab(page, 'E-mails')
  await expect(page.getByTestId('report-state')).toHaveText('Ainda não recebe')
  await expect(page.getByRole('button', { name: /Enviar agora|Enviar convite/ })).toHaveCount(0)
  await noViolations(page)
  await tab(page, 'Páginas')

  // Primeira página, no plano dela, direto no editor.
  await page.getByRole('button', { name: 'Criar página' }).click()
  await modal.getByLabel('Endereço público').fill(`bia-${Date.now().toString(36)}`)
  await modal.getByRole('button', { name: 'Criar e editar' }).click()
  await expect(page.getByTestId('assist-banner')).toContainText(email)
  await expect(page.getByTestId('assist-status')).toHaveText('Rascunho')
  expect(consoleErrors).toEqual([])
})

test('nada muda antes de confirmar, e o resumo diz de quem é e o que muda', async ({ page, request, consoleErrors }) => {
  const p = await person(request)
  const before = await live(request, p)
  const writes: string[] = []
  page.on('request', (r) => {
    const path = new URL(r.url()).pathname
    if (r.url().startsWith(API) && r.method() !== 'GET' && !path.startsWith('/auth')) writes.push(`${r.method()} ${path.split('/').slice(-2).join('/')}`)
  })
  await openEditor(page, p)
  await noViolations(page)

  await page.getByPlaceholder('Seu nome ou marca').fill('Clara Doces')
  await page.getByPlaceholder('Uma descrição curta…').fill('Bolos por encomenda')
  await page.getByRole('switch', { name: 'Usar esta página como perfil gamer' }).click()
  await page.getByRole('button', { name: 'Adicionar', exact: true }).click()
  const modal = page.getByRole('dialog')
  await modal.getByLabel('Texto do botão').fill('Cardápio')
  await modal.getByLabel('URL', { exact: true }).fill('example.com/cardapio')
  await modal.getByRole('button', { name: 'Adicionar', exact: true }).click()
  await expect(modal).toHaveCount(0)
  await blockAction(page, 'Dois', 'Excluir')
  await blockAction(page, 'Três', 'Duplicar')
  await page.getByRole('switch', { name: 'Ativo' }).first().click()
  // Arrastar o primeiro para o fim.
  const handles = page.locator('.drag-handle')
  await expect(handles).toHaveCount(4)
  await handles.first().scrollIntoViewIfNeeded()
  const from = (await handles.first().boundingBox())!
  const to = (await handles.nth(2).boundingBox())!
  await page.mouse.move(from.x + 8, from.y + 8)
  await page.mouse.down()
  await page.mouse.move(to.x + 8, to.y + 6, { steps: 12 })
  await page.mouse.move(to.x + 8, to.y + 14, { steps: 4 })
  await page.mouse.up()
  await page.getByRole('tab', { name: 'Visual' }).click()
  await page.locator('[data-kit]').nth(1).click()
  await page.getByRole('button', { name: 'Ver tudo junto' }).click()
  await page.getByRole('radio', { name: /Classic/ }).click()
  await settle(page)
  await noViolations(page)

  await page.getByRole('button', { name: 'Revisar e salvar' }).click()
  const review = page.getByTestId('assist-review')
  await expect(review).toContainText(p.name)
  await expect(review).toContainText(p.email)
  await expect(review).toContainText(`/${p.slug}`)
  await expect(review).toContainText('No ar agora')
  await expect(review).toContainText('A página no ar muda na hora')
  for (const line of ['Clara Doces', 'Perfil gamer ligado', '"Cardápio" adicionado', '"Dois" excluído', 'escondido', 'Ordem dos blocos', 'Classic']) {
    await expect(review).toContainText(line)
  }
  await noViolations(page)
  await page.getByRole('button', { name: 'Voltar a editar' }).click()

  expect(new Set(writes)).toEqual(new Set(['POST blocks/check', `POST ${p.pageId}/review`]))
  expect(await live(request, p)).toEqual(before)
  expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('ll_look')))).toEqual([])

  await save(page)
  const after = await live(request, p)
  expect(after.title).toBe('Clara Doces')
  expect(after.template).toBe('classic')
  expect(after.blocks.map((b: { config: { label: string } }) => b.config.label)).not.toContain('Dois')
  expect(consoleErrors).toEqual([])

  // Histórico, com a volta ao que era.
  await page.getByRole('link', { name: 'Voltar', exact: true }).click()
  const history = page.getByTestId('page-edits')
  await expect(history.getByTestId('page-edit').first()).toContainText('Editou')
  await history.getByRole('button', { name: 'Restaurar' }).first().click()
  await expect(page.getByTestId('assist-review')).toContainText('"Dois" adicionado')
  await page.getByTestId('assist-confirm').click()
  await expect(history.getByTestId('page-edit').first()).toContainText('Restaurou')
  expect(await live(request, p)).toEqual(before)
})

test('sair ou fechar a aba com mudanças pede confirmação e não altera nada', async ({ page, request }) => {
  const p = await person(request)
  const before = await live(request, p)
  await openEditor(page, p)
  await page.getByPlaceholder('Seu nome ou marca').fill('Não salvar')
  await page.getByRole('link', { name: 'Voltar', exact: true }).click()
  const modal = page.getByRole('dialog', { name: 'Sair sem salvar?' })
  await modal.getByRole('button', { name: 'Continuar editando' }).click()
  await expect(page).toHaveURL(new RegExp(p.pageId))
  await expect(page.getByPlaceholder('Seu nome ou marca')).toHaveValue('Não salvar')

  const asked = page.waitForEvent('dialog')
  await page.evaluate(() => { setTimeout(() => location.reload(), 0) })
  const dialog = await asked
  expect(dialog.type()).toBe('beforeunload')
  await dialog.dismiss()
  await expect(page.getByPlaceholder('Seu nome ou marca')).toHaveValue('Não salvar')

  await page.getByRole('button', { name: 'Descartar' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Descartar' }).click()
  await expect(page.getByPlaceholder('Seu nome ou marca')).toHaveValue(p.name)

  await page.getByPlaceholder('Seu nome ou marca').fill('De novo')
  await page.getByRole('link', { name: 'Voltar', exact: true }).click()
  await modal.getByRole('button', { name: 'Sair sem salvar' }).click()
  await expect(page).toHaveURL(new RegExp(`/admin/users/${p.id}`))
  expect(await live(request, p)).toEqual(before)
})

test('falha no meio do salvar mantém a página e o rascunho', async ({ page, request }) => {
  const p = await person(request)
  const before = await live(request, p)
  await openEditor(page, p)
  await page.getByPlaceholder('Seu nome ou marca').fill('Vai falhar')
  await page.route('**/document', (r) => r.abort())
  await page.getByRole('button', { name: 'Revisar e salvar' }).click()
  await page.getByTestId('assist-confirm').click()
  await expect(page.getByTestId('assist-review').getByRole('alert').or(page.getByTestId('assist-review').getByText('Algo deu errado'))).toBeVisible()
  expect(await live(request, p)).toEqual(before)
  await page.unroute('**/document')
  await page.getByTestId('assist-confirm').click()
  await expect(page.getByTestId('assist-bar')).toContainText('Nenhuma mudança')
  expect((await live(request, p)).title).toBe('Vai falhar')
})

test('a pessoa salvou enquanto o admin editava: avisa e não sobrescreve', async ({ page, request }) => {
  const p = await person(request)
  await openEditor(page, p)
  await page.getByPlaceholder('Seu nome ou marca').fill('Do admin')
  await page.getByRole('button', { name: 'Revisar e salvar' }).click()
  await expect(page.getByTestId('assist-review')).toBeVisible()
  // Outra gravação chega entre a conferência e a confirmação.
  const call = await admin(request)
  const base = `/system/users/${p.id}/pages/${p.pageId}`
  const e = await call('GET', `${base}/editor`)
  await call('PUT', `${base}/document`, {
    base_revision: e.revision,
    document: { ...e.page, title: 'Da pessoa', tabs: [], blocks: e.blocks.map((b: Record<string, unknown>) => ({ ...b, tab: null })) },
  })
  await page.getByTestId('assist-confirm').click()
  await expect(page.getByTestId('assist-stale')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Revisar e salvar' })).toBeDisabled()
  expect((await live(request, p)).title).toBe('Da pessoa')
  await page.getByRole('button', { name: 'Abrir a versão atual' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Descartar' }).click()
  await expect(page.getByPlaceholder('Seu nome ou marca')).toHaveValue('Da pessoa')
  await expect(page.getByTestId('assist-stale')).toHaveCount(0)
})

test('duas pessoas em abas diferentes: cada uma salva na página certa', async ({ page, context, request }) => {
  const [a, b] = [await person(request, 'free', 'Ana Prado'), await person(request, 'premium', 'Bruno Reis')]
  await openEditor(page, a)
  const other = await context.newPage()
  await other.goto(`/admin/paginas/${b.id}/${b.pageId}`)
  await expect(other.getByTestId('assist-banner')).toContainText(b.email)
  await page.getByPlaceholder('Seu nome ou marca').fill('Ana nova')
  await other.getByPlaceholder('Seu nome ou marca').fill('Bruno novo')
  await page.getByRole('button', { name: 'Revisar e salvar' }).click()
  await expect(page.getByTestId('assist-review')).toContainText(a.email)
  await page.getByTestId('assist-confirm').click()
  await expect(page.getByTestId('assist-bar')).toContainText('Nenhuma mudança')
  expect((await live(request, a)).title).toBe('Ana nova')
  expect((await live(request, b)).title).toBe('Bruno Reis')
  await save(other)
  expect((await live(request, a)).title).toBe('Ana nova')
  expect((await live(request, b)).title).toBe('Bruno novo')
  // Página de uma pessoa no endereço da outra não abre.
  await other.goto(`/admin/paginas/${a.id}/${b.pageId}`)
  await expect(other.getByText('Não foi possível abrir a página')).toBeVisible()
})

// O que cada plano libera no editor. `false` = bloqueado, com aviso e sem oferta.
const PLANS: Record<Plan, Record<string, boolean>> = {
  free: { text: false, badges: false, neon: false, hud: false, sections: false, font: false },
  gamer: { text: false, badges: true, neon: false, hud: true, sections: false, font: false },
  premium: { text: true, badges: true, neon: true, hud: true, sections: true, font: true },
  custom: { text: true, badges: false, neon: true, hud: false, sections: true, font: true },
}
for (const [plan, can] of Object.entries(PLANS) as [Plan, Record<string, boolean>][]) {
  test(`o editor segue o plano da pessoa: ${plan}`, async ({ page, request }) => {
    const p = await person(request, plan)
    const offers: string[] = []
    page.on('request', (r) => { if (/offer|billing|checkout/.test(r.url())) offers.push(r.url()) })
    await openEditor(page, p)
    const denied = page.getByText('Fora do plano da pessoa', { exact: true }).first()

    await page.getByRole('button', { name: 'Adicionar', exact: true }).click()
    const modal = page.getByRole('dialog')
    for (const [type, label] of [['text', 'Texto'], ['badges', 'Conquistas']] as const) {
      const option = modal.getByRole('radio', { name: new RegExp(`^${label}`) })
      await option.click()
      await expect(option).toHaveAttribute('aria-checked', String(can[type]))
      if (!can[type]) await expect(denied).toBeVisible()
    }
    await modal.getByRole('button', { name: 'Cancelar' }).click()

    if (can.sections) {
      await page.getByRole('button', { name: 'Criar seções' }).click()
      await modal.getByLabel('Nome da seção').fill('Loja')
      await modal.getByRole('button', { name: 'Criar', exact: true }).click()
      await expect(page.getByRole('button', { name: 'Início', exact: true })).toBeVisible()
      await expect(page.locator('.drag-handle')).toHaveCount(3)
    } else {
      await page.getByRole('button', { name: /Divida sua página/ }).click()
      await expect(denied).toBeVisible()
      await expect(modal).toHaveCount(0)
    }

    await page.getByRole('tab', { name: 'Visual' }).click()
    await page.getByRole('button', { name: 'Ver tudo junto' }).click()
    for (const id of ['neon', 'hud'] as const) {
      const option = page.getByRole('radio', { name: new RegExp(`^${id}`, 'i') }).first()
      // Bloqueado: o clique tem que ser forçado e não escolhe nada.
      await option.click({ force: !can[id] })
      await expect(option).toHaveAttribute('aria-checked', String(can[id]))
    }
    // Vários toques no que está fora do plano mostram um aviso só, sem empilhar.
    expect(await page.getByText('Fora do plano da pessoa', { exact: true }).count()).toBeLessThanOrEqual(1)
    await page.getByRole('button', { name: /Ajustes finos/ }).click()
    await page.getByRole('button', { name: /^Poppins/ }).click({ force: !can.font })
    await expect(page.getByText('Clique novamente para remover')).toHaveCount(can.font ? 1 : 0)

    // Nenhuma oferta, cupom ou cronômetro.
    await expect(modal).toHaveCount(0)
    expect(offers).toEqual([])
    // O que a tela deixou escolher, o servidor aceita.
    if (can.neon || can.hud) {
      await save(page)
      expect((await live(request, p)).template).toBe(can.hud ? 'hud' : 'neon')
    } else {
      await expect(page.getByRole('button', { name: 'Revisar e salvar' })).toBeDisabled()
    }
  })
}

test('foto nova usa um arquivo novo, e a página no ar só muda ao salvar', async ({ page, request }) => {
  const p = await person(request)
  const posts: string[] = []
  await page.route(/\/(avatar|upload\/image)$/, (r) => {
    posts.push(new URL(r.request().url()).pathname)
    return r.fulfill({ json: { url: 'http://127.0.0.1:3100/brand/linkland-og-image_1200x630.png' }, headers: { 'Access-Control-Allow-Origin': '*' } })
  })
  await openEditor(page, p)
  await page.locator('input[type=file]').first().setInputFiles({
    name: 'foto.png', mimeType: 'image/png',
    buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64'),
  })
  await expect(page.getByText('Imagem enviada', { exact: true }).first()).toBeVisible()
  expect(posts).toEqual(['/upload/image'])
  expect((await live(request, p)).avatar_url).toBeNull()
  await save(page)
  expect((await live(request, p)).avatar_url).toContain('/brand/')
})

test('publicar é à parte, e a prévia privada só abre com o link', async ({ page, request, browser }) => {
  const p = await person(request)
  await openEditor(page, p)
  await page.getByRole('button', { name: 'Despublicar' }).click()
  await page.getByTestId('assist-publish').click()
  await expect(page.getByTestId('assist-status')).toHaveText('Rascunho')
  expect((await request.get(`${API}/public/${p.slug}`)).status()).toBe(404)

  await page.getByRole('button', { name: 'Link de prévia' }).click()
  await page.getByRole('button', { name: 'Criar link de prévia' }).click()
  const url = await page.getByRole('textbox', { name: 'Link de prévia' }).inputValue()
  expect(new URL(url).pathname).toBe('/preview/link')
  const visitor = await fresh(browser)
  const hits: string[] = []
  visitor.on('request', (r) => { if (/\/(hit|click)/.test(r.url())) hits.push(r.url()) })
  await visitor.goto(url)
  await expect(visitor.getByRole('heading', { name: p.name })).toBeVisible()
  await expect(visitor.getByText('Prévia privada')).toBeVisible()
  await expect(visitor.locator('meta[name=robots]').first()).toHaveAttribute('content', /noindex/)
  expect(hits).toEqual([])
  await page.getByRole('button', { name: 'Cancelar link' }).click()
  await expect(page.getByRole('button', { name: 'Criar link de prévia' })).toBeVisible()
  await visitor.reload()
  await expect(visitor.getByText('Esta prévia não está mais disponível')).toBeVisible()
  await visitor.context().close()
  await page.keyboard.press('Escape')

  await page.getByRole('button', { name: 'Publicar', exact: true }).click()
  await expect(page.getByTestId('assist-publish')).toBeDisabled()
  await page.getByRole('checkbox', { name: /autorizou publicar/ }).click()
  await page.getByTestId('assist-publish').click()
  await expect(page.getByTestId('assist-status')).toHaveText('No ar')
  expect((await request.get(`${API}/public/${p.slug}`)).status()).toBe(200)
})

async function createPassword(page: Page, password: string): Promise<void> {
  await page.getByLabel('Nova senha').fill(password)
  await page.getByLabel('Repita a senha').fill(password)
  await page.getByRole('checkbox', { name: /Li e aceito/ }).click()
  await page.getByRole('button', { name: 'Criar senha e assumir a conta' }).click()
}

test('senha provisória: só depois de liberada, e com troca obrigatória', async ({ page, request, browser }) => {
  const p = await person(request)
  const visitor = await fresh(browser)
  await login(visitor, p.email, p.password)
  await expect(visitor.getByText('Não foi possível entrar', { exact: true }).first()).toBeVisible()

  await login(page, 'admin@example.com')
  await expect(page).toHaveURL(/\/admin$/)
  await page.goto(`/admin/users/${p.id}?aba=acesso`)
  await page.getByRole('button', { name: 'Liberar a senha provisória' }).click()
  await expect(page.getByTestId('access-status')).toHaveText('Acesso enviado')

  await login(visitor, p.email, p.password)
  await expect(visitor).toHaveURL(/\/primeiro-acesso$/)
  await expect(visitor.getByTestId('first-access-person')).toContainText(p.email)
  // Sem criar a senha, não há sessão: o painel continua fechado.
  expect((await visitor.context().cookies()).find((c) => c.name === 'll_token')?.value ?? '').toBe('')
  await noViolations(visitor)
  await visitor.getByLabel('Nova senha').fill('Senha456')
  await visitor.getByLabel('Repita a senha').fill('Senha456')
  await visitor.getByRole('button', { name: 'Criar senha e assumir a conta' }).click()
  await expect(visitor.getByText('leia e aceite os Termos')).toBeVisible()
  await visitor.getByRole('checkbox', { name: /Li e aceito/ }).click()
  await visitor.getByRole('button', { name: 'Criar senha e assumir a conta' }).click()
  await expect(visitor.getByTestId('first-access-confirm')).toContainText(p.email)

  // A provisória morreu, e a nova espera a confirmação do e-mail.
  await login(visitor, p.email, p.password)
  await expect(visitor.getByText('Não foi possível entrar', { exact: true }).first()).toBeVisible()
  await login(visitor, p.email, 'Senha456')
  await expect(visitor.getByText('Seu e-mail ainda não foi confirmado.')).toBeVisible()
  await visitor.context().close()
  await page.reload()
  await expect(page.getByTestId('access-status')).toHaveText('Já entrou')
  await tab(page, 'Conta')
  await expect(page.getByText(/Aceitou os Termos de/)).toBeVisible()
})

test('link de acesso funciona uma vez e pode ser cancelado', async ({ page, request, browser }) => {
  const p = await person(request)
  await login(page, 'admin@example.com')
  await expect(page).toHaveURL(/\/admin$/)
  await page.goto(`/admin/users/${p.id}?aba=acesso`)
  const newLink = async () => {
    await page.getByRole('button', { name: /Gerar (outro )?link/ }).click()
    await expect(page.getByTestId('access-link')).toBeVisible()
    return page.getByRole('textbox', { name: 'Link de acesso' }).inputValue()
  }
  const cancelled = await newLink()
  await page.getByRole('button', { name: 'Cancelar o acesso' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Cancelar o acesso' }).click()
  await expect(page.getByTestId('access-status')).toHaveText('Acesso não enviado')
  const visitor = await fresh(browser)
  await visitor.goto(cancelled)
  await expect(visitor.getByRole('heading', { name: 'Este acesso não vale mais' })).toBeVisible()

  const url = await newLink()
  await visitor.goto('/login')
  await visitor.goto(url)
  await expect(visitor.getByTestId('first-access-person')).toContainText(p.name)
  await expect(visitor).toHaveURL(/\/primeiro-acesso$/)
  await createPassword(visitor, 'Senha789')
  await expect(visitor.getByTestId('first-access-confirm')).toBeVisible()
  await visitor.goto('/login')
  await visitor.goto(url)
  await expect(visitor.getByRole('heading', { name: 'Este acesso não vale mais' })).toBeVisible()
  await visitor.context().close()
})

test('enviar por e-mail mostra o endereço inteiro antes', async ({ page, request }) => {
  const p = await person(request)
  await login(page, 'admin@example.com')
  await expect(page).toHaveURL(/\/admin$/)
  await page.goto(`/admin/users/${p.id}?aba=acesso`)
  await page.getByRole('button', { name: 'Enviar por e-mail' }).click()
  await expect(page.getByTestId('access-email')).toHaveText(p.email)
  // Sem provedor de e-mail aqui: diz que não foi, e o estado não muda.
  await page.getByRole('button', { name: 'Está certo, enviar' }).click()
  await expect(page.getByText('Não deu certo', { exact: true }).first()).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByTestId('access-status')).toHaveText('Acesso não enviado')
})

test('quem não é admin não abre o editor de outra pessoa', async ({ page, request }) => {
  const p = await person(request)
  await login(page, 'premium@example.com')
  await expect(page).toHaveURL(/\/dashboard$/)
  await page.goto(`/admin/paginas/${p.id}/${p.pageId}`)
  await expect(page).toHaveURL(/\/dashboard$/)
})
