# 10 · Nav badges are scope-adaptive

Owner request (2026-12-03): the two band badges — **Vaccinations** and **Appointments** — must count what the
current scope shows, not always the whole household.

## The rule

| Route | Vaccinations badge | Appointments badge |
| --- | --- | --- |
| `/`, `/pets`, `/profile`, household sections (`/vaccinations`, `/appointments`, …) | all pets | all pets |
| `/pets/:id` and `/pets/:id/<section>` | that pet only | that pet only |

So the badge always equals the number the page under it would list:

- Vaccinations = doses needing attention (overdue + due soon) in scope, matching the filtered list.
- Appointments = **scheduled visits that are upcoming** (`status === 'scheduled'` and `scheduledAt > now`)
  in scope, matching the Appointments page's Upcoming view.

## Copy

The tooltip and accessible name state the scope, so the number is never ambiguous:

- household: `Household · 2 overdue · 3 due soon` / `Household · 3 scheduled visits`
- pet: `Bella · 1 overdue · 2 due soon` / `Bella · 1 scheduled visit`

## Implementation constraints

- One derivation: `computeHouseholdAttention` already loads the household rows; scope filtering happens in
  memory on `petId`, so no second query, no new index, no schema change.
- The badge remains inside the existing lazy island (`NavAttentionBadge` + `Suspense`), so first load is
  unchanged; scope changes must re-render it (hook takes `petId`).
- Zero renders nothing, unchanged.
- Liveness: a booking, cancellation or dose correction updates the badge without a reload; the minute tick
  keeps "upcoming" honest across midnight.

## Tests

For each badge: household count vs pet count differ correctly; a pet route excludes other pets; zero hides;
booking/cancelling updates live; the tooltip names the scope. Screenshots: band at 1440 with both badges in
household scope, and on `/pets/<id>` with the scoped numbers.
