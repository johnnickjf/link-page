import type { Page } from '@playwright/test'
import { BACKGROUND_PRESETS } from '../utils/backgrounds'
import { KITS, kitLook } from '../utils/kits'
import { LOOK_CATEGORIES, matchesLook, type LookCategory } from '../utils/looks'
import { expect, login, skipOnboarding, test } from './fixtures'

/** Aba Visual separada por categoria (Padrão, Premium, Gamer). É só filtro. */

async function openLook(page: Page, email: string) {
  await skipOnboarding(page)
  await login(page, email)
  await expect(page).toHaveURL(/\/dashboard$/)
  await page.getByRole('link', { name: /Editar/ }).first().click()
  await page.getByRole('tab', { name: 'Visual' }).click()
  await expect(page.getByRole('radiogroup', { name: 'Tema da página' }).getByRole('radio').first()).toBeVisible()
}
const category = (page: Page, id: string) => page.locator(`[data-look="${id}"]`)
const ids = (page: Page, attr: string) =>
  page.locator(`[${attr}]`).evaluateAll((els, a) => els.map((e) => e.getAttribute(a)!), attr)

async function expectOnly(page: Page, id: LookCategory) {
  await expect(category(page, id)).toHaveAttribute('aria-pressed', 'true')
  expect((await ids(page, 'data-kit')).sort()).toEqual(KITS.filter((k) => matchesLook(kitLook(k), id)).map((k) => k.id).sort())
  expect((await ids(page, 'data-background-option')).sort()).toEqual(BACKGROUND_PRESETS.filter((b) => matchesLook(b, id)).map((b) => b.id).sort())
}

for (const [email, id] of [['free', 'standard'], ['gamer', 'gamer'], ['premium', 'premium']] as const) {
  test(`${email}: o Visual abre na categoria do plano`, async ({ page }) => {
    await openLook(page, `${email}@example.com`)
    await expectOnly(page, id)
  })
}

test('trocar a categoria filtra temas, combinações e fundos, e dá para ver tudo', async ({ page, consoleErrors }) => {
  await openLook(page, 'free@example.com')
  const themes = page.getByRole('radiogroup', { name: 'Tema da página' })
  await expect(themes.getByRole('radio')).toHaveCount(4)
  await expect(page.getByTestId('look-filter').locator('[data-look]')).toHaveText(['Padrão', 'Premium', 'Gamer'])

  await category(page, 'premium').click()
  await expectOnly(page, 'premium')
  await expect(themes.getByRole('radio', { name: /Noir/ })).toBeVisible()
  await expect(themes.getByRole('radio', { name: /Minimal/ })).toHaveCount(0)

  await category(page, 'gamer').click()
  await expectOnly(page, 'gamer')
  // Itens do Free que também são gamer aparecem nas duas categorias.
  await expect(themes.getByRole('radio', { name: /Arcade/ })).toBeVisible()
  await expect(page.locator('[data-background-option="carbono"]')).toBeVisible()

  await page.getByRole('button', { name: 'Ver tudo junto' }).click()
  await expect(themes.getByRole('radio')).toHaveCount(14)
  expect(await ids(page, 'data-kit')).toHaveLength(KITS.length)
  await expect(page.getByTestId('look-next')).toHaveCount(0)
  await page.getByRole('button', { name: 'Separar por categoria' }).click()
  await expectOnly(page, 'gamer')
  expect(consoleErrors).toEqual([])
})

test('o botão do fim da seção passa por todas as categorias sem tirar a pessoa do lugar', async ({ page }) => {
  await openLook(page, 'free@example.com')
  const section = page.locator('[data-look-section]').filter({ hasText: 'Do tema' })
  for (const label of ['Ver Premium', 'Ver Gamer', 'Ver padrões']) {
    const next = section.getByTestId('look-next')
    await expect(next).toHaveText(label)
    await next.click()
    // O título da seção continua na tela, abaixo do que está fixo no topo.
    await expect.poll(async () => {
      const top = (await section.locator('h3').boundingBox())!.y
      const preview = page.getByTestId('mini-preview')
      const covered = (await preview.count()) ? await preview.evaluate((e) => e.getBoundingClientRect().bottom) : 56
      return top >= covered && top < page.viewportSize()!.height
    }).toBe(true)
  }
  await expectOnly(page, 'standard')
})

test('item em uso é citado mesmo fora do filtro, e o filtro não muda nada na página', async ({ page }) => {
  await openLook(page, 'free@example.com')
  await page.locator('[data-kit="doce"]').click()
  await category(page, 'gamer').click()
  const kits = page.locator('[data-look-section]').filter({ hasText: 'Combinações prontas' })
  await expect(kits.getByTestId('look-current')).toContainText('Em uso: Doce')
  await expect(page.locator('.lp-root').locator('visible=true').first()).toHaveClass(/lp-has-bg/)
  await kits.getByRole('button', { name: 'está em Padrão' }).click()
  await expect(page.locator('[data-kit="doce"]')).toHaveAttribute('aria-checked', 'true')

  // Mistura: combinação do Padrão com fundo que também está em Gamer.
  await category(page, 'gamer').click()
  await page.locator('[data-background-option="arena"]').click()
  await expect(page.locator('[data-background-option="arena"]')).toHaveAttribute('aria-checked', 'true')
})

test('toda categoria tem o que mostrar em cada seção', () => {
  for (const { id } of LOOK_CATEGORIES) {
    expect(KITS.filter((k) => matchesLook(kitLook(k), id)).length, id).toBeGreaterThanOrEqual(5)
    expect(BACKGROUND_PRESETS.filter((b) => matchesLook(b, id)).length, id).toBeGreaterThanOrEqual(4)
  }
})
