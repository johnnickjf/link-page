import { expect, login, settle, test } from './fixtures'

/** Menu do topo do painel: sem barra de rolagem e, no computador, sem seção cortada. */
const SECTIONS = ['Dashboard', 'Usuários', 'Visitas', 'E-mails', 'Ofertas', 'Suporte', 'Convites', 'Indicações', 'Denúncias']

test('menu do painel sem barra e sem seção cortada, no claro e no escuro', async ({ page }) => {
  test.setTimeout(90_000)
  await login(page, 'admin@example.com')
  await expect(page).toHaveURL(/\/admin$/)
  // A primeira e a última seção: a aberta tem que aparecer.
  for (const path of ['/admin', '/admin/denuncias']) {
    for (const width of [375, 768, 1024, 1233, 1280, 1440, 1920]) {
      await page.setViewportSize({ width, height: 800 })
      await page.goto(path)
      await settle(page)
      for (const scheme of ['light', 'dark'] as const) {
        await page.emulateMedia({ colorScheme: scheme })
        const m = await page.evaluate(() => {
          const nav = document.querySelector<HTMLElement>('nav[aria-label="Seções do painel"]')!
          // Nome comprido: não pode empurrar o menu.
          const name = document.querySelector('[aria-label="Menu da conta"] .truncate')
          if (name) name.textContent = 'Maria Aparecida dos Santos'
          const box = nav.getBoundingClientRect()
          const links = [...nav.querySelectorAll('a')].map((a) => ({ a, r: a.getBoundingClientRect() }))
          const inside = links.filter(({ r }) => r.left >= box.left - 0.5 && r.right <= box.right + 0.5)
          return {
            overflow: nav.scrollWidth - nav.clientWidth,
            bar: nav.offsetHeight - nav.clientHeight,
            page: document.documentElement.scrollWidth - document.documentElement.clientWidth,
            height: nav.closest('header')!.offsetHeight,
            inside: inside.map(({ a }) => a.innerText.trim()),
            active: inside.filter(({ a }) => a.dataset.active === 'true').length,
          }
        })
        const where = `${path} ${scheme} ${width}px`
        expect(m.bar, `${where}: barra de rolagem`).toBe(0)
        expect(m.page, `${where}: a página rola para o lado`).toBeLessThanOrEqual(0)
        expect(m.height, `${where}: altura do topo`).toBe(53)
        expect(m.active, `${where}: seção aberta à vista`).toBe(1)
        if (width >= 1024) {
          expect(m.overflow, `${where}: o menu não cabe`).toBeLessThanOrEqual(0)
          expect(m.inside, where).toEqual(SECTIONS)
        }
      }
    }
  }
})

test('o teclado chega à última seção em tela pequena', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 })
  await login(page, 'admin@example.com')
  await expect(page).toHaveURL(/\/admin$/)
  await settle(page)
  const last = page.getByRole('navigation', { name: 'Seções do painel' }).getByRole('link', { name: 'Denúncias' })
  await page.getByRole('link', { name: 'Painel admin' }).focus()
  for (let i = 0; i < 9; i += 1) await page.keyboard.press('Tab')
  await expect(last).toBeFocused()
  await expect(last).toBeInViewport({ ratio: 1 })
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/\/admin\/denuncias$/)
})
