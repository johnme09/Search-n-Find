import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const require = createRequire(new URL('../frontend/package.json', import.meta.url))
const { chromium } = require('playwright')
const qaDirectory = dirname(fileURLToPath(import.meta.url))
const mode = process.env.NAV_TEST_MODE ?? 'after'
const hostedUrl = 'https://search-n-find-622343187949.europe-west1.run.app'
const localUrl = process.env.NAV_TEST_BASE_URL ?? 'http://localhost:4000'
const password = process.env.QA_PASSWORD
const widths = [320, 360, 390, 430, 768, 800, 1440]

const browser = await chromium.launch({ headless: true })
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 1,
  })

  if (mode === 'before') {
    await page.goto(`${hostedUrl}/search`, { waitUntil: 'domcontentloaded' })
    await page.locator('.navbar .logo').waitFor({ state: 'visible' })
    await page.waitForFunction(
      () => ![...document.querySelectorAll('.results p')]
        .some((paragraph) => paragraph.textContent?.trim().startsWith('Loading')),
      null,
      { timeout: 15000 },
    )
    const login = page.locator('.navbar nav a[href="/login"]')
    assert.equal(await login.isVisible(), false, 'Hosted mobile navbar should reproduce the hidden Login link')
    await page.screenshot({
      path: resolve(qaDirectory, 'mobile-navigation-before.png'),
      fullPage: false,
    })
    console.log('Baseline confirmed: hosted mobile navbar hides Login.')
  } else {
    assert.ok(password, 'Set QA_PASSWORD to the local test-account password')

    async function checkNoOverflow(width) {
      const measurements = await page.evaluate(() => {
        const nav = document.querySelector('.navbar nav')
        const visibleControls = [...(nav?.querySelectorAll('a, button, span') ?? [])]
          .filter((element) => getComputedStyle(element).display !== 'none')
          .map((element) => {
            const rect = element.getBoundingClientRect()
            return { left: rect.left, right: rect.right }
          })
        return {
          viewport: window.innerWidth,
          document: document.documentElement.scrollWidth,
          visibleControls,
        }
      })
      assert.ok(
        measurements.document <= width,
        `Horizontal page overflow at ${width}px: ${JSON.stringify(measurements)}`,
      )
      for (const control of measurements.visibleControls) {
        assert.ok(
          control.left >= 0 && control.right <= width,
          `Navigation control clipped at ${width}px: ${JSON.stringify(control)}`,
        )
      }
    }

    async function openMobileMenu() {
      const toggle = page.getByRole('button', { name: 'Open navigation menu' })
      await toggle.click()
      assert.equal(await page.getByRole('button', { name: 'Close navigation menu' }).getAttribute('aria-expanded'), 'true')
      const nav = page.getByRole('navigation', { name: 'Primary navigation' })
      await nav.waitFor({ state: 'visible' })
      for (const label of ['Search', 'Report Item', 'My Activity']) {
        await nav.getByRole('link', { name: label, exact: true }).waitFor({ state: 'visible' })
      }
      const loginLink = nav.getByRole('link', { name: 'Login', exact: true })
      if (await loginLink.count()) {
        await loginLink.waitFor({ state: 'visible' })
      }
      return nav
    }

    async function login(email, expectedUrl = '**/search') {
      await page.goto(`${localUrl}/login`, { waitUntil: 'networkidle' })
      await page.getByLabel('Email Address').fill(email)
      await page.getByLabel('Password').fill(password)
      await page.locator('form').getByRole('button', { name: 'Log In' }).click()
      await page.waitForURL(expectedUrl)
    }

    await page.goto(`${localUrl}/search`, { waitUntil: 'networkidle' })
    for (const width of widths) {
      await page.setViewportSize({ width, height: 844 })
      await checkNoOverflow(width)
      const toggle = page.getByRole('button', { name: 'Open navigation menu' })
      const nav = page.getByRole('navigation', { name: 'Primary navigation' })
      if (width <= 800) {
        await toggle.waitFor({ state: 'visible' })
        assert.equal(await nav.isVisible(), false, `Menu should start closed at ${width}px`)
        await openMobileMenu()
        await checkNoOverflow(width)
        if (width === 390) {
          await page.screenshot({
            path: resolve(qaDirectory, 'mobile-navigation-after.png'),
            fullPage: false,
          })
        }
        await page.getByRole('button', { name: 'Close navigation menu' }).click()
        assert.equal(await nav.isVisible(), false, `Menu toggle should close at ${width}px`)
      } else {
        await toggle.waitFor({ state: 'hidden' })
        assert.equal(await nav.isVisible(), true, 'Desktop navigation should remain visible')
        await nav.getByRole('link', { name: 'Login', exact: true }).waitFor({ state: 'visible' })
      }
    }

    await page.setViewportSize({ width: 390, height: 844 })
    const keyboardToggle = page.getByRole('button', { name: 'Open navigation menu' })
    await keyboardToggle.focus()
    await page.keyboard.press('Enter')
    assert.equal(await page.getByRole('button', { name: 'Close navigation menu' }).getAttribute('aria-expanded'), 'true')
    await page.keyboard.press('Escape')
    assert.equal(await page.getByRole('button', { name: 'Open navigation menu' }).getAttribute('aria-expanded'), 'false')
    assert.equal(await page.getByRole('button', { name: 'Open navigation menu' }).evaluate((element) => element === document.activeElement), true)
    await page.keyboard.press('Space')
    assert.equal(await page.getByRole('button', { name: 'Close navigation menu' }).getAttribute('aria-expanded'), 'true')
    await page.keyboard.press('Escape')

    await openMobileMenu()
    await page.getByRole('link', { name: 'Report Item', exact: true }).click()
    await page.waitForURL('**/report')
    assert.equal(await page.getByRole('navigation', { name: 'Primary navigation' }).isVisible(), false, 'Menu should close after navigation')

    await login('user1@university.edu')
    await page.setViewportSize({ width: 390, height: 844 })
    let nav = await openMobileMenu()
    await nav.getByText('Alice', { exact: true }).waitFor({ state: 'visible' })
    await nav.getByRole('button', { name: 'Logout', exact: true }).waitFor({ state: 'visible' })
    assert.equal(await nav.getByRole('link', { name: 'Login', exact: true }).count(), 0)
    assert.equal(await nav.getByRole('link', { name: 'Claim Review', exact: true }).count(), 0)
    await checkNoOverflow(390)
    await nav.getByRole('link', { name: 'Report Item', exact: true }).click()
    await page.waitForURL('**/report')
    assert.equal(await page.getByRole('navigation', { name: 'Primary navigation' }).isVisible(), false, 'Authenticated menu should close after navigation')

    nav = await openMobileMenu()
    await nav.getByRole('button', { name: 'Logout', exact: true }).click()
    await page.waitForURL('**/search')
    assert.equal(await page.getByRole('navigation', { name: 'Primary navigation' }).isVisible(), false, 'Menu should close after logout')

    await login('admin@university.edu', '**/admin/claims')
    await page.setViewportSize({ width: 390, height: 844 })
    nav = await openMobileMenu()
    await nav.getByRole('link', { name: 'Claim Review', exact: true }).waitFor({ state: 'visible' })
    await nav.getByRole('button', { name: 'Logout', exact: true }).waitFor({ state: 'visible' })
    await checkNoOverflow(390)

    console.log(`PASS: mobile navigation at ${widths.filter((width) => width <= 800).join(', ')}px; desktop at 1440px; logged-out, regular-user and admin links; toggle, Escape, route close, logout, and overflow checks.`)
  }
} finally {
  await browser.close()
}
