import { expect, test, type Page } from '@playwright/test'

const input = (page: Page) => page.getByRole('textbox', { name: 'Your message' })
const sendButton = (page: Page) => page.getByRole('button', { name: 'Send' })
const stopButton = (page: Page) => page.getByRole('button', { name: 'Stop' })
const thread = (page: Page) => page.getByTestId('thread')
/** End of the answer given by the simulated API. */
const ENDING = 'LLM_PROVIDER=claude.'

async function ask(page: Page, question: string) {
  await input(page).fill(question)
  await input(page).press('Enter')
}

test('send, watch the answer arrive and find it after reloading', async ({ page }) => {
  await page.goto('/')
  await ask(page, 'E2E: which motorcycle suits me?')

  await expect(page).toHaveURL(/\/c\/[0-9a-f-]{36}$/)
  // It arrives bit by bit: the start shows while the end is still missing.
  await expect(thread(page).getByText('This is a')).toBeVisible()
  await expect(stopButton(page)).toBeVisible()
  await expect(thread(page).getByText(ENDING).first()).toBeVisible()
  await expect(sendButton(page)).toBeVisible()
  await expect(
    page.getByRole('heading', { level: 1, name: 'E2E: which motorcycle suits me?' }),
  ).toBeVisible()

  await page.reload()
  await expect(thread(page).getByText('E2E: which motorcycle suits me?')).toBeVisible()
  await expect(thread(page).getByText(ENDING)).toBeVisible()
})

test('stopping keeps what arrived and lets the chat go on', async ({ page }) => {
  await page.goto('/')
  await ask(page, 'E2E: stop')
  await expect(thread(page).getByText('This is a')).toBeVisible()
  await stopButton(page).click()
  await expect(page.getByText('Answer stopped')).toBeVisible()
  await expect(thread(page).getByText(ENDING)).toHaveCount(0)
  await expect(sendButton(page)).toBeVisible()

  // As soon as it stops, something else can be asked.
  await ask(page, 'E2E: right away')
  await expect(thread(page).getByText(ENDING).first()).toBeVisible()

  // The server also saved it as stopped.
  await expect(async () => {
    await page.reload()
    await expect(page.getByText('Answer stopped')).toBeVisible({ timeout: 1000 })
  }).toPass()

  await ask(page, 'E2E: another question')
  await expect(thread(page).getByText(ENDING).first()).toBeVisible()
})

test('a lost connection is reported and can be retried', async ({ page }) => {
  await page.goto('/')
  await page.route('**/messages', (route) =>
    route.request().method() === 'POST' ? route.abort() : route.fallback(),
  )
  await ask(page, 'E2E: no connection')
  await expect(page.getByRole('alert')).toContainText('The connection was lost.')
  await expect(thread(page).getByText('E2E: no connection')).toBeVisible()

  await page.unroute('**/messages')
  await page.getByRole('button', { name: 'Retry' }).click()
  await expect(thread(page).getByText(ENDING).first()).toBeVisible()
  await expect(page.getByRole('alert')).toHaveCount(0)
  await expect(thread(page).getByText('E2E: no connection')).toHaveCount(1)
})

test('a double click on Send sends one message and does not stop it', async ({ page }) => {
  await page.goto('/')
  await input(page).fill('E2E: double click')
  await sendButton(page).dblclick()
  await expect(thread(page).getByText(ENDING).first()).toBeVisible()
  await expect(thread(page).getByText('E2E: double click')).toHaveCount(1)
})

test('the page does not overflow sideways', async ({ page }) => {
  await page.goto('/')
  await ask(page, `E2E: ${'verylong'.repeat(30)}`)
  await expect(thread(page).getByText(ENDING).first()).toBeVisible()
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  )
  expect(overflow).toBe(0)
})

test('declines an unrelated topic and the chat goes on with motorcycles', async ({ page }) => {
  await page.goto('/')
  await ask(page, 'E2E: give me a fried egg recipe')
  const rejection = thread(page).getByText('I can only help with motorcycles').first()
  await expect(rejection).toBeVisible()
  await expect(thread(page).getByText(ENDING)).toHaveCount(0)

  await page.reload()
  await expect(rejection).toBeVisible()
  const url = page.url()
  await page.getByRole('button', { name: 'How often do I change the oil?' }).click()
  await expect(thread(page).getByText(ENDING).first()).toBeVisible()
  expect(page.url()).toBe(url)
})
