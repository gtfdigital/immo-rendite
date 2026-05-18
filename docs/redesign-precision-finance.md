# Precision Finance Redesign

**File affected:** `index.html` (~1730 lines)
**Theme name:** Precision Finance
**Target audience:** Serious German real estate investors

---

## 1. Overview

The application was fully redesigned from a light "parchment" theme to a dark "Precision Finance" aesthetic. The redesign replaces the previous centered single-column layout with a fixed two-column shell, introduces inline SVG charting, adds a 10-year projection engine, and broadens the tax calculation controls. The visual language shifts to high-contrast dark surfaces, a gold accent color, and monospaced data typography to reinforce the analytical character of the tool.

---

## 2. Architecture Changes

### Layout

The previous layout used a centered, max-width constrained single column. The redesign introduces a full-viewport two-column shell built from three stacked structural elements:

| Element | ID | Role |
|---|---|---|
| Sticky header bar | `#app-header` | 52 px tall; contains logo mark and app title; `position: sticky; top: 0; z-index: 200` |
| Fixed-width sidebar | `#sidebar` | 280 px wide; `position: sticky; top: 52px; height: calc(100vh - 52px)`; scrolls independently |
| Fluid main area | `#main` | `flex: 1; min-width: 0`; receives all result panels |

The two columns are children of `#app-shell`, which uses `display: flex; align-items: stretch`.

### Minimum viewport

`min-width: 1200px` is set on `html, body`. Mobile breakpoints from the previous version have been removed entirely. The application is desktop-only.

### Font stack

| Role | Previous | New |
|---|---|---|
| Display / headings | DM Sans | Fraunces (variable, optical size 9–144, weight 300) |
| Body / UI labels | DM Sans | IBM Plex Sans (weights 400, 500, 600) |
| Data / numbers / code | DM Mono | IBM Plex Mono (weights 300, 400) |

Fonts are loaded from Google Fonts via a single `<link>` in `<head>`.

---

## 3. CSS Design Tokens

All tokens are declared in the `:root` block at the top of the `<style>` element.

### Color tokens

| Token | Value | Usage |
|---|---|---|
| `--bg-base` | `#0e0f11` | Page background |
| `--bg-surface` | `#161820` | Sidebar, header, result cards, projection panel |
| `--bg-elevated` | `#1e2028` | Inset panels (NK panel, EK display, checkboxes) |
| `--border` | `#2a2c35` | Default rule / grid line color |
| `--border-strong` | `#3a3d4a` | Emphasized separators and total rows |
| `--text-primary` | `#f0ede8` | Main readable text, slider current values |
| `--text-secondary` | `#8a8fa8` | Labels, table row descriptors |
| `--text-muted` | `#52566a` | Sub-labels, chart axis text, footer copy |
| `--accent-gold` | `#c9a84c` | Primary interactive accent; slider fill, active tabs, checkmarks, focus rings |
| `--accent-gold-dim` | `#7a6430` | Sidebar panel left-border accent |
| `--positive` | `#4a9e6e` | Positive numeric values (`.pos`) |
| `--negative` | `#b85c4a` | Negative numeric values (`.neg`) |
| `--neutral` | `#5a6078` | Neutral/non-cash values such as AfA (`.neutral`) |
| `--chart-1` | `#c9a84c` | Line/bar series 1 — Immobilienwert |
| `--chart-2` | `#4a7fb5` | Line/bar series 2 — Eigenkapital / Tilgung |
| `--chart-3` | `#b85c4a` | Line/bar series 3 — Restschuld / Zinsen |
| `--chart-4` | `#4a9e6e` | Bar series 4 — positive Cashflow |

### Font tokens

| Token | Value |
|---|---|
| `--font-display` | `'Fraunces', serif` |
| `--font-body` | `'IBM Plex Sans', sans-serif` |
| `--font-mono` | `'IBM Plex Mono', monospace` |

---

## 4. New UI Sections

### 4.1 Sticky KPI Strip (`#kpi-strip`)

A four-cell strip sits directly below the header, `position: sticky; top: 52px; z-index: 100`. It recalculates on every `calc()` call and gives an at-a-glance read of the four most decision-relevant metrics.

| Cell ID | Label | Formula |
|---|---|---|
| `#kpi-brutto` / `#m-brutto` | Bruttorendite | `(Kaltmiete × 12) / Kaufpreis × 100` |
| `#kpi-netto` / `#m-netto` | Nettorendite | `nettoVorZins / (Kaufpreis + Nebenkosten) × 100` |
| `#kpi-rendite-ek` / `#m-rendite-ek` | EK-Rendite | `cashflowNetto / ekAktuell × 100` |
| `#kpi-cashflow` / `#m-cashflow` | Cashflow / Monat | `cashflowNetto / 12` |

Color thresholds for Bruttorendite: `pos` ≥ 5 %, `neutral` ≥ 3 %, `neg` < 3 %.
Color thresholds for Nettorendite: `pos` ≥ 3 %, `neutral` ≥ 1 %, `neg` < 1 %.

### 4.2 Results Grid (`#results-grid`)

A 2 × 2 CSS Grid (`grid-template-columns: 1fr 1fr; gap: 1px`) with a `var(--border)` background that renders as hairline dividers between cells. Each cell is a `.r-card`.

| Card | Title | Key output IDs |
|---|---|---|
| Top-left | Finanzierung | `r-kredit`, `r-rate`, `r-zinsen-mo`, `r-tilgung-mo`, `r-zinsen` |
| Top-right | Kaufnebenkosten | `r-kp`, `r-nk-gst`, `r-nk-notar`, `r-nk-makler`, `r-gesamtinv` |
| Bottom-left | Monatliche Ubersicht | `r-miete-mo`, `r-leerstand-mo`, `r-netto-mo`, `r-rate2`, `r-instand-mo`, `r-verwaltung-mo`, `r-hausgeld-mo`, `r-cashflow-mo` |
| Bottom-right | Steuerlicher Effekt (VuV) | `r-vuv-einnahmen`, `r-vuv-kosten`, `r-afa`, `r-vuv`, `r-steuersatz`, `r-steuereffekt`, `r-steuer-mo` |

### 4.3 10-Jahres-Projektion Panel (`#projection-panel`)

A panel below the results grid containing a tab-controlled header and three view panes. The projection horizon is driven by the `Betrachtungszeitraum` slider and updates dynamically.

#### Tab structure

```
#projection-panel
  #proj-header
    #proj-header-title   ("Projektion über N Jahre")
    ul.tab-list [role="tablist"]
      button#tb-wert      → #tab-wert
      button#tb-cashflow  → #tab-cashflow
      button#tb-zinsen    → #tab-zinsen
  #tab-wert   .tab-pane  (Wertentwicklung)
  #tab-cashflow .tab-pane (Cashflow-Verlauf)
  #tab-zinsen .tab-pane  (Zinslast vs. Tilgung)
```

#### Tab pane contents

| Tab ID | Chart container | Table body ID | Table columns |
|---|---|---|---|
| `#tab-wert` | `#chart-wert-wrap` | `#proj-tbody-wert` | Jahr, Immo-Wert, Restschuld, Eigenkapital, Cashflow netto, Rendite p.a. |
| `#tab-cashflow` | `#chart-cf-wrap` | `#proj-tbody-cf` | Jahr, Cashflow netto, Kumuliert |
| `#tab-zinsen` | `#chart-zins-wrap` | `#proj-tbody-zins` | Jahr, Zinsen, Tilgung, Annuitat gesamt |

The Wertentwicklung tab also has a `<tfoot>` (`#proj-tfoot-wert`) that shows the horizon-year totals row.

---

## 5. New and Changed Calculation Features

### 5.1 Leerstand slider

Vacancy was previously hardcoded at 5 %. It is now a user-controlled slider (`#s-leerstand`).

```
id:    s-leerstand
min:   0   (raw)  →  0.0 %
max:   200 (raw)  →  20.0 %
step:  5   (raw)  →  0.5 % increments
```

The raw value is divided by 10 inside `calc()` to obtain the percentage:

```js
const leerstandPct = gv('s-leerstand') / 10;   // 0 – 20 %
const leerstand    = mieteJahr * (leerstandPct / 100);
```

The live display (`#v-leerstand`) shows the value formatted to one decimal place.

### 5.2 AfA dual checkbox (mutually exclusive)

Two checkboxes replace the previous single AfA calculation. They are enforced as mutually exclusive via JavaScript event listeners — checking one unchecks the other.

| Checkbox ID | Rate | Condition |
|---|---|---|
| `cb-afa-standard` | 2.0 % | Default; Neubau or post-1924 construction |
| `cb-afa-alt` | 2.5 % | Altbau with building permit before 1 January 1925 |

Both checkboxes are unchecked simultaneously is valid; in that case `afaPct = 0` and no depreciation is applied.

The depreciation base is always 80 % of Kaufpreis (Gebaeudeanteil):

```js
const gebaeude = kp * 0.8;
const afa      = (gebaeude * afaPct) / 100;
```

### 5.3 `buildProjection()`

New function. Returns a year-by-year array used by all three projection views.

```js
function buildProjection(
  jahre,        // number  — projection horizon in years
  kredit,       // number  — initial loan amount (EUR)
  zins,         // number  — annual interest rate (%)
  tilg,         // number  — annual repayment rate (%)
  nettoVorZins, // number  — annual net income before interest (EUR)
  afa,          // number  — annual depreciation allowance (EUR)
  stPct,        // number  — personal income tax rate (%)
  kp,           // number  — Kaufpreis (EUR)
  wert,         // number  — annual appreciation rate (%)
  ekAktuell     // number  — equity at purchase (EUR)
): Array<ProjectionRow>
```

**Return type — `ProjectionRow`:**

| Field | Type | Description |
|---|---|---|
| `jahr` | `number` | Year index (1 to `jahre`) |
| `wert` | `number` | Property value: `kp × (1 + wert/100)^jahr` |
| `restschuld` | `number` | Remaining loan balance (never negative) |
| `ekImmo` | `number` | Implicit equity: `wert − restschuld` |
| `cashflow` | `number` | Annual net cashflow after interest and tax effect |
| `kumulCashflow` | `number` | Running cumulative cashflow from year 1 |
| `zinsen` | `number` | Annual interest charge on remaining balance |
| `tilgung` | `number` | Annual principal repayment (capped at restschuld) |
| `annuitaet` | `number` | `zinsen + tilgung` |
| `rendite` | `number` | Total return on initial equity (%) |

**Tax logic per year:**

```js
const vuvI    = nettoVorZins - zinsI - afa;
const stI     = vuvI < 0
  ? (Math.abs(vuvI) * stPct) / 100    // loss → tax refund (positive)
  : (-vuvI * stPct) / 100;            // profit → tax charge (negative)
const cashflowI = nettoVorZins - zinsI + stI;
```

**Return on equity formula:**

```js
renditeI = ((ekImmoI - ekAktuell + kumulCashflow) / ekAktuell) * 100
```

Where `ekImmoI` is property equity at year `i` and `ekAktuell` is the equity invested at purchase.

---

## 6. Chart Implementation

All charts are rendered as inline SVG using `document.createElementNS`. No external chart library is used. Charts are re-rendered on every `calc()` call and again on tab switch (to read the correct container width after the pane becomes visible).

### Shared helpers

```js
function makeSVG(w, h, label): SVGElement
// Creates an <svg> with viewBox, width, height, role="img", and aria-label.

function svgEl(tag, attrs): SVGElement
// Creates any SVG element with a flat attribute map.

function niceTick(range, count): number
// Returns a "nice" grid tick interval (1, 2, 5, or 10 × power of 10).
```

### `renderLineChart(containerId, rows)`

Renders the Wertentwicklung multi-line chart into the container identified by `containerId`.

- **Canvas size:** `H = 230 px`; width read from `container.getBoundingClientRect().width` (fallback 700).
- **Padding:** `{ top: 16, right: 16, bottom: 28, left: 72 }`.
- **Y scale:** Auto-ranged over all `wert`, `ekImmo`, and `restschuld` values; minimum 0 is enforced.
- **Series drawn:** `wert` (gold `--chart-1`), `ekImmo` (blue `--chart-2`), `restschuld` (red `--chart-3`).
- **Data marks:** Each data point gets a filled `<circle r="2.5">`.
- **X labels:** Rendered for all years when `rows.length <= 15`; otherwise thinned to roughly 10 labels.

### `renderCashflowChart(containerId, rows)`

Renders the Cashflow-Verlauf signed bar chart.

- **Canvas size:** `H = 200 px`.
- **Zero baseline:** A horizontal `<line>` is drawn at `yPos(0)`.
- **Bar color:** Positive cashflow uses `--chart-4` (green); negative uses `--chart-3` (red). Bars are at 85 % opacity.
- **Break-even marker:** When the first year with `cashflow >= 0` is found, a dashed vertical gold `<line>` is drawn through that year's bar, labeled `Break-even J.N`.

### `renderZinsChart(containerId, rows)`

Renders the Zinslast vs. Tilgung stacked bar chart.

- **Canvas size:** `H = 200 px`.
- **Stack order:** Zinsen segment at the bottom (`--chart-3`), Tilgung segment stacked on top (`--chart-2`). Each segment height is computed independently against the same Y scale.
- **Y scale:** Based on `max(annuitaet)` across all rows.

### Orchestrator

```js
function renderCharts(rows, ekAktuell): void
```

Calls all three chart renderers, then rebuilds the innerHTML of all three projection table bodies and the Wertentwicklung tfoot. Called at the end of every `calc()` invocation.

---

## 7. Accessibility

The following attributes were added as part of the redesign.

### Tab component

```html
<ul class="tab-list" role="tablist" aria-label="Projektionsansichten">
  <li role="presentation">
    <button role="tab" aria-selected="true"  aria-controls="tab-wert"     id="tb-wert">...</button>
  </li>
  <li role="presentation">
    <button role="tab" aria-selected="false" aria-controls="tab-cashflow" id="tb-cashflow">...</button>
  </li>
  <li role="presentation">
    <button role="tab" aria-selected="false" aria-controls="tab-zinsen"   id="tb-zinsen">...</button>
  </li>
</ul>

<div id="tab-wert"     role="tabpanel" aria-labelledby="tb-wert">...</div>
<div id="tab-cashflow" role="tabpanel" aria-labelledby="tb-cashflow">...</div>
<div id="tab-zinsen"   role="tabpanel" aria-labelledby="tb-zinsen">...</div>
```

`aria-selected` is toggled between `"true"` and `"false"` in the tab click handler.

### Range inputs

Every `<input type="range">` carries an explicit `aria-label` in German:

```html
<input type="range" id="s-kp"        aria-label="Kaufpreis" />
<input type="range" id="s-ek"        aria-label="Eigenkapital" />
<input type="range" id="s-zins"      aria-label="Zinssatz" />
<input type="range" id="s-tilg"      aria-label="Tilgung" />
<input type="range" id="s-miete"     aria-label="Kaltmiete" />
<input type="range" id="s-leerstand" aria-label="Leerstand" />
<input type="range" id="s-steuer"    aria-label="Steuersatz" />
<input type="range" id="s-wert"      aria-label="Wertsteigerung" />
<input type="range" id="s-jahre"     aria-label="Betrachtungszeitraum" />
```

### SVG charts

Each SVG created by `makeSVG()` has `role="img"` and a descriptive `aria-label` in German:

| Chart | `aria-label` |
|---|---|
| Line chart | `Liniendiagramm: Immobilienwert, Eigenkapital und Restschuld uber die Jahre` |
| Bar chart | `Balkendiagramm: Jahrlicher Netto-Cashflow` |
| Stacked bar | `Gestapeltes Balkendiagramm: Zinslast und Tilgung pro Jahr` |

### Focus ring

A gold focus indicator is applied globally via CSS:

```css
:focus-visible {
  outline: 2px solid var(--accent-gold);
  outline-offset: 3px;
}
```

---

## 8. Slider Fill Gradient

A `--pct` CSS custom property on each range input drives a linear gradient that fills the track up to the thumb position:

```css
input[type="range"] {
  background: linear-gradient(
    to right,
    var(--accent-gold) 0%,
    var(--accent-gold) var(--pct, 50%),
    var(--border-strong) var(--pct, 50%),
    var(--border-strong) 100%
  );
}
```

The property is written by `updateSliderFill(el)`:

```js
function updateSliderFill(el) {
  const pct = ((val - min) / (max - min)) * 100;
  el.style.setProperty('--pct', pct + '%');
}
```

This is called on every `input` event and on initialisation for all sliders.

---

## 9. Event Wiring

| Trigger | Handler |
|---|---|
| `s-kp` input | `syncEkToNK()` — recalculates NK, adjusts `s-ek` max and value, calls `calc()` |
| `cb-makler` change | `syncEkToNK()` |
| `cb-afa-standard` change | Unchecks `cb-afa-alt` if self checked, then `calc()` |
| `cb-afa-alt` change | Unchecks `cb-afa-standard` if self checked, then `calc()` |
| All other sliders (8 IDs) | `updateSliderFill(el)` then `calc()` |
| Any `.tab-btn` click | Toggle active tab + pane, update `aria-selected`, call `calc()` to re-render chart at correct width |

Initialisation sequence at page load:

1. `updateSliderFill` is called for all nine slider IDs.
2. `syncEkToNK()` is called once, which sets the EK slider's initial value to the computed Nebenkosten and triggers the first `calc()`.

---

## 10. Test Suite

**Location:** `tests/calc.test.js`
**Runner:** Node.js standard library (`assert` module). No test framework dependency.
**Execution:** `node tests/calc.test.js`

The test file re-implements the five pure functions from `index.html` as local copies, then exercises them with 36 assertions across six groups:

| Group | Tests | What is verified |
|---|---|---|
| `fmtEur` | 6 | Positive/negative formatting with and without sign prefix; rounding |
| `fmtPct` | 4 | Sign prefix, decimal places, zero, German comma separator |
| `colorClass` | 3 | Correct CSS class for positive, negative, and zero values |
| `calcNebenkosten` | 5 | Each NRW cost component and totals with/without Maklerprovision |
| `calcKredit` | 4 | Loan amount for equity = NK, equity > NK, full cash purchase, equity < NK |
| `buildProjection` | 14 | Row count, year indexing, monotonic property value, declining debt, non-negative debt, annuity identity, cumulative cashflow consistency, year-10 compound growth, zero-loan edge case, VuV tax direction |

Exit code is `0` on full pass, `1` if any assertion fails.
