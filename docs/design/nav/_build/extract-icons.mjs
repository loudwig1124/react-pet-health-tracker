// Build-time only: inline the lucide icon geometry PetLog already uses so the
// mockups stay offline and font/network-free. No runtime dependency.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const iconsDir = path.resolve(here, '../../../../node_modules/lucide-react/dist/esm/icons')

const NAMES = [
  'layout-dashboard', 'calendar-days', 'syringe', 'file-heart', 'notebook-pen',
  'search', 'moon', 'sun', 'panel-left', 'plus', 'circle-check', 'circle-alert',
  'clock', 'history', 'paw-print', 'cat', 'dog', 'rabbit', 'chevron-down',
  'chevron-right', 'arrow-right', 'x', 'sliders-horizontal', 'calendar-check',
  'shield-check', 'stethoscope', 'notebook-text', 'sparkles', 'circle-dot',
]

const ATTR_MAP = {
  strokeWidth: 'stroke-width', strokeLinecap: 'stroke-linecap',
  strokeLinejoin: 'stroke-linejoin', fillRule: 'fill-rule', clipRule: 'clip-rule',
}
const escape = (value) => String(value).replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;')

function el([tag, attrs]) {
  const parts = []
  for (const [key, value] of Object.entries(attrs)) {
    if (key === 'key') continue
    parts.push(`${ATTR_MAP[key] ?? key}="${escape(value)}"`)
  }
  return `<${tag}${parts.length ? ' ' + parts.join(' ') : ''}/>`
}

const out = {}
for (const name of NAMES) {
  const mod = await import(path.join(iconsDir, `${name}.mjs`))
  out[name] = (mod.__iconData?.node ?? []).map(el).join('')
}
fs.writeFileSync(path.join(here, 'icons.json'), JSON.stringify(out, null, 2) + '\n')
console.log(`wrote ${Object.keys(out).length} icons`)
