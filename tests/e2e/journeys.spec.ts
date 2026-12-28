import { expect, test } from '@playwright/test'

const KEY = 'travelerly-demo-v1'

test('filters survive opening a place and going back', async ({ page }) => {
  await page.goto('/accessible-travel')
  await page.getByRole('checkbox', { name: /Step-free entrance/ }).first().click()
  const status = page.getByRole('status').first()
  await expect(status).not.toHaveText('12 places shown')
  const filtered = await status.textContent()
  await page.locator('main article a[href^="/places/"]').first().click()
  await expect(page).toHaveURL(/\/places\//)
  await page.goBack()
  await expect(status).toHaveText(filtered!)
})

for (const data of ['{"trips":[null]}', '{"trips":[{"id":"x","name":"a"}]}', '{"reports":[null]}']) {
  test(`bad saved data does not crash: ${data}`, async ({ page }) => {
    await page.goto('/')
    await page.evaluate(([k, v]) => localStorage.setItem(k, v), [KEY, data])
    await page.goto('/trips')
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Plan your Kerala days')
  })
}

test('deleting a trip asks first', async ({ page }) => {
  await page.goto('/trips')
  page.once('dialog', (dialog) => dialog.dismiss())
  await page.getByRole('button', { name: /Delete trip/ }).click()
  await expect(page.getByRole('button', { name: /Delete trip/ })).toHaveCount(1)
})

test('create and rename a trip', async ({ page }) => {
  await page.goto('/trips')
  await page.getByLabel('Trip name').first().fill('Backwaters')
  await page.getByRole('button', { name: 'Create trip' }).click()
  await page.getByRole('button', { name: 'Edit trip' }).click()
  await page.getByLabel('Trip name').last().fill('Backwaters 2027')
  await page.getByRole('button', { name: 'Save', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Backwaters 2027' })).toBeVisible()
})

test('a future visit date is rejected', async ({ page }) => {
  await page.goto('/report?place=fort-kochi&type=temporary')
  await page.getByLabel(/What did you observe|description/i).first().fill('The ramp was blocked by scaffolding.')
  await page.locator('#report-date').fill('2099-01-01')
  await page.getByRole('checkbox').check()
  await page.getByRole('button', { name: /Submit report/ }).click()
  await expect(page.getByText('cannot be in the future')).toBeVisible()
})

test('assistant chat survives closing the panel', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 })
  await page.goto('/accessible-travel')
  const panel = page.locator('aside[aria-label="Accessibility assistant"]')
  await panel.getByRole('button', { name: 'Find places with lift access.' }).click()
  await expect(panel.getByText(/sample records list/)).toBeVisible()
  await panel.getByRole('button', { name: 'Close assistant panel' }).click()
  await panel.getByRole('button', { name: /Open the accessibility assistant/ }).click()
  await expect(panel.getByText(/sample records list/)).toBeVisible()
})

for (const path of ['/', '/accessible-travel', '/places/fort-kochi', '/trips', '/compare', '/report', '/saved', '/assistant']) {
  test(`no sideways scroll on a phone: ${path}`, async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 })
    await page.goto(path)
    await page.waitForLoadState('networkidle')
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375)
  })
}
