import type { APIRequestContext, Page } from '@playwright/test'
import { BACKGROUND_PRESETS } from '../utils/backgrounds'
import { applyKit, KITS } from '../utils/kits'
import { API, PASSWORD, TEMPLATES, disableTracking, expect, login, settle, skipOnboarding, test } from './fixtures'

/** Fundos prontos, combinações de cores e formato da foto. */

async function auth(request: APIRequestContext, email: string, ip: string) {
  const res = await request.post(`${API}/auth/token`, {
    form: { username: email, password: PASSWORD },
    headers: { 'X-Forwarded-For': ip },
  })
  expect(res.status()).toBe(200)
  return { Authorization: `Bearer ${(await res.json()).access_token}` }
}

async function pageId(request: APIRequestContext, headers: Record<string, string>, slug: string): Promise<string> {
  const pages = await (await request.get(`${API}/page?limit=100`, { headers })).json()
  return pages.find((p: { slug: string }) => p.slug === slug).id
}

function luminance(rgb: number[]): number {
  const [r, g, b] = rgb.map((v) => (v / 255 <= 0.03928 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!
}
function ratio(a: number[], b: number[]): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi! + 0.05) / (lo! + 0.05)
}
const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))

// ---- Catálogo ----

test('fundos: o catálogo do site é o mesmo do backend', async ({ request }) => {
  const api = await (await request.get(`${API}/template/backgrounds`)).json()
  const pick = (b: { id: string; name: string; plan: string; animated: boolean }) => [b.id, b.name, b.plan, b.animated]
  expect(BACKGROUND_PRESETS.map(pick)).toEqual(api.map(pick))
})

// ---- Rodapé ----

test('rodapé: no fim da tela em página curta, depois do conteúdo em página longa', async ({ page }) => {
  await disableTracking(page)
  const measure = () => page.evaluate(() => {
    const legal = document.querySelector('.lp-legal')!.getBoundingClientRect()
    const previous = document.querySelector('.lp-legal')!.previousElementSibling!.getBoundingClientRect()
    // No computador o fim da página é o fim do cartão.
    const card = document.querySelector('.lp-stage')!.getBoundingClientRect()
    const margin = card.height ? document.documentElement.scrollHeight - (card.bottom + scrollY) : 0
    return { legalBottom: legal.bottom + scrollY + margin, gap: legal.top - previous.bottom, height: document.documentElement.scrollHeight, view: innerHeight }
  })
  const width = page.viewportSize()!.width
  for (const template of TEMPLATES) {
    // Tela alta: qualquer página de teste fica curta.
    await page.setViewportSize({ width, height: 2600 })
    await page.goto(`/foto-square-${template}`)
    await settle(page)
    const short = await measure()
    expect(short.height, `${template}: sem rolagem`).toBe(short.view)
    expect(short.view - short.legalBottom, `${template}: perto do fim`).toBeLessThanOrEqual(48)
    expect(short.view - short.legalBottom, `${template}: sem colar`).toBeGreaterThanOrEqual(16)

    await page.setViewportSize({ width, height: 320 })
    const long = await measure()
    expect(long.height, `${template}: com rolagem`).toBeGreaterThan(long.view)
    expect(long.gap, `${template}: não cobre o conteúdo`).toBeGreaterThanOrEqual(0)
    expect(long.height - long.legalBottom, `${template}: fim da página`).toBeLessThanOrEqual(48)
  }
})

// ---- Fundos ----

for (const preset of BACKGROUND_PRESETS) {
  test(`visual: fundo ${preset.id}`, async ({ page, consoleErrors }) => {
    await disableTracking(page)
    // Os animados sorteiam a posição das partículas: aqui o sorteio é sempre o mesmo.
    await page.addInitScript(() => {
      let seed = 7
      Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
    })
    await page.goto(`/bg-${preset.id}`)
    await settle(page)
    await expect(page.locator(`[data-background="${preset.id}"]`)).toBeAttached()
    if (preset.animated) await page.waitForTimeout(500) // o desenho chega depois da página
    await expect(page).toHaveScreenshot(`bg-${preset.id}.png`)

    // Contraste medido no desenho, sem o conteúdo: título e bio leem em 99% da área.
    await page.addStyleTag({ content: '.lp-root > *:not(.lp-bg), .lp-root > *:not(.lp-bg) * { visibility: hidden !important }' })
    const png = (await page.screenshot()).toString('base64')
    const darkestAndLightest = await page.evaluate(async (data) => {
      const img = new Image()
      img.src = `data:image/png;base64,${data}`
      await img.decode()
      const canvas = document.createElement('canvas')
      canvas.width = img.width
      canvas.height = img.height
      const ctx = canvas.getContext('2d')!
      ctx.drawImage(img, 0, 0)
      const { data: px } = ctx.getImageData(0, 0, img.width, img.height)
      const out: number[][] = []
      for (let i = 0; i < px.length; i += 4 * 97) out.push([px[i]!, px[i + 1]!, px[i + 2]!])
      return out
    }, png)
    for (const [name, color] of [['ink', preset.ink], ['muted', preset.muted]] as const) {
      const ratios = darkestAndLightest.map((p) => ratio(p, rgb(color))).sort((a, b) => a - b)
      expect(ratios[Math.floor(ratios.length * 0.01)], `${name} em ${preset.id}`).toBeGreaterThanOrEqual(4.5)
    }
    expect(consoleErrors).toEqual([])
  })
}

test('fundo animado se mexe, e fica parado para quem pede menos movimento', async ({ page }) => {
  await disableTracking(page)
  const shot = () => page.locator('[data-background] canvas').evaluate((c) => (c as HTMLCanvasElement).toDataURL())
  for (const [motion, moves] of [['reduce', false], ['no-preference', true]] as const) {
    await page.emulateMedia({ reducedMotion: motion })
    await page.goto('/bg-hiperespaco')
    await settle(page)
    await page.waitForTimeout(600)
    const before = await shot()
    expect(before.length).toBeGreaterThan(1000)
    await page.waitForTimeout(600)
    expect((await shot()) !== before, `movimento com ${motion}`).toBe(moves)
  }
})

test('página sem fundo pronto não baixa o desenho nem ganha marcas novas', async ({ page, request }) => {
  const html = await (await request.get('/tpl-minimal-themed')).text()
  for (const mark of ['data-background=', 'lp-has-bg', 'data-avatar=', 'lp-cover']) expect(html).not.toContain(mark)
  await page.goto('/bg-bolinhas')
  await expect(page.locator('.lp-has-bg')).toHaveCount(1)
})

// ---- Combinações ----

for (const template of TEMPLATES) {
  test(`combinações legíveis no ${template}`, async ({ page, request }, info) => {
    test.skip(info.project.name !== 'mobile', 'as cores não mudam com o tamanho da tela')
    await disableTracking(page)
    const headers = await auth(request, 'looks@example.com', `10.248.1.${TEMPLATES.indexOf(template) + 1}`)
    const id = await pageId(request, headers, 'look-lab')
    for (const kit of KITS) {
      const put = await request.put(`${API}/page/${id}`, { headers, data: { template, theme: applyKit({}, kit) } })
      expect(put.status()).toBe(200)
      await page.goto('/look-lab')
      const colors = await page.evaluate(() => {
        const color = (el: Element, prop: 'color' | 'backgroundColor') => {
          const canvas = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!
          canvas.fillStyle = getComputedStyle(el)[prop]
          canvas.fillRect(0, 0, 1, 1)
          return Array.from(canvas.getImageData(0, 0, 1, 1).data)
        }
        const link = document.querySelector('.lp-link')!
        return {
          title: color(document.querySelector('h1')!, 'color'),
          social: color(document.querySelector('.lp-social')!, 'color'),
          buttonText: color(link, 'color'),
          button: color(link, 'backgroundColor'),
        }
      })
      const base = rgb(BACKGROUND_PRESETS.find((b) => b.id === kit.background)!.base)
      const where = `${kit.id} no ${template}`
      expect(colors.button[3], `botão opaco: ${where}`).toBe(255)
      expect(ratio(colors.buttonText.slice(0, 3), colors.button.slice(0, 3)), `botão: ${where}`).toBeGreaterThanOrEqual(4.5)
      expect(ratio(colors.title.slice(0, 3), base), `título: ${where}`).toBeGreaterThanOrEqual(4.5)
      expect(ratio(colors.social.slice(0, 3), base), `ícones: ${where}`).toBeGreaterThanOrEqual(3)
    }
  })
}

// ---- Foto ----

for (const template of TEMPLATES) {
  test(`visual: foto de capa no ${template}`, async ({ page, consoleErrors }) => {
    await disableTracking(page)
    await page.goto(`/foto-cover-${template}`)
    await settle(page)
    await expect(page.getByTestId('page-cover')).toBeVisible()
    await expect(page).toHaveScreenshot(`foto-cover-${template}.png`)
    expect(consoleErrors).toEqual([])
  })
}

test('foto redonda e quadrada em todos os temas', async ({ page }) => {
  test.setTimeout(90_000)
  await disableTracking(page)
  for (const template of TEMPLATES) {
    for (const shape of ['circle', 'square'] as const) {
      await page.goto(`/foto-${shape}-${template}`)
      const box = await page.locator('.lp-avatar').first().evaluate((el) => {
        const { width, height } = el.getBoundingClientRect()
        return { width, height, radius: parseFloat(getComputedStyle(el).borderTopLeftRadius), unit: getComputedStyle(el).borderTopLeftRadius, clip: getComputedStyle(el).clipPath }
      })
      const where = `${shape} no ${template}`
      expect(Math.abs(box.width - box.height), where).toBeLessThan(1)
      expect(box.clip, where).toBe('none')
      const round = box.unit.includes('%') ? box.radius >= 50 : box.radius >= box.width / 2 - 1
      expect(round, where).toBe(shape === 'circle')
    }
  }
})

test('capa sem foto usa a inicial', async ({ page }) => {
  await page.goto('/foto-cover-vazia')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Capa Vazia')
  await expect(page.getByTestId('page-cover')).toHaveText('C')
  await expect(page.locator('.lp-avatar').first()).toBeHidden()
})

// ---- Editor ----

async function openLook(page: Page, email: string) {
  await skipOnboarding(page)
  await login(page, email)
  await expect(page).toHaveURL(/\/dashboard$/)
  await page.getByRole('link', { name: /Editar/ }).first().click()
  await page.getByRole('tab', { name: 'Visual' }).click()
}

test('Free: três toques deixam a página pronta, e dá para desfazer', async ({ page, consoleErrors }) => {
  await openLook(page, 'free@example.com')
  const preview = page.locator('.lp-root').locator('visible=true').first()
  await expect(preview).not.toHaveClass(/lp-has-bg/)

  await page.locator('[data-kit="doce"]').click()
  await expect(preview).toHaveClass(/lp-has-bg/)
  await expect(page.locator('[data-kit="doce"]')).toHaveAttribute('aria-checked', 'true')
  await page.locator('[data-shape="cover"]').click()
  await expect(preview).toHaveAttribute('data-avatar', 'cover')
  await page.locator('[data-background-option="noite"]').click()
  await expect(preview).toHaveAttribute('data-tone', 'dark')

  const undo = page.getByRole('button', { name: 'Desfazer' }).first()
  await undo.click()
  await expect(page.locator('[data-kit="doce"]')).toHaveAttribute('aria-checked', 'true')

  const saved = page.waitForResponse((r) => /\/page\/[^/]+$/.test(r.url()) && r.request().method() === 'PUT')
  await page.getByRole('button', { name: 'Salvar aparência' }).click()
  const body = await (await saved).json()
  expect(body.theme).toMatchObject({ background_type: 'preset', background_preset: 'confete', avatar_shape: 'cover', button_color: '#c2296b' })

  await page.goto('/free-page')
  await expect(page.locator('[data-background="confete"]')).toBeAttached()
  await expect(page.getByTestId('page-cover')).toBeVisible()

  // Volta ao original (testes independentes da ordem).
  await page.goBack()
  await page.getByRole('tab', { name: 'Visual' }).click()
  await page.getByTestId('kits').getByRole('radio', { name: 'Original' }).click()
  await page.locator('[data-shape="default"]').click()
  const reset = page.waitForResponse((r) => /\/page\/[^/]+$/.test(r.url()) && r.request().method() === 'PUT')
  await page.getByRole('button', { name: 'Salvar aparência' }).click()
  expect((await (await reset).json()).theme ?? {}).not.toHaveProperty('background_type')
  expect(consoleErrors).toEqual([])
})

test('Gamer: usa os animados do pacote gamer sem aviso', async ({ page }) => {
  await openLook(page, 'gamer@example.com')
  const option = page.locator('[data-background-option="grade-neon"]')
  await expect(option).not.toContainText('Gamer')
  const saved = () => page.waitForResponse((r) => /\/page\/[^/]+$/.test(r.url()) && r.request().method() === 'PUT')
  const put = saved()
  await option.click()
  await page.getByRole('button', { name: 'Salvar aparência' }).click()
  expect((await (await put).json()).theme).toMatchObject({ background_preset: 'grade-neon' })
  await expect(page.getByRole('dialog')).toHaveCount(0)
  // Volta ao original.
  const back = saved()
  await page.getByTestId('backgrounds').getByRole('radio', { name: 'Do tema' }).click()
  await page.getByRole('button', { name: 'Salvar aparência' }).click()
  await back
})

test('ajustes finos: cor sólida e degradê no fundo, sem mexer no resto', async ({ page, consoleErrors }) => {
  await openLook(page, 'premium@example.com')
  const preview = page.locator('.lp-root').locator('visible=true').first()
  await page.locator('[data-shape="cover"]').click()

  // Da parte Fundo, um toque leva às cores, em qualquer estilo.
  for (const look of ['standard', 'gamer']) {
    await page.locator(`[data-look="${look}"]`).click()
    await expect(page.getByTestId('background-colors')).toBeVisible()
  }
  await page.getByTestId('background-colors').click()
  const fine = page.getByTestId('fine-background')
  await expect(fine).toBeInViewport()

  await fine.getByRole('button', { name: 'Cor sólida' }).click()
  await fine.getByLabel('Cor', { exact: true }).fill('#1e3a5f')
  await expect(preview).toHaveCSS('background-color', 'rgb(30, 58, 95)')

  await fine.getByRole('button', { name: 'Degradê' }).click()
  await fine.getByLabel('Começa em').fill('#101828')
  await fine.getByLabel('Termina em').fill('#3b0764')
  await fine.getByRole('button', { name: 'Da esquerda para a direita' }).click()
  await expect(preview).toHaveCSS('background-image', 'linear-gradient(90deg, rgb(16, 24, 40), rgb(59, 7, 100))')
  await expect(preview).toHaveAttribute('data-avatar', 'cover')

  // Desenho pronto depois da cor: troca só o fundo. Desfazer volta ao degradê.
  await page.locator('[data-look="standard"]').click()
  await page.locator('[data-background-option="noite"]').click()
  await expect(preview).toHaveAttribute('data-avatar', 'cover')
  await expect(fine).toContainText('Em uso: ')
  await page.getByRole('button', { name: 'Desfazer' }).first().click()
  await expect(preview).toHaveCSS('background-image', /linear-gradient\(90deg/)

  // Combinação e tema também não mexem no formato da foto.
  await page.locator('[data-kit="doce"]').click()
  await expect(preview).toHaveAttribute('data-avatar', 'cover')
  await page.getByRole('radio', { name: /Classic/ }).click()
  await expect(preview).toHaveAttribute('data-avatar', 'cover')
  expect(consoleErrors).toEqual([])
})

test('ajustes finos: avisa e conserta o texto difícil de ler', async ({ page }) => {
  await openLook(page, 'premium@example.com')
  const preview = page.locator('.lp-root').locator('visible=true').first()
  await page.getByTestId('background-colors').click()
  const fine = page.getByTestId('fine-background')
  await fine.getByRole('button', { name: 'Cor sólida' }).click()
  for (const [color, ink] of [['#0f172a', '#ffffff'], ['#fef3c7', '#111827']] as const) {
    await fine.getByLabel('Cor', { exact: true }).fill(color)
    // O texto pode já servir (padrão do tema ou ajuste anterior): força o caso ruim.
    await page.getByLabel('Cor do texto').fill(color)
    await expect(fine).toContainText('difícil de ler')
    await fine.getByRole('button', { name: 'Ajustar o texto' }).click()
    await expect(fine).not.toContainText('difícil de ler')
    await expect(preview.locator('h1').first()).toHaveCSS('color', `rgb(${rgb(ink).join(', ')})`)
  }
})

test('fundo de cor é Premium: Free experimenta e o aviso vem ao salvar', async ({ page }) => {
  await openLook(page, 'free@example.com')
  await page.getByTestId('background-colors').click()
  const fine = page.getByTestId('fine-background')
  await expect(fine).toContainText('Premium')
  await fine.getByRole('button', { name: 'Degradê' }).click()
  await page.getByRole('button', { name: 'Salvar aparência' }).click()
  await expect(page.getByRole('dialog')).toContainText('Fundo criado por você')
})

// ---- Cartão no computador ----

test('página vira cartão só no computador, com tudo dentro dele', async ({ page }, info) => {
  await disableTracking(page)
  for (const slug of ['tpl-minimal', 'foto-cover-noir', 'bg-hiperespaco', 'tabs-demo']) {
    await page.goto(`/${slug}`)
    await settle(page)
    const card = page.locator('.lp-stage')
    if (info.project.name === 'mobile') {
      await expect(card, slug).toBeHidden()
      continue
    }
    const box = (await card.boundingBox())!
    expect(box.width, slug).toBeLessThan(page.viewportSize()!.width / 2)
    const parts = page.locator('.lp-top__btn, .lp-cover, .lp-animate, .lp-legal')
    for (const part of await parts.all()) {
      const inner = (await part.boundingBox())!
      expect(inner.x, slug).toBeGreaterThanOrEqual(box.x)
      expect(inner.x + inner.width, slug).toBeLessThanOrEqual(box.x + box.width)
      expect(inner.y, slug).toBeGreaterThanOrEqual(box.y)
      expect(inner.y + inner.height, slug).toBeLessThanOrEqual(box.y + box.height)
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), `${slug}: rolagem lateral`).toBe(false)
  }
})

// ---- Seções ----

test('aba selecionada se destaca da barra em todos os temas', async ({ page, request }, info) => {
  test.setTimeout(120_000)
  await disableTracking(page)
  const headers = await auth(request, 'premium@example.com', `10.248.3.${info.project.name.length}`)
  const slug = `abas-${info.project.name}`
  const created = await request.post(`${API}/page`, { headers, data: { title: 'Abas', slug, template: 'minimal' } })
  expect(created.ok(), await created.text()).toBe(true)
  const { id } = await created.json()
  /** Cor na tela perto da borda da aba, onde não há letra. */
  const colors = async () => {
    const spots = await page.locator('.lp-tab').evaluateAll((tabs) => tabs.map((t) => {
      const r = t.getBoundingClientRect()
      return [r.left + 9, r.top + r.height / 2]
    }))
    const png = (await page.screenshot({ scale: 'css' })).toString('base64')
    return page.evaluate(async ([data, points]) => {
      const img = new Image()
      img.src = `data:image/png;base64,${data}`
      await img.decode()
      const canvas = document.createElement('canvas')
      canvas.width = img.width
      canvas.height = img.height
      const ctx = canvas.getContext('2d')!
      ctx.drawImage(img, 0, 0)
      return points.map(([x, y]) => Array.from(ctx.getImageData(x!, y!, 1, 1).data).slice(0, 3))
    }, [png, spots] as const)
  }
  try {
    for (const name of ['Aprender', 'Trabalhos']) { // a primeira já cria "Início" junto
      expect((await request.post(`${API}/page/${id}/tab`, { headers, data: { name } })).status(), name).toBeLessThan(300)
    }
    for (const template of TEMPLATES) {
      for (const theme of [{}, { button_color: '#eba93b' }, { background_type: 'preset', background_preset: 'brasas', button_color: '#eba93b', button_text_color: '#1f1008', font: 'Josefin Sans' }]) {
        const where = `${template} ${JSON.stringify(theme)}`
        expect((await request.put(`${API}/page/${id}`, { headers, data: { template, theme } })).status(), where).toBe(200)
        await page.goto(`/${slug}`)
        await settle(page)
        const [active, idle, other] = await colors()
        const distance = (a: number[], b: number[]) => Math.hypot(...a.map((v, i) => v - b[i]!))
        expect(distance(active!, idle!), `destaque: ${where}`).toBeGreaterThan(12)
        expect(distance(idle!, other!), `iguais entre si: ${where}`).toBeLessThan(distance(active!, idle!))
        const text = await page.locator('.lp-tab').evaluateAll((tabs) => tabs.map((t) => {
          const ctx = document.createElement('canvas').getContext('2d')!
          ctx.fillStyle = getComputedStyle(t).color
          ctx.fillRect(0, 0, 1, 1)
          return Array.from(ctx.getImageData(0, 0, 1, 1).data).slice(0, 3)
        }))
        expect(ratio(text[0]!, active!), `texto da ativa: ${where}`).toBeGreaterThanOrEqual(4.5)
        expect(ratio(text[1]!, idle!), `texto da inativa: ${where}`).toBeGreaterThanOrEqual(4.5)
      }
    }
  } finally {
    await request.delete(`${API}/page/${id}`, { headers })
  }
})

test('fonte Josefin fica no meio dos botões', async ({ page, request }, info) => {
  await disableTracking(page)
  const headers = await auth(request, 'looks@example.com', `10.248.4.${info.project.name.length}`)
  const id = await pageId(request, headers, 'look-lab')
  for (const [font, moved] of [['Josefin Sans', true], ['Inter', false]] as const) {
    expect((await request.put(`${API}/page/${id}`, { headers, data: { template: 'noir', theme: { font } } })).status()).toBe(200)
    await page.goto('/look-lab')
    const top = await page.locator('.lp-link > span:not(.iconify)').first().evaluate((el) => parseFloat(getComputedStyle(el).top) || 0)
    expect(top > 0.5, font).toBe(moved)
  }
})

// ---- Primeira página ----

test('tutorial cria a primeira página com visual e contatos', async ({ page, request, consoleErrors }, info) => {
  const slug = `padaria-${info.project.name}`
  await login(page, 'fresh@example.com')
  await expect(page).toHaveURL(/\/dashboard$/)
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('Nome da página').fill('Padaria da Vó')
  await dialog.getByLabel('Endereço público').fill(slug)
  await dialog.getByRole('button', { name: 'Continuar' }).click()
  try {
    await expect(dialog.getByText('Passo 2 de 4')).toBeVisible()
    await dialog.locator('[data-kit="pessego"]').click()
    await dialog.getByRole('button', { name: 'Continuar' }).click()
    await expect(dialog.getByText('Passo 3 de 4')).toBeVisible()
    await dialog.getByRole('textbox', { name: 'Instagram' }).fill('@padariadavo')
    await dialog.getByRole('textbox', { name: 'WhatsApp' }).fill('(32) 98888-7777')
    await dialog.getByRole('textbox', { name: 'Site' }).fill('padaria.com.br')
    await dialog.getByRole('button', { name: 'Continuar' }).click()
    await expect(dialog.getByText('Sua página está no ar!')).toBeVisible()

    await page.goto(`/${slug}`)
    await expect(page.locator('[data-background="bolinhas"]')).toBeAttached()
    await expect(page.getByRole('link', { name: 'Abrir Instagram' })).toHaveAttribute('href', 'https://instagram.com/padariadavo')
    await expect(page.locator('a[href^="https://wa.me/5532988887777"]')).toBeVisible()
    await expect(page.getByRole('link', { name: 'Meu site' })).toHaveAttribute('href', 'https://padaria.com.br')
    expect(consoleErrors).toEqual([])
  } finally {
    // A conta volta a ficar sem páginas, para os outros testes do tutorial.
    const headers = await auth(request, 'fresh@example.com', `10.248.2.${info.project.name.length}`)
    await request.delete(`${API}/page/${await pageId(request, headers, slug)}`, { headers })
  }
})
