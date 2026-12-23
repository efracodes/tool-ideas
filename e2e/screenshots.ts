import { expect, test } from '@playwright/test'

// Makes the images of the README: npm run build && npm run screenshots

const ideas = [
  ['Alerta de precios de Amazon', 'Ya existe CamelCamelCamel.', 'Descartada'],
  ['Convertir CSV a JSON', 'Pegar, convertir y copiar.', 'Hecha'],
  ['Riego de plantas', 'Ver qué toca regar hoy.', 'Nueva'],
  ['Libros prestados', 'Saber quién tiene cada libro y desde cuándo.', 'Nueva'],
  ['Registro de ideas', 'Anotar ideas para otras tools, sin complicaciones.', 'Hecha'],
  ['Jira simple', 'Problema:  Jira muestra más opciones de las que necesito\nDatos:     proyectos, tickets, estados, comentarios\nBrowser:   sí, con mi propia cuenta\nSiguiente: mostrar mis tickets asignados', 'Elegida'],
] as const

test('README images', async ({ page }) => {
  await page.goto('./')
  for (const [title, notes, status] of ideas) {
    await page.getByLabel('Nueva idea').fill(title)
    await page.keyboard.press('Enter')
    await expect(page.getByLabel('Título')).toHaveValue(title)
    await page.getByLabel('Notas').fill(notes)
    await page.getByRole('group', { name: 'Estado', exact: true }).getByText(status).click()
    await expect(page.getByRole('listitem').first()).toContainText(status)
    await expect(page.getByRole('listitem').first()).toContainText(notes.slice(0, 7))
  }
  await page.getByRole('heading', { level: 1 }).click() // takes the focus off the field
  await page.mouse.move(0, 0)
  const shot = (name: string) => page.screenshot({ path: `docs/screenshots/${name}.png` })
  await page.emulateMedia({ colorScheme: 'light' })
  await shot('light')
  await page.emulateMedia({ colorScheme: 'dark' })
  await shot('dark')
  await page.setViewportSize({ width: 390, height: 760 })
  await shot('phone-dark')
  await page.emulateMedia({ colorScheme: 'light' })
  await shot('phone-light')
})
