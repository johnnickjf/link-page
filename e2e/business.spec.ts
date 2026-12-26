import type { Page } from '@playwright/test'
import { API, PASSWORD, TEMPLATES, disableTracking, expect, login, settle, skipOnboarding, test } from './fixtures'

/** Blocos de Pix e de serviços: página pública e editor. */

for (const tpl of TEMPLATES) {
  test(`visual: Pix e serviços no ${tpl}`, async ({ page, consoleErrors }) => {
    await disableTracking(page)
    await page.goto(`/biz-${tpl}`)
    await expect(page.locator('.lp-pix__qr img')).toBeVisible()
    await settle(page)
    await expect(page).toHaveScreenshot(`biz-${tpl}.png`, { fullPage: true })
    expect(consoleErrors).toEqual([])
  })
}

test('Pix: copia o código e mostra quem recebe', async ({ page, context, consoleErrors }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.goto('/biz-dark')
  const block = page.getByTestId('pix-block')
  await expect(block).toContainText('Para Estúdio Exemplo')
  await expect(block).toContainText('R$ 50')
  // O QR Code só chega depois da hidratação: aí o botão também responde.
  await expect(block.locator('img')).toBeVisible()
  await block.getByRole('button').click()
  await expect(block.getByRole('button')).toHaveText('Código copiado')
  const code = await page.evaluate(() => navigator.clipboard.readText())
  expect(code).toMatch(/^000201.*br\.gov\.bcb\.pix.*6304[0-9A-F]{4}$/)
  expect(consoleErrors).toEqual([])
})

test('serviços: escolhe dia e período, e o WhatsApp abre com o pedido', async ({ page, consoleErrors }) => {
  await page.goto('/biz-minimal')
  await page.waitForLoadState('networkidle')
  const block = page.getByTestId('services-block')
  await expect(block).toContainText('R$ 65,50')
  await expect(block).toContainText('A combinar')
  const book = block.getByRole('button', { name: 'Marcar Corte', exact: true })
  // Com o teclado, do começo ao fim.
  await book.focus()
  await page.keyboard.press('Enter')
  await expect(book).toHaveAttribute('aria-expanded', 'true')
  const day = block.getByLabel('Que dia fica bom?')
  const tomorrow = await day.locator('option').nth(1).getAttribute('value')
  expect(tomorrow).toMatch(/^Amanhã, /)
  await day.selectOption(tomorrow!)
  await block.getByRole('radio', { name: 'Manhã' }).focus()
  await page.keyboard.press('ArrowRight')
  await expect(block.getByRole('radio', { name: 'Tarde' })).toBeChecked()

  const href = await block.getByRole('link', { name: 'Pedir horário no WhatsApp' }).getAttribute('href')
  const url = new URL(href!)
  expect(url.pathname).toBe('/5511999990000')
  expect(url.searchParams.get('text')).toBe(
    `Oi! Quero marcar um horário: Corte (R$ 40).\nDia: ${tomorrow}\nPeríodo: tarde\nTem vaga?`,
  )
  await page.keyboard.press('Escape')
  await book.click()
  await expect(book).toHaveAttribute('aria-expanded', 'false')
  expect(consoleErrors).toEqual([])
})

async function openEditor(page: Page): Promise<void> {
  await skipOnboarding(page)
  await login(page, 'negocio@example.com')
  await expect(page).toHaveURL(/\/dashboard/)
  const token = (await page.request.post(`${API}/auth/token`, {
    form: { username: 'negocio@example.com', password: PASSWORD },
  }).then((r) => r.json())).access_token
  const headers = { Authorization: `Bearer ${token}` }
  const [mine] = await (await page.request.get(`${API}/page`, { headers })).json()
  // Repetir o teste não acumula blocos.
  for (const b of await (await page.request.get(`${API}/page/${mine.id}/block`, { headers })).json()) {
    if (b.type !== 'link') await page.request.delete(`${API}/block/${b.id}`, { headers })
  }
  await page.goto(`/editor/${mine.id}`)
  await page.waitForLoadState('networkidle')
}

test('editor Free: cria um Pix com aviso, erro claro e chave guardada', async ({ page }) => {
  await openEditor(page)
  await page.getByRole('button', { name: 'Adicionar', exact: true }).first().click()
  const dialog = page.getByRole('dialog')
  await dialog.getByRole('radio', { name: 'Pix' }).click()
  await expect(dialog.getByText('A chave fica pública na página')).toBeVisible()
  await dialog.getByRole('textbox', { name: 'Chave aleatória' }).fill('123')
  await dialog.getByRole('button', { name: 'Adicionar', exact: true }).click()
  await expect(dialog.getByText('Chave aleatória inválida. Copie de novo no app do seu banco.')).toBeVisible()

  await dialog.getByRole('textbox', { name: 'Chave aleatória' }).fill('123e4567-e12b-12d1-a456-426655440000')
  await dialog.getByRole('textbox', { name: 'Valor' }).fill('12,5')
  await dialog.getByRole('button', { name: 'Adicionar', exact: true }).click()
  await expect(dialog).toHaveCount(0)
  await expect(page.getByText('Para Nina Negócio').first()).toBeVisible()

  await page.goto('/negocio-page')
  await expect(page.getByTestId('pix-block')).toContainText('R$ 12,50')
})

test('editor Free: 5 serviços; o sexto e o pedido de horário são pagos', async ({ page }) => {
  await openEditor(page)
  await page.getByRole('button', { name: 'Adicionar', exact: true }).first().click()
  const dialog = page.getByRole('dialog').filter({ hasText: 'Novo bloco' })
  await dialog.getByRole('radio', { name: 'Serviços' }).click()
  await dialog.getByRole('textbox', { name: 'Seu WhatsApp' }).fill('(11) 98888-7777')
  await dialog.getByLabel('Nome do serviço 1').fill('Bolo de pote')
  await dialog.getByLabel('Preço do serviço 1').fill('doze')
  await dialog.getByRole('button', { name: 'Adicionar', exact: true }).click()
  await expect(dialog.getByText('Preço inválido em “Bolo de pote”', { exact: false })).toBeVisible()
  await dialog.getByLabel('Preço do serviço 1').fill('12,90')

  for (let i = 0; i < 4; i++) await dialog.getByTestId('add-service').click()
  await expect(dialog.getByTestId('service-row')).toHaveCount(5)
  await dialog.getByTestId('add-service').click()
  await expect(page.getByRole('dialog').filter({ hasText: 'Premium' }).last()).toBeVisible()
  await page.keyboard.press('Escape')
  // O aviso fecha e o que já foi escrito continua lá.
  await expect(dialog.getByTestId('service-row')).toHaveCount(5)

  await dialog.getByRole('button', { name: 'Adicionar', exact: true }).click()
  await expect(dialog).toHaveCount(0)
  await page.goto('/negocio-page')
  const link = page.getByRole('link', { name: 'Pedir Bolo de pote no WhatsApp' })
  const url = new URL((await link.getAttribute('href'))!)
  expect(url.pathname).toBe('/5511988887777')
  expect(url.searchParams.get('text')).toBe('Oi! Vim pela sua página e quero: Bolo de pote (R$ 12,90).')
})
