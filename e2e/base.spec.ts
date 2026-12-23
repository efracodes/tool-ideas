import { expect, test, type Page } from '@playwright/test'
import { TOOL } from '../src/tool'

// What every tool has to do. What this one does is in app.spec.ts.

test.beforeEach(async ({ page }) => {
  page.on('pageerror', (error) => { throw error })
  await page.goto('./')
  await expect(page.getByRole('heading', { level: 1, name: TOOL.name, exact: true })).toBeVisible()
  await expect(page.getByRole('link', { name: 'efra.codes' })).toBeVisible()
})

const loadedFonts = (page: Page) =>
  page.evaluate(async () => {
    await Promise.all([...document.fonts].map((font) => font.load()))
    return [...document.fonts].map((font) => font.family.replaceAll('"', '')).sort()
  })

test('links to the website and to its code', async ({ page }) => {
  await expect(page.getByRole('link', { name: 'efra.codes' })).toHaveAttribute('href', 'https://efra.codes/')
  await expect(page.getByRole('link', { name: 'Código en GitHub' }))
    .toHaveAttribute('href', `https://github.com/efracodes/${TOOL.id}`)
})

test('follows the light or dark mode of the device', async ({ page }) => {
  const background = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor)
  await page.emulateMedia({ colorScheme: 'light' })
  expect(await background()).toBe('rgb(242, 236, 225)')
  await page.emulateMedia({ colorScheme: 'dark' })
  expect(await background()).toBe('rgb(28, 20, 17)')
})

test('fits on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 700 })
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360)
})

test('offers to take the data out and back in', async ({ page }) => {
  await page.getByRole('button', { name: 'Más opciones' }).click()
  await expect(page.getByRole('button', { name: 'Exportar respaldo' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Importar respaldo' })).toBeVisible()
  await page.getByLabel('Archivo de respaldo')
    .setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('hola') })
  await expect(page.getByRole('status')).toContainText(`no es un respaldo de ${TOOL.name}`)
})

test('opens without internet, with its fonts @chromium', async ({ page, context }) => {
  await page.evaluate(() => navigator.serviceWorker.ready)
  await context.setOffline(true)
  await page.reload()
  await expect(page.getByLabel('Más opciones')).toBeVisible()
  expect(await loadedFonts(page)).toEqual(['DM Mono', 'Outfit'])
})
