/**
 * Concept 1 — "Signal board": KPI strip + hand-rolled SVG trends.
 *
 * Home answers: is anything wrong, what is coming due, and are we keeping up?
 * Everything on this page is derived from rows the dashboard already loads,
 * except the 10-week journal series (a wider journal read, no schema change).
 */
const { icon, barPath, linePath, areaPath, round } = require('./lib.cjs')

const CSS = `
.page { gap: 16px; }

/* ---------------------------------------------------------------- opener */
.opener { display: flex; align-items: flex-end; justify-content: space-between; gap: 24px; min-height: 52px; }
.opener-date { font-size: 12px; line-height: 16px; color: var(--secondary-text); }
.greeting { margin-top: 2px; font-size: 28px; line-height: 32px; font-weight: 700; letter-spacing: -0.02em; }
.opener-sub { margin-top: 4px; font-size: 13px; line-height: 18px; color: var(--secondary-text); }
.quicklog { display: flex; align-items: center; gap: 6px; padding-bottom: 2px; }
.quicklog .t-overline { margin-right: 4px; }
.q-select, .q-chip {
  height: 32px;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 0 10px;
  border: 1px solid var(--hairline);
  border-radius: var(--radius);
  background: var(--surface);
  font-size: 12px;
  line-height: 16px;
  color: var(--ink);
  transition: background 120ms, border-color 120ms;
}
.q-select:hover, .q-chip:hover { background: var(--paper-raised); }
.q-select { font-size: 13px; }
.q-chip .icon { color: var(--secondary-text); }
.q-more { font-size: 12px; color: var(--brand-accent); margin-left: 2px; }
.q-more:hover { text-decoration: underline; text-underline-offset: 2px; }

/* ------------------------------------------------------------ kpi strip */
.kpi-strip {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  background: var(--surface);
  border: 1px solid var(--hairline);
  border-radius: var(--radius-card);
  overflow: hidden;
}
.kpi {
  position: relative;
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 2px;
  min-height: 86px;
  padding: 12px 18px;
  transition: background 120ms cubic-bezier(0.2, 0, 0, 1);
}
.kpi + .kpi { border-left: 1px solid var(--hairline); }
.kpi:hover { background: var(--paper-raised); }
.kpi-label { display: flex; align-items: center; gap: 6px; }
.kpi-num { font-size: 30px; line-height: 32px; font-weight: 700; letter-spacing: -0.02em; font-variant-numeric: tabular-nums; }
.kpi-detail { font-size: 12px; line-height: 16px; color: var(--secondary-text); }
.kpi-trail { position: absolute; right: 14px; top: 14px; color: var(--secondary-text); opacity: 0; transition: opacity 120ms, transform 120ms; }
.kpi:hover .kpi-trail { opacity: 1; transform: translateX(2px); color: var(--brand-accent); }

/* --------------------------------------------------------------- charts */
.row-charts { display: grid; grid-template-columns: 1.85fr 1fr; gap: 16px; }
.card-chart { height: 280px; display: flex; flex-direction: column; min-width: 0; }
.chart-body { flex: 1; display: flex; flex-direction: column; padding: 6px 16px 12px; min-height: 0; }
.chart-svg { width: 100%; height: auto; display: block; }
.chart-caption { display: flex; align-items: center; gap: 12px; padding: 0 16px 14px; font-size: 12px; line-height: 16px; color: var(--secondary-text); flex-wrap: wrap; }
.legend { display: inline-flex; align-items: center; gap: 5px; }
.legend .status-dot { width: 7px; height: 7px; }
.legend-sep { width: 1px; height: 10px; background: var(--hairline); }
.insight { color: var(--ink); font-weight: 500; }

.logging-body { flex: 1; display: flex; flex-direction: column; justify-content: space-between; padding: 10px 16px 14px; min-height: 0; }
.log-stat { display: flex; align-items: baseline; gap: 8px; }
.log-big { font-size: 38px; line-height: 40px; font-weight: 700; letter-spacing: -0.02em; font-variant-numeric: tabular-nums; }
.log-unit { font-size: 12px; line-height: 16px; color: var(--secondary-text); max-width: 110px; }
.spark { width: 100%; height: auto; }
.log-foot { display: flex; justify-content: space-between; gap: 10px; font-size: 12px; line-height: 16px; color: var(--secondary-text); }
.log-foot strong { color: var(--ink); font-weight: 600; }

/* --------------------------------------------------------------- bottom */
.row-bottom { display: grid; grid-template-columns: 1.85fr 1fr; gap: 16px; align-items: stretch; }
.attention { display: flex; flex-direction: column; min-width: 0; }
.attention-list { display: flex; flex-direction: column; padding: 6px 10px 10px; flex: 1; justify-content: center; }
.attention-row { min-height: 42px; padding: 0 8px; }
.att-name { font-size: 13px; line-height: 18px; font-weight: 600; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; flex: 0 1 auto; }
.att-name .sep { color: var(--secondary-text); font-weight: 400; }
.att-phrase { margin-left: auto; font-size: 12px; line-height: 16px; white-space: nowrap; font-variant-numeric: tabular-nums; }
.att-trail { width: 58px; display: inline-flex; justify-content: flex-end; font-size: 12px; color: var(--secondary-text); flex: 0 0 auto; }
.att-trail .icon { margin-left: 2px; }

.bottom-right { display: grid; grid-template-rows: auto 1fr; gap: 16px; min-width: 0; }
.visit-card { padding-bottom: 14px; }
.visit-body { padding: 8px 16px 0; display: flex; flex-direction: column; gap: 2px; }
.visit-when { display: flex; align-items: baseline; gap: 8px; }
.visit-day { font-size: 17px; line-height: 24px; font-weight: 600; }
.visit-time { font-size: 12px; color: var(--secondary-text); font-variant-numeric: tabular-nums; }
.visit-pet { font-size: 13px; line-height: 18px; }
.visit-purpose { font-size: 13px; line-height: 18px; color: var(--secondary-text); }
.visit-clinic { font-size: 12px; line-height: 16px; color: var(--secondary-text); }
.journal-card { display: flex; flex-direction: column; min-height: 0; }
.journal-list { padding: 6px 10px 10px; display: flex; flex-direction: column; gap: 0; }
.journal-row { min-height: 38px; padding: 0 8px; font-size: 13px; line-height: 18px; }
.journal-row .day { width: 34px; flex: 0 0 auto; font-size: 12px; color: var(--secondary-text); font-variant-numeric: tabular-nums; }
.journal-row .time { width: 38px; flex: 0 0 auto; font-size: 12px; color: var(--secondary-text); font-variant-numeric: tabular-nums; }
.journal-row .what { color: var(--ink); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.journal-row .what .kind { color: var(--secondary-text); }

/* ---------------------------------------------------------------- empty */
.onboarding { display: flex; align-items: center; gap: 14px; padding: 18px 18px; }
.onboard-icon {
  width: 42px; height: 42px; flex: 0 0 auto; border-radius: 999px;
  display: flex; align-items: center; justify-content: center;
  background: var(--accent-soft); color: var(--brand-accent);
}
.onboard-copy { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.onboard-copy h2 { font-size: 17px; line-height: 24px; font-weight: 600; }
.onboard-copy p { font-size: 13px; line-height: 18px; color: var(--secondary-text); }
.btn-primary {
  margin-left: auto; height: 36px; display: inline-flex; align-items: center; gap: 6px;
  padding: 0 14px; border-radius: var(--radius);
  background: var(--brand-accent); color: #fff; font-size: 13px; font-weight: 600;
}
:root.dark .btn-primary { color: #0b0f10; }
.empty-chart { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4px; padding: 16px; text-align: center; }
.empty-icon { width: 40px; height: 40px; margin-bottom: 6px; border-radius: 999px; display: flex; align-items: center; justify-content: center; background: var(--accent-soft); color: var(--brand-accent); }
.empty-chart p { font-size: 13px; color: var(--secondary-text); max-width: 340px; }
.empty-chart strong { font-size: 14px; color: var(--ink); font-weight: 600; }

@media (max-width: 1279px) {
  .nav-item .icon { display: none; }
  .nav-item { padding: 0 8px; }
  .nav-item[aria-current='page']::after { left: 8px; right: 8px; }
  .search { width: 36px; padding: 0; justify-content: center; }
  .search span { display: none; }
}

@media (max-width: 1199px) {
  .quicklog { display: none; }
  .kpi-strip { grid-template-columns: repeat(2, 1fr); }
  .kpi:nth-child(odd) { border-left: 0; }
  .kpi:nth-child(n + 3) { border-top: 1px solid var(--hairline); }
  .kpi { min-height: 74px; }
  .row-charts { grid-template-columns: 1fr; }
  .logging, .bottom-right { display: none; }
  .card-chart { height: 250px; }
  .row-bottom { grid-template-columns: 1fr; }
  .attention-row { min-height: 36px; }
}
`

/* ------------------------------------------------------------------ data */

const KPIS = [
  { key: 'pets', label: 'Pets', value: '6', detail: 'In the household', tone: '' },
  { key: 'overdue', label: 'Overdue', value: '2', detail: '2 pets · 2 doses past due', tone: 'dot-overdue' },
  { key: 'due-soon', label: 'Due soon', value: '3', detail: '3 pets · within 30 days', tone: 'dot-due-soon' },
  { key: 'visits', label: 'Visits this week', value: '2', detail: 'Fri 4 · Sun 6 Dec', tone: '', accent: true },
]

const ATTENTION = [
  { pet: 'Nala', vaccine: 'FVRCP', phrase: '12 days overdue', status: 'overdue', due: '20 Nov 2026' },
  { pet: 'Bella', vaccine: 'Rabies', phrase: '5 days overdue', status: 'overdue', due: '27 Nov 2026' },
  { pet: 'Miso', vaccine: 'FeLV', phrase: 'due in 10 days', status: 'due-soon', due: '12 Dec 2026' },
  { pet: 'Coco', vaccine: 'Rabies', phrase: 'due in 18 days', status: 'due-soon', due: '20 Dec 2026' },
  { pet: 'Pepper', vaccine: 'RHDV2', phrase: 'due in 25 days', status: 'due-soon', due: '27 Dec 2026' },
]

const FORECAST = [
  { label: 'Overdue', value: 2, tone: 'overdue' },
  { label: 'Dec', value: 3, tone: 'soon' },
  { label: 'Jan', value: 7, tone: 'later' },
  { label: 'Feb', value: 2, tone: 'later' },
  { label: 'Mar', value: 1, tone: 'later' },
  { label: 'Apr', value: 0, tone: 'later' },
  { label: 'May', value: 7, tone: 'later' },
]

const JOURNAL_WEEKS = [3, 2, 2, 4, 3, 4, 6, 6, 11, 13]

/* ----------------------------------------------------------------- charts */

function forecastChart() {
  const W = 704
  const H = 190
  const left = 34
  const right = 8
  const top = 22
  const baseline = 154
  const max = 7
  const slot = (W - left - right) / FORECAST.length
  const barWidth = 34
  const y = (value) => baseline - (value / max) * (baseline - top)
  const parts = []

  for (const tick of [0, 2, 4, 6]) {
    const ty = y(tick)
    parts.push(`<line class="grid" x1="${left}" y1="${round(ty)}" x2="${W - right}" y2="${round(ty)}"/>`)
    parts.push(`<text x="${left - 8}" y="${round(ty + 4)}" text-anchor="end">${tick}</text>`)
  }
  parts.push(`<line class="baseline" x1="${left}" y1="${baseline}" x2="${W - right}" y2="${baseline}"/>`)
  parts.push(`<text x="${left - 8}" y="${baseline + 4}" text-anchor="end">0</text>`)

  FORECAST.forEach((bar, index) => {
    const x = left + slot * index + (slot - barWidth) / 2
    const height = baseline - y(bar.value)
    if (bar.value > 0) {
      parts.push(
        `<path class="bar-${bar.tone}" d="${barPath(x, y(bar.value), barWidth, height, 4)}"/>`,
      )
      parts.push(
        `<text class="value" x="${round(x + barWidth / 2)}" y="${round(y(bar.value) - 7)}" text-anchor="middle">${bar.value}</text>`,
      )
    } else {
      parts.push(
        `<path class="bar-empty" d="${barPath(x, y(0) - 3, barWidth, 3, 1)}"/>`,
      )
      parts.push(
        `<text x="${round(x + barWidth / 2)}" y="${round(y(0) - 10)}" text-anchor="middle">0</text>`,
      )
    }
    const overdue = bar.tone === 'overdue'
    const jan = bar.label === 'Jan'
    parts.push(
      `<text x="${round(x + barWidth / 2)}" y="${baseline + 22}" text-anchor="middle" class="${jan ? 'value' : ''}">${bar.label}</text>`,
    )
  })

  return `<svg class="chart chart-svg" viewBox="0 0 ${W} ${H}" role="img" aria-labelledby="forecast-title forecast-desc">
  <title id="forecast-title">Doses due, next six months</title>
  <desc id="forecast-desc">Two doses are overdue. Three are due in December, seven in January, two in February, one in March, none in April and seven in May. Two more fall later in 2027.</desc>
  ${parts.join('\n  ')}
</svg>`
}

function sparkChart() {
  const W = 336
  const H = 82
  const top = 8
  const baseline = 62
  const max = 14
  const x0 = 2
  const x1 = W - 2
  const points = JOURNAL_WEEKS.map((value, index) => [
    round(x0 + (index * (x1 - x0)) / (JOURNAL_WEEKS.length - 1)),
    round(baseline - (value / max) * (baseline - top)),
  ])
  const last = points[points.length - 1]
  const dots = points
    .map(([x, y]) => `<circle class="point" cx="${x}" cy="${y}" r="2.4"/>`)
    .join('')
  return `<svg class="chart spark" viewBox="0 0 ${W} ${H}" role="img" aria-labelledby="spark-title spark-desc">
  <title id="spark-title">Journal entries per week</title>
  <desc id="spark-desc">Weekly entries rose from three in the week of 28 September to thirteen this week; eleven were logged last week.</desc>
  <path class="area" d="${areaPath(points, baseline)}"/>
  <path class="line" d="${linePath(points)}"/>
  ${dots}
  <circle class="point-halo" cx="${last[0]}" cy="${last[1]}" r="7"/>
  <circle class="point-last" cx="${last[0]}" cy="${last[1]}" r="4"/>
  <line class="baseline" x1="0" y1="${baseline}" x2="${W}" y2="${baseline}"/>
  <text x="${x0}" y="${H - 2}" text-anchor="start">28 Sep</text>
  <text x="${W / 2}" y="${H - 2}" text-anchor="middle">2 Nov</text>
  <text x="${x1}" y="${H - 2}" text-anchor="end">This week</text>
</svg>`
}

/* ----------------------------------------------------------------- markup */

const OPENER = `
  <div class="opener">
    <div class="opener-left">
      <p class="opener-date">Wednesday 2 December 2026</p>
      <p class="greeting">Good evening, Daniel</p>
      <p class="opener-sub">6 pets · 5 doses need a look · 2 visits this week</p>
    </div>
    <div class="quicklog" aria-label="Quick log">
      <span class="t-overline">Quick log</span>
      <button class="q-select" type="button">Bella ${icon('chevron-down', { size: 14 })}</button>
      <button class="q-chip" type="button">Walk</button>
      <button class="q-chip" type="button">Fed</button>
      <button class="q-chip" type="button">Meds</button>
      <button class="q-chip" type="button">Note</button>
      <a class="q-more" href="#">More</a>
    </div>
  </div>`

const KPI_STRIP = `
  <section class="kpi-strip" aria-label="Household summary">
    ${KPIS.map(
      (kpi) => `<a class="kpi" href="#" aria-label="${kpi.value} ${kpi.label.toLowerCase()} — ${kpi.detail}">
      <span class="t-overline kpi-label">${kpi.tone === '' ? '' : `<span class="status-dot ${kpi.tone}" aria-hidden="true"></span>`}${kpi.label}</span>
      <span class="kpi-num"${kpi.accent ? ' style="color: var(--brand-accent)"' : ''}${kpi.key === 'overdue' ? ' style="color: var(--status-overdue)"' : ''}${kpi.key === 'due-soon' ? ' style="color: var(--status-due-soon)"' : ''}>${kpi.value}</span>
      <span class="kpi-detail">${kpi.detail}</span>
      <span class="kpi-trail" aria-hidden="true">${icon('arrow-right', { size: 14 })}</span>
    </a>`,
    ).join('\n    ')}
  </section>`

const CHARTS = `
  <div class="row-charts">
    <section class="card card-chart" aria-labelledby="forecast-heading">
      <div class="card-head">
        <div class="card-head-left">
          <h2 class="t-overline" id="forecast-heading">Due forecast</h2>
          <span class="count">next 6 months</span>
        </div>
        <a class="card-link" href="#">Vaccinations ${icon('arrow-right', { size: 12 })}</a>
      </div>
      <div class="chart-body">${forecastChart()}</div>
      <div class="chart-caption">
        <span class="legend"><span class="status-dot dot-overdue"></span>2 overdue doses</span>
        <span class="legend"><span class="status-dot dot-due-soon"></span>3 due soon</span>
        <span class="legend-sep" aria-hidden="true"></span>
        <span class="insight">January is the heavy month — 7 doses.</span>
      </div>
    </section>

    <section class="card card-chart logging" aria-labelledby="logging-heading">
      <div class="card-head">
        <div class="card-head-left">
          <h2 class="t-overline" id="logging-heading">Logging</h2>
          <span class="count">10 weeks</span>
        </div>
        <a class="card-link" href="#">Journal ${icon('arrow-right', { size: 12 })}</a>
      </div>
      <div class="logging-body">
        <div class="log-stat"><span class="log-big">60</span><span class="log-unit">entries · 90 days</span></div>
        ${sparkChart()}
        <div class="log-foot"><span><strong>13</strong> this week</span><span><strong>11</strong> last week</span><span>4.6 / week</span></div>
      </div>
    </section>
  </div>`

const BOTTOM = `
  <div class="row-bottom">
    <section class="card attention" aria-labelledby="attention-heading">
      <div class="card-head">
        <div class="card-head-left">
          <h2 class="t-overline" id="attention-heading">Needs attention</h2>
          <span class="count">5 doses</span>
        </div>
        <a class="card-link" href="#">View all ${icon('arrow-right', { size: 12 })}</a>
      </div>
      <ul class="attention-list">
        ${ATTENTION.map(
          (row) => `<li><a class="row-link attention-row" href="#" title="Due ${row.due}">
          <span class="status-dot ${row.status === 'overdue' ? 'dot-overdue' : 'dot-due-soon'}" aria-hidden="true"></span>
          <span class="att-name">${row.pet} <span class="sep">·</span> ${row.vaccine}</span>
          <span class="att-phrase status-${row.status}">${row.phrase}</span>
          <span class="att-trail">Review ${icon('arrow-right', { size: 12 })}</span>
        </a></li>`,
        ).join('\n        ')}
      </ul>
    </section>

    <div class="bottom-right">
      <section class="card visit-card" aria-labelledby="visit-heading">
        <div class="card-head">
          <h2 class="t-overline" id="visit-heading">Next visit</h2>
          <a class="card-link" href="#">All appointments</a>
        </div>
        <div class="visit-body">
          <div class="visit-when"><span class="visit-day">Fri 4 Dec</span><span class="visit-time">09:30</span></div>
          <p class="visit-pet"><strong>Bella</strong> · Annual wellness check</p>
          <p class="visit-clinic">Paws &amp; Claws Veterinary Clinic</p>
        </div>
      </section>

      <section class="card journal-card" aria-labelledby="journal-heading">
        <div class="card-head">
          <h2 class="t-overline" id="journal-heading">Recent journal</h2>
          <a class="card-link" href="#">View all</a>
        </div>
        <ul class="journal-list">
          <li><a class="row-link journal-row" href="#"><span class="day">Today</span><span class="time">18:05</span><span class="what"><span class="kind">Fed ·</span> Dinner: chicken and rice</span></a></li>
          <li><a class="row-link journal-row" href="#"><span class="day">Today</span><span class="time">08:15</span><span class="what"><span class="kind">Fed ·</span> Senior wet food, half a packet</span></a></li>
          <li><a class="row-link journal-row" href="#"><span class="day">Today</span><span class="time">07:45</span><span class="what"><span class="kind">Fed ·</span> Pellet breakfast and hay</span></a></li>
        </ul>
      </section>
    </div>
  </div>
</div>`

const POPULATED = `
<div class="page-scenario when-populated">
${OPENER}
${KPI_STRIP}
${CHARTS}
${BOTTOM}
</div>`

const EMPTY = `
<div class="page-scenario when-empty">
  <div class="opener">
    <div class="opener-left">
      <p class="opener-date">Wednesday 2 December 2026</p>
      <p class="greeting">Good evening, Daniel</p>
      <p class="opener-sub">No pets yet — Home starts filling in with the first one.</p>
    </div>
  </div>

  <section class="card onboarding" aria-label="Get started">
    <span class="onboard-icon">${icon('paw-print', { size: 22 })}</span>
    <div class="onboard-copy">
      <h2>Start your household</h2>
      <p>Add a pet, then log a dose or a visit. Due dates, the forecast and the journal build from there.</p>
    </div>
    <button class="btn-primary" type="button">${icon('plus', { size: 16 })} Add pet</button>
  </section>

  <section class="kpi-strip" aria-label="Empty household summary">
    <div class="kpi"><span class="t-overline kpi-label">Pets</span><span class="kpi-num">0</span><span class="kpi-detail">In the household</span></div>
    <div class="kpi"><span class="t-overline kpi-label">Overdue</span><span class="kpi-num">0</span><span class="kpi-detail">Nothing past due</span></div>
    <div class="kpi"><span class="t-overline kpi-label">Due soon</span><span class="kpi-num">0</span><span class="kpi-detail">No doses yet</span></div>
    <div class="kpi"><span class="t-overline kpi-label">Visits this week</span><span class="kpi-num">0</span><span class="kpi-detail">No visits booked</span></div>
  </section>

  <div class="row-charts">
    <section class="card card-chart" aria-label="Empty forecast">
      <div class="card-head"><div class="card-head-left"><h2 class="t-overline">Due forecast</h2><span class="count">next 6 months</span></div></div>
      <div class="empty-chart">
        <span class="empty-icon">${icon('syringe', { size: 20 })}</span>
        <strong>No doses on record</strong>
        <p>Add a vaccination and its next due date to see the next six months.</p>
      </div>
    </section>
    <section class="card card-chart logging" aria-label="Empty logging">
      <div class="card-head"><div class="card-head-left"><h2 class="t-overline">Logging</h2><span class="count">10 weeks</span></div></div>
      <div class="empty-chart">
        <span class="empty-icon">${icon('notebook-pen', { size: 20 })}</span>
        <strong>Nothing logged yet</strong>
        <p>Quick log a walk, a feed or a note; the weekly rhythm appears here.</p>
      </div>
    </section>
  </div>

  <div class="row-bottom">
    <section class="card attention" aria-labelledby="empty-attention-heading">
      <div class="card-head">
        <div class="card-head-left"><h2 class="t-overline" id="empty-attention-heading">Needs attention</h2><span class="count">0 doses</span></div>
      </div>
      <div class="attention-list"><p class="t-small muted" style="padding: 8px;">Nothing needs attention. Every tracked booster is in date.</p></div>
    </section>
    <div class="bottom-right">
      <section class="card visit-card">
        <div class="card-head"><h2 class="t-overline">Next visit</h2><a class="card-link" href="#">All appointments</a></div>
        <div class="visit-body"><p class="visit-purpose">No visit booked. Schedule one from Appointments.</p></div>
      </section>
    </div>
  </div>
</div>`

const BODY = `
${POPULATED}
${EMPTY}`

module.exports = {
  id: 'kpi-trends',
  title: 'PetLog Home — concept 1: signal board',
  css: CSS,
  body: BODY,
  hoverSelector: '.attention-row',
}
