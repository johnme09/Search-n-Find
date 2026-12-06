import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { mkdir } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { randomUUID } from 'node:crypto'

const require = createRequire(new URL('../frontend/package.json', import.meta.url))
const { chromium } = require('playwright')
const evidenceDir = dirname(fileURLToPath(import.meta.url))
const baseUrl = process.env.BASE_URL ?? 'http://localhost:4000'
const uniqueId = randomUUID()
const itemName = `QA Sample Item ${uniqueId.slice(0, 8)}`
const testEmail = `qa-${uniqueId}@example.com`
const temporaryPassword = `QA-${randomUUID()}-T9!`

async function main() {
  await mkdir(evidenceDir, { recursive: true })
  const browser = await chromium.launch({ headless: true })

  try {
    const page = await browser.newPage()
    await page.goto(`${baseUrl}/login`)
    await page.getByRole('button', { name: 'Register' }).click()

    await page.getByLabel('Email Address').waitFor({ state: 'visible' })
    assert.match(
      await page.locator('.auth-header').innerText(),
      /campus visitors can register using a personal email address/i,
      'Registration page should explain personal-email registration for campus visitors',
    )
    await page.screenshot({
      path: join(evidenceDir, 'visitor-registration.png'),
      fullPage: true,
    })

    await page.getByLabel('Full Name').fill('QA Visitor')
    await page.getByLabel('Email Address').fill(testEmail)
    await page.getByLabel('Password', { exact: true }).fill(temporaryPassword)
    await page.getByLabel('Confirm Password').fill(temporaryPassword)
    await page.getByRole('button', { name: 'Create Account' }).click()
    await page.waitForURL('**/search')

    const role = await page.evaluate(() => {
      const user = JSON.parse(localStorage.getItem('user') || 'null')
      return user?.role
    })
    assert.equal(role, 'user', 'New test account should have ordinary user permissions')

    await page.goto(`${baseUrl}/report`)
    await page.getByLabel('Item Name').fill(itemName)
    await page.getByLabel('Category').selectOption('Other')
    await page.getByLabel('Location').selectOption('ETCS')
    await page.getByLabel('Date').fill(new Date().toISOString().slice(0, 10))
    await page.getByLabel('Description').fill('Fictional QA sample item for photo upload verification.')

    const pngDataUrl = await page.evaluate(() => {
      const canvas = document.createElement('canvas')
      canvas.width = 360
      canvas.height = 240
      const context = canvas.getContext('2d')
      if (!context) throw new Error('Canvas is unavailable')
      context.fillStyle = '#e8f2ff'
      context.fillRect(0, 0, canvas.width, canvas.height)
      context.fillStyle = '#245b9e'
      context.fillRect(30, 30, 300, 180)
      context.fillStyle = '#ffffff'
      context.font = 'bold 32px sans-serif'
      context.fillText('QA SAMPLE', 75, 135)
      return canvas.toDataURL('image/png')
    })
    const imageBuffer = Buffer.from(pngDataUrl.split(',')[1], 'base64')
    assert.ok(imageBuffer.length < 5 * 1024 * 1024, 'Sample PNG must be under 5 MB')
    await page.locator('#photo').setInputFiles({
      name: 'qa-sample-item.png',
      mimeType: 'image/png',
      buffer: imageBuffer,
    })
    await page.getByRole('button', { name: 'Submit Report' }).click()
    await page.getByRole('heading', { name: 'Report Submitted' }).waitFor()
    await page.getByRole('button', { name: 'View Item' }).click()
    await page.waitForURL(/\/items\/[^/]+$/)

    const detailImage = page.locator('.item-photo img')
    await detailImage.waitFor({ state: 'visible' })
    await page.waitForFunction(
      () => {
        const image = document.querySelector('.item-photo img')
        return image instanceof HTMLImageElement && image.complete && image.naturalWidth > 0
      },
    )
    await page.screenshot({
      path: join(evidenceDir, 'item-details-photo.png'),
      fullPage: true,
    })

    await page.reload()
    await page.waitForFunction(() => {
      const image = document.querySelector('.item-photo img')
      return image instanceof HTMLImageElement && image.complete && image.naturalWidth > 0
    })

    const locationQueries = []
    page.on('request', (request) => {
      const url = new URL(request.url())
      if (url.pathname.endsWith('/items') && url.searchParams.has('location')) {
        locationQueries.push(url.searchParams.get('location'))
      }
    })
    await page.goto(`${baseUrl}/search`)
    await page.getByLabel('Filter by location').selectOption('ETCS')

    const itemCard = page.locator('.item-card').filter({ hasText: itemName })
    await itemCard.waitFor({ state: 'visible' })
    assert.ok(
      locationQueries.includes('ETCS'),
      'Location filter request should send the exact saved value ETCS',
    )
    const searchImage = itemCard.locator('img')
    await searchImage.waitFor({ state: 'visible' })
    await page.waitForFunction(
      (name) => {
        const card = [...document.querySelectorAll('.item-card')]
          .find((element) => element.textContent?.includes(name))
        const image = card?.querySelector('img')
        return image instanceof HTMLImageElement && image.complete && image.naturalWidth > 0
      },
      itemName,
    )
    await page.screenshot({
      path: join(evidenceDir, 'search-item-photo.png'),
      fullPage: true,
    })
    await page.screenshot({
      path: join(evidenceDir, 'location-filtering.png'),
      fullPage: true,
    })

    await page.reload()
    await page.getByLabel('Filter by location').selectOption('ETCS')
    const refreshedCard = page.locator('.item-card').filter({ hasText: itemName })
    await refreshedCard.waitFor({ state: 'visible' })
    await page.waitForFunction(
      (name) => {
        const card = [...document.querySelectorAll('.item-card')]
          .find((element) => element.textContent?.includes(name))
        const image = card?.querySelector('img')
        return image instanceof HTMLImageElement && image.complete && image.naturalWidth > 0
      },
      itemName,
    )

    console.log('PASS: visitor registration, ordinary-user role, image upload/display, refresh, and exact location filtering.')
    console.log('Screenshots saved: visitor-registration.png, location-filtering.png, search-item-photo.png, item-details-photo.png')
  } finally {
    await browser.close()
  }
}

main().catch((error) => {
  console.error(`QA automation did not complete: ${error.message}`)
  process.exitCode = 1
})
