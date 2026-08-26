# Economic Model — Professional Services Learning Lab

Client-side React application that models the economics of a professional services firm and shows the region in which the business is viable, rather than a single projected number.

Bilingual PT/EN, display conversion between BRL, EUR and GBP, 44-variable canonical dictionary, six simultaneous constraints, feasible-region chart and an illustrative robust point.

---

## Run

```bash
npm install
npm run dev
```

Opens on `http://localhost:5173`.

## Build

```bash
npm run build     # output in dist/
npm run preview   # serve the production build locally
```

## Dependencies

| Package | Version | Why |
| --- | --- | --- |
| `react` | ^18.3.1 | `useDeferredValue` requires React 18 or later |
| `react-dom` | ^18.3.1 | rendering |
| `vite` | ^5.4.11 | dev server and build (dev dependency) |
| `@vitejs/plugin-react` | ^4.3.4 | JSX transform (dev dependency) |

No UI framework, no CSS framework, no chart library, no backend, no API keys.

## Structure

```
package.json
vite.config.js
index.html
MIGRATION_BASELINE.md
src/
  main.jsx              entry point
  EconomicModel.jsx     the whole application: data, engine and interface
  styles.css            base reset only
```

`EconomicModel.jsx` is deliberately a single self-contained file. It exports the
dictionary (`VARIABLES`, `GROUPS`, `CONSTRAINTS`, `CURRENCIES`, `DEFAULT_FX`) as
named exports and the component as the default export, so the model data can be
imported elsewhere without pulling in the interface.

## Styling

All layout CSS lives inside `EconomicModel.jsx` as the `APP_CSS` constant and is
injected by the component itself through a `<style>` tag. `src/styles.css`
contains only a base reset.

This is intentional. An earlier version relied on ambient Tailwind utilities
(`flex`, `gap-4`, `items-center` and similar) that existed only in the original
preview environment. Outside it, the layout did not degrade — it collapsed. All
166 occurrences were replaced with explicit `.em-*` classes that travel with the
component.

**Do not add Tailwind or any other utility framework to make styling "easier".**
The component is self-contained by design, and reintroducing ambient utilities
would recreate the original portability failure.

## Responsive behaviour

One column by default; columns are added only where there is room. Breakpoints at
760, 900, 980 and 1180 px. Verified against 320, 375, 390, 768, 1024 and 1440 px
with no page-level horizontal overflow. The chart scales to its container through
its `viewBox` and never forces the page wider.

## Print / PDF

The "Save as PDF" button expands every collapsed panel and calls the browser
print dialog. Print behaviour is environment-dependent and was explicitly left
untouched during migration; verify it in the target environment.

## Verifying the migration

`MIGRATION_BASELINE.md` records every headline figure for the default scenario at
full floating-point precision. Open the imported app with untouched defaults, set
EN and BRL, and compare. Comparison should be exact. Any divergence means the
migration changed the model.

## What this is, and is not

It calculates the minimum revenue required by the configured economics and shows
which combinations of utilization, rate, capacity, cost and demand make that
requirement feasible. The required amount is a consequence of the selected
assumptions — not a forecast and not a budget.

It is not a P&L, a cash flow, a monthly budget, a tax simulator, a project pricing
model, a resourcing planner or a multi-studio consolidation. There are no months,
no seasonality and no invoice timing. One average rate stands for the whole
operation.

All default values are illustrative model assumptions, not any firm's actuals.
Reconcile with Finance, People and Delivery before any of it becomes a target.
The in-app **About** tab carries the full conceptual foundation and the list of
known limitations.
