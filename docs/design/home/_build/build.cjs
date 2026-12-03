/**
 * Builds the three self-contained Home concept mockups.
 *
 *   node docs/design/home/_build/build.cjs
 *
 * Writes docs/design/home/<concept>/index.html. Every file inlines its CSS,
 * maps, icons and the brand mark; nothing is fetched at render time.
 */
const fs = require('fs')
const path = require('path')

const { document } = require('./base.cjs')

const CONCEPTS = [require('./concept-kpi.cjs'), require('./concept-week.cjs'), require('./concept-pets.cjs')]

for (const concept of CONCEPTS) {
  const dir = path.resolve(__dirname, '..', concept.id)
  fs.mkdirSync(path.join(dir, 'screenshots'), { recursive: true })
  const html = document({
    title: concept.title,
    css: concept.css,
    body: concept.body,
    active: 'home',
  })
  fs.writeFileSync(path.join(dir, 'index.html'), html)
  console.log(`wrote ${path.join(dir, 'index.html')} (${(html.length / 1024).toFixed(1)} kB)`)
}
