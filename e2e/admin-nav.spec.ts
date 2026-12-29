import AxeBuilder from '@axe-core/playwright'
import type { APIRequestContext, Page } from '@playwright/test'
import { API, PASSWORD, adminSection, expect, login, settle, test } from './fixtures'

/** Menu do painel e o que ele promete: tudo à vista, nada cortado, e as listas não se perdem. */
const SECTIONS: [string, string][] = [
  ['Início', '/admin'],
  ['Usuários', '/admin/users'],
  ['Visitas', '/admin/visitas'],
  ['Ofertas', '/admin/ofertas'],
  ['Convites a parceiros', '/admin/convites'],
  ['Indicações de clientes', '/admin/indicacoes'],
  ['Suporte', '/admin/support'],
  ['Denúncias', '/admin/denuncias'],
  ['E-mails enviados', '/admin/emails'],
]
const NAMES = SECTIONS.map(([name]) => name)
const menu = (page: Page) => page.getByRole('navigation', { name: 'Seções do painel' })
const openMenu = (page: Page) => page.getByRole('button', { name: /^Abrir o menu/ })

async function enter(page: Page): Promise<void> {
  await login(page, 'admin@example.com')
  await expect(page).toHaveURL(/\/admin$/)
  await settle(page)
}
let count = 0
async function headers(request: APIRequestContext, email: string) {
  const res = await request.post(`${API}/auth/token`, {
    form: { username: email, password: PASSWORD },
    headers: { 'X-Forwarded-For': `10.238.${process.pid % 250}.${(count += 1) % 250}` },
  })
  return { Authorization: `Bearer ${(await res.json()).access_token}` }
}

test('menu do painel sem rolagem e sem seção cortada, no claro e no escuro', async ({ page }) => {
  test.setTimeout(120_000)
  // Muita coisa esperando: os números não podem empurrar o menu.
  await page.route('**/system/pending', (r) => r.fulfill({
    json: { reports: 128, support: 1240, setup: 3, access: 7 },
    headers: { 'Access-Control-Allow-Origin': new URL(page.url()).origin, 'Access-Control-Allow-Credentials': 'true' },
  }))
  await enter(page)
  for (const [active, path] of [SECTIONS[0]!, SECTIONS[7]!]) {
    for (const width of [375, 768, 1024, 1233, 1280, 1440, 1920]) {
      await page.setViewportSize({ width, height: 800 })
      await page.goto(path)
      await settle(page)
      const wide = width >= 1024
      if (!wide) {
        await openMenu(page).click()
        await expect(menu(page)).toBeVisible()
        await page.waitForTimeout(350) // a gaveta termina de entrar
      }
      for (const scheme of ['light', 'dark'] as const) {
        await page.emulateMedia({ colorScheme: scheme })
        const m = await menu(page).evaluate((nav) => {
          // Nome comprido: não pode empurrar o menu.
          const account = document.querySelector('[data-testid="admin-account"] p')
          if (account) account.textContent = 'Maria Aparecida dos Santos Albuquerque de Oliveira'
          const cut = (el: Element) => el.scrollWidth - el.clientWidth
          const box = nav.getBoundingClientRect()
          const links = [...nav.querySelectorAll('a')].map((a) => ({ a, r: a.getBoundingClientRect(), text: a.querySelector('span.truncate')! }))
          const inside = links.filter(({ r }) => r.left >= box.left - 0.5 && r.right <= box.right + 0.5 && r.top >= box.top - 0.5 && r.bottom <= box.bottom + 0.5)
          return {
            overflow: cut(nav),
            tall: nav.scrollHeight - nav.clientHeight,
            bar: (nav as HTMLElement).offsetWidth - nav.clientWidth,
            page: cut(document.documentElement),
            cutText: links.filter(({ text }) => cut(text) > 0).map(({ text }) => text.textContent),
            inside: inside.map(({ text }) => text.textContent!.trim()),
            active: inside.filter(({ a }) => a.getAttribute('aria-current') === 'page').map(({ text }) => text.textContent!.trim()),
            header: document.querySelector('header')?.offsetHeight ?? 0,
            main: document.querySelector('main')!.getBoundingClientRect().left,
            menuEnd: box.right,
          }
        })
        const where = `${path} ${scheme} ${width}px`
        expect(m.overflow, `${where}: o menu rola para o lado`).toBeLessThanOrEqual(0)
        expect(m.tall, `${where}: o menu rola para baixo`).toBeLessThanOrEqual(0)
        expect(m.bar, `${where}: barra de rolagem`).toBe(0)
        expect(m.page, `${where}: a página rola para o lado`).toBeLessThanOrEqual(0)
        expect(m.cutText, `${where}: nome cortado`).toEqual([])
        expect(m.inside, where).toEqual(NAMES)
        expect(m.active, `${where}: seção aberta`).toEqual([active])
        if (wide) expect(m.main, `${where}: o menu cobre a tela`).toBeGreaterThanOrEqual(m.menuEnd)
        else expect(m.header, `${where}: altura do topo`).toBe(53)
      }
    }
  }
})

test('janela baixa: o menu rola por dentro e a última seção continua acessível', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 420 })
  await enter(page)
  await adminSection(page, 'E-mails enviados')
  await expect(page).toHaveURL(/\/admin\/emails$/)
  await expect(page.getByRole('button', { name: 'Sair' })).toBeInViewport({ ratio: 1 })
})

test('o menu leva a todas as seções e diz qual está aberta', async ({ page, consoleErrors }) => {
  test.setTimeout(90_000)
  await enter(page)
  const drawer = await openMenu(page).isVisible()
  for (const [name, path] of [...SECTIONS.slice(1), SECTIONS[0]!]) {
    await adminSection(page, name)
    await expect(page).toHaveURL(new RegExp(`${path}$`))
    await expect(page.getByRole('heading', { level: 1 })).toContainText(name)
    if (drawer) {
      await expect(page.getByRole('dialog')).toHaveCount(0)
      await openMenu(page).click()
    }
    await expect(menu(page).locator('[aria-current="page"]')).toHaveText(new RegExp(`^\\s*${name}`))
    if (drawer) {
      await page.keyboard.press('Escape')
      await expect(page.getByRole('dialog')).toHaveCount(0)
    }
  }
  expect(consoleErrors).toEqual([])
})

test('celular: a gaveta abre, fecha, prende o foco e passa na acessibilidade', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 })
  await enter(page)
  const dialog = page.getByRole('dialog', { name: 'Menu do painel' })
  await expect(openMenu(page)).toHaveAttribute('aria-expanded', 'false')
  await openMenu(page).focus()
  await page.keyboard.press('Enter')
  await expect(dialog).toBeVisible()
  // O foco fica dentro da gaveta, e o teclado chega à última seção.
  const last = menu(page).getByRole('link', { name: 'E-mails enviados' })
  for (let i = 0; i < 14 && !(await last.evaluate((el) => el === document.activeElement)); i += 1) {
    await page.keyboard.press('Tab')
    expect(await dialog.evaluate((el) => el.contains(document.activeElement))).toBe(true)
  }
  await expect(last).toBeFocused()
  for (const scheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme: scheme })
    await page.waitForTimeout(300)
    const { violations } = await new AxeBuilder({ page }).include('[role="dialog"]').withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
    expect(violations.map((v) => `${v.id}: ${v.nodes[0]?.target.join(' ')}`), scheme).toEqual([])
  }
  await page.keyboard.press('Escape')
  await expect(dialog).toHaveCount(0)
  await expect(openMenu(page)).toBeFocused()

  await openMenu(page).click()
  await dialog.getByRole('button', { name: 'Fechar o menu' }).click()
  await expect(dialog).toHaveCount(0)
  // Virar para uma tela larga fecha a gaveta e mostra a lateral.
  await openMenu(page).click()
  await page.setViewportSize({ width: 1280, height: 800 })
  await expect(dialog).toHaveCount(0)
  await expect(menu(page)).toBeVisible()
})

test('computador: teclado pula para o conteúdo e percorre o menu', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await enter(page)
  const last = menu(page).getByRole('link', { name: 'E-mails enviados' })
  await page.getByRole('link', { name: 'Painel admin' }).focus()
  for (let i = 0; i < SECTIONS.length; i += 1) await page.keyboard.press('Tab')
  await expect(last).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/\/admin\/emails$/)

  await page.goto('/admin')
  await settle(page)
  await page.keyboard.press('Tab')
  await expect(page.getByRole('link', { name: 'Pular para o conteúdo' })).toBeFocused()
  await page.keyboard.press('Enter')
  await page.keyboard.press('Tab')
  expect(await page.evaluate(() => document.querySelector('main')!.contains(document.activeElement))).toBe(true)
})

test('o que espera resposta aparece no menu e no Início, e some depois de responder', async ({ page, request }, info) => {
  test.setTimeout(90_000)
  const user = await headers(request, 'gamer@example.com')
  const message = `Quero que vocês montem a minha página.\n\nNome do negócio: Doces ${info.project.name}`
  const created = await request.post(`${API}/support`, { headers: user, data: { type: 'question', email: 'gamer@example.com', message } })
  expect(created.ok(), await created.text()).toBe(true)
  const { id } = await created.json()

  await enter(page)
  const card = page.getByTestId('waiting-setup')
  await expect(card).toContainText(/pedidos? para montar a página/)
  await card.click()
  await expect(page).toHaveURL(/\/admin\/support\?status=open&type=setup$/)
  const row = page.locator(`a[href="/admin/support/${id}"]`)
  await expect(row).toContainText('Montar a página')
  await expect(page.getByTestId('support-row').filter({ hasNotText: 'Montar a página' })).toHaveCount(0)
  await row.click()
  await expect(page.getByText(`Doces ${info.project.name}`)).toBeVisible()

  // Sem provedor de e-mail aqui: a resposta é simulada, e a contagem nova vem do servidor.
  const before = await (await request.get(`${API}/system/pending`, { headers: await headers(request, 'admin@example.com') })).json()
  const cors = { 'Access-Control-Allow-Origin': new URL(page.url()).origin, 'Access-Control-Allow-Credentials': 'true' }
  await page.route(`**/system/support/${id}/reply`, async (r) => {
    const detail = await (await request.get(`${API}/system/support/${id}`, { headers: await headers(request, 'admin@example.com') })).json()
    await r.fulfill({ json: { ...detail, status: 'answered', reply_message: 'Já vamos montar.' }, headers: cors })
  })
  await page.route('**/system/pending', (r) => r.fulfill({ json: { ...before, support: 0, setup: 0, reports: 0, access: 0 }, headers: cors }))
  await page.getByRole('button', { name: 'Responder', exact: true }).click()
  await page.getByPlaceholder('Escreva sua resposta…').fill('Já vamos montar.')
  await page.getByRole('button', { name: 'Enviar resposta' }).click()
  await expect(page.getByText('Já vamos montar.').first()).toBeVisible()
  await expect(page.getByTestId('waiting-support')).toHaveCount(0)
  // A volta mantém o filtro de onde a mensagem foi aberta.
  await page.getByRole('main').getByRole('link', { name: 'Suporte', exact: true }).click()
  await expect(page).toHaveURL(/\/admin\/support\?status=open&type=setup$/)
  await adminSection(page, 'Início')
  await expect(page.getByTestId('nothing-waiting')).toBeVisible()
})

test('sem os números, o Início diz que não conferiu, e não que está tudo em dia', async ({ page }) => {
  await page.route('**/system/pending', (r) => r.abort())
  await enter(page)
  await expect(page.getByText('Não deu para conferir o que está esperando')).toBeVisible()
  await expect(page.getByTestId('nothing-waiting')).toHaveCount(0)
  await expect(page.getByTestId('admin-stat-Usuários')).toBeVisible()
  await page.unroute('**/system/pending')
  await page.getByRole('button', { name: 'Tentar novamente' }).click()
  await expect(page.getByText('Não deu para conferir o que está esperando')).toHaveCount(0)
})

test('voltar de uma pessoa mantém a busca, os filtros e a página da lista', async ({ page, consoleErrors }) => {
  await enter(page)
  await page.getByRole('searchbox', { name: 'Buscar alguém' }).fill('example')
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/\/admin\/users\?q=example$/)
  await settle(page)
  const search = page.getByRole('searchbox', { name: 'Buscar pessoa' })
  await expect(search).toHaveValue('example')
  await page.getByRole('button', { name: 'Gamer', exact: true }).click()
  await expect(page).toHaveURL(/q=example&plan=gamer$/)
  await expect(page.getByRole('link', { name: /free@example\.com/ })).toHaveCount(0)
  const kept = async () => {
    await expect(page).toHaveURL(/\/admin\/users\?q=example&plan=gamer$/)
    await expect(search).toHaveValue('example')
    await expect(page.getByRole('button', { name: 'Gamer', exact: true })).toHaveAttribute('aria-pressed', 'true')
    await expect(page.getByRole('link', { name: /gamer@example\.com/ })).toBeVisible()
  }
  const person = page.getByRole('link', { name: /gamer@example\.com/ })
  await person.click()
  await page.getByRole('navigation', { name: 'Você está em' }).getByRole('link', { name: 'Usuários' }).click()
  await kept()
  // Pelo botão do navegador, mesmo depois de trocar de assunto na pessoa, e ao atualizar.
  await person.click()
  await page.getByRole('link', { name: 'Plano', exact: true }).click()
  await expect(page).toHaveURL(/\?aba=plano$/)
  await page.goBack()
  await kept()
  await page.reload()
  await kept()
  // Pelo menu, a lista começa limpa.
  await adminSection(page, 'Usuários')
  await expect(page).toHaveURL(/\/admin\/users$/)
  await expect(search).toHaveValue('')

  // Página da lista, valor inválido e página que não existe mais.
  await page.goto('/admin/visitas?page=2&marco=inventado')
  await expect(page.getByText(/Página 2 de \d+/)).toBeVisible()
  await page.getByRole('button', { name: 'Próxima' }).click()
  await expect(page).toHaveURL(/page=3$/)
  await page.goto('/admin/users?plan=gamer&page=99')
  await expect(page.getByRole('link', { name: /gamer@example\.com/ })).toBeVisible()
  await expect(page).toHaveURL(/\/admin\/users\?plan=gamer$/)

  await search.fill('ninguem-com-este-nome')
  await expect(page.getByText('Ninguém encontrado.')).toBeVisible()
  await page.getByRole('button', { name: 'Limpar busca e filtros' }).click()
  await expect(page).toHaveURL(/\/admin\/users$/)
  await expect(person).toBeVisible()
  expect(consoleErrors).toEqual([])
})

test('trocar de assunto na pessoa não perde o que foi digitado, e o plano é salvo', async ({ page, request }) => {
  const admin = await headers(request, 'admin@example.com')
  const email = `aba-${Date.now()}-${process.pid}@example.com`
  const { user } = await (await request.post(`${API}/system/accounts`, { headers: admin, data: { name: 'Lia Prado', email, plan: 'free' } })).json()
  await enter(page)
  await page.goto(`/admin/users/${user.id}?aba=plano`)
  await settle(page)
  await page.getByLabel('Cupom', { exact: true }).fill('lia10')
  await page.getByRole('region', { name: 'Plano', exact: true }).getByRole('button', { name: 'Personalizado' }).click()
  await page.getByRole('switch', { name: 'QR Code' }).click()
  await page.getByRole('link', { name: 'Conta', exact: true }).click()
  // Suspender e excluir só existem aqui, e só com confirmação.
  await expect(page.getByRole('button', { name: 'Suspender', exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Excluir', exact: true }).click()
  await expect(page.getByRole('dialog')).toContainText(email)
  await page.getByRole('dialog').getByRole('button', { name: 'Cancelar' }).click()
  await page.getByRole('link', { name: 'Plano', exact: true }).click()
  await expect(page.getByRole('button', { name: /Suspender|Excluir/ })).toHaveCount(0)
  await expect(page.getByLabel('Cupom', { exact: true })).toHaveValue('lia10')
  await page.getByRole('button', { name: 'Salvar', exact: true }).click()
  await expect(page.getByText('Cupom atualizado', { exact: true }).first()).toBeVisible()
  // Salvar o cupom não desfaz a escolha do plano ao lado.
  await expect(page.getByRole('switch', { name: 'QR Code' })).toBeChecked()
  await page.getByRole('button', { name: 'Salvar plano' }).click()
  await expect(page.getByText('Plano atualizado', { exact: true }).first()).toBeVisible()
  const saved = await (await request.get(`${API}/system/users/${user.id}`, { headers: admin })).json()
  expect(saved).toMatchObject({ plan: 'custom', referral_code: 'LIA10' })
  expect(saved.custom_features.qr_code).toBe(true)

  await page.getByRole('link', { name: 'Conta', exact: true }).click()
  await page.getByRole('button', { name: 'Excluir', exact: true }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Sim, excluir' }).click()
  await expect(page).toHaveURL(/\/admin\/users$/)
  expect((await request.get(`${API}/system/users/${user.id}`, { headers: admin })).status()).toBe(404)
})

test('a faixa de aviso fica à vista ao rolar a página de outra pessoa', async ({ page, request }) => {
  test.setTimeout(90_000)
  const admin = await headers(request, 'admin@example.com')
  const id = `${Date.now().toString(36)}${process.pid}`
  const { user } = await (await request.post(`${API}/system/accounts`, { headers: admin, data: { name: 'Lia Prado', email: `faixa-${id}@example.com`, plan: 'premium' } })).json()
  const made = await (await request.post(`${API}/system/users/${user.id}/pages`, { headers: admin, data: { slug: `faixa-${id}`, title: 'Lia' } })).json()
  await enter(page)
  await page.goto(`/admin/paginas/${user.id}/${made.id}`)
  const banner = page.getByTestId('assist-banner')
  await expect(banner).toBeVisible()
  await settle(page)
  for (const width of [375, 768, 1024, 1233, 1920]) {
    await page.setViewportSize({ width, height: 800 })
    for (const y of [0, 600]) {
      await page.evaluate((top) => window.scrollTo(0, top), y)
      await page.waitForTimeout(150)
      const m = await banner.evaluate((el) => {
        const r = el.getBoundingClientRect()
        // Pontos da faixa que estão mesmo por cima, sem nada na frente.
        const at = [[r.left + 6, r.top + 5], [r.left + r.width / 2, r.top + 5], [r.right - 6, r.bottom - 5]] as const
        const bar = document.querySelector('[data-testid="assist-bar"]')!.getBoundingClientRect()
        const main = document.querySelector('main')!.getBoundingClientRect()
        return {
          uncovered: at.every(([x, top]) => el.contains(document.elementFromPoint(x, top))),
          wide: document.documentElement.scrollWidth - document.documentElement.clientWidth,
          barInside: bar.left >= main.left && bar.right <= main.right + 1,
        }
      })
      expect(m, `${width}px, rolagem ${y}`).toEqual({ uncovered: true, wide: 0, barInside: true })
    }
  }
})

test('usuário comum não abre nenhuma tela do painel nem recebe os números', async ({ page, request }) => {
  await login(page, 'premium@example.com')
  await expect(page).toHaveURL(/\/dashboard$/)
  for (const [, path] of SECTIONS) {
    await page.goto(path)
    await expect(page).toHaveURL(/\/dashboard$/)
  }
  const common = await headers(request, 'premium@example.com')
  for (const path of ['pending', 'users?access=not_sent', 'support?setup=true', 'reports?q=a']) {
    expect((await request.get(`${API}/system/${path}`, { headers: common })).status(), path).toBe(403)
  }
})

test('cupom de divulgação: escolher na lista dos ativos, link pronto e resultado', async ({ page, request, consoleErrors }) => {
  const admin = await headers(request, 'admin@example.com')
  const stamp = `${Date.now()}${process.pid}`
  const code = `LIVROS${stamp}`
  const { user } = await (await request.post(`${API}/system/accounts`, { headers: admin, data: { name: 'Lia Livros', email: `lia-${stamp}@example.com`, plan: 'free' } })).json()
  await page.route('**/system/invites/coupons*', (route) =>
    route.fulfill({ json: [{ code: 'CONVITE', discount: '90% de desconto no 1º mês' }, { code, discount: '90% de desconto no 1º mês' }] }))
  await enter(page)
  await page.goto(`/admin/users/${user.id}?aba=plano`)
  await settle(page)
  const card = page.getByTestId('share-coupon')
  const save = card.getByRole('button', { name: 'Salvar cupom' })
  await expect(save).toBeDisabled()
  await page.getByTestId('share-coupon-select').click()
  await page.getByRole('option', { name: new RegExp(code) }).click()
  await save.click()
  await expect(page.getByText('Cupom de divulgação salvo', { exact: true }).first()).toBeVisible()
  await expect(page.getByTestId('share-coupon-link')).toHaveText(new RegExp(`/\\?referral_code=${code}$`))
  await expect(page.getByTestId('share-coupon-results')).toHaveText('0 cadastros com este cupom, 0 assinam hoje')
  const { violations } = await new AxeBuilder({ page }).include('[data-testid="share-coupon"]').analyze()
  expect(violations.map((v) => v.id)).toEqual([])

  // Continua lá ao voltar, e tirar some com o link.
  await page.reload()
  await settle(page)
  await expect(page.getByTestId('share-coupon-link')).toContainText(code)
  await page.getByTestId('share-coupon-select').click()
  await page.getByRole('option', { name: 'Sem cupom' }).click()
  await save.click()
  await expect(page.getByTestId('share-coupon-link')).toHaveCount(0)
  expect(consoleErrors).toEqual([])
})
