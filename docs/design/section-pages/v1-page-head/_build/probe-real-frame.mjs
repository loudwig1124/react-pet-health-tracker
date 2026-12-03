import { chromium } from '@playwright/test'
import fs from 'node:fs'
const BASE = 'http://127.0.0.1:4817'
const browser = await chromium.launch()
const out = {}
for (const [w,h] of [[1440,900],[1024,768]]) {
  const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 })
  await page.goto(BASE + '/', { waitUntil: 'networkidle' })
  await page.getByTestId('sample').count().catch(()=>0)
  // first run may already be seeded in this profile
  const firstRun = await page.getByTestId('first-run-sample').count()
  if (firstRun) { await page.getByTestId('first-run-sample').click(); await page.getByTestId('app-shell').waitFor({ timeout: 20000 }) }
  await page.waitForTimeout(300)
  for (const path of ['/pets/demo-pet-bella/vaccinations','/pets/demo-pet-bella/appointments']) {
    await page.goto(BASE + path, { waitUntil: 'networkidle' })
    await page.waitForTimeout(300)
    const key = `${w}${path}`
    out[key] = await page.evaluate(() => {
      const round = (v) => Math.round(v*10)/10
      const r = (el) => { if (!el) return null; const b = el.getBoundingClientRect(); return { left: round(b.left), top: round(b.top), right: round(b.right), bottom: round(b.bottom), width: round(b.width), height: round(b.height) } }
      const s = (el) => el ? getComputedStyle(el) : null
      const res = {}
      const label = document.querySelector('label[for$="filter-status"]')
      if (label) {
        const st = s(label)
        res.label = { ...r(label), fontSize: st.fontSize, lineHeight: st.lineHeight, fontWeight: st.fontWeight, display: st.display, padding: st.padding }
        const field = label.parentElement
        res.field = { ...r(field), gap: s(field).gap, display: s(field).display }
      }
      const table = document.querySelector('[data-testid="vaccinations-table"], [data-testid="appointments-table"]')
      res.th = [...table.querySelectorAll('thead th')].map((el) => ({ text: el.textContent.replace(/\s+/g,' ').trim(), width: round(el.getBoundingClientRect().width), left: round(el.getBoundingClientRect().left) }))
      res.sortButtons = [...table.querySelectorAll('thead button')].map((el) => ({ text: el.textContent.replace(/\s+/g,' ').trim(), ariaSort: el.getAttribute('aria-sort'), th: el.closest('th')?.getAttribute('aria-sort'), color: s(el).color, fontSize: s(el).fontSize, fontWeight: s(el).fontWeight, gap: s(el).gap }))
      const card = table.closest('div')
      res.card = r(card)
      res.table = r(table)
      res.toggleGroups = [...document.querySelectorAll('[data-slot="toggle-group"]')].map((g) => ({ ...r(g), gap: s(g).gap, items: [...g.querySelectorAll('[data-slot="toggle-group-item"]')].map((el) => ({ ...r(el), text: el.textContent.trim(), state: el.getAttribute('data-state'), bg: s(el).backgroundColor, padding: s(el).padding })) }))
      res.sidebarPets = [...document.querySelectorAll('[data-testid^="sidebar-pet-"]')].map((el) => ({ ...r(el), label: el.textContent.replace(/\s+/g,' ').trim() })).slice(0,2)
      res.overline = r(document.querySelector('[data-testid="page-section"]'))
      res.nav = r(document.querySelector('[data-testid="topnav"]'))
      res.navItems = [...document.querySelectorAll('[data-testid^="topnav-"]')].map((el) => ({ key: el.getAttribute('data-testid'), ...r(el), fontSize: s(el).fontSize, padding: s(el).padding }))
      res.search = r(document.querySelector('[data-testid="header-search"]'))
      res.searchLabel = (() => { const el = document.querySelector('[data-testid="header-search"] span'); return el ? { display: s(el).display, ...r(el) } : null })()
      res.owner = r(document.querySelector('[data-testid="header-profile"]'))
      res.docScrollWidth = document.documentElement.scrollWidth
      res.marker = r(document.querySelector('[data-testid="page-toolbar"]'))
      return res
    })
  }
  await page.screenshot({ path: `/tmp/real-${w}-vaccinations.png` })
  await page.goto(BASE + '/pets/demo-pet-bella/appointments', { waitUntil: 'networkidle' })
  await page.waitForTimeout(300)
  await page.screenshot({ path: `/tmp/real-${w}-appointments.png` })
  await page.close()
}
console.log(JSON.stringify(out, null, 2))
fs.writeFileSync('/tmp/real-extended.json', JSON.stringify(out, null, 2))
await browser.close()
