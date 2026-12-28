import { adminSection, test, expect, login } from './fixtures'

/**
 * Convites do admin (/admin/convites). O backend E2E não tem provedor de
 * e-mail nem Stripe: o cupom é digitado e o envio "de verdade" é simulado
 * (o envio em si é coberto no pytest, em link-land/tests/test_invites.py).
 */

/** Escolhe o modelo e espera a lista fechar (enquanto ela fecha, o resto da
 * página fica bloqueado e um preenchimento imediato se perde). */
async function pickTemplate(page: import('@playwright/test').Page, name: string): Promise<void> {
  await page.getByTestId('invite-template').click()
  await page.getByRole('option', { name }).click()
  await expect(page.getByRole('listbox')).toHaveCount(0)
}

async function openCompose(page: import('@playwright/test').Page): Promise<void> {
  await login(page, 'admin@example.com')
  await expect(page).toHaveURL(/\/admin$/)
  await page.goto('/admin/convites')
  await page.waitForLoadState('networkidle')
}

test('escrever: modelo, cupom, pré-visualização e envio', async ({ page, consoleErrors }) => {
  await openCompose(page)

  // Na ordem da tela: para quem, depois o modelo.
  await page.getByTestId('invite-to-name').fill('Ana')
  await page.getByTestId('invite-to-email').fill('ana@canal.com')
  await pickTemplate(page, 'Jogos · Divulgar')
  await expect(page.getByTestId('invite-subject')).toHaveValue('Parceria com o LinkLand, {nome}')
  await page.getByTestId('invite-coupon-input').fill('ana10')

  // A pré-visualização é o HTML real do backend. `exact`: o pré-cabeçalho oculto
  // (resumo ao lado do assunto) repete o começo do texto.
  await expect(page.getByTestId('invite-preview-subject')).toHaveText('Parceria com o LinkLand, Ana')
  const preview = page.frameLocator('[data-testid="invite-preview-frame"]')
  await expect(preview.getByText('Oi Ana, tudo bem?', { exact: true })).toBeVisible()
  await expect(preview.getByText('30% de comissão sobre todas as assinaturas feitas com o seu cupom, durante 6 meses', { exact: true })).toBeVisible()
  // No texto ({cupom}) e na caixa do cupom.
  await expect(preview.getByText('ANA10', { exact: true })).toHaveCount(2)
  await expect(preview.getByRole('link', { name: 'Conhecer o perfil gamer' }))
    .toHaveAttribute('href', /\/gamer\?referral_code=ANA10$/)

  // Editar o texto mostra a opção de salvar no modelo.
  await expect(page.getByTestId('invite-save-template')).toHaveCount(0)
  await page.getByTestId('invite-message').fill('Oi {nome}, mensagem nova.')
  await expect(page.getByTestId('invite-save-template')).toBeVisible()
  await expect(preview.locator('p').filter({ hasText: 'Oi Ana, mensagem nova.' })).toBeVisible()

  // Envio simulado (sem provedor de e-mail no E2E).
  let sentBody: Record<string, unknown> | null = null
  await page.route('**/system/invites/send', async (route) => {
    sentBody = route.request().postDataJSON()
    await route.fulfill({ json: { message: 'Convite enviado para ana@canal.com.' } })
  })
  await page.getByTestId('invite-review').click()
  await expect(page.getByTestId('invite-confirm-to')).toHaveText('Ana <ana@canal.com>')
  await page.getByTestId('invite-confirm-send').click()
  await expect(page.getByText('Convite enviado para ana@canal.com.').first()).toBeVisible()
  expect(sentBody).toMatchObject({ to_name: 'Ana', to_email: 'ana@canal.com', coupon: 'ANA10' })
  // Pronto para a próxima pessoa: destinatário e cupom limpos.
  await expect(page.getByTestId('invite-to-email')).toHaveValue('')
  await expect(page.getByTestId('invite-coupon-input')).toHaveValue('')
  expect(consoleErrors).toEqual([])
})

test('escrever: sem provedor de e-mail, o teste mostra o erro do backend', async ({ page }) => {
  await openCompose(page)
  await pickTemplate(page, 'Geral · Usar')
  await page.getByTestId('invite-send-test').click()
  await expect(page.getByText('O e-mail não foi enviado.', { exact: false }).first()).toBeVisible()
})

test('modelos: os 9 prontos, editar e criar', async ({ page, consoleErrors }) => {
  await login(page, 'admin@example.com')
  await expect(page).toHaveURL(/\/admin$/)
  await page.goto('/admin/convites/modelos')
  // Os 9 da migração (área × objetivo). O banco é o mesmo entre projetos, então
  // pode haver modelos criados por outra rodada: confere pelos nomes.
  for (const area of ['Jogos', 'Premium', 'Geral']) {
    await expect(page.getByRole('heading', { name: area, exact: true })).toBeVisible()
    for (const goal of ['Usar', 'Divulgar', 'Embaixador']) {
      await expect(page.getByRole('heading', { name: `${area} · ${goal}`, exact: true })).toBeVisible()
    }
  }

  // Criar um modelo novo e achá-lo na lista.
  await page.getByTestId('invite-new-template').click()
  await expect(page).toHaveURL(/\/modelos\/novo$/)
  const name = `Teste ${Date.now()}`
  await page.getByTestId('invite-template-name').fill(name)
  await page.getByTestId('invite-subject').fill('{nome}, assunto de teste')
  await page.getByTestId('invite-template-save').click()
  await expect(page.getByText('Modelo criado').first()).toBeVisible()
  await expect(page).not.toHaveURL(/\/novo$/)

  await page.goto('/admin/convites/modelos')
  await expect(page.getByRole('heading', { name, exact: true })).toBeVisible()
  expect(consoleErrors).toEqual([])
})

test('enviados: lista vazia e menu do admin', async ({ page, consoleErrors }) => {
  await login(page, 'admin@example.com')
  await expect(page).toHaveURL(/\/admin$/)
  await adminSection(page, 'Convites a parceiros')
  await expect(page).toHaveURL(/\/admin\/convites$/)
  await page.getByRole('link', { name: 'Enviados', exact: true }).click()
  await expect(page.getByText('Nenhum convite enviado ainda.')).toBeVisible()
  expect(consoleErrors).toEqual([])
})
