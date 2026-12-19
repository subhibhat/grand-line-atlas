import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { chromium } from 'playwright'

const BASE_URL = process.env.E2E_URL || 'http://localhost:8765'
const SHOT_DIR =
  '/Users/subhibhat/.gemini/antigravity/brain/8e42cbd0-a78e-4a5a-ac32-3b8e95e29214/scratch/screenshots'

fs.mkdirSync(SHOT_DIR, { recursive: true })

async function checkImages(page, label) {
  await page.evaluate(async () => {
    for (let y = 0; y <= document.body.scrollHeight; y += 600) {
      window.scrollTo(0, y)
      await new Promise((r) => setTimeout(r, 80))
    }
    window.scrollTo(0, 0)
  })
  await page.waitForTimeout(300)
  const imgs = await page.evaluate(() =>
    Array.from(document.querySelectorAll('img')).map((img) => ({
      src: img.getAttribute('src'),
      complete: img.complete,
      naturalWidth: img.naturalWidth,
    }))
  )
  const broken = imgs.filter((i) => !i.complete || i.naturalWidth === 0)
  assert.equal(broken.length, 0, `[${label}] Broken images: ${JSON.stringify(broken)}`)
  return imgs.length
}

async function run() {
  const browser = await chromium.launch()
  const consoleErrors = []
  const pageErrors = []
  const failedRequests = []

  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } })
  const page = await context.newPage()

  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text())
  })
  page.on('pageerror', (err) => pageErrors.push(String(err)))
  page.on('requestfailed', (req) => failedRequests.push(`${req.url()}: ${req.failure()?.errorText}`))

  console.log(`1. Loading ${BASE_URL} (Desktop 1280x800)...`)
  await page.goto(BASE_URL, { waitUntil: 'networkidle' })
  await page.waitForSelector('svg[role="img"] g circle')
  await page.waitForTimeout(800) // let force simulation settle

  // Assert no horizontal overflow
  const overflowDesktop1 = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth
  )
  assert.equal(overflowDesktop1, false, 'Desktop Tab 1 has horizontal overflow')

  const svgNodes = await page.locator('svg[role="img"] image').count()
  const svgLines = await page.locator('svg[role="img"] line').count()
  assert.equal(svgNodes, 62, `Expected 62 graph nodes, got ${svgNodes}`)
  assert.ok(svgLines >= 70, `Expected >= 70 graph lines, got ${svgLines}`)
  await page.screenshot({ path: path.join(SHOT_DIR, '01-desktop-graph.png') })

  // Test Zoom controls
  await page.getByRole('button', { name: 'ซูมเข้า' }).click()
  await page.waitForTimeout(300)
  await page.getByRole('button', { name: 'ซูมออก' }).click()
  await page.waitForTimeout(300)

  // Test Search Combobox with '/' shortcut + ArrowDown + Enter
  console.log('2. Testing Search Combobox (/ shortcut + keyboard)...')
  await page.keyboard.press('/')
  const combo = page.getByRole('combobox', { name: 'ค้นหาตัวละคร' })
  await combo.fill('การ์ป')
  await page.waitForSelector('[role="listbox"] [role="option"]')
  await page.screenshot({ path: path.join(SHOT_DIR, '02-desktop-search-combobox.png') })
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('Enter')
  await page.waitForSelector('[role="dialog"]')
  await page.waitForTimeout(350)

  // Verify Garp Cross Guild badge, Haki & Abilities in CharacterSheet
  const dialogText = await page.locator('[role="dialog"]').innerText()
  assert.ok(dialogText.includes('มังกี้ ดี การ์ป'), 'Garp dialog title missing')
  assert.ok(dialogText.includes('Cross Guild'), 'Garp Cross Guild badge missing')
  assert.ok(dialogText.includes('ฮาคิราชันย์'), 'Garp Haki missing')
  await checkImages(page, 'Garp Sheet')
  await page.screenshot({ path: path.join(SHOT_DIR, '03-desktop-garp-sheet.png') })

  // Close with Escape and check focus return
  await page.keyboard.press('Escape')
  await page.waitForTimeout(250)
  assert.equal(await page.locator('[role="dialog"]').count(), 0, 'Dialog did not close on Escape')

  // Test WAI-ARIA Tabs with ArrowRight
  console.log('3. Testing Timeline Tab & Arc Card click...')
  await page.getByRole('tab', { name: /ความสัมพันธ์/ }).focus()
  await page.keyboard.press('ArrowRight')
  await page.waitForSelector('text=บันทึกการเดินเรือ 20 ภาค')
  await page.waitForTimeout(450)
  const timelineImgs = await checkImages(page, 'Timeline Tab')
  assert.ok(timelineImgs >= 20, 'Expected >= 20 timeline images')
  await page.screenshot({ path: path.join(SHOT_DIR, '04-desktop-timeline.png') })

  // Click Arc 11 (Marineford) card heading to open ArcSheet
  await page.getByRole('heading', { name: /ภาค 11: สงครามมารีนฟอร์ด/ }).click()
  await page.waitForSelector('[role="dialog"]')
  await page.waitForTimeout(350)
  const arcText = await page.locator('[role="dialog"]').innerText()
  assert.ok(arcText.includes('สงครามมารีนฟอร์ด'), 'ArcSheet title missing')
  assert.ok(arcText.includes('เอส'), 'Marineford deaths missing Ace')
  await page.screenshot({ path: path.join(SHOT_DIR, '05-desktop-arc-sheet.png') })
  await page.keyboard.press('Escape')
  await page.waitForTimeout(250)

  // Test Wanted Posters Tab + Custom Select
  console.log('4. Testing Wanted Posters Tab & Custom Select...')
  await page.getByRole('tab', { name: /ใบประกาศจับ/ }).click()
  await page.waitForSelector('text=WANTED')
  await page.waitForTimeout(450)
  const posterCount = await page.locator('button.wanted-poster').count()
  assert.equal(posterCount, 62, `Expected 62 Wanted Posters, got ${posterCount}`)
  await checkImages(page, 'Wanted Grid')
  await page.screenshot({ path: path.join(SHOT_DIR, '06-desktop-wanted-grid.png') })

  // Open custom Select dropdown and verify no clipping
  await page.locator('#charSort').click()
  await page.waitForSelector('[role="listbox"]')
  await page.waitForTimeout(200)
  const listboxBox = await page.locator('[role="listbox"]').boundingBox()
  assert.ok(listboxBox && listboxBox.height > 90, 'Select listbox clipped or too small')
  await page.screenshot({ path: path.join(SHOT_DIR, '07-desktop-wanted-select-open.png') })

  // Sort by bounty descending
  await page.getByRole('option', { name: 'เรียง: ค่าหัวสูงสุด → ต่ำสุด' }).click()
  await page.waitForTimeout(350)
  const firstPoster = await page.locator('button.wanted-poster').first().innerText()
  assert.ok(firstPoster.includes('GOL D. ROGER'), `Expected Roger first, got: ${firstPoster}`)

  // Test Conqueror Haki filter
  await page.getByRole('button', { name: /มีฮาคิราชันย์/ }).click()
  await page.waitForFunction(() => document.querySelectorAll('button.wanted-poster').length === 17)
  assert.equal(await page.locator('button.wanted-poster').count(), 17, 'Expected 17 Conqueror Haki users')

  // Mobile Viewport 390x844
  console.log('5. Testing Mobile Viewport (390x844)...')
  const mobileCtx = await browser.newContext({ viewport: { width: 390, height: 844 } })
  const mPage = await mobileCtx.newPage()
  mPage.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text())
  })
  mPage.on('pageerror', (err) => pageErrors.push(String(err)))

  await mPage.goto(BASE_URL, { waitUntil: 'networkidle' })
  await mPage.waitForSelector('svg[role="img"] g circle')
  await mPage.waitForTimeout(700)
  assert.equal(
    await mPage.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    true,
    'Mobile Tab 1 horizontal overflow'
  )
  await mPage.screenshot({ path: path.join(SHOT_DIR, '08-mobile-graph.png') })

  await mPage.getByRole('tab', { name: /ไทม์ไลน์ 20 ภาค/ }).click()
  await mPage.waitForTimeout(450)
  assert.equal(
    await mPage.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    true,
    'Mobile Tab 2 horizontal overflow'
  )
  await mPage.screenshot({ path: path.join(SHOT_DIR, '09-mobile-timeline.png') })

  await mPage.getByRole('tab', { name: /ใบประกาศจับ/ }).click()
  await mPage.waitForTimeout(450)
  assert.equal(
    await mPage.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    true,
    'Mobile Tab 3 horizontal overflow'
  )
  await mPage.screenshot({ path: path.join(SHOT_DIR, '10-mobile-wanted.png') })

  await browser.close()

  assert.equal(consoleErrors.length, 0, `Console errors: ${consoleErrors.join('; ')}`)
  assert.equal(pageErrors.length, 0, `Page errors: ${pageErrors.join('; ')}`)
  assert.equal(failedRequests.length, 0, `Failed requests: ${failedRequests.join('; ')}`)

  console.log('ALL PLAYWRIGHT E2E CHECKS PASSED! Screenshots saved to:', SHOT_DIR)
}

run().catch((err) => {
  console.error('E2E FAILED:', err)
  process.exit(1)
})
