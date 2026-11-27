import { expect, test } from '@playwright/test'

test('calcula con Enter tras un clic y conserva la activación de botones con Tab', async ({ page }) => {
  await page.goto('/')
  const value = page.getByLabel('Valor actual')
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  const requests: string[] = []
  page.on('request', request => {
    if (request.method() === 'POST' && new URL(request.url()).pathname.startsWith('/api/v1/operations/')) {
      requests.push(request.postData() ?? '')
    }
  })

  await button('1').click()
  await page.keyboard.press('Tab')
  await expect(button('2')).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(value).toHaveText('12')
  expect(requests).toEqual([])

  await button('Sumar').click()
  await button('3').click()
  const result = page.waitForResponse(response => new URL(response.url()).pathname === '/api/v1/operations/add')
  await page.keyboard.press('Enter')
  expect((await result).status()).toBe(200)
  await expect(value).toHaveText('15')
  expect(requests.map(body => JSON.parse(body))).toEqual([{ operands: [12, 3] }])
})

test('ejecuta una operación desde Swagger UI', async ({ page }) => {
  await page.goto('/docs/')
  const addition = page.locator('.opblock').filter({ hasText: '/api/v1/operations/add' })
  await addition.locator('.opblock-summary').click()
  await addition.getByRole('button', { name: 'Try it out' }).click()
  await addition.locator('textarea').fill('{"operands":[12,3]}')
  const execution = page.waitForResponse(response => new URL(response.url()).pathname === '/api/v1/operations/add' &&
    response.request().method() === 'POST')
  await addition.getByRole('button', { name: 'Execute' }).click()
  const response = await execution
  expect(response.status()).toBe(200)
  expect(await response.json()).toEqual({ operation: 'add', operands: [12, 3], result: 15 })
  await expect(addition.locator('.live-responses-table')).toContainText('200')
})
