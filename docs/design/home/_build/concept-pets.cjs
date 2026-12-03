/**
 * Concept 3 — "The household roster": a pet-centric grid.
 *
 * Home answers "which pet needs what next?" — one card per pet with its worst
 * status, the next due item, the next visit and the last log. The household
 * totals collapse to a mix bar and a one-line summary; the per-pet ring is the
 * only chart each card needs, and it is hand-rolled SVG like the rest.
 */
const { icon, arcPath } = require('./lib.cjs')

const CSS = `
/* ---------------------------------------------------------------- opener */
.opener { display: flex; align-items: flex-end; justify-content: space-between; gap: 24px; flex-wrap: wrap; }
.opener-date { font-size: 12px; line-height: 16px; color: var(--secondary-text); }
.greeting { margin-top: 2px; font-size: 28px; line-height: 32px; font-weight: 700; letter-spacing: -0.02em; }
.opener-sub { margin-top: 4px; font-size: 13px; line-height: 18px; color: var(--secondary-text); }
.mix { width: 380px; max-width: 100%; display: flex; flex-direction: column; gap: 6px; padding-bottom: 2px; }
.mix-head { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; }
.mix-bar { width: 100%; height: 8px; display: block; }
.mix-legend { display: flex; align-items: center; gap: 14px; font-size: 11px; line-height: 14px; color: var(--secondary-text); }
.mix-legend span { display: inline-flex; align-items: center; gap: 5px; white-space: nowrap; }
.mix-legend .status-dot { width: 7px; height: 7px; }
.mix-overdue { fill: var(--status-overdue); }
.mix-soon { fill: var(--status-due-soon); }
.mix-in { fill: var(--status-up-to-date); }

/* ------------------------------------------------------------------ grid */
.grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; }
.pet-card {
  position: relative;
  display: flex;
  flex-direction: column;
  min-height: 252px;
  padding: 16px;
  background: var(--surface);
  border: 1px solid var(--hairline);
  border-radius: var(--radius-card);
  color: var(--ink);
  transition: border-color 120ms cubic-bezier(0.2, 0, 0, 1), box-shadow 120ms, transform 120ms;
}
.pet-card::before {
  content: '';
  position: absolute;
  top: 0;
  right: 0;
  left: 0;
  height: 2px;
  border-radius: var(--radius-card) var(--radius-card) 0 0;
  background: transparent;
}
.pet-card[data-status='overdue']::before { background: var(--status-overdue); }
.pet-card[data-status='due-soon']::before { background: var(--status-due-soon); }
.pet-card[data-status='in-date']::before { background: var(--status-up-to-date); opacity: 0.45; }
.pet-card:hover {
  border-color: color-mix(in srgb, var(--ink) 18%, var(--hairline));
  box-shadow: 0 8px 20px -12px rgb(27 26 24 / 0.28);
  transform: translateY(-1px);
}
:root.dark .pet-card:hover { box-shadow: 0 8px 20px -12px rgb(0 0 0 / 0.8); }
.pc-head { display: flex; align-items: center; gap: 10px; }
.pc-avatar {
  position: relative;
  width: 44px;
  height: 44px;
  flex: 0 0 auto;
  border-radius: 999px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
}
.pc-avatar .species { position: absolute; opacity: 0.3; width: 20px; height: 20px; }
.pc-avatar .initial { position: relative; font-size: 14px; line-height: 18px; font-weight: 600; font-variant-numeric: tabular-nums; }
.pc-id { display: flex; flex-direction: column; min-width: 0; }
.pc-name { font-size: 17px; line-height: 22px; font-weight: 600; letter-spacing: -0.01em; }
.pc-meta { font-size: 12px; line-height: 16px; color: var(--secondary-text); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.status-tag { margin-left: auto; display: inline-flex; align-items: center; gap: 5px; font-size: 12px; line-height: 16px; font-weight: 600; white-space: nowrap; }
.status-tag .status-dot { width: 6px; height: 6px; }

.pc-block { display: flex; align-items: center; gap: 12px; margin-top: 10px; padding-top: 10px; border-top: 1px solid var(--hairline); }
.pc-block-text { display: flex; flex-direction: column; gap: 1px; min-width: 0; flex: 1; }
.pc-line { font-size: 14px; line-height: 20px; }
.pc-line strong { font-weight: 600; }
.pc-phrase { font-size: 12px; line-height: 16px; font-weight: 600; }
.pc-date { font-size: 12px; line-height: 16px; color: var(--secondary-text); font-variant-numeric: tabular-nums; }
.pc-visit-line { font-size: 13px; line-height: 18px; }
.pc-visit-line strong { font-weight: 600; }
.pc-visit-purpose { font-size: 12px; line-height: 16px; color: var(--secondary-text); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.pc-visit-none { font-size: 13px; line-height: 18px; color: var(--secondary-text); }
.ring { flex: 0 0 auto; width: 48px; height: 48px; display: block; }

.pc-foot { margin-top: auto; display: flex; align-items: center; gap: 8px; padding-top: 10px; border-top: 1px solid var(--hairline); font-size: 12px; line-height: 16px; color: var(--secondary-text); }
.pc-foot strong { color: var(--ink); font-weight: 600; }
.pc-open { margin-left: auto; display: inline-flex; align-items: center; gap: 3px; transition: color 120ms, transform 120ms; }
.pet-card:hover .pc-open { color: var(--brand-accent); transform: translateX(2px); }
.grid-note { display: flex; align-items: center; gap: 8px; padding: 0 2px; font-size: 12px; line-height: 16px; color: var(--secondary-text); }
.grid-note strong { color: var(--ink); font-weight: 600; }
.ring-key { width: 16px; height: 16px; flex: 0 0 auto; }

/* ---------------------------------------------------------------- empty */
.empty-wrap { width: 100%; max-width: 900px; margin: 0 auto; display: flex; flex-direction: column; gap: 16px; }
.empty-house {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  gap: 8px;
  padding: 40px 32px;
}
.empty-preview { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; }
.preview-card { display: flex; flex-direction: column; gap: 4px; padding: 16px; }
.preview-icon { width: 32px; height: 32px; margin-bottom: 2px; border-radius: 999px; display: inline-flex; align-items: center; justify-content: center; background: var(--accent-soft); color: var(--brand-accent); }
.preview-card h3 { font-size: 13px; line-height: 18px; font-weight: 600; }
.preview-card p { font-size: 12px; line-height: 16px; color: var(--secondary-text); }
.empty-icon { width: 52px; height: 52px; border-radius: 999px; display: flex; align-items: center; justify-content: center; background: var(--accent-soft); color: var(--brand-accent); }
.empty-house h2 { margin-top: 4px; font-size: 22px; line-height: 30px; font-weight: 600; letter-spacing: -0.01em; }
.empty-house p { max-width: 520px; font-size: 13px; line-height: 19px; color: var(--secondary-text); }
.empty-house .btn-primary { margin-top: 8px; }
.empty-steps { margin-top: 16px; display: flex; align-items: center; gap: 10px; flex-wrap: wrap; justify-content: center; }
.empty-step { display: inline-flex; align-items: center; gap: 6px; font-size: 12px; line-height: 16px; color: var(--secondary-text); }
.empty-step b { width: 18px; height: 18px; border: 1px solid var(--hairline); border-radius: 999px; display: inline-flex; align-items: center; justify-content: center; font-size: 10px; font-weight: 700; color: var(--brand-accent); }

@media (max-width: 1279px) {
  .grid { grid-template-columns: repeat(2, 1fr); gap: 12px; }
  .pet-card { min-height: 0; padding: 12px; }
  .pc-date { display: none; }
  .pc-avatar { width: 38px; height: 38px; }
  .pc-avatar .species { width: 18px; height: 18px; }
  .pc-avatar .initial { font-size: 13px; line-height: 16px; }
  .pc-name { font-size: 16px; line-height: 20px; }
  .pc-block { margin-top: 6px; padding-top: 6px; }
  .pc-foot { padding-top: 6px; }
  .pc-line { font-size: 13px; line-height: 18px; }
  .pc-visit-line { font-size: 12px; line-height: 17px; }
}
@media (max-width: 1199px) {
  .mix { width: 300px; }
  .mix-legend { flex-wrap: wrap; row-gap: 3px; gap: 10px; }
  .empty-preview { grid-template-columns: 1fr; }
}
`

/* ------------------------------------------------------------------ data */

const PETS = [
  {
    key: 'nala',
    name: 'Nala',
    meta: 'Cat · Maine Coon',
    tint: 'tint-cat',
    glyph: 'cat',
    status: 'overdue',
    statusLabel: 'Overdue',
    days: 12,
    vaccine: 'FVRCP',
    phrase: '12 days overdue',
    date: 'was due 20 Nov 2026',
    visit: 'Sun 13 Dec · 11:30',
    purpose: 'Dental cleaning',
    clinic: 'Riverside Animal Hospital',
    last: 'Fed 08:15',
    weekLogs: 2,
  },
  {
    key: 'bella',
    name: 'Bella',
    meta: 'Dog · Golden Retriever mix',
    tint: 'tint-dog',
    glyph: 'paw-print',
    status: 'overdue',
    statusLabel: 'Overdue',
    days: 5,
    vaccine: 'Rabies',
    phrase: '5 days overdue',
    date: 'was due 27 Nov 2026',
    visit: 'Fri 4 Dec · 09:30',
    purpose: 'Annual wellness check',
    clinic: 'Paws & Claws Veterinary Clinic',
    last: 'Fed 18:05',
    weekLogs: 3,
  },
  {
    key: 'miso',
    name: 'Miso',
    meta: 'Cat · Domestic shorthair',
    tint: 'tint-cat',
    glyph: 'cat',
    status: 'due-soon',
    statusLabel: 'Due soon',
    days: 10,
    vaccine: 'FeLV',
    phrase: 'due in 10 days',
    date: 'due 12 Dec 2026',
    visit: 'Sun 6 Dec · 14:15',
    purpose: 'FeLV booster review',
    clinic: 'Riverside Animal Hospital',
    last: 'Fed 07:00',
    weekLogs: 2,
  },
  {
    key: 'coco',
    name: 'Coco',
    meta: 'Dog · Border Collie',
    tint: 'tint-dog',
    glyph: 'paw-print',
    status: 'due-soon',
    statusLabel: 'Due soon',
    days: 18,
    vaccine: 'Rabies',
    phrase: 'due in 18 days',
    date: 'due 20 Dec 2026',
    visit: 'Wed 9 Dec · 10:00',
    purpose: 'Rabies booster',
    clinic: 'Paws & Claws Veterinary Clinic',
    last: 'Walk 06:30',
    weekLogs: 2,
  },
  {
    key: 'pepper',
    name: 'Pepper',
    meta: 'Rabbit · Holland Lop',
    tint: 'tint-rabbit',
    glyph: 'rabbit',
    status: 'due-soon',
    statusLabel: 'Due soon',
    days: 25,
    vaccine: 'RHDV2',
    phrase: 'due in 25 days',
    date: 'due 27 Dec 2026',
    visit: 'Fri 18 Dec · 15:45',
    purpose: 'RHDV2 booster',
    clinic: 'Paws & Claws Veterinary Clinic',
    last: 'Fed 07:30',
    weekLogs: 2,
  },
  {
    key: 'juniper',
    name: 'Juniper',
    meta: 'Rabbit · Mini Rex',
    tint: 'tint-rabbit',
    glyph: 'rabbit',
    status: 'in-date',
    statusLabel: 'In date',
    days: 35,
    vaccine: 'RHDV2',
    phrase: 'due in 35 days',
    date: 'due 6 Jan 2027',
    visit: null,
    purpose: null,
    clinic: null,
    last: 'Fed 07:45',
    weekLogs: 2,
  },
]

/* ------------------------------------------------------------------- viz */

const ringTone = {
  overdue: 'var(--status-overdue)',
  'due-soon': 'var(--status-due-soon)',
  'in-date': 'var(--status-up-to-date)',
}

function ring(pet) {
  const size = 48
  const center = size / 2
  const radius = 20
  const tone = ringTone[pet.status]
  const fraction = Math.min(pet.days / 60, 1)
  const arc =
    pet.status === 'overdue'
      ? `<circle cx="${center}" cy="${center}" r="${radius}" fill="none" stroke="${tone}" stroke-width="4"/>`
      : `<path d="${arcPath(center, center, radius, fraction)}" fill="none" stroke="${tone}" stroke-width="4" stroke-linecap="round"/>`
  return `<svg class="chart ring" viewBox="0 0 ${size} ${size}" role="img" aria-label="${pet.days} days ${pet.status === 'overdue' ? 'overdue' : 'to the next due date'}">
    <circle cx="${center}" cy="${center}" r="${radius}" fill="none" stroke="var(--hairline)" stroke-width="4"/>
    ${arc}
    <text x="${center}" y="${center + 4}" text-anchor="middle" style="fill: ${tone}; font-size: 12px; font-weight: 700; font-variant-numeric: tabular-nums;">${pet.days}d</text>
  </svg>`
}

function ringKey() {
  return `<svg class="ring-key" viewBox="0 0 16 16" aria-hidden="true">
    <circle cx="8" cy="8" r="6" fill="none" stroke="var(--hairline)" stroke-width="2"/>
    <path d="${arcPath(8, 8, 6, 0.6)}" fill="none" stroke="var(--brand-accent)" stroke-width="2" stroke-linecap="round"/>
  </svg>`
}

function mixBar() {
  const width = 380
  const height = 8
  const gap = 2
  const counts = [
    { value: 2, tone: 'mix-overdue' },
    { value: 3, tone: 'mix-soon' },
    { value: 1, tone: 'mix-in' },
  ]
  const total = counts.reduce((sum, item) => sum + item.value, 0)
  const usable = width - gap * (counts.length - 1)
  let x = 0
  const rects = counts.map((item) => {
    const segment = (item.value / total) * usable
    const rect = `<rect class="${item.tone}" x="${x.toFixed(1)}" y="0" width="${segment.toFixed(1)}" height="${height}" rx="4"/>`
    x += segment + gap
    return rect
  })
  return `<svg class="chart mix-bar" viewBox="0 0 ${width} ${height}" preserveAspectRatio="none" role="img" aria-label="6 pets: 2 overdue, 3 due soon, 1 in date">
    ${rects.join('')}
  </svg>`
}

/* ---------------------------------------------------------------- markup */

function petCard(pet) {
  const statusClass =
    pet.status === 'overdue'
      ? 'status-overdue'
      : pet.status === 'due-soon'
        ? 'status-due-soon'
        : 'status-up-to-date'
  const visit =
    pet.visit === null
      ? '<p class="pc-visit-none">No visit booked</p>'
      : `<p class="pc-visit-line"><strong>${pet.visit}</strong></p>
        <p class="pc-visit-purpose">${pet.purpose} <span aria-hidden="true">·</span> ${pet.clinic}</p>`
  return `<a class="pet-card" data-pet="${pet.key}" data-status="${pet.status}" href="#" aria-label="${pet.name} — ${pet.statusLabel}. Next due ${pet.vaccine}, ${pet.phrase}. ${pet.visit === null ? 'No visit booked.' : `Next visit ${pet.visit}.`}">
    <div class="pc-head">
      <span class="pc-avatar ${pet.tint}">
        ${icon(pet.glyph, { size: 20, className: 'species' })}
        <span class="initial">${pet.name.charAt(0)}</span>
      </span>
      <span class="pc-id">
        <span class="pc-name">${pet.name}</span>
        <span class="pc-meta">${pet.meta}</span>
      </span>
      <span class="status-tag ${statusClass}"><span class="status-dot ${pet.status === 'due-soon' ? 'dot-due-soon' : pet.status === 'overdue' ? 'dot-overdue' : 'dot-up-to-date'}" aria-hidden="true"></span>${pet.statusLabel}</span>
    </div>

    <div class="pc-block">
      <div class="pc-block-text">
        <p class="t-overline">Next due</p>
        <p class="pc-line"><strong>${pet.vaccine}</strong> <span class="pc-phrase ${statusClass}">${pet.phrase}</span></p>
        <p class="pc-date">${pet.date}</p>
      </div>
      ${ring(pet)}
    </div>

    <div class="pc-block">
      <div class="pc-block-text">
        <p class="t-overline">Next visit</p>
        ${visit}
      </div>
    </div>

    <div class="pc-foot">
      <span>Last log <strong>${pet.last}</strong></span>
      <span aria-hidden="true">·</span>
      <span>${pet.weekLogs} this week</span>
      <span class="pc-open">Open ${icon('arrow-right', { size: 12 })}</span>
    </div>
  </a>`
}

const POPULATED = `
<div class="page-scenario when-populated">
  <div class="opener">
    <div class="opener-left">
      <p class="opener-date">Wednesday 2 December 2026</p>
      <p class="greeting">Good evening, Daniel</p>
      <p class="opener-sub">6 pets · worst first · 2 overdue · 3 due soon · 1 in date</p>
    </div>
    <div class="mix">
      <div class="mix-head"><span class="t-overline">Household</span><a class="card-link" href="#">All pets ${icon('arrow-right', { size: 12 })}</a></div>
      ${mixBar()}
      <div class="mix-legend">
        <span><span class="status-dot dot-overdue" aria-hidden="true"></span>2 overdue</span>
        <span><span class="status-dot dot-due-soon" aria-hidden="true"></span>3 due soon</span>
        <span><span class="status-dot dot-up-to-date" aria-hidden="true"></span>1 in date</span>
      </div>
    </div>
  </div>
  <div class="grid">
    ${PETS.map(petCard).join('\n    ')}
  </div>
  <p class="grid-note">${ringKey()}<span><strong>Ring</strong> is time to the next due date on a 60-day horizon; a full ring means overdue. Sorted worst first.</span></p>
</div>`

const EMPTY = `
<div class="page-scenario when-empty">
  <div class="opener">
    <div class="opener-left">
      <p class="opener-date">Wednesday 2 December 2026</p>
      <p class="greeting">Good evening, Daniel</p>
      <p class="opener-sub">Your household is empty.</p>
    </div>
  </div>
  <div class="empty-wrap">
  <section class="card empty-house" aria-labelledby="empty-house-heading">
    <span class="empty-icon">${icon('paw-print', { size: 24 })}</span>
    <h2 id="empty-house-heading">No pets yet</h2>
    <p>Add your first pet and this page becomes a board of what each one needs next: the dose coming due, the next visit and the last thing you logged.</p>
    <button class="btn-primary" type="button">${icon('plus', { size: 16 })} Add pet</button>
    <div class="empty-steps">
      <span class="empty-step"><b>1</b> Add a pet</span>
      <span class="empty-step"><b>2</b> Record a vaccination</span>
      <span class="empty-step"><b>3</b> Book the next visit</span>
    </div>
  </section>
  <div class="empty-preview">
    <section class="card preview-card">
      <span class="preview-icon">${icon('syringe', { size: 16 })}</span>
      <h3>Next due</h3>
      <p>Each pet's next vaccination, how many days away it is and its due date.</p>
    </section>
    <section class="card preview-card">
      <span class="preview-icon">${icon('calendar-days', { size: 16 })}</span>
      <h3>Next visit</h3>
      <p>The next booked appointment with its time, purpose and clinic.</p>
    </section>
    <section class="card preview-card">
      <span class="preview-icon">${icon('notebook-pen', { size: 16 })}</span>
      <h3>Last log</h3>
      <p>The most recent walk, feed, medication or note recorded for the pet.</p>
    </section>
  </div>
  </div>
</div>`

const BODY = `
${POPULATED}
${EMPTY}`

module.exports = {
  id: 'pet-grid',
  title: 'PetLog Home — concept 3: the household roster',
  css: CSS,
  body: BODY,
  hoverSelector: '.pet-card[data-pet="nala"]',
}
