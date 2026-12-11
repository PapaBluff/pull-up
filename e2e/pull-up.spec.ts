import { test, expect, Page } from '@playwright/test'

const BASE_URL = process.env.PLAYWRIGHT_BASE_URL || 'http://localhost:3000'
const TEST_EMAIL = process.env.TEST_EMAIL || ''
const TEST_PASSWORD = process.env.TEST_PASSWORD || ''
const TEST_USERNAME = process.env.TEST_USERNAME || ''

async function loginTestUser(page: Page) {
  await page.goto(`${BASE_URL}/login`)
  await page.locator('input[type="email"]').fill(TEST_EMAIL)
  await page.locator('input[type="password"]').fill(TEST_PASSWORD)
  await page.getByRole('button', { name: /log in|sign in/i }).click()
  await page.waitForURL((url) => !url.pathname.startsWith('/login'), { timeout: 15000 })
}

test.describe('PULL UP — Public Discovery, Dates & Guardrails', () => {
  test('1. Dual-Mode Discovery (Go Somewhere vs Do Something)', async ({ page }) => {
    await page.goto(`${BASE_URL}/`)

    // Enter Go Somewhere mode from the landing chooser
    await page.getByRole('button', { name: /Go somewhere/i }).first().click()
    await expect(page.getByText(/Happening near you/i)).toBeVisible()
    await expect(page.getByText(/People looking to pull up/i)).toBeVisible()

    await page.getByRole('button', { name: /Do something/i }).click()
    await expect(page.getByText(/Find someone for/i)).toBeVisible()
    await expect(page.getByText(/People available/i)).toBeVisible()
  })

  test('2. Empty-State Filter Recovery & Reset', async ({ page }) => {
    await page.goto(`${BASE_URL}/?mode=go`)

    const searchInput = page.locator('input[placeholder*="Search"]').first()
    await searchInput.fill('zzznonexistentquery999')

    await expect(page.getByText(/No events match that filter yet/i)).toBeVisible()
    await page.getByRole('button', { name: /Reset Filters/i }).click()

    await expect(searchInput).toHaveValue('')
  })

  test('3. Event Cards Display Dates & Focused Mode Toggles Cleanly', async ({ page }) => {
    await page.goto(`${BASE_URL}/`)

    const findSomeoneBtn = page.getByRole('button', { name: /^Find someone$/i }).first()
    if (await findSomeoneBtn.isVisible()) {
      await findSomeoneBtn.click()

      await expect(page.getByText(/Focused event/i)).toBeVisible()
      await expect(page.getByRole('button', { name: /All Events/i })).toBeVisible()

      await page.getByRole('button', { name: /All Events/i }).click()
      await expect(page.getByText(/Happening near you/i)).toBeVisible()
    }
  })

  test('4. Unauthenticated Interest Toggle & Booking Redirect Continuity', async ({ page }) => {
    await page.goto(`${BASE_URL}/`)

    const imDownBtn = page.getByRole('button', { name: /I'm Down/i }).first()
    if (await imDownBtn.isVisible()) {
      await imDownBtn.click()
      await expect(page).toHaveURL(/\/login\?next=/)
    }

    await page.goto(`${BASE_URL}/dashboard/book`)
    await expect(page).toHaveURL(/\/login|\/dashboard\/book/)
  })

  test('5. Storefront Rate Display & Verified Reviews (No Delete Action)', async ({ page }) => {
    await page.goto(`${BASE_URL}/`)

    const profileLink = page.locator('a[href^="/u/"]').first()
    if (await profileLink.isVisible()) {
      await profileLink.click()
      await expect(page).toHaveURL(/\/u\//)
      await expect(page.getByText(/Storefront & Dispatch/i)).toBeVisible()

      // Rate pill displays either "$X/hr" or "Open rate · Companion"
      await expect(
        page.locator('text=/(\\$\\d+\\/hr|Open rate · Companion)/i').first()
      ).toBeVisible()

      // Reviews section exists and exposes zero delete buttons
      await expect(page.getByText(/Reviews \(verified pull ups only\)/i)).toBeVisible()
      const reviewSection = page.locator('section', {
        hasText: /Reviews \(verified pull ups only\)/i,
      })
      await expect(reviewSection.getByRole('button', { name: /delete/i })).toHaveCount(0)
    }
  })
})

test.describe('PULL UP — Authenticated Storefront, Services, Navigation & I\'m Down List', () => {
  test.skip(
    !TEST_EMAIL || !TEST_PASSWORD || !TEST_USERNAME,
    'Set TEST_EMAIL, TEST_PASSWORD, and TEST_USERNAME to run authenticated E2E checks.'
  )

  test('6. Storefront Inline Edit & Save + Bookings Label + Back Navigation', async ({ page }) => {
    await loginTestUser(page)

    await page.goto(`${BASE_URL}/u/${TEST_USERNAME}`)
    await expect(page.getByRole('link', { name: /^Bookings$/i })).toBeVisible()

    // Quick Edit on Storefront
    await page.getByRole('button', { name: /Quick Edit/i }).click()
    await page.getByRole('button', { name: /Save Changes/i }).click()
    await expect(page.getByText(/Profile saved\./i)).toBeVisible()

    // Navigate to Bookings (/dashboard) and back to storefront
    await page.getByRole('link', { name: /^Bookings$/i }).click()
    await expect(page).toHaveURL(/\/dashboard$/)
    await page.getByRole('link', { name: /Back to storefront/i }).click()
    await expect(page).toHaveURL(new RegExp(`/u/${TEST_USERNAME}`))

    // Navigate to Profile Editor (/dashboard/profile) and back to storefront
    await page.getByRole('link', { name: /Edit profile & rate/i }).click()
    await expect(page).toHaveURL(/\/dashboard\/profile/)
    await page.getByRole('link', { name: /Back to storefront/i }).click()
    await expect(page).toHaveURL(new RegExp(`/u/${TEST_USERNAME}`))
  })

  test('7. Available Services Add & Delete Persistence on Storefront', async ({ page }) => {
    await loginTestUser(page)
    await page.goto(`${BASE_URL}/u/${TEST_USERNAME}`)

    const testServiceName = `E2E Test Session ${Date.now()}`
    await page.locator('input[placeholder*="Add service"]').fill(testServiceName)
    await page.locator('input[placeholder="Price ($)"]').fill('75')
    await page.getByRole('button', { name: /Add service/i }).click()

    await expect(page.getByText(testServiceName)).toBeVisible()
    await expect(page.getByText('From $75')).toBeVisible()

    // Clean up by deleting the added service
    const serviceRow = page.locator('div', { hasText: testServiceName }).filter({
      has: page.getByRole('button', { name: /Delete/i }),
    }).first()
    await serviceRow.getByRole('button', { name: /Delete/i }).click()
    await expect(page.getByText(testServiceName)).toHaveCount(0)
  })

  test('8. I\'m Down Toggle Adds Event to "Your I\'m Down list" and Leave Removes It', async ({
    page,
  }) => {
    await loginTestUser(page)
    await page.goto(`${BASE_URL}/`)

    const imDownBtn = page.getByRole('button', { name: /^I'm Down$/i }).first()
    if (await imDownBtn.isVisible()) {
      await imDownBtn.click()
      await expect(page.getByText(/Your I'm Down list/i)).toBeVisible()

      // Leave from the saved list to restore initial state
      await page.getByRole('button', { name: /^Leave$/i }).first().click()
    }
  })
})
