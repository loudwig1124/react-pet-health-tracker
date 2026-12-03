/**
 * Shared PetLog shell for the three Home mockups.
 *
 * Structure and metrics are today's app shell (03 §1): 240 px sidebar, 64 px
 * header, 24 px page gutter, 16 px card radius. The one deliberate baseline
 * change is the active-section treatment: weight + accent rule instead of the
 * accent-soft pill, because the owner's brief names the filled pill — the nav
 * explores that separately; all three Home concepts share this baseline so the
 * only variable between them is Home.
 */
const { icon, MARK_DATA_URI } = require('./lib.cjs')

/* ------------------------------------------------------------------ tokens */

const TOKENS = `
:root {
  color-scheme: light;
  --paper: #faf8f5;
  --surface: #ffffff;
  --paper-raised: #f5f1eb;
  --ink: #1b1a18;
  --secondary-text: #6b6660;
  --hairline: #ece7e1;
  --brand-accent: #0e6b5f;
  --accent-soft: #e7f0ef;
  --status-overdue: #b3261e;
  --status-overdue-soft: #fcebea;
  --status-due-soon: #a16000;
  --status-due-soon-soft: #fdf3e3;
  --status-up-to-date: #2f6b3f;
  --status-up-to-date-soft: #eaf3ec;
  --status-neutral: #6b6660;
  --ring: var(--brand-accent);
  --radius: 10px;
  --radius-card: 16px;
  --shadow-card: 0 1px 2px rgb(0 0 0 / 0.03);
  --font-sans: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
}
:root.dark {
  color-scheme: dark;
  --paper: #14171a;
  --surface: #1d2227;
  --paper-raised: #262c32;
  --ink: #f4f1ec;
  --secondary-text: #a9a39b;
  --hairline: #2e343a;
  --brand-accent: #57c7b6;
  --accent-soft: #1b4a44;
  --status-overdue: #ff7a70;
  --status-overdue-soft: #3a211f;
  --status-due-soon: #f2b24e;
  --status-due-soon-soft: #3a2d16;
  --status-up-to-date: #74d18f;
  --status-up-to-date-soft: #17331f;
  --status-neutral: #a9a39b;
  --ring: var(--brand-accent);
  --shadow-card: 0 1px 2px rgb(0 0 0 / 0.45);
}
`

/* -------------------------------------------------------------------- base */

const BASE_CSS = `
* { box-sizing: border-box; }
html, body { height: 100%; }
body {
  margin: 0;
  background: var(--paper);
  color: var(--ink);
  font-family: var(--font-sans);
  font-size: 14px;
  line-height: 20px;
  -webkit-font-smoothing: antialiased;
  text-rendering: optimizeLegibility;
  overflow: hidden;
}
a { color: inherit; text-decoration: none; }
button { font: inherit; color: inherit; background: none; border: 0; padding: 0; cursor: pointer; }
ul, ol { margin: 0; padding: 0; list-style: none; }
h1, h2, h3, p, figure { margin: 0; }
svg { display: block; }
.icon { flex: 0 0 auto; }
:focus-visible { outline: 2px solid var(--ring); outline-offset: 2px; }

.t-overline {
  font-size: 11px;
  line-height: 14px;
  font-weight: 700;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--secondary-text);
}
.t-title { font-size: 24px; line-height: 30px; font-weight: 600; letter-spacing: -0.01em; }
.t-heading { font-size: 17px; line-height: 24px; font-weight: 600; }
.t-body { font-size: 14px; line-height: 20px; }
.t-small { font-size: 13px; line-height: 18px; }
.t-caption { font-size: 12px; line-height: 16px; }
.t-stat {
  font-size: 28px;
  line-height: 32px;
  font-weight: 700;
  letter-spacing: -0.01em;
  font-variant-numeric: tabular-nums;
}
.num { font-variant-numeric: tabular-nums; }
.muted { color: var(--secondary-text); }
.strong { font-weight: 600; }
.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
  border: 0;
}
.when-empty { display: none !important; }
html[data-scenario='empty'] .when-empty { display: revert !important; }
html[data-scenario='empty'] .when-populated { display: none !important; }
html[data-scenario='empty'] .when-empty.block { display: block !important; }
html[data-scenario='empty'] .when-empty.flex { display: flex !important; }
html[data-scenario='empty'] .when-empty.grid { display: grid !important; }
html[data-scenario='empty'] .nav-badge { display: none !important; }

/* ------------------------------------------------------------------- shell */

.shell { display: flex; height: 100vh; width: 100%; overflow: hidden; }
.sidebar {
  width: 240px;
  flex: 0 0 240px;
  height: 100vh;
  background: var(--paper);
  border-right: 1px solid var(--hairline);
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
.sidebar-brand {
  height: 64px;
  flex: 0 0 64px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 0 16px;
  border-bottom: 1px solid var(--hairline);
}
.brand-link { display: flex; align-items: center; gap: 10px; min-width: 0; border-radius: 6px; }
.brand-mark { width: 32px; height: 32px; flex: 0 0 auto; background: url("${MARK_DATA_URI}") center / contain no-repeat; }
.wordmark { display: inline-flex; align-items: baseline; font-size: 17px; letter-spacing: -0.01em; line-height: 1; }
.wordmark-pet { font-weight: 400; color: var(--ink); }
.wordmark-log { font-weight: 700; color: var(--brand-accent); }
.icon-btn {
  width: 32px;
  height: 32px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: var(--radius);
  color: var(--ink);
  transition: background 120ms cubic-bezier(0.2, 0, 0, 1);
}
.icon-btn:hover { background: var(--paper-raised); }
.sidebar-body { display: flex; flex-direction: column; min-height: 0; flex: 1; }
.sidebar-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 16px 16px 8px; }
.sidebar-all { font-size: 12px; line-height: 16px; color: var(--secondary-text); border-radius: 4px; }
.sidebar-all:hover { color: var(--ink); }
.pet-list { display: flex; flex-direction: column; gap: 4px; padding: 0 16px; overflow-y: auto; scrollbar-width: none; }
.pet-list::-webkit-scrollbar { display: none; }
.pet-row {
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 48px;
  padding: 6px 8px;
  border-radius: 8px;
  color: var(--ink);
  transition: background 120ms cubic-bezier(0.2, 0, 0, 1);
}
.pet-row:hover { background: var(--paper-raised); }
.pet-avatar {
  position: relative;
  width: 32px;
  height: 32px;
  flex: 0 0 auto;
  border-radius: 999px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
}
.pet-avatar .species { position: absolute; opacity: 0.3; width: 16px; height: 16px; }
.pet-avatar .initial { position: relative; font-size: 12px; line-height: 16px; font-weight: 600; font-variant-numeric: tabular-nums; }
.tint-dog { background: var(--accent-soft); color: var(--brand-accent); }
.tint-cat { background: var(--status-due-soon-soft); color: var(--status-due-soon); }
.tint-rabbit { background: var(--paper-raised); color: var(--ink); }
.pet-copy { display: flex; flex-direction: column; min-width: 0; line-height: 1.2; }
.pet-name { font-size: 13px; font-weight: 500; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.pet-status { display: flex; align-items: center; gap: 4px; margin-top: 3px; font-size: 12px; line-height: 16px; color: var(--secondary-text); }
.pet-status span { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.status-dot { width: 6px; height: 6px; flex: 0 0 auto; border-radius: 999px; background: var(--status-neutral); }
.dot-overdue { background: var(--status-overdue); }
.dot-due-soon { background: var(--status-due-soon); }
.dot-up-to-date { background: var(--status-up-to-date); }
.sidebar-empty { padding: 4px 8px 0; font-size: 12px; line-height: 16px; color: var(--secondary-text); }
.add-pet {
  margin: 10px 16px 16px;
  height: 36px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  border: 1px solid var(--hairline);
  border-radius: var(--radius);
  font-size: 13px;
  font-weight: 500;
  color: var(--ink);
  transition: background 120ms cubic-bezier(0.2, 0, 0, 1);
}
.add-pet:hover { background: var(--paper-raised); }

.main { flex: 1; min-width: 0; height: 100vh; display: flex; flex-direction: column; }
.header {
  height: 64px;
  flex: 0 0 64px;
  z-index: 30;
  background: var(--paper);
  border-bottom: 1px solid var(--hairline);
  display: flex;
  align-items: center;
}
.header-inner { display: flex; align-items: center; gap: 12px; width: 100%; min-width: 0; padding: 0 24px; }
.sections { display: flex; align-items: center; gap: 2px; flex: 1; min-width: 0; }
.nav-item {
  position: relative;
  height: 36px;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 0 10px;
  border-radius: 8px;
  font-size: 13px;
  line-height: 18px;
  color: var(--secondary-text);
  white-space: nowrap;
  transition: color 120ms cubic-bezier(0.2, 0, 0, 1);
}
.nav-item .icon { opacity: 0.7; transition: opacity 120ms; }
.nav-item:hover { color: var(--ink); }
.nav-item:hover .icon { opacity: 1; }
.nav-item[aria-current='page'] { color: var(--ink); font-weight: 600; }
.nav-item[aria-current='page'] .icon { opacity: 1; }
.nav-item[aria-current='page']::after {
  content: '';
  position: absolute;
  left: 10px;
  right: 10px;
  bottom: 2px;
  height: 2px;
  border-radius: 999px;
  background: var(--brand-accent);
}
.nav-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: 16px;
  min-width: 16px;
  padding: 0 4px;
  margin-left: 1px;
  border-radius: 999px;
  background: var(--status-overdue);
  color: #fff;
  font-size: 10px;
  line-height: 1;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}
:root.dark .nav-badge { color: #0b0f10; }
.header-actions { display: flex; align-items: center; gap: 6px; flex: 0 0 auto; }
.search {
  height: 36px;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 0 10px;
  border: 1px solid var(--hairline);
  border-radius: var(--radius);
  background: var(--surface);
  font-size: 13px;
  color: var(--ink);
  transition: background 120ms;
}
.search:hover { background: var(--paper-raised); }
.search .icon { color: var(--secondary-text); }
.theme-toggle {
  width: 36px;
  height: 36px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: 1px solid var(--hairline);
  border-radius: var(--radius);
  background: var(--surface);
  color: var(--ink);
}
.theme-toggle:hover { background: var(--paper-raised); }
.theme-toggle .icon-sun { display: none; }
:root.dark .theme-toggle .icon-sun { display: block; }
:root.dark .theme-toggle .icon-moon { display: none; }
.avatar-btn {
  width: 36px;
  height: 36px;
  border-radius: 999px;
  background: var(--accent-soft);
  color: var(--brand-accent);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 13px;
  font-weight: 600;
}
.app-scroll { flex: 1; min-height: 0; overflow-y: auto; overflow-x: clip; scrollbar-width: none; }
.app-scroll::-webkit-scrollbar { display: none; }
.content { padding: 24px; }
.page-scenario { display: flex; flex-direction: column; gap: 16px; min-width: 0; }
.narrow-only { display: none !important; }
@media (max-width: 1199px) {
  .wide-only { display: none !important; }
  .narrow-only { display: revert !important; }
}
@media (max-width: 1279px) {
  .nav-item .icon { display: none; }
  .nav-item { padding: 0 8px; }
  .nav-item[aria-current='page']::after { left: 8px; right: 8px; }
  .search { width: 36px; padding: 0; justify-content: center; }
  .search span { display: none; }
}
@media (max-width: 1023px) {
  .content { padding: 16px; }
}

/* --------------------------------------------------------------- primitives */

.card { background: var(--surface); border: 1px solid var(--hairline); border-radius: var(--radius-card); }
.card-head { display: flex; align-items: center; justify-content: space-between; gap: 16px; padding: 14px 16px 0; }
.card-head-left { display: flex; align-items: baseline; gap: 8px; min-width: 0; }
.card-link { display: inline-flex; align-items: center; gap: 4px; font-size: 12px; line-height: 16px; color: var(--brand-accent); border-radius: 4px; }
.card-link:hover { text-decoration: underline; text-underline-offset: 2px; }
.count { font-size: 12px; line-height: 16px; color: var(--secondary-text); font-variant-numeric: tabular-nums; }
.hairline { height: 1px; background: var(--hairline); border: 0; margin: 0; }

.row-link {
  display: flex;
  align-items: center;
  gap: 10px;
  border-radius: 8px;
  transition: background 120ms cubic-bezier(0.2, 0, 0, 1);
}
.row-link:hover { background: var(--paper-raised); }
.row-link .trail { color: var(--secondary-text); transition: color 120ms, transform 120ms; }
.row-link:hover .trail { color: var(--brand-accent); transform: translateX(2px); }
.status-text { font-weight: 600; }
.status-overdue { color: var(--status-overdue); }
.status-due-soon { color: var(--status-due-soon); }
.status-up-to-date { color: var(--status-up-to-date); }

.chart text { font-family: var(--font-sans); font-size: 11px; fill: var(--secondary-text); font-variant-numeric: tabular-nums; }
.chart .grid { stroke: var(--hairline); stroke-width: 1; }
.chart .baseline { stroke: var(--hairline); stroke-width: 1; }
.chart .label { fill: var(--secondary-text); }
.chart .value { fill: var(--ink); font-weight: 600; }
.chart .bar-later { fill: var(--brand-accent); opacity: 0.4; }
.chart .bar-soon { fill: var(--status-due-soon); }
.chart .bar-overdue { fill: var(--status-overdue); }
.chart .bar-empty { stroke: var(--hairline); stroke-width: 1; stroke-dasharray: 2 3; fill: none; }
.chart .area { fill: var(--brand-accent); fill-opacity: 0.1; }
.chart .line { fill: none; stroke: var(--brand-accent); stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
.chart .point { fill: var(--brand-accent); }
.chart .point-halo { fill: var(--brand-accent); opacity: 0.14; }
.chart .point-last { fill: var(--brand-accent); stroke: var(--surface); stroke-width: 2; }
.btn-primary {
  height: 36px; display: inline-flex; align-items: center; gap: 6px; padding: 0 14px;
  border-radius: var(--radius); background: var(--brand-accent); color: #fff;
  font-size: 13px; font-weight: 600; white-space: nowrap;
}
:root.dark .btn-primary { color: #0b0f10; }
`

/* -------------------------------------------------------------------- shell */

const NAV = [
  { key: 'home', label: 'Home', icon: 'layout-dashboard' },
  { key: 'appointments', label: 'Appointments', icon: 'calendar-days' },
  { key: 'vaccinations', label: 'Vaccinations', icon: 'syringe', badge: 5 },
  { key: 'records', label: 'Health Records', icon: 'file-heart' },
  { key: 'journal', label: 'Journal', icon: 'notebook-pen' },
]

const PETS = [
  { name: 'Bella', species: 'Dog', tint: 'tint-dog', glyph: 'paw-print', status: '1 overdue', dot: 'dot-overdue', key: 'overdue' },
  { name: 'Coco', species: 'Dog', tint: 'tint-dog', glyph: 'paw-print', status: '1 due soon', dot: 'dot-due-soon', key: 'due-soon' },
  { name: 'Juniper', species: 'Rabbit', tint: 'tint-rabbit', glyph: 'rabbit', status: 'Up to date', dot: 'dot-up-to-date', key: 'up-to-date' },
  { name: 'Miso', species: 'Cat', tint: 'tint-cat', glyph: 'cat', status: '1 due soon', dot: 'dot-due-soon', key: 'due-soon' },
  { name: 'Nala', species: 'Cat', tint: 'tint-cat', glyph: 'cat', status: '1 overdue', dot: 'dot-overdue', key: 'overdue' },
  { name: 'Pepper', species: 'Rabbit', tint: 'tint-rabbit', glyph: 'rabbit', status: '1 due soon', dot: 'dot-due-soon', key: 'due-soon' },
]

function petRow(pet) {
  return `
        <li>
          <a class="pet-row" href="#" aria-label="${pet.name} — ${pet.status}">
            <span class="pet-avatar ${pet.tint}">
              ${icon(pet.glyph, { size: 16, className: 'species' })}
              <span class="initial">${pet.name.charAt(0)}</span>
            </span>
            <span class="pet-copy">
              <span class="pet-name">${pet.name}</span>
              <span class="pet-status"><span class="status-dot ${pet.dot}" aria-hidden="true"></span><span>${pet.status}</span></span>
            </span>
          </a>
        </li>`
}

function shell({ active = 'home', body, pageClass = '' }) {
  const navItems = NAV.map((item) => {
    const current = item.key === active
    const badge =
      item.badge === undefined
        ? ''
        : `<span class="nav-badge" aria-label="${item.badge} doses need attention" title="2 overdue · 3 due soon">${item.badge}</span>`
    return `<a class="nav-item" href="#"${current ? ' aria-current="page"' : ''}>${icon(item.icon, { size: 16 })}<span>${item.label}</span>${badge}</a>`
  }).join('\n          ')

  return `
  <div class="shell">
    <aside class="sidebar" aria-label="Pets">
      <div class="sidebar-brand">
        <a class="brand-link" href="#" aria-label="PetLog — Home">
          <span class="brand-mark" aria-hidden="true"></span>
          <span class="wordmark" role="img" aria-label="PetLog"><span class="wordmark-pet">Pet</span><span class="wordmark-log">Log</span></span>
        </a>
        <button class="icon-btn" type="button" aria-label="Collapse sidebar" title="Collapse sidebar">${icon('panel-left', { size: 16 })}</button>
      </div>
      <div class="sidebar-body">
        <div class="sidebar-head">
          <p class="t-overline">Pets</p>
          <a class="sidebar-all" href="#">All pets</a>
        </div>
        <nav aria-label="Pets">
          <ul class="pet-list when-populated">${PETS.map(petRow).join('')}
          </ul>
          <p class="sidebar-empty when-empty">No pets yet.</p>
        </nav>
        <button class="add-pet" type="button">${icon('plus', { size: 16 })}<span>Add pet</span></button>
      </div>
    </aside>

    <main class="main">
      <header class="header">
        <div class="header-inner">
          <nav class="sections" aria-label="Sections">
          ${navItems}
          </nav>
          <div class="header-actions">
            <button class="search" type="button" aria-label="Search and commands">${icon('search', { size: 16 })}<span>Search</span></button>
            <button class="theme-toggle" type="button" aria-label="Theme: light">${icon('moon', { size: 16, className: 'icon-moon' })}${icon('sun', { size: 16, className: 'icon-sun' })}</button>
            <a class="avatar-btn" href="#" aria-label="Profile — Daniel Ludwig">D</a>
          </div>
        </div>
      </header>
      <div class="app-scroll">
        <div class="content">
          <h1 class="sr-only">Home</h1>
          <div class="page ${pageClass}">
${body}
          </div>
        </div>
      </div>
    </main>
  </div>`
}

/** The one document wrapper: inlined CSS, theme/scenario switch, no fetches. */
function document({ title, css, body, active = 'home', pageClass = '' }) {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light dark">
<title>${title}</title>
<script>
(() => {
  const params = new URLSearchParams(location.search);
  const root = document.documentElement;
  if (params.get('theme') === 'dark') root.classList.add('dark');
  if (params.get('state') === 'empty') root.setAttribute('data-scenario', 'empty');
})();
</script>
<style>${TOKENS}${BASE_CSS}${css}</style>
</head>
<body>
${shell({ active, body, pageClass })}
</body>
</html>
`
}

module.exports = { document, PETS, TOKENS, BASE_CSS }
