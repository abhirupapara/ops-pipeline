# ops-pipeline

An interactive walk through the ecommerce and NDIS operation I built and run: **13 systems**,
5 platforms of record, four journeys a real order can take through them.

**[Open it &rarr;](https://abhirupapara.github.io/ops-pipeline/)**

No dependencies, no build tooling, no framework. One HTML file, hand written.

---

## What you are looking at

Pick a journey — an NDIS order, a hospital purchase order, a stockout, a faulty return — and it
plays through step by step:

- **The band across the top** shows which system owns each run of steps, so handoffs are visible.
- **The pipeline** is the sequence itself. The rail between two nodes fills as the step runs, so
  it doubles as a playhead. Click any node to jump to it.
- **The lanes underneath** are the platforms of record. A marker lights when that step actually
  calls out to Shopify, Gorgias, Starshipit, Formstack or Dialpad — so you can see which steps
  are integration and which are pure decision.
- **The console** prints what the step did and, where it matters, why.
- **The gate ledger** under the controls is all 23 steps across all four journeys as one row of
  marks: grey ran on its own, amber was a judgement call, rust stopped and waited for a person.
  Click any mark to jump straight to that step. It is the only cross-journey navigator on the
  page, and it is what makes the "0 send without a person" claim countable rather than asserted.
- **The atlas at the bottom** is every system against every platform, with the marginal totals.
  A journey shows one path through the operation; this shows its shape.
- **At the end of a journey** it lands: what the run actually achieved, the counts behind it, the
  design call from the last system to touch it, and the next journey.

**Hover anything and everything related answers.** Hover a platform lane and the steps that call
it stay lit while the rest dim, along with every system that talks to it. Hover a system and its
steps and its platforms light instead. Without that rule these are four diagrams you
cross-reference by eye; with it they are one instrument.

Click any system for what it does, the design call behind it, and what starts it off. Click any
platform for what it holds and how much of the operation touches it.

### What the atlas says that a journey cannot

Two platforms of record carry 19 of the 23 declared integrations; the other three are
single-purpose edges. Six of the thirteen systems appear in none of the four journeys, because
they do not start from an order — the trigger line under each name says whether it begins with a
ticket, an intake form, an emailed document, a schedule or a missed call.

The row totals and the column totals are counted at runtime from the same data the pipeline uses,
and a test asserts they agree.

### On the glyphs

The five platform marks are drawn by hand in `src/data.js`. They are **not** those companies'
logos, and deliberately so: the page is not allowed to fetch anything, and redrawing someone's
trademark from memory is both legally sloppy and visually wrong. Each one depicts what the
platform *does* in this operation — an order book, a ticket, a delivery, a form, a handset. A
test rejects any glyph carrying its own `viewBox`, a `class`, or anything that reaches for a URL.

## Why it exists

Describing thirteen back-office systems in a paragraph is unreadable and unverifiable. Showing
one order moving through them is neither. The interesting part of operations work is not the
list of integrations — it is where the decisions sit, what is allowed to happen without a human,
and what deliberately is not.

## Architecture

```mermaid
flowchart LR
  subgraph src["src/ — the source"]
    D["data.js<br/><i>systems, platforms, journeys</i>"]
    A["app.js<br/><i>player, no dependencies</i>"]
    C["styles.css"]
    H["index.html<br/><i>template</i>"]
  end

  D --> B["scripts/build.mjs<br/><i>inline, strip module syntax</i>"]
  A --> B
  C --> B
  H --> B
  B --> O["docs/index.html<br/><i>single file, committed</i>"]

  D -.->|imported as a module| T["tests/<br/><i>node:test, zero deps</i>"]
  O -.->|rebuilt and compared| T

  O --> P["GitHub Pages"]
  O --> I["iframe on the portfolio"]
  O --> F["file:// double-click"]
```

### Why there is a build step for a page with no dependencies

Two requirements pull in opposite directions. The tests need `data.js` to be a real ES module so
they can import it. The artifact needs to be a single file with no module loading, so it opens
from disk by double-click and works inside a sandboxed iframe.

`scripts/build.mjs` is 60 lines: it inlines the CSS and JS, strips `export` from the data module,
and writes `docs/index.html`. Cheaper than a bundler, and the seam is a documented one rather
than an accident.

### Why the data is separate from the player

Everything on screen is generated from `src/data.js`. Nothing is hardcoded in markup. That means
a typo cannot produce a wrong-but-plausible diagram — it produces a failing test, because the
tests check the data model rather than the pixels:

- every step names a system that exists
- every lane marker names a platform that exists
- **a step can never touch a platform its system does not list** — the one that stops the diagram
  claiming a connection that is not there
- every family has systems, every platform is used, every system explains its design call
- every journey still shows a person in the loop, and has a sentence to land on at the end
- no console line is wider than the panel, which renders pre-formatted and would clip it
- every glyph is self-contained: no viewBox of its own, no class, nothing fetched
- every system starts from one of exactly five triggers, so the atlas column stays comparable
- the atlas adds up the same in both directions
- **the gate on a step is derived from what it printed, never stored beside it** — the ledger and
  the console are the same claim shown twice, and two fields would eventually disagree

## Running it

```bash
npm run build          # writes docs/index.html
npm test               # privacy guard, then the full suite
```

Then open `docs/index.html`. No server needed.

## Embedding it

```html
<iframe
  src="https://abhirupapara.github.io/ops-pipeline/"
  title="Ecommerce operations pipeline"
  loading="lazy"
  style="width:100%;height:1400px;border:0"
></iframe>
```

It loads nothing from the network — a test asserts there is no external script, stylesheet or
image — so it works behind a strict content policy.

## Linking to a step

`#po` opens that journey. `#po/4` opens it at step four. The hash is written back as you move, so
the smallest citable unit is a step rather than the whole page — useful when the thing worth
pointing at is one rule, not the whole operation.

## The systems

| Family | Systems |
| --- | --- |
| Order operations | purchase order intake, exchange orders |
| Customer care | out of stock handler, faults workflow, showroom booking, PDF invoicing, ticket noise filter, missed call texter |
| NDIS and B2B billing | NDIS order flow, payment followup, payment reconciliation, store credit |
| Reporting | NDIS monthly report |

All of them follow the same four rules, which are on the page:

1. Draft first. A person releases anything that reaches a customer.
2. Nothing sends twice. One shared idempotency layer, imported not reinvented.
3. Preview, then apply. Anything that writes runs read-only first.
4. Business rules live in code. A rule a script cannot enforce is a hope.

## On the data

The systems and the platforms are real. **Every value that flows through them here is invented.**
No customer, clinic, order, invoice or plan manager from the business appears anywhere in this
repository, and the console output is illustrative rather than captured.

`scripts/check-private.mjs` runs on every commit through a pre-commit hook and again in CI. It
blocks credentials, named customers, commercial figures and unreleased plans. Credential rules
cannot be waived.

## Related

- [ecom-metrics](https://github.com/abhirupapara/ecom-metrics) — the metrics definitions behind
  the reporting, with a generated dashboard
- [ops-agent](https://github.com/abhirupapara/ops-agent) — ticket routing with a hand-labelled
  eval set and an honest rules baseline
- [ndis-billing](https://github.com/abhirupapara/ndis-billing) — three-party billing rules, dated
  price catalogues, claim validation

## Licence

MIT.
