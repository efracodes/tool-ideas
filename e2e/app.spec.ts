import { readFile } from 'node:fs/promises'
import { expect, test, type Page } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  page.on('pageerror', (error) => { throw error })
  await page.goto('./')
  await expect(page.getByText('Anota tu primera idea')).toBeVisible()
})

async function add(page: Page, title: string) {
  await page.getByLabel('Nueva idea').fill(title)
  await page.keyboard.press('Enter')
  await expect(item(page, title)).toBeVisible()
}
const item = (page: Page, title: string) => page.getByRole('listitem').filter({ hasText: title })
const items = (page: Page) => page.getByRole('listitem')

test('ideas, notes and status survive a reload', async ({ page }) => {
  await add(page, 'Riego de plantas')
  await page.getByLabel('Notas').pressSequentially('Cada lunes')
  await page.getByRole('group', { name: 'Estado', exact: true }).getByText('Elegida').click()
  await expect(item(page, 'Cada lunes')).toContainText('Elegida')
  await page.reload()
  await item(page, 'Riego de plantas').click()
  await expect(page.getByLabel('Notas')).toHaveValue('Cada lunes')
  await expect(item(page, 'Riego de plantas')).toContainText('Elegida')
})

test('typing in the middle of a text keeps the cursor in place', async ({ page }) => {
  await add(page, 'Idea')
  const notes = page.getByLabel('Notas')
  await notes.pressSequentially('inicio fin')
  await expect(item(page, 'inicio fin')).toBeVisible()
  for (let i = 0; i < 3; i++) await notes.press('ArrowLeft')
  await notes.pressSequentially('medio ', { delay: 30 })
  await expect(notes).toHaveValue('inicio medio fin')
  await expect(item(page, 'inicio medio fin')).toBeVisible()
})

test('a deleted idea can be brought back', async ({ page }) => {
  await add(page, 'Jira simple')
  await page.getByRole('button', { name: 'Borrar' }).click()
  await expect(page.getByText('Anota tu primera idea')).toBeVisible()
  await page.getByRole('button', { name: 'Deshacer' }).click()
  await expect(item(page, 'Jira simple')).toBeVisible()
})

test('search and status filters narrow the list', async ({ page }) => {
  for (const title of ['Préstamos', 'Jira', 'Riego']) await add(page, title)
  await expect(items(page).first()).toContainText('Riego')
  await page.getByLabel('Buscar ideas').fill('prestamos')
  await expect(items(page)).toHaveCount(1)
  await page.getByLabel('Buscar ideas').fill('')
  await page.getByRole('button', { name: 'Hechas 0' }).click()
  await expect(page.getByText('No hay resultados')).toBeVisible()
})

test('a backup can be exported and imported in an empty browser', async ({ page, browser }) => {
  await add(page, 'Uno')
  await add(page, 'Dos')
  await page.getByRole('button', { name: 'Más opciones' }).click()
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Exportar respaldo' }).click()
  const file = await download
  expect(file.suggestedFilename()).toMatch(/^ideas-\d{4}-\d{2}-\d{2}\.json$/)
  const buffer = await readFile(await file.path())

  const other = await (await browser.newContext()).newPage()
  await other.goto(page.url())
  await other.getByLabel('Archivo de respaldo').setInputFiles({ name: 'ideas.json', mimeType: 'application/json', buffer })
  await expect(other.getByRole('dialog')).toContainText('2 ideas: 2 nuevas y 0 que ya existen')
  await other.getByRole('button', { name: 'Importar 2 ideas' }).click()
  await expect(items(other)).toHaveCount(2)
})

test('a file that is not a backup changes nothing', async ({ page }) => {
  await add(page, 'Uno')
  await page.getByLabel('Archivo de respaldo').setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('hola') })
  await expect(page.getByRole('status')).toContainText('no es un respaldo de Ideas')
  await expect(items(page)).toHaveCount(1)
})

test('two tabs see the same ideas, and the second survives closing the first', async ({ page, context }) => {
  await add(page, 'Desde la primera')
  const second = await context.newPage()
  await second.goto(page.url())
  await expect(item(second, 'Desde la primera')).toBeVisible()
  await add(second, 'Desde la segunda')
  await expect(item(page, 'Desde la segunda')).toBeVisible()
  await page.close() // the next change has to survive the handover
  await add(second, 'Después de cerrar')
  await second.getByLabel('Notas').pressSequentially('sigue guardando')
  await expect(item(second, 'sigue guardando')).toBeVisible()
  await second.reload()
  await expect(items(second)).toHaveCount(3)
})

test('typing in a second tab does not overwrite what the first one saved', async ({ page, context }) => {
  await add(page, 'Compartida')
  const second = await context.newPage()
  await second.goto(page.url())
  await item(second, 'Compartida').click()
  await page.getByLabel('Notas').pressSequentially('uno ')
  await expect(second.getByLabel('Notas')).toHaveValue('uno ')
  await second.getByLabel('Notas').press('End')
  await second.getByLabel('Notas').pressSequentially('dos')
  await expect(item(page, 'uno dos')).toBeVisible()
})

test('opens and saves without internet @chromium', async ({ page, context }) => {
  await add(page, 'Con internet')
  await page.evaluate(() => navigator.serviceWorker.ready)
  await context.setOffline(true)
  await page.reload()
  await expect(item(page, 'Con internet')).toBeVisible()
  await add(page, 'Sin internet')
  await page.reload()
  await expect(items(page)).toHaveCount(2)
  expect(await loadedFonts(page)).toEqual(['DM Mono', 'Outfit Variable'])
})

const loadedFonts = (page: Page) =>
  page.evaluate(async () => {
    await document.fonts.ready
    return [...new Set([...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family.replaceAll('"', '')))].sort()
  })

test('links to the website and to the code', async ({ page }) => {
  await expect(page.getByRole('link', { name: 'efra.codes' })).toHaveAttribute('href', 'https://efra.codes/')
  await expect(page.getByRole('link', { name: 'Código en GitHub' }))
    .toHaveAttribute('href', 'https://github.com/efracodes/tool-ideas')
})

test('follows the light or dark mode of the device', async ({ page }) => {
  const background = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor)
  await page.emulateMedia({ colorScheme: 'light' })
  expect(await background()).toBe('rgb(242, 236, 225)')
  await page.emulateMedia({ colorScheme: 'dark' })
  expect(await background()).toBe('rgb(28, 20, 17)')
})

test('on a phone the list and the detail take turns', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 780 })
  await add(page, 'Una idea con un título bastante largo que no debe ensanchar la pantalla del celular')
  await expect(page.getByLabel('Notas')).toBeHidden()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390)
  await items(page).first().click()
  await expect(page.getByLabel('Notas')).toBeVisible()
  await expect(page.getByLabel('Nueva idea')).toBeHidden()
  await expect(page.getByRole('link', { name: 'Código en GitHub' })).toBeHidden()
  await page.getByRole('button', { name: '‹ Ideas' }).click()
  await expect(page.getByLabel('Nueva idea')).toBeVisible()
})
