# Figures for the documentation (Appendix B.2)

Captured from the React PetLog web app at **1440×900, light theme, 1× scale**, demo household
(six pets), no focus rings, no cursor. Nothing in the app was changed to take these.

| File | Slot in the template | What it shows | Caption |
| --- | --- | --- | --- |
| `fig-b1-first-run.png` | B.1 "mobile login" | First-run household setup: name, pet name, species, weight, date of birth, `Create my household`, sample-household shortcut | **Fig. B.1.** First run — a household is created locally; there is no sign-in or account. |
| `fig-b2-pets.png` | B.2 "task list" | Pets list: avatars, names, species · breed, per-pet status, `Add pet`, search and filters | **Fig. B.2.** Pets list — every pet in the household with its most urgent status. |
| `fig-b3-add-pet.png` | B.3 "add form" | Add-pet dialog: name, species, breed, sex, date of birth, weight, microchip, primary `Add pet` | **Fig. B.3.** Add pet — one validated form; the primary action sits in the footer. |
| `fig-b4-priority.png` | B.4 "priority view" | Nala's scoped vaccinations: her overdue dose in red among up-to-date and superseded history | **Fig. B.4.** Priority view — a pet's doses with the overdue item highlighted. |

## Criteria applied to every figure

1. **Viewport 1440×900**, device scale factor 1 — no retina doubling, no browser chrome.
2. **Light theme**; a dark figure is optional and must be paired, never mixed.
3. **One primary action visible** per figure (Create / Add pet / Add vaccination).
4. **No transient UI**: no focus ring, no hover tooltip, no toast, no open select.
5. **Real demo data** (six pets), so numbers in the figures match the tables in the document.
6. **Captions sentence case**, ending with a full stop.

## Two things to fix in the template

- The appendix heading says **"React Native"**. This app is **React (web)** — rename it
  *"Appendix B.2: React Web Application Screenshots"* or the caption contradicts the implementation.
- The template's slots (login, task list, add form, priority view) come from a different product. The
  mapping above keeps the slot order while describing what this app actually has.

## If phone-sized figures are required later

At 390×844 only the first-run card renders well; in-app screens are not responsive yet (the band's five
links overflow, the 72px rail takes 18% of the width, and tables scroll sideways). Genuine phone figures
need the mobile design round first.
