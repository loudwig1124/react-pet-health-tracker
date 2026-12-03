/**
 * Concept 2 — "The week, then the month": calendar/agenda-first Home.
 *
 * Home answers a temporal question: what is happening this week, what is
 * carried over, and what is coming in the next seven weeks? The week board is
 * an agenda, not a month-calendar copy; the lane is one hand-rolled SVG
 * timeline for visits and doses due.
 */
const { icon } = require('./lib.cjs')

const CSS = `
/* ---------------------------------------------------------------- opener */
.opener { display: flex; align-items: flex-end; justify-content: space-between; gap: 20px; flex-wrap: wrap; min-height: 64px; }
.opener-date { font-size: 12px; line-height: 16px; color: var(--secondary-text); }
.greeting { margin-top: 2px; font-size: 28px; line-height: 32px; font-weight: 700; letter-spacing: -0.02em; }
.opener-sub { margin-top: 4px; font-size: 13px; line-height: 18px; color: var(--secondary-text); }
.status-line { display: flex; align-items: center; gap: 14px; padding-bottom: 3px; }
.status-line a { display: inline-flex; align-items: center; gap: 6px; font-size: 12px; line-height: 16px; color: var(--secondary-text); border-radius: 4px; }
.status-line a strong { color: var(--ink); font-weight: 600; }
.status-line a:hover strong { color: var(--brand-accent); }
.status-line .status-dot { width: 7px; height: 7px; }
.status-sep { width: 1px; height: 12px; background: var(--hairline); }

/* ------------------------------------------------------------ week board */
.week-card { overflow: hidden; }
.week-head { display: flex; align-items: center; justify-content: space-between; gap: 16px; padding: 12px 16px; border-bottom: 1px solid var(--hairline); }
.week-head-left { display: flex; align-items: baseline; gap: 10px; min-width: 0; }
.week-range { font-size: 12px; line-height: 16px; color: var(--secondary-text); white-space: nowrap; }
.week-head-right { display: flex; align-items: center; gap: 14px; }
.carry { display: inline-flex; align-items: center; gap: 6px; font-size: 12px; line-height: 16px; color: var(--status-overdue); font-weight: 600; white-space: nowrap; }
.week-grid { display: grid; grid-template-columns: repeat(7, 1fr); }
.day { position: relative; display: flex; flex-direction: column; gap: 8px; min-height: 140px; padding: 10px 12px 12px; border-left: 1px solid var(--hairline); }
.day:first-child { border-left: 0; }
.day[data-today='true'] { box-shadow: inset 0 3px 0 var(--brand-accent); }
.day-head { display: flex; align-items: baseline; gap: 6px; }
.day-name { font-size: 11px; line-height: 14px; font-weight: 700; letter-spacing: 0.14em; text-transform: uppercase; color: var(--secondary-text); }
.day[data-today='true'] .day-name { color: var(--brand-accent); }
.day-date { margin-left: auto; font-size: 22px; line-height: 26px; font-weight: 700; letter-spacing: -0.02em; font-variant-numeric: tabular-nums; }
.day[data-today='true'] .day-date { color: var(--brand-accent); }
.day-events { display: flex; flex-direction: column; gap: 6px; flex: 1; }
.day-none { color: var(--hairline); font-size: 12px; line-height: 16px; }
.day[data-today='true'] .day-none { color: var(--status-neutral); opacity: 0.75; }
.visit-chip {
  display: flex; flex-direction: column; gap: 1px;
  padding: 6px 8px;
  border: 1px solid var(--hairline);
  border-left: 2px solid var(--brand-accent);
  border-radius: 8px;
  background: var(--surface);
  transition: background 120ms cubic-bezier(0.2, 0, 0, 1), border-color 120ms;
}
.visit-chip:hover { background: var(--paper-raised); border-color: var(--hairline); border-left-color: var(--brand-accent); }
.chip-time { font-size: 11px; line-height: 14px; color: var(--secondary-text); font-variant-numeric: tabular-nums; }
.chip-pet { font-size: 12px; line-height: 16px; font-weight: 600; }
.chip-purpose { font-size: 11px; line-height: 14px; color: var(--secondary-text); overflow: hidden; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; }
.day-log { margin-top: auto; display: flex; align-items: center; gap: 6px; }
.log-track { flex: 1; height: 3px; border-radius: 2px; background: var(--hairline); overflow: hidden; }
.log-fill { display: block; height: 100%; border-radius: 2px; background: var(--brand-accent); opacity: 0.4; }
.day[data-today='true'] .log-fill { opacity: 1; }
.log-text { font-size: 11px; line-height: 14px; color: var(--secondary-text); font-variant-numeric: tabular-nums; white-space: nowrap; }
.log-none { font-size: 11px; line-height: 14px; color: var(--secondary-text); }

/* ------------------------------------------------------------------ lane */
.lane-card { padding-bottom: 12px; }
.lane-body { padding: 4px 16px 0; }
.lane-svg { width: 100%; height: auto; display: block; }
.lane-caption { padding: 4px 16px 0; font-size: 12px; line-height: 16px; color: var(--secondary-text); }
.legend-row { display: flex; align-items: center; gap: 12px; }
.legend-item { display: inline-flex; align-items: center; gap: 5px; font-size: 11px; line-height: 14px; color: var(--secondary-text); white-space: nowrap; }
.legend-mark { width: 9px; height: 9px; border-radius: 999px; flex: 0 0 auto; }
.mark-visit { border: 1.5px solid var(--brand-accent); background: var(--surface); }
.mark-overdue { background: var(--status-overdue); }
.mark-soon { background: var(--status-due-soon); }
.mark-in { border: 1.5px solid var(--status-up-to-date); background: var(--surface); }

/* --------------------------------------------------------------- bottom */
.row-bottom { display: grid; grid-template-columns: 1.85fr 1fr; gap: 16px; align-items: stretch; }
.attention { display: flex; flex-direction: column; min-width: 0; }
.att-groups { padding: 6px 10px 10px; display: flex; flex-direction: column; gap: 2px; flex: 1; justify-content: center; }
.group-label { display: flex; align-items: center; gap: 6px; padding: 6px 8px 2px; font-size: 11px; line-height: 14px; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; }
.group-label .status-dot { width: 6px; height: 6px; }
.att-row { min-height: 34px; padding: 0 8px; }
.att-name { font-size: 13px; line-height: 18px; font-weight: 600; white-space: nowrap; }
.att-name .sep { color: var(--secondary-text); font-weight: 400; }
.att-due { margin-left: 8px; font-size: 12px; line-height: 16px; color: var(--secondary-text); font-variant-numeric: tabular-nums; }
.att-phrase { margin-left: auto; font-size: 12px; line-height: 16px; white-space: nowrap; font-variant-numeric: tabular-nums; }
.att-trail { width: 56px; display: inline-flex; justify-content: flex-end; font-size: 12px; color: var(--secondary-text); flex: 0 0 auto; }
.att-trail .icon { margin-left: 2px; }

.today-card { display: flex; flex-direction: column; min-width: 0; }
.quicklog-row { display: flex; align-items: center; gap: 6px; padding: 8px 16px 2px; flex-wrap: wrap; }
.q-select, .q-chip { height: 28px; display: inline-flex; align-items: center; gap: 4px; padding: 0 8px; border: 1px solid var(--hairline); border-radius: 8px; background: var(--surface); font-size: 12px; line-height: 16px; color: var(--ink); }
.q-select { font-size: 12px; }
.q-select:hover, .q-chip:hover { background: var(--paper-raised); }
.log-list { padding: 6px 10px 10px; display: flex; flex-direction: column; }
.log-row { min-height: 38px; padding: 0 8px; }
.log-row .time { width: 40px; flex: 0 0 auto; font-size: 12px; color: var(--secondary-text); font-variant-numeric: tabular-nums; }
.log-row .who { width: 58px; flex: 0 0 auto; font-size: 12px; font-weight: 600; }
.log-row .what { font-size: 12px; color: var(--secondary-text); min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

/* ---------------------------------------------------------------- empty */
.empty-callout { display: flex; align-items: center; gap: 12px; padding: 14px 16px; }
.empty-callout .empty-icon { width: 36px; height: 36px; }
.empty-callout p { font-size: 13px; line-height: 18px; color: var(--secondary-text); max-width: 720px; }
.empty-callout p strong { color: var(--ink); font-weight: 600; }
.empty-callout .btn-primary { margin-left: auto; }
.empty-icon { flex: 0 0 auto; border-radius: 999px; display: flex; align-items: center; justify-content: center; background: var(--accent-soft); color: var(--brand-accent); }
.empty-note { font-size: 13px; color: var(--secondary-text); padding: 10px 16px; }

@media (max-width: 1279px) {
  .status-line { gap: 10px; }
}
@media (max-width: 1199px) {
  .opener { min-height: 0; }
  .week-head-right .card-link { display: none; }
  .day { min-height: 144px; padding: 8px; }
  .day-date { font-size: 19px; line-height: 22px; }
  .chip-purpose { -webkit-line-clamp: 2; }
  .row-bottom { grid-template-columns: 1fr; }
  .today-card { display: none; }
}
`

/* ------------------------------------------------------------------ data */

const ATTENTION = [
  { pet: 'Nala', vaccine: 'FVRCP', phrase: '12 days overdue', due: '20 Nov', status: 'overdue' },
  { pet: 'Bella', vaccine: 'Rabies', phrase: '5 days overdue', due: '27 Nov', status: 'overdue' },
  { pet: 'Miso', vaccine: 'FeLV', phrase: 'due in 10 days', due: '12 Dec', status: 'due-soon' },
  { pet: 'Coco', vaccine: 'Rabies', phrase: 'due in 18 days', due: '20 Dec', status: 'due-soon' },
  { pet: 'Pepper', vaccine: 'RHDV2', phrase: 'due in 25 days', due: '27 Dec', status: 'due-soon' },
]

const DAYS = [
  { key: 'mon', name: 'Mon', date: '30', logs: 4, visits: [] },
  { key: 'tue', name: 'Tue', date: '1', logs: 2, visits: [] },
  { key: 'wed', name: 'Wed', date: '2', logs: 7, today: true, visits: [] },
  { key: 'thu', name: 'Thu', date: '3', logs: 0, visits: [] },
  { key: 'fri', name: 'Fri', date: '4', logs: 0, visits: [{ time: '09:30', pet: 'Bella', purpose: 'Annual wellness check' }] },
  { key: 'sat', name: 'Sat', date: '5', logs: 0, visits: [] },
  { key: 'sun', name: 'Sun', date: '6', logs: 0, visits: [{ time: '14:15', pet: 'Miso', purpose: 'FeLV booster review' }] },
]

const TODAY_LOG = [
  { time: '18:05', pet: 'Bella', text: 'Fed · Dinner: chicken and rice' },
  { time: '08:15', pet: 'Nala', text: 'Fed · Senior wet food, half a packet' },
  { time: '07:45', pet: 'Juniper', text: 'Fed · Pellet breakfast and hay' },
  { time: '07:10', pet: 'Bella', text: 'Walk · Morning loop around the block' },
]

/* ------------------------------------------------------------------ lane */

const START = Date.UTC(2026, 10, 18)
const SPAN_DAYS = 49
const offsetOf = (month, day, year = 2026) =>
  Math.round((Date.UTC(year, month - 1, day) - START) / 86400000)

const VISITS = [
  { offset: offsetOf(12, 4), name: 'Bella', time: '09:30' },
  { offset: offsetOf(12, 6), name: 'Miso', time: '14:15' },
  { offset: offsetOf(12, 9), name: 'Coco', time: '10:00' },
  { offset: offsetOf(12, 13), name: 'Nala', time: '11:30' },
  { offset: offsetOf(12, 18), name: 'Pepper', time: '15:45' },
  { offset: offsetOf(12, 23), name: 'Household', time: '09:00' },
]
const DOSES = [
  { offset: offsetOf(11, 20), pet: 'Nala', vaccine: 'FVRCP', status: 'overdue' },
  { offset: offsetOf(11, 27), pet: 'Bella', vaccine: 'Rabies', status: 'overdue' },
  { offset: offsetOf(12, 12), pet: 'Miso', vaccine: 'FeLV', status: 'due-soon' },
  { offset: offsetOf(12, 20), pet: 'Coco', vaccine: 'Rabies', status: 'due-soon' },
  { offset: offsetOf(12, 27), pet: 'Pepper', vaccine: 'RHDV2', status: 'due-soon' },
  { offset: offsetOf(1, 6, 2027), pet: 'Juniper', vaccine: 'RHDV2', status: 'in-date' },
]

const TICKS_WIDE = [
  { offset: 0, label: '18 Nov' },
  { offset: 7, label: '25 Nov' },
  { offset: 14, label: '2 Dec' },
  { offset: 21, label: '9 Dec' },
  { offset: 28, label: '16 Dec' },
  { offset: 35, label: '23 Dec' },
  { offset: 42, label: '30 Dec' },
  { offset: 49, label: '6 Jan' },
]
const TICKS_NARROW = [
  { offset: 0, label: '18 Nov' },
  { offset: 14, label: '2 Dec' },
  { offset: 28, label: '16 Dec' },
  { offset: 42, label: '30 Dec' },
  { offset: 49, label: '6 Jan' },
]

function laneMarkup({ width, height, padLeft, padRight, ticks, compact }) {
  const titleId = compact ? 'lane-title-narrow' : 'lane-title-wide'
  const plotWidth = width - padLeft - padRight
  const x = (offset) => padLeft + (offset / SPAN_DAYS) * plotWidth
  const yVisits = compact ? 40 : 40
  const yDoses = compact ? 84 : 84
  const axisY = compact ? 104 : 106
  const todayX = x(14)
  const parts = []

  parts.push(
    `<rect x="${padLeft}" y="16" width="${(todayX - padLeft).toFixed(1)}" height="${axisY - 20}" fill="var(--status-overdue)" fill-opacity="0.025"/>`,
  )
  parts.push(`<line class="grid" x1="${padLeft}" y1="${yVisits}" x2="${width - padRight}" y2="${yVisits}"/>`)
  parts.push(`<line class="grid" x1="${padLeft}" y1="${yDoses}" x2="${width - padRight}" y2="${yDoses}"/>`)
  parts.push(`<line class="baseline" x1="${padLeft}" y1="${axisY}" x2="${width - padRight}" y2="${axisY}"/>`)
  parts.push(
    `<text x="0" y="${yVisits + 4}">Visits</text><text x="0" y="${yDoses + 4}">Doses</text>`,
  )
  for (const tick of ticks) {
    const tx = x(tick.offset)
    parts.push(`<line class="grid" x1="${round(tx)}" y1="${axisY}" x2="${round(tx)}" y2="${axisY + 4}"/>`)
    const anchor = tick.offset === 0 ? 'start' : tick.offset === SPAN_DAYS ? 'end' : 'middle'
    parts.push(
      `<text x="${round(tx)}" y="${axisY + 15}" text-anchor="${anchor}">${tick.label}</text>`,
    )
  }
  parts.push(
    `<line x1="${round(todayX)}" y1="14" x2="${round(todayX)}" y2="${axisY}" stroke="var(--brand-accent)" stroke-width="1.5" stroke-dasharray="3 4"/>`,
  )
  parts.push(
    `<text x="${round(todayX - 5)}" y="12" text-anchor="end" style="fill: var(--brand-accent); font-weight: 600">Today</text>`,
  )
  parts.push(
    `<text x="${round(x(4))}" y="${axisY - 6}" style="fill: var(--status-overdue); font-weight: 600">2 overdue</text>`,
  )

  for (const visit of VISITS) {
    const vx = x(visit.offset)
    parts.push(
      `<circle cx="${round(vx)}" cy="${yVisits}" r="${compact ? 8 : 9}" fill="var(--surface)" stroke="var(--brand-accent)" stroke-width="1.5"/>`,
    )
    parts.push(
      `<text x="${round(vx)}" y="${yVisits + 3.5}" text-anchor="middle" style="fill: var(--brand-accent); font-weight: 600; font-size:${compact ? 8 : 9}px">${visit.name.charAt(0)}</text>`,
    )
    if (!compact) {
      const anchor = visit.offset > 44 ? 'end' : 'middle'
      parts.push(
        `<text x="${round(anchor === 'end' ? vx + 8 : vx)}" y="${yVisits - 16}" text-anchor="${anchor}" class="value">${visit.name}</text>`,
      )
    }
  }

  for (const dose of DOSES) {
    const dx = x(dose.offset)
    const isOverdue = dose.status === 'overdue'
    const isSoon = dose.status === 'due-soon'
    const fill = isOverdue
      ? 'var(--status-overdue)'
      : isSoon
        ? 'var(--status-due-soon)'
        : 'var(--surface)'
    const stroke = isOverdue || isSoon ? fill : 'var(--status-up-to-date)'
    parts.push(
      `<circle cx="${round(dx)}" cy="${yDoses}" r="${compact ? 6.5 : 7}" fill="${fill}" stroke="${stroke}" stroke-width="1.5"/>`,
    )
    parts.push(
      `<text x="${round(dx)}" y="${yDoses + 3}" text-anchor="middle" style="fill: ${isOverdue || isSoon ? 'var(--status-on)' : 'var(--status-up-to-date)'}; font-size:${compact ? 7 : 8}px; font-weight: 600;">${dose.pet.charAt(0)}</text>`,
    )
    if (!compact) {
      const anchor = dose.offset > 44 ? 'end' : 'middle'
      parts.push(
        `<text x="${round(anchor === 'end' ? dx + 8 : dx)}" y="${yDoses - 14}" text-anchor="${anchor}">${dose.pet} · ${dose.vaccine}</text>`,
      )
    }
  }

  return `<svg class="chart lane-svg" viewBox="0 0 ${width} ${height}" role="img" aria-labelledby="${titleId}">
  <title id="${titleId}">Visits and doses between 18 November and 6 January</title>
  <desc>Visits: Bella 4 December, Miso 6 December, Coco 9 December, Nala 13 December, Pepper 18 December, household 23 December. Doses: Nala FVRCP and Bella rabies are overdue; Miso FeLV, Coco rabies and Pepper RHDV2 are due soon; Juniper RHDV2 is due 6 January.</desc>
  ${parts.join('\n  ')}
</svg>`
}

// Small local mirror of the shared round helper so this module stays readable.
function round(value, precision = 1) {
  const factor = 10 ** precision
  return Math.round(value * factor) / factor
}

/* ---------------------------------------------------------------- markup */

const OPENER = `
  <div class="opener">
    <div class="opener-left">
      <p class="opener-date">Wednesday 2 December 2026</p>
      <p class="greeting">Good evening, Daniel</p>
      <p class="opener-sub">6 pets · 2 bookings this week · 13 entries logged</p>
    </div>
    <div class="status-line">
      <a href="#"><span class="status-dot dot-overdue" aria-hidden="true"></span><strong>2</strong> pets overdue</a>
      <span class="status-sep" aria-hidden="true"></span>
      <a href="#"><span class="status-dot dot-due-soon" aria-hidden="true"></span><strong>3</strong> due soon</a>
      <span class="status-sep" aria-hidden="true"></span>
      <a href="#"><span class="status-dot dot-up-to-date" aria-hidden="true"></span><strong>2</strong> visits this week</a>
    </div>
  </div>`

function dayCell(day, { empty = false } = {}) {
  const logs = empty ? 0 : day.logs
  const visits = empty ? [] : day.visits
  const chips = visits
    .map(
      (visit) => `<a class="visit-chip" href="#">
        <span class="chip-time">${visit.time}</span>
        <span class="chip-pet">${visit.pet}</span>
        <span class="chip-purpose">${visit.purpose}</span>
      </a>`,
    )
    .join('')
  const body =
    chips === ''
      ? day.today
        ? '<span class="day-none">No visits booked</span>'
        : ''
      : chips
  const meter = empty
    ? '<span class="log-none">—</span>'
    : logs > 0
      ? `<span class="log-track" aria-hidden="true"><span class="log-fill" style="width:${Math.round((logs / 7) * 100)}%"></span></span><span class="log-text">${logs} logged</span>`
      : `<span class="log-track" aria-hidden="true"></span><span class="log-none">—</span>`
  return `<article class="day" data-day="${day.key}"${day.today ? ' data-today="true" aria-current="date"' : ''}>
        <div class="day-head"><span class="day-name">${day.name}</span><span class="day-date">${day.date}</span></div>
        <div class="day-events">${body}</div>
        <div class="day-log">${meter}</div>
      </article>`
}

function weekCard({ empty = false } = {}) {
  const headingId = empty ? 'week-heading-empty' : 'week-heading'
  return `<section class="card week-card" aria-labelledby="${headingId}">
      <div class="week-head">
        <div class="week-head-left">
          <h2 class="t-overline" id="${headingId}">This week</h2>
          <span class="week-range">Mon 30 Nov – Sun 6 Dec</span>
          <span class="count">${empty ? '0 logged' : '13 logged'}</span>
        </div>
        <div class="week-head-right">
          <span class="carry">${empty ? '' : '<span class="status-dot dot-overdue" aria-hidden="true"></span>2 overdue carry over'}</span>
          ${empty ? '' : `<a class="card-link" href="#">Appointments ${icon('arrow-right', { size: 12 })}</a>`}
        </div>
      </div>
      <div class="week-grid">
        ${DAYS.map((day) => dayCell(day, { empty })).join('\n        ')}
      </div>
    </section>`
}

function laneCard({ empty = false } = {}) {
  const headingId = empty ? 'lane-heading-empty' : 'lane-heading'
  return `<section class="card lane-card" aria-labelledby="${headingId}">
      <div class="card-head">
        <div class="card-head-left">
          <h2 class="t-overline" id="${headingId}">Ahead</h2>
          <span class="count">18 Nov – 6 Jan · 7 weeks</span>
        </div>
        ${
          empty
            ? ''
            : `<div class="legend-row" aria-label="Legend">
          <span class="legend-item"><span class="legend-mark mark-visit"></span>Visit</span>
          <span class="legend-item"><span class="legend-mark mark-overdue"></span>Overdue</span>
          <span class="legend-item"><span class="legend-mark mark-soon"></span>Due soon</span>
          <span class="legend-item"><span class="legend-mark mark-in"></span>In date</span>
        </div>`
        }
      </div>
      <div class="lane-body">
        ${empty ? emptyLane() : `${laneMarkup({ width: 1120, height: 132, padLeft: 66, padRight: 10, ticks: TICKS_WIDE, compact: false }).replace('class="chart lane-svg"', 'class="chart lane-svg wide-only"')}
        ${laneMarkup({ width: 704, height: 124, padLeft: 54, padRight: 8, ticks: TICKS_NARROW, compact: true }).replace('class="chart lane-svg"', 'class="chart lane-svg narrow-only"')}`}
      </div>
      ${empty ? '' : '<p class="lane-caption">2 doses overdue · 3 due soon · 6 visits before 24 December.</p>'}
    </section>`
}

function emptyLane() {
  const width = 1120
  const height = 132
  const padLeft = 66
  const padRight = 10
  const plotWidth = width - padLeft - padRight
  const x = (offset) => padLeft + (offset / SPAN_DAYS) * plotWidth
  return `<svg class="chart lane-svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="No visits or doses scheduled">
    <line class="grid" x1="${padLeft}" y1="42" x2="${width - padRight}" y2="42"/>
    <line class="grid" x1="${padLeft}" y1="88" x2="${width - padRight}" y2="88"/>
    <line class="baseline" x1="${padLeft}" y1="106" x2="${width - padRight}" y2="106"/>
    <line x1="${round(x(14))}" y1="16" x2="${round(x(14))}" y2="106" stroke="var(--brand-accent)" stroke-width="1.5" stroke-dasharray="3 4"/>
    <text x="0" y="44">Visits</text><text x="0" y="88">Doses</text>
    <text x="${round(x(14) - 5)}" y="12" text-anchor="end" style="fill: var(--brand-accent); font-weight: 600">Today</text>
    <text x="${width / 2}" y="62" text-anchor="middle" class="value">No visits or doses scheduled yet</text>
    <text x="${width / 2}" y="78" text-anchor="middle">Add a pet and the week ahead fills in here.</text>
    ${TICKS_WIDE.map((tick) => `<line class="grid" x1="${round(x(tick.offset))}" y1="106" x2="${round(x(tick.offset))}" y2="110"/><text x="${round(x(tick.offset))}" y="121" text-anchor="${tick.offset === 0 ? 'start' : tick.offset === SPAN_DAYS ? 'end' : 'middle'}">${tick.label}</text>`).join('')}
  </svg>`
}

function attentionCard({ empty = false } = {}) {
  const headingId = empty ? 'attention-heading-empty' : 'attention-heading'
  const groups = [
    { label: 'Overdue', status: 'overdue', rows: ATTENTION.filter((row) => row.status === 'overdue') },
    { label: 'Due soon', status: 'due-soon', rows: ATTENTION.filter((row) => row.status === 'due-soon') },
  ]
  return `<section class="card attention" aria-labelledby="${headingId}">
      <div class="card-head">
        <div class="card-head-left"><h2 class="t-overline" id="${headingId}">Needs attention</h2><span class="count">${empty ? '0 doses' : '5 doses'}</span></div>
        <a class="card-link" href="#">View all ${icon('arrow-right', { size: 12 })}</a>
      </div>
      ${
        empty
          ? '<p class="empty-note">Nothing needs attention. Every tracked booster is in date.</p>'
          : `<div class="att-groups">
        ${groups
          .map(
            (group) => `<p class="group-label status-${group.status}"><span class="status-dot dot-${group.status}" aria-hidden="true"></span>${group.label} · ${group.rows.length}</p>
        <ul>
          ${group.rows
            .map(
              (row) => `<li><a class="row-link att-row" href="#">
            <span class="status-dot dot-${group.status}" aria-hidden="true"></span>
            <span class="att-name">${row.pet} <span class="sep">·</span> ${row.vaccine}</span>
            <span class="att-due">${row.due}</span>
            <span class="att-phrase status-${row.status}">${row.phrase}</span>
            <span class="att-trail">Review ${icon('arrow-right', { size: 12 })}</span>
          </a></li>`,
            )
            .join('\n          ')}
        </ul>`,
          )
          .join('\n        ')}
      </div>`
      }
    </section>`
}

function todayCard() {
  return `<section class="card today-card" aria-labelledby="today-heading">
      <div class="card-head">
        <div class="card-head-left"><h2 class="t-overline" id="today-heading">Today's log</h2><span class="count">7 entries</span></div>
        <a class="card-link" href="#">Journal ${icon('arrow-right', { size: 12 })}</a>
      </div>
      <div class="quicklog-row" aria-label="Quick log">
        <button class="q-select" type="button">Bella ${icon('chevron-down', { size: 12 })}</button>
        <button class="q-chip" type="button">Walk</button>
        <button class="q-chip" type="button">Fed</button>
        <button class="q-chip" type="button">Meds</button>
        <button class="q-chip" type="button">Note</button>
      </div>
      <ul class="log-list">
        ${TODAY_LOG.map(
          (row) => `<li><a class="row-link log-row" href="#"><span class="time">${row.time}</span><span class="who">${row.pet}</span><span class="what">${row.text}</span></a></li>`,
        ).join('\n        ')}
      </ul>
    </section>`
}

const POPULATED = `
<div class="page-scenario when-populated">
  ${OPENER}
  ${weekCard()}
  ${laneCard()}
  <div class="row-bottom">
    ${attentionCard()}
    ${todayCard()}
  </div>
</div>`

const EMPTY = `
<div class="page-scenario when-empty">
  <div class="opener">
    <div class="opener-left">
      <p class="opener-date">Wednesday 2 December 2026</p>
      <p class="greeting">Good evening, Daniel</p>
      <p class="opener-sub">No pets yet — the week starts with the first one.</p>
    </div>
  </div>
  <section class="card empty-callout" aria-label="Get started">
    <span class="empty-icon">${icon('paw-print', { size: 18 })}</span>
    <p><strong>No pets yet.</strong> Add your first pet to see visits, due dates and the week ahead here.</p>
    <button class="btn-primary" type="button">${icon('plus', { size: 16 })} Add pet</button>
  </section>
  ${weekCard({ empty: true })}
  ${laneCard({ empty: true })}
  ${attentionCard({ empty: true })}
</div>`

const BODY = `
${POPULATED}
${EMPTY}`

module.exports = {
  id: 'week-agenda',
  title: 'PetLog Home — concept 2: the week ahead',
  css: CSS,
  body: BODY,
  hoverSelector: '.day[data-day="fri"] .visit-chip',
}
