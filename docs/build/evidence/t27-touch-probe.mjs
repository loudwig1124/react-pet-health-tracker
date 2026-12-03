// t27 supplementary probe: precise touch sizes for the controls that the route
// walk did not catch (offscreen Home calendar, sheets, filter rows) and the
// desktop table-card tops for the pre-mobile delta.
import { chromium } from '@playwright/test'
import fs from 'node:fs'
const BASE = process.env.APP_URL ?? 'http://127.0.0.1:4641'
const browser = await chromium.launch()
const out = { task: 't27-touch-probe', capturedAt: new Date().toISOString(), sheet: {}, homeCalendar: {}, filters: {}, desktopCardTops: {} }

const measure = (page, selector) =>
  page.evaluate((selector) => {
    const root = document.querySelector(selector)
    if (root === null) return []
    return [...root.querySelectorAll('a,button,input,select,textarea,[role="button"]')]
      .filter((element) => {
        const style = getComputedStyle(element)
        if (style.display === 'none' || style.visibility === 'hidden') return false
        const rect = element.getBoundingClientRect()
        return rect.width > 0 && rect.height > 0
      })
      .map((element) => {
        const rect = element.getBoundingClientRect()
        return {
          tag: element.tagName.toLowerCase(),
          testid: element.getAttribute('data-testid') ?? null,
          label: (element.getAttribute('aria-label') ?? element.textContent ?? '').replaceAll(/\s+/gu, ' ').trim().slice(0, 40),
          width: Math.round(rect.width * 10) / 10,
          height: Math.round(rect.height * 10) / 10,
        }
      })
  }, selector)

// 390 light mobile
{
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true })
  const page = await context.newPage()
  page.setDefaultTimeout(30000)
  await page.goto(`${BASE}/`)
  await page.getByTestId('first-run').waitFor()
  await page.getByTestId('first-run-sample').click()
  await page.getByTestId('dashboard-overview').waitFor()
  await page.waitForTimeout(600)
  await page.getByTestId('home-calendar').scrollIntoViewIfNeeded()
  await page.waitForTimeout(300)
  const dayButtons = await page.evaluate(() => {
    const cal = document.querySelector('[data-testid="home-calendar"] [data-testid="appointments-calendar"]')
    return [...(cal?.querySelectorAll('button') ?? [])]
      .filter((b) => /day|, 20\d\d/.test(b.getAttribute('aria-label') ?? ''))
      .slice(0, 4)
      .map((b) => { const r = b.getBoundingClientRect(); return { label: (b.getAttribute('aria-label') ?? '').slice(0, 30), width: Math.round(r.width * 10) / 10, height: Math.round(r.height * 10) / 10 } })
  })
  out.homeCalendar = { dayButtons, nav: await page.evaluate(() => { const b = [...document.querySelectorAll('[data-testid="home-calendar"] button')].find((x) => x.getAttribute('aria-label') === 'Go to the Next Month'); if (!b) return null; const r = b.getBoundingClientRect(); return { width: Math.round(r.width * 10) / 10, height: Math.round(r.height * 10) / 10 } }) }

  // Filter rows on each list.
  for (const [route] of [['/vaccinations', '[data-testid="vaccinations-cards"]'], ['/appointments', '[data-testid="appointments-cards"]'], ['/records', '[data-testid="records-cards"]'], ['/journal', '[data-testid="journal-feed"]'], ['/pets', '[data-testid="pets-page"]']]) {
    await page.goto(`${BASE}${route}`)
    await page.getByTestId('mobile-top-bar').waitFor()
    await page.waitForTimeout(500)
    out.filters[route] = await measure(page, '[data-testid="page-secondary"]')
  }

  // Vaccination actions sheet + edit form sheet.
  await page.goto(`${BASE}/vaccinations`)
  await page.getByTestId('vaccinations-cards').waitFor()
  await page.waitForTimeout(400)
  const firstCard = page.locator('[data-testid^="vaccination-card-"]').first()
  await firstCard.click()
  await page.getByTestId('vaccination-actions-dialog').waitFor()
  await page.waitForTimeout(300)
  out.sheet.vaccinationActions = await measure(page, '[data-testid="vaccination-actions-dialog"]')
  await page.getByTestId('vaccination-form').waitFor().catch(() => {})
  // open the edit form if an edit action exists
  const edit = page.locator('[data-testid^="vaccination-manage-edit-"]').first()
  if (await edit.count()) {
    await edit.click()
    await page.getByTestId('vaccination-form').waitFor()
    await page.waitForTimeout(300)
    out.sheet.vaccinationForm = await measure(page, '[data-testid="vaccination-form"]')
    await page.keyboard.press('Escape')
  } else {
    await page.keyboard.press('Escape')
  }

  // Record form sheet.
  await page.goto(`${BASE}/records`)
  await page.getByTestId('records-cards').waitFor()
  await page.waitForTimeout(400)
  await page.getByTestId('record-add').click()
  await page.getByTestId('record-form').waitFor()
  await page.waitForTimeout(300)
  out.sheet.recordForm = await measure(page, '[data-testid="record-form"]')

  // Booking form sheet.
  await page.goto(`${BASE}/appointments`)
  await page.getByTestId('appointments-cards').waitFor()
  await page.waitForTimeout(400)
  await page.getByTestId('appointment-book').click()
  await page.getByTestId('booking-form').waitFor()
  await page.waitForTimeout(300)
  out.sheet.bookingForm = await measure(page, '[data-testid="booking-form"]')
  await context.close()
}

// 1440 desktop: table card tops (pre-mobile deltas)
{
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } })
  const page = await context.newPage()
  page.setDefaultTimeout(30000)
  await page.goto(`${BASE}/`)
  await page.getByTestId('first-run').waitFor()
  await page.getByTestId('first-run-sample').click()
  await page.getByTestId('app-shell').waitFor()
  await page.waitForTimeout(500)
  const cardTop = (selector) =>
    page.evaluate((selector) => {
      const table = document.querySelector(selector)
      if (table === null) return null
      const card = table.closest('[class*="rounded-xl"]') ?? table.parentElement
      const rect = card?.getBoundingClientRect()
      return rect ? { top: Math.round(rect.top * 10) / 10, left: Math.round(rect.left * 10) / 10, width: Math.round(rect.width * 10) / 10, height: Math.round(rect.height * 10) / 10 } : null
    }, selector)
  await page.goto(`${BASE}/pets/demo-pet-bella/vaccinations`)
  await page.getByTestId('vaccinations-table').waitFor()
  out.desktopCardTops.vaccinations = await cardTop('[data-testid="vaccinations-table"]')
  await page.goto(`${BASE}/pets/demo-pet-bella/appointments`)
  await page.getByTestId('appointments-table').waitFor()
  out.desktopCardTops.appointments = await cardTop('[data-testid="appointments-table"]')
  await context.close()
}

fs.writeFileSync('docs/build/evidence/t27-touch-probe.json', JSON.stringify(out, null, 2) + '\n')
console.log(JSON.stringify(out, null, 2))
await browser.close()
