import { createHmac } from 'node:crypto'
import type { Page } from '@playwright/test'
import { test, expect, login } from './fixtures'

/**
 * Painéis de visitas, e-mails e ofertas, e o link "parar de receber". O
 * backend E2E não tem provedor de e-mail: o envio é simulado aqui e coberto
 * de verdade no pytest (link-land/tests/test_mailing.py).
 */

// A chave do backend E2E (e2e/start-backend.sh); não serve para mais nada.
const SECRET = 'e2e-secret-key-0123456789abcdef0123456789abcdef'

function emailToken(userId: string): string {
  const part = (value: object) => Buffer.from(JSON.stringify(value)).toString('base64url')
  const body = `${part({ alg: 'HS256', typ: 'JWT' })}.${part({ sub: userId, purpose: 'emails' })}`
  return `${body}.${createHmac('sha256', SECRET).update(body).digest('base64url')}`
}

async function openAdmin(page: Page, path: string): Promise<void> {
  await login(page, 'admin@example.com')
  await expect(page).toHaveURL(/\/admin$/)
  await page.goto(path)
  await page.waitForLoadState('networkidle')
}

async function openMarcos(page: Page): Promise<string> {
  await openAdmin(page, '/admin/visitas')
  await page.getByRole('searchbox', { name: 'Buscar página' }).fill('marcos')
  await expect(page.getByTestId('visits-row')).toHaveCount(1)
  await page.getByRole('link', { name: /Marcos Visitas/ }).click()
  await expect(page).toHaveURL(/\/admin\/users\/[0-9a-f-]+$/)
  const id = page.url().split('/').pop()!
  await page.getByRole('link', { name: 'E-mails', exact: true }).click()
  await expect(page).toHaveURL(/\?aba=emails$/)
  return id
}

test('visitas: busca, filtro e envio do marco com aviso', async ({ page, consoleErrors }) => {
  await openAdmin(page, '/admin/visitas')
  await expect(page.getByText('Os e-mails automáticos estão desligados')).toBeVisible()

  await page.getByRole('button', { name: 'Você decide' }).click()
  const row = page.getByTestId('visits-row').filter({ hasText: '/marcos-page' })
  await expect(row).toBeVisible()
  await expect(row.getByText('320', { exact: true })).toBeVisible()
  await expect(row.getByText('Ainda não chegou')).toHaveCount(2)

  let body: unknown = null
  await page.route('**/milestones/100/send', async (route) => {
    body = route.request().postDataJSON()
    await route.fulfill({ json: { message: 'E-mail de 100 visitas enviado.' } })
  })
  await row.getByRole('button', { name: /Enviar o e-mail de 100 visitas/ }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog.getByText('marcos@example.com')).toBeVisible()
  await expect(dialog.getByText('Ainda não foi enviado')).toBeVisible()
  await dialog.getByRole('button', { name: 'Enviar agora' }).click()
  await expect(page.getByText('E-mail de 100 visitas enviado.').first()).toBeVisible()
  expect(body).toEqual({ again: false })

  await page.getByRole('button', { name: '500 ou mais' }).click()
  await expect(row).toHaveCount(0)
  expect(consoleErrors).toEqual([])
})

test('pessoa: resumo mensal liga, desliga e volta ao plano', async ({ page, consoleErrors }) => {
  await openMarcos(page)
  const card = page.getByTestId('user-emails')
  await expect(card.getByText('Bem-vindo(a) ao LinkLand')).toBeVisible()
  await expect(card.getByTestId('report-state')).toHaveText('Não recebe')

  await card.getByRole('button', { name: 'Ligado', exact: true }).click()
  await expect(card.getByTestId('report-state')).toHaveText('Recebe')
  await card.getByRole('button', { name: 'Desligado', exact: true }).click()
  await expect(card.getByTestId('report-state')).toHaveText('Não recebe')
  await expect(card.getByText('em nenhum plano')).toBeVisible()
  await card.getByRole('button', { name: 'Pelo plano', exact: true }).click()
  await expect(card.getByText('porque o plano não inclui')).toBeVisible()

  // Sem visitas no mês passado, o backend explica em vez de enviar vazio.
  await card.getByRole('button', { name: 'Enviar agora' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Enviar agora' }).click()
  await expect(page.getByText(/não há o que mostrar no resumo/).first()).toBeVisible()
  expect(consoleErrors.filter((e) => !/status of 400/.test(e))).toEqual([])
})

test('e-mails e ofertas: listas com busca', async ({ page, consoleErrors }) => {
  await openAdmin(page, '/admin/emails')
  await page.getByRole('searchbox', { name: 'Buscar pessoa' }).fill('marcos')
  await expect(page.getByTestId('email-row').filter({ hasText: 'Boas-vindas' })).toHaveCount(1)

  await page.goto('/admin/ofertas')
  await page.getByRole('searchbox', { name: 'Buscar pessoa' }).fill('marcos')
  const offer = page.getByTestId('offer-row')
  await expect(offer).toHaveCount(1)
  await expect(offer).toContainText('90% com VISUAL90')
  await expect(offer).toContainText('Não resgatou')
  expect(consoleErrors).toEqual([])
})

test('parar de receber: só desliga com o toque, e dá para voltar', async ({ page, consoleErrors }) => {
  const id = await openMarcos(page)
  await page.goto(`/emails/parar?token=${emailToken(id)}`)
  await expect(page.getByRole('heading', { name: 'Parar de receber?' })).toBeVisible()
  await expect(page.getByText('ma••••@example.com')).toBeVisible()
  await page.getByRole('button', { name: 'Parar de receber' }).click()
  await expect(page.getByRole('heading', { name: 'Pronto, você não recebe mais' })).toBeVisible()
  await page.getByRole('button', { name: 'Voltar a receber' }).click()
  await expect(page.getByRole('heading', { name: 'Parar de receber?' })).toBeVisible()
  expect(consoleErrors).toEqual([])

  await page.goto('/emails/parar?token=errado')
  await expect(page.getByRole('heading', { name: 'Link inválido' })).toBeVisible()
})
