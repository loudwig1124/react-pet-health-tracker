// t7 evidence: measure every nav link and the h1 in the Home, Appointments and
// Vaccinations states for 01 / 02 / 04, then derive the maximum horizontal
// shift of a non-active link and the nav total width change.
// Build-time only; reads the self-contained mockups from file://.
import { chromium } from '@playwright/test'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const navRoot = path.resolve(here, '..')

const DIRECTIONS = ['01-title-band', '02-weight-air', '04-scope-band']
const STATES = [
  { name: 'home', query: 'screen=home' },
  { name: 'appointments', query: 'screen=home&active=appointments' },
  { name: 'vaccinations', query: 'screen=home&active=vaccinations' },
]
const LABELS = {
  home: 'Home',
  appointments: 'Appointments',
  vaccinations: 'Vaccinations',
  records: 'Health Records',
  journal: 'Journal',
}

const round = (value) => Math.round(value * 10) / 10

const browser = await chromium.launch()
const report = { viewport: { width: 1440, height: 900 }, theme: 'light', directions: {} }

for (const direction of DIRECTIONS) {
  const html = path.join(navRoot, direction, 'index.html')
  const fileUrl = pathToFileURL(html).href
  const states = {}

  for (const state of STATES) {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto(`${fileUrl}?${state.query}`, { waitUntil: 'load' })
    await page.evaluate(() => document.fonts?.ready)
    await page.waitForTimeout(80)

    const info = await page.evaluate(() => {
      const nav = document.querySelector('.topbar [aria-label="Sections"]')
      const h1 = document.querySelector('h1')
      const navRect = nav.getBoundingClientRect()
      const h1Rect = h1.getBoundingClientRect()
      const h1Style = getComputedStyle(h1)
      const h1Range = document.createRange()
      h1Range.selectNodeContents(h1)
      const h1TextRect = h1Range.getBoundingClientRect()
      const linkEls = [...nav.querySelectorAll('[data-nav]')]
      const links = linkEls.map((el) => {
        const box = el.getBoundingClientRect()
        const style = getComputedStyle(el)
        return {
          key: el.getAttribute('data-nav'),
          label: el.querySelector('span:not(.nav-badge)')?.textContent?.trim() ?? '',
          x: Math.round(box.left * 10) / 10,
          right: Math.round(box.right * 10) / 10,
          width: Math.round(box.width * 10) / 10,
          hidden: el.hidden,
          visible: !el.hidden && box.width > 0 && style.display !== 'none',
          active: el.getAttribute('aria-current') === 'page',
          fontSize: style.fontSize,
          fontWeight: style.fontWeight,
          color: style.color,
        }
      })
      const visibleLinks = links.filter((link) => link.visible).sort((a, b) => a.x - b.x)
      const gaps = []
      for (let i = 1; i < visibleLinks.length; i += 1) {
        gaps.push(Math.round((visibleLinks[i].x - visibleLinks[i - 1].right) * 10) / 10)
      }
      const rowStart = visibleLinks.length ? visibleLinks[0].x : 0
      const rowEnd = visibleLinks.length ? visibleLinks[visibleLinks.length - 1].right : 0
      const visiblePage = [...document.querySelectorAll('[data-page]')].find((el) => !el.hidden)
      return {
        state: document.body.dataset.screen,
        h1: {
          text: h1.textContent.trim(),
          x: Math.round(h1Rect.left * 10) / 10,
          width: Math.round(h1Rect.width * 10) / 10,
          textWidth: Math.round(h1TextRect.width * 10) / 10,
          srOnly: h1.classList.contains('sr-only') || h1Rect.width <= 1,
          fontSize: h1Style.fontSize,
          fontWeight: h1Style.fontWeight,
          color: h1Style.color,
        },
        nav: {
          x: Math.round(navRect.left * 10) / 10,
          width: Math.round(navRect.width * 10) / 10,
          scrollWidth: nav.scrollWidth,
          clientWidth: nav.clientWidth,
          itemCount: visibleLinks.length,
          order: visibleLinks.map((link) => link.key),
          gaps,
          row: {
            start: Math.round(rowStart * 10) / 10,
            end: Math.round(rowEnd * 10) / 10,
            width: Math.round((rowEnd - rowStart) * 10) / 10,
            totalItemWidths: Math.round(visibleLinks.reduce((sum, link) => sum + link.width, 0) * 10) / 10,
          },
          links,
        },
        visiblePage: visiblePage?.getAttribute('data-page') ?? null,
        pageTitle: document.title,
      }
    })

    // Round to one decimal at the boundary so the JSON stays readable.
    info.nav.links = info.nav.links.map((link) => ({
      ...link,
      x: Math.round(link.x * 10) / 10,
      width: Math.round(link.width * 10) / 10,
      right: Math.round(link.right * 10) / 10,
    }))
    states[state.name] = info
    console.log(
      `${direction} ${state.name}: h1='${info.h1.text}' (x=${info.h1.x} w=${info.h1.width})` +
        ` nav(x=${info.nav.x} w=${info.nav.width}) row(w=${info.nav.row.width}) items=${info.nav.itemCount}` +
        ` order=${info.nav.order.join(',')} page=${info.visiblePage}`,
    )
    await page.close()
  }

  // Maximum shift and width change of a link that is non-active in both states.
  // For 01 the active section is the h1, so every visible nav link qualifies.
  let maxShift = { shift: 0 }
  let maxShiftAny = { shift: 0 }
  let maxWidthShift = { shift: 0 }
  const stateNames = Object.keys(states)
  for (let i = 0; i < stateNames.length; i += 1) {
    for (let j = i + 1; j < stateNames.length; j += 1) {
      const a = states[stateNames[i]]
      const b = states[stateNames[j]]
      const bByKey = new Map(b.nav.links.map((link) => [link.key, link]))
      for (const linkA of a.nav.links) {
        const linkB = bByKey.get(linkA.key)
        if (!linkB || !linkA.visible || !linkB.visible) continue
        const xShift = Math.abs(linkA.x - linkB.x)
        const widthShift = Math.abs(linkA.width - linkB.width)
        const candidate = {
          shift: Math.round(xShift * 10) / 10,
          label: linkA.label,
          key: linkA.key,
          from: stateNames[i],
          to: stateNames[j],
          fromX: linkA.x,
          toX: linkB.x,
          fromWidth: linkA.width,
          toWidth: linkB.width,
        }
        if (xShift >= maxShiftAny.shift) maxShiftAny = candidate
        if (!linkA.active && !linkB.active && xShift >= maxShift.shift) maxShift = candidate
        if (!linkA.active && !linkB.active && widthShift >= maxWidthShift.shift) {
          maxWidthShift = {
            shift: Math.round(widthShift * 10) / 10,
            label: linkA.label,
            key: linkA.key,
            from: stateNames[i],
            to: stateNames[j],
            fromWidth: linkA.width,
            toWidth: linkB.width,
          }
        }
      }
    }
  }

  const navWidths = stateNames.map((name) => states[name].nav.width)
  const rowWidths = stateNames.map((name) => states[name].nav.row.width)
  const h1Widths = stateNames.map((name) => states[name].h1.width)
  const h1TextWidths = stateNames.map((name) => states[name].h1.textWidth)
  const h1Xs = stateNames.map((name) => states[name].h1.x)
  const orderChanges = new Set(stateNames.map((name) => states[name].nav.order.join(',')))
  const itemCounts = new Set(stateNames.map((name) => states[name].nav.itemCount))

  report.directions[direction] = {
    states,
    summary: {
      maxShiftNonActive: maxShift,
      maxShiftAnyVisibleLink: maxShiftAny,
      maxWidthChangeNonActive: maxWidthShift,
      navWidths,
      navWidthChange: Math.round((Math.max(...navWidths) - Math.min(...navWidths)) * 10) / 10,
      rowWidths,
      rowWidthChange: Math.round((Math.max(...rowWidths) - Math.min(...rowWidths)) * 10) / 10,
      h1Widths,
      h1WidthChange: Math.round((Math.max(...h1Widths) - Math.min(...h1Widths)) * 10) / 10,
      h1TextWidths,
      h1TextWidthChange: Math.round((Math.max(...h1TextWidths) - Math.min(...h1TextWidths)) * 10) / 10,
      h1Xs,
      h1XChange: Math.round((Math.max(...h1Xs) - Math.min(...h1Xs)) * 10) / 10,
      orderChanges: orderChanges.size,
      itemCounts: [...itemCounts],
    },
  }
  console.log(
    `${direction} SUMMARY: max non-active shift=${maxShift.shift}px (${maxShift.label} ${maxShift.from}->${maxShift.to})` +
      ` max any=${maxShiftAny.shift}px; nav width change=${report.directions[direction].summary.navWidthChange}px` +
      ` (${navWidths.join(' / ')}); h1 width change=${report.directions[direction].summary.h1WidthChange}px` +
      ` (${h1Widths.join(' / ')}); order variants=${orderChanges.size}; item counts=${[...itemCounts].join(' / ')}`,
  )
}

await browser.close()
fs.writeFileSync(path.join(here, 'measure-active.json'), JSON.stringify(report, null, 2) + '\n')
console.log('\nwrote _build/measure-active.json')
