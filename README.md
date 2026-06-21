# SmartRota

**Automatic staff shift scheduling.** Build a fair weekly rota in one click, balance
hours, optimise labour cost, resolve conflicts automatically and export a clean
schedule — all in the browser, in English or Russian, with no accounts and no server.

![SmartRota interface](assets/screenshot.png)

---

## Why

Manually planning a weekly rota is slow and error-prone: someone is always double
booked, a shift ends up understaffed, hours drift unevenly across the team, and the
labour cost is only discovered after payroll. SmartRota turns that into a one-click,
constraint-aware calculation you can trust.

The bundled sample is a 24/7 support centre (operators, dispatchers and shift leads),
but the model is generic — it fits any team that runs recurring shifts: clinics,
warehouses, security, hospitality, retail, call centres and more.

## What it automates

SmartRota is built around several automation features that work together — not a
single trick:

1. **Auto-generate rota** — a fairness-aware engine fills every open shift from
   scratch, respecting each person's availability, weekly hour limits and the
   one-shift-per-day rule. Staff with the fewest hours so far are prioritised so the
   workload stays balanced.
2. **Fill gaps** — keep the manual assignments you already made and let the engine
   complete only the empty seats.
3. **Balance hours** — redistributes assignments so utilisation (hours vs. each
   person's maximum) is spread as evenly as possible, while coverage is preserved.
4. **Optimise cost** — swaps higher-cost people for cheaper available ones wherever
   it lowers the weekly labour bill, staying overtime-aware and keeping coverage
   intact. On the sample data it trims the cost by tens of thousands automatically.
5. **Auto-resolve conflicts** — drops availability violations, fixes double bookings,
   trims anyone over their weekly maximum, then re-fills the freed seats — turning a
   messy board into a valid one in a single click.
6. **Live labour-cost calculation** — hours, overtime (configurable threshold and
   multiplier) and weekly cost are recomputed instantly per person and for the team.
7. **Automatic rule validation** — understaffed shifts, exceeded max hours,
   availability violations, double bookings and below-target hours are listed
   continuously.
8. **Insights dashboard** — average utilisation, scheduled headcount, average cost
   per day, optional weekly-budget tracking and a per-day coverage chart.
9. **Schedule export** — download the full rota and cost summary as a polished
   **PDF** or **JPG**, or print a clean landscape sheet.

## Features

- Weekly board: days × shift templates — click any cell to assign or remove people
- **Fully editable shifts** — set your own work times, the number of people required
  per shift, and rename or edit the morning / day / evening shifts yourself
- **Per-cell staffing** — override how many people a *specific* day + shift needs
  (e.g. a busy Friday evening can require more staff than a quiet Sunday morning).
  Open any cell, set the number, and the rota, coverage and conflict checks adapt
  instantly; reset to the shift default in one click
- **One-click night shift** (23:00–07:00, overnight hours handled correctly)
- Per-member profiles: role, hourly rate, target/max hours, day-by-day availability
- Open/closed days, overtime rules, currency, weekly budget and organisation name
- **Bilingual interface — English and Russian**, switchable instantly from the top bar
- Import / export your roster as JSON
- Keyboard shortcuts: `G` generate · `F` fill gaps · `P` print
- Responsive layout and a dedicated print stylesheet
- Local-first: everything is stored in your browser via `localStorage`

## Getting started

SmartRota is a static site with **no build step and no dependencies**. Because it
uses native ES modules, serve it over HTTP rather than opening the file directly.

```bash
# clone, then from the project folder:
python3 -m http.server 8000
# open http://localhost:8000
```

Any static server works (`npx serve`, VS Code Live Server, etc.).

### Deploy on GitHub Pages

1. Push this repository to GitHub.
2. Open **Settings → Pages**.
3. Set **Source** to `Deploy from a branch`, branch `main`, folder `/ (root)`.
4. Your scheduler will be live at `https://<username>.github.io/<repo>/`.

## Project structure

```
smartrota/
├── index.html          # markup and dialogs
├── css/
│   └── styles.css      # design system, layout, print styles
├── js/
│   ├── state.js        # data model, persistence, sample roster
│   ├── scheduler.js    # assignment engine, cost / coverage / validation / insights
│   ├── i18n.js         # English + Russian dictionary and helpers
│   ├── ui.js           # rendering helpers
│   └── app.js          # controller: events, modals, automations, export
└── assets/
    ├── logo.svg
    └── screenshot.png
```

## How the scheduler works

For every open day and shift, the engine collects the employees who are available
for that slot, are not already working that day, and still have room under their
weekly maximum. Candidates are sorted so that whoever is furthest below their target
hours is chosen first, which keeps the distribution fair. The same core powers
*Auto-generate* (clean board) and *Fill gaps* (preserving existing assignments),
while *Balance hours*, *Optimise cost* and *Auto-resolve* apply targeted 1-for-1
swaps and clean-ups on top. All cost, coverage, validation and insight figures are
derived from the resulting assignments as pure functions, so the analytics are always
in sync.

## Tech

Plain HTML, CSS and modern JavaScript (ES modules). No frameworks, no bundler, no
tracking, no network calls. The PDF export is built from a rendered `<canvas>` and
embedded into a hand-written PDF, so it works fully offline. The sample roster lets
you explore immediately; reset it any time from **Settings → Reset to sample**.

## Privacy

Your roster never leaves the device. There is no backend and no analytics — data
lives only in your browser's local storage.

## License

Released under the [MIT License](LICENSE).
