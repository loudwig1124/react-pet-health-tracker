// Evidence for direction 04: measured widths, nav levelling, aria-current,
// the scope h1, and the 1024 expanded/collapsed fitting. Build-time only.
import { chromium } from '@playwright/test'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const html = path.join(here, '..', '04-scope-band', 'index.html')
const fileUrl = pathToFileURL(html).href

const STATES = [
  { name: 'home-1440', width: 1440, height: 900, query: 'screen=home' },
  { name: 'pet-1440', width: 1440, height: 900, query: 'screen=pet' },
  { name: 'home-1024-collapsed', width: 1024, height: 768, query: 'screen=home&sidebar=rail' },
  { name: 'home-1024-expanded', width: 1024, height: 768, query: 'screen=home' },
  { name: 'pet-1024-collapsed', width: 1024, height: 768, query: 'screen=pet&sidebar=rail' },
  { name: 'pet-1024-expanded', width: 1024, height: 768, query: 'screen=pet' },
  { name: 'home-1440-hover', width: 1440, height: 900, query: 'screen=home&hover=appointments' },
]

const browser = await chromium.launch()
const report = []

for (const state of STATES) {
  const page = await browser.newPage({
    viewport: { width: state.width, height: state.height },
    deviceScaleFactor: 1,
  })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto(`${fileUrl}?${state.query}`, { waitUntil: 'load' })
  await page.evaluate(() => document.fonts?.ready)
  await page.waitForTimeout(100)

  const metrics = await page.evaluate(() => {
    const rect = (selector) => {
      const el = document.querySelector(selector)
      if (!el) return null
      const box = el.getBoundingClientRect()
      return {
        left: Math.round(box.left),
        right: Math.round(box.right),
        width: Math.round(box.width),
        height: Math.round(box.height),
      }
    }
    const style = (el) => {
      if (!el) return null
      const computed = getComputedStyle(el)
      const box = el.getBoundingClientRect()
      return {
        fontSize: computed.fontSize,
        fontWeight: computed.fontWeight,
        color: computed.color,
        width: Math.round(box.width),
        display: computed.display,
      }
    }
    const nav = document.querySelector('.scope-nav')
    const left = document.querySelector('.scope-left')
    const right = document.querySelector('.scope-right')
    const band = document.querySelector('.scope-band')
    const links = [...document.querySelectorAll('.scope-nav .nav-item')]
    const currentLinks = links.filter((el) => el.getAttribute('aria-current') === 'page')
    const h1 = document.querySelector('h1')
    const navLabels = links.map((el) => el.textContent.trim().replace(/\s+/g, ' '))
    const toggleInBand = document.querySelectorAll('.topbar .js-sidebar-toggle').length
    const toggleInSidebar = document.querySelectorAll('.sidebar .js-sidebar-toggle').length
    const homeAction = document.querySelector('.home-action')
    const addVaccination = document.querySelector('.toolbar-add')
    const homeDate = document.querySelector('.home-date')
    const contentHeadings = document.querySelectorAll('.content h1').length
    const overline = document.querySelector('.scope-overline')
    const rectOrNull = (el) => {
      if (!el) return null
      const box = el.getBoundingClientRect()
      return { width: Math.round(box.width), height: Math.round(box.height) }
    }
    const navRect = nav?.getBoundingClientRect()
    const rightRect = right?.getBoundingClientRect()
    const leftRect = left?.getBoundingClientRect()
    return {
      screen: document.body.dataset.screen,
      sidebarMode: document.querySelector('.app').classList.contains('is-rail')
        ? 'collapsed (72 px rail)'
        : 'expanded (240 px)',
      viewport: { width: window.innerWidth, height: window.innerHeight },
      band: rect('.scope-band'),
      bandScrollWidth: band?.scrollWidth,
      bandClientWidth: band?.clientWidth,
      left: rectOrNull(left),
      nav: rectOrNull(nav),
      right: rectOrNull(right),
      navScrollWidth: nav?.scrollWidth,
      navClientWidth: nav?.clientWidth,
      docScrollWidth: document.documentElement.scrollWidth,
      zonesOverlap:
        navRect && leftRect && rightRect
          ? Math.max(0, leftRect.right - navRect.left, navRect.right - rightRect.left)
          : null,
      gapRight: navRect && rightRect ? Math.round(rightRect.left - navRect.right) : null,
      h1: { text: h1?.textContent.trim(), style: style(h1) },
      overline: {
        text: overline?.textContent.trim(),
        visible: overline ? getComputedStyle(overline).display !== 'none' && overline.getBoundingClientRect().width > 0 : false,
      },
      navLabels,
      h1RepeatsNavLabel: h1 ? navLabels.includes(h1.textContent.trim()) : null,
      navItemCount: links.length,
      navItemsVisible: links.every((el) => el.getBoundingClientRect().width > 0),
      nav: rectOrNull(nav),
      navItemStyles: links.map((el) => {
        const computed = getComputedStyle(el)
        const box = el.getBoundingClientRect()
        return {
          label: el.textContent.trim().replace(/\s+/g, ' '),
          fontSize: computed.fontSize,
          fontWeight: computed.fontWeight,
          color: computed.color,
          width: Math.round(box.width),
          current: el.getAttribute('aria-current'),
          hoverClass: el.classList.contains('is-hover'),
          visible: box.width > 0,
        }
      }),
      currentCount: currentLinks.length,
      contentHeadings,
      toggleInBand,
      toggleInSidebar,
      homeAction: rectOrNull(homeAction),
      addVaccination: rectOrNull(addVaccination),
      homeDate: rectOrNull(homeDate),
    }
  })

  report.push({ state: state.name, ...metrics })
  console.log(
    `${state.name}: ${metrics.sidebarMode} | band inner=${metrics.band?.width} nav=${metrics.nav?.width}` +
      ` left=${metrics.left?.width} right=${metrics.right?.width} gapRight=${metrics.gapRight}` +
      ` overlap=${metrics.zonesOverlap} navScroll=${metrics.navScrollWidth}/${metrics.navClientWidth}` +
      ` h1=${metrics.h1.text} overlineVisible=${metrics.overline.visible} links=${metrics.navItemCount}` +
      ` ariaCurrent=${metrics.currentCount} toggleBand=${metrics.toggleInBand} toggleSidebar=${metrics.toggleInSidebar}` +
      ` contentH1=${metrics.contentHeadings}`,
  )
  await page.close()
}

await browser.close()
fs.writeFileSync(path.join(here, 'measure-04.json'), JSON.stringify(report, null, 2) + '\n')
console.log('\nwrote _build/measure-04.json')
