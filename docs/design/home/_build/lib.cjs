/**
 * Mockup tooling — shared helpers for the three Home concept mockups.
 *
 * Not part of the app. Reads the installed lucide-react icon data and the
 * shipped PetLog mark so the mockups use the real glyphs, then produces
 * self-contained HTML (inline CSS + inline SVG + a base64 mark; nothing is
 * fetched at render time).
 */
const fs = require('fs')
const path = require('path')

const REPO = path.resolve(__dirname, '../../../..')
const ICON_DIR = path.join(
  REPO,
  'node_modules/.pnpm/lucide-react@1.78.0_@types+react@19.3.0_react@19.3.1/node_modules/lucide-react/dist/esm/icons',
)

const MARK_DATA_URI =
  'data:image/png;base64,' +
  fs.readFileSync(path.join(REPO, 'public/icon-192.png')).toString('base64')

const NODE_RE = /\[\s*"(path|rect|circle|line|polyline|polygon|ellipse)"\s*,\s*\{([^}]*)\}\s*\]/g

function iconNodes(name) {
  const source = fs.readFileSync(path.join(ICON_DIR, `${name}.mjs`), 'utf8')
  const nodes = []
  for (const match of source.matchAll(NODE_RE)) {
    const tag = match[1]
    const attrs = [...match[2].matchAll(/(\w+): "([^"]*)"/g)]
      .map((attribute) => [attribute[1], attribute[2]])
      .filter(([key]) => key !== 'key')
    const rendered = attrs.map(([key, value]) => `${key}="${escapeAttr(value)}"`).join(' ')
    nodes.push(`<${tag} ${rendered}/>`)
  }
  return nodes.join('')
}

function escapeAttr(value) {
  return String(value).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')
}

/** Inline lucide icon, sized by CSS unless a size is given. */
function icon(name, { size = 16, className = '', strokeWidth = 2 } = {}) {
  return `<svg class="icon ${className}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${iconNodes(name)}</svg>`
}

/** Sanitising helper for text that could contain an ampersand. */
function esc(value) {
  return String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

/* ------------------------------------------------------------------ maths */

function round(value, precision = 2) {
  const factor = 10 ** precision
  return Math.round(value * factor) / factor
}

/** Map a value from one domain onto a range. */
function scale(value, domainMin, domainMax, rangeMin, rangeMax) {
  if (domainMax === domainMin) {
    return rangeMin
  }
  return rangeMin + ((value - domainMin) * (rangeMax - rangeMin)) / (domainMax - domainMin)
}

/** A polyline path through [x, y] pairs. */
function linePath(points) {
  return points.map(([x, y], index) => `${index === 0 ? 'M' : 'L'}${round(x)} ${round(y)}`).join(' ')
}

/** A closed area path from a line down to `baseY`. */
function areaPath(points, baseY) {
  if (points.length === 0) {
    return ''
  }
  const [firstX] = points[0]
  const [lastX] = points[points.length - 1]
  return `${linePath(points)} L${round(lastX)} ${round(baseY)} L${round(firstX)} ${round(baseY)} Z`
}

/** A bar with rounded top corners and a square base (the chart bar shape). */
function barPath(x, y, width, height, radius = 3) {
  const r = Math.min(radius, width / 2, height)
  return [
    `M${round(x)} ${round(y + height)}`,
    `L${round(x)} ${round(y + r)}`,
    `Q${round(x)} ${round(y)} ${round(x + r)} ${round(y)}`,
    `L${round(x + width - r)} ${round(y)}`,
    `Q${round(x + width)} ${round(y)} ${round(x + width)} ${round(y + r)}`,
    `L${round(x + width)} ${round(y + height)}`,
    'Z',
  ].join(' ')
}

/** An open arc for a progress ring, starting at 12 o'clock, clockwise. */
function arcPath(cx, cy, radius, fraction) {
  const clamped = Math.max(0, Math.min(1, fraction))
  const angle = clamped * Math.PI * 2
  const startX = cx
  const startY = cy - radius
  const endX = cx + radius * Math.sin(angle)
  const endY = cy - radius * Math.cos(angle)
  const largeArc = clamped > 0.5 ? 1 : 0
  return `M${round(startX)} ${round(startY)} A${radius} ${radius} 0 ${largeArc} 1 ${round(endX)} ${round(endY)}`
}

/** A five-point star-free dot with a soft halo — reused by the lanes. */
function dot(cx, cy, radius, className = '') {
  return `<circle class="${className}" cx="${round(cx)}" cy="${round(cy)}" r="${round(radius)}"/>`
}

module.exports = {
  REPO,
  MARK_DATA_URI,
  icon,
  iconNodes,
  esc,
  round,
  scale,
  linePath,
  areaPath,
  barPath,
  arcPath,
  dot,
}
