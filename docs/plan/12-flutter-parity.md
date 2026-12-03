# 12 · Parity with the latest Flutter build (documentation reference)

> **Status: documentation reference (2026-12-03).** This plan is the Flutter comparison the project
> documentation is written against: the Flutter build's screenshots are the "before", the React PetLog frames
> are the "after". The React Home composition recorded here — KPI strip · Next appointments · **Calendar**
> (marked visit days) · Needs attention · Recent journal, the logging habit as one caption line — is the
> shipped one ([plan 11](./11-home-composition.md) implemented; measured row 1 280 px / row 2 186 px;
> [`ACCEPTANCE` v2](../build/ACCEPTANCE.md) §9). React frames:
> `docs/build/shots/t21-home-{1440-light,1440-dark,1280-light,1024-light}.png`; Flutter reference stills:
> `docs/design/flutter-latest/{home,appointments,vaccinations,pets,journal,profile}-1440.png`.

Owner direction (2026-12-03): the deployed Flutter build at
`https://ariezcostales.github.io/pet-health-tracker-main/#/home` is the **latest Flutter version** of the app
and must be taken into account while the project documentation is written.

Reference screenshots captured from it at 1440×900 (Playwright, sample household, no interaction beyond
setup): `docs/design/flutter-latest/{setup,home,appointments,vaccinations,pets,journal,profile}-1440.png`.

## What the Flutter build is

Same product, same five entities, same sidebar sections: **Dashboard · Pets · Appointments · Vaccinations
(badge) · Health records · Journal**, with the owner in a footer row (`Maria Santos / Profile`). First run is
a household setup card (`Your name`, `Pet's name`, `Species`, `Weight (kg)`, `Date of birth`,
"Create my household", "Or start with the sample household").

## Screen-by-screen

| Screen | Flutter (latest) | React PetLog | Note for the docs |
| --- | --- | --- | --- |
| Chrome | Sidebar + top bar with the screen title, a search icon and a `+ Quick actions` menu | Pets-only sidebar (280/248) + nav-02 band (no title, no icons), Search field, theme toggle, avatar | React moves titles into the page head and makes the band the only navigation |
| Home | 4 counter cards (number left, label right) · Quick log row · **Pets** card · Needs attention · **Upcoming visits** · Recent journal | KPI strip (40px numbers, overline labels) · Quick log on the greeting row · **Next appointments** · **Calendar** · Needs attention · Recent journal | Same intent, different composition: React drops the Pets card (duplicate of the sidebar) and adds a calendar |
| Appointments | Upcoming/Past toggle · pet chips (All pets/Bella/Miso) · search · Table/Calendar toggle · table (When, Pet, Clinic, Purpose, Status, Actions) | Tabs Upcoming/Past/Table/Calendar · filters · table (When, Pet, Clinic, Purpose, Status, Manage) · V1 page head (`Appointments`, `24 visits · 6 upcoming`) · Book visit | React uses one row-action (`Manage`) and a page head with counts; Flutter uses per-row `Manage` too |
| Vaccinations | Same section; badge in the sidebar | Badge in the band, **scope-adaptive** (household vs pet) | React's badge is one of the documented deltas |
| Health records | Same section | Same section + R5 amendment (notes correctable, not append-only) | Documentation should state the rule change explicitly |
| Journal | Day-grouped entries with icons and times | Chips filter + grouped feed; quick log from Home | Same model, different affordances |
| Profile / Settings | Profile page + settings (theme) | `/profile` with owner address, preferences, household data | React stores the owner address and uses Dexie v2 |
| Theme | Light (screenshots) | Light **and dark** with a pre-paint script | React adds dark mode |
| Data | Flutter app's own storage; first-run setup | Dexie v2, offline, `demo-*` sample household, no account | React is local-first with no sign-in |
| Scope | Sidebar pets, no per-pet URL scope | Path scope `/pets/:id/<section>` with a `Household › Pet` breadcrumb | React's scope model is a documented differentiator |

## What the documentation should say

1. **React PetLog is a re-implementation of the Flutter app's domain, not a pixel port.** The five entities,
   the three record types and the reminders are identical; the shell, the Home composition and the scope
   model are deliberate redesigns.
2. **Parity gaps to verify before claiming full parity** — the Flutter app's *Settings* screen, any
   notifications/reminders delivery, and report/export features (strings for `Notification`, `Report`,
   `Share`, `Weight` exist in its bundle) have no confirmed React equivalent. Do not claim them until
   checked against the Flutter source or a walkthrough.
3. **The Flutter build's screenshots are the reference for "before"; the React frames are "after".** Pair
   them per screen in the documentation (Home, Appointments, Vaccinations, Journal, Profile).
