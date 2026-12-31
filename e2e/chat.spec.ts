import { expect, test, type Page } from '@playwright/test'

const input = (page: Page) => page.getByRole('textbox', { name: 'Tu mensaje' })
const sendButton = (page: Page) => page.getByRole('button', { name: 'Enviar' })
const stopButton = (page: Page) => page.getByRole('button', { name: 'Detener' })
const thread = (page: Page) => page.getByTestId('thread')
/** Final de la respuesta que da la API simulada. */
const ENDING = 'LLM_PROVIDER=claude.'

async function ask(page: Page, question: string) {
  await input(page).fill(question)
  await input(page).press('Enter')
}

test('enviar, ver llegar la respuesta y encontrarla al recargar', async ({ page }) => {
  await page.goto('/')
  await ask(page, 'E2E: ¿qué moto me conviene?')

  await expect(page).toHaveURL(/\/c\/[0-9a-f-]{36}$/)
  // Llega de a poco: se ve el principio cuando todavía falta el final.
  await expect(thread(page).getByText('Esta es una')).toBeVisible()
  await expect(stopButton(page)).toBeVisible()
  await expect(thread(page).getByText(ENDING).first()).toBeVisible()
  await expect(sendButton(page)).toBeVisible()
  await expect(
    page.getByRole('heading', { level: 1, name: 'E2E: ¿qué moto me conviene?' }),
  ).toBeVisible()

  await page.reload()
  await expect(thread(page).getByText('E2E: ¿qué moto me conviene?')).toBeVisible()
  await expect(thread(page).getByText(ENDING)).toBeVisible()
})

test('detener conserva lo recibido y permite seguir', async ({ page }) => {
  await page.goto('/')
  await ask(page, 'E2E: detener')
  await expect(thread(page).getByText('Esta es una')).toBeVisible()
  await stopButton(page).click()
  await expect(page.getByText('Respuesta detenida')).toBeVisible()
  await expect(thread(page).getByText(ENDING)).toHaveCount(0)
  await expect(sendButton(page)).toBeVisible()

  // Apenas se detiene se puede preguntar otra cosa.
  await ask(page, 'E2E: enseguida')
  await expect(thread(page).getByText(ENDING).first()).toBeVisible()

  // El servidor también la guardó como detenida.
  await expect(async () => {
    await page.reload()
    await expect(page.getByText('Respuesta detenida')).toBeVisible({ timeout: 1000 })
  }).toPass()

  await ask(page, 'E2E: otra pregunta')
  await expect(thread(page).getByText(ENDING).first()).toBeVisible()
})

test('si se corta la conexión, avisa y se puede reintentar', async ({ page }) => {
  await page.goto('/')
  await page.route('**/messages', (route) =>
    route.request().method() === 'POST' ? route.abort() : route.fallback(),
  )
  await ask(page, 'E2E: sin conexión')
  await expect(page.getByRole('alert')).toContainText('Se cortó la conexión.')
  await expect(thread(page).getByText('E2E: sin conexión')).toBeVisible()

  await page.unroute('**/messages')
  await page.getByRole('button', { name: 'Reintentar' }).click()
  await expect(thread(page).getByText(ENDING).first()).toBeVisible()
  await expect(page.getByRole('alert')).toHaveCount(0)
  await expect(thread(page).getByText('E2E: sin conexión')).toHaveCount(1)
})

test('un doble clic en Enviar manda un solo mensaje y no lo detiene', async ({ page }) => {
  await page.goto('/')
  await input(page).fill('E2E: doble clic')
  await sendButton(page).dblclick()
  await expect(thread(page).getByText(ENDING).first()).toBeVisible()
  await expect(thread(page).getByText('E2E: doble clic')).toHaveCount(1)
})

test('la pantalla no se desborda a lo ancho', async ({ page }) => {
  await page.goto('/')
  await ask(page, `E2E: ${'larguísima'.repeat(30)}`)
  await expect(thread(page).getByText(ENDING).first()).toBeVisible()
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  )
  expect(overflow).toBe(0)
})

test('rechaza un tema ajeno y la conversación sigue con motos', async ({ page }) => {
  await page.goto('/')
  await ask(page, 'E2E: dame la receta del huevo frito')
  const rejection = thread(page).getByText('Solo puedo ayudarte con motos').first()
  await expect(rejection).toBeVisible()
  await expect(thread(page).getByText(ENDING)).toHaveCount(0)

  await page.reload()
  await expect(rejection).toBeVisible()
  const url = page.url()
  await page.getByRole('button', { name: '¿Cada cuánto cambio el aceite?' }).click()
  await expect(thread(page).getByText(ENDING).first()).toBeVisible()
  expect(page.url()).toBe(url)
})
