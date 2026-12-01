# Cascada Model — Evaluation & Suggestions

**Reference spec:** `models.txt` (Data Inquiry Models, v1.0, 30 Nov 2026)
**Evaluated artifact:** `/home/jailop/devel/datainquiry/website/source/calcs/cascada.html` (Model "Cascada" v1.1.0, single file, 735 lines, ~49.8 KB)
**Method:** full read of the source + headless numerical verification of the model's own documented claims (Node harness, `verify.js`).
**Date:** 2026-12-01

---

## 1. Verdict in one paragraph

Cascada is an analytically honest, well-communicated **calculator** that does much of
what the spec asks for in spirit — explicit assumptions, disclosed risk parameters, a
fixed seed, visible limitations, bilingual lay explanations of uncertainty. But it is
**not yet a "model" in the sense the spec defines one.** The analytical engine, the
input contract, the Monte-Carlo generator, the chart geometry and the ES/EN copy are all
fused inside one browser `<script>`, generated as HTML strings. This directly violates
the spec's single core principle (§1.2: *"the model must be independent of its user
interface"*) and the implementation rules in §2.2, §4.3 ("the computational engine must
not generate HTML, manipulate interface elements, depend on browser-specific
functionality"). Three of the spec's required deliverables are absent outright: a
standalone methodological document (§3), a structured JSON input/output contract (§4.2),
and an automated test suite (§6.2). The path forward is not a rewrite of the maths — the
maths is sound — but an **extraction**: lift the engine out of the page into a testable,
browser-independent module that already satisfies §4.3 by construction.

---

## 2. What is genuinely good (keep this)

These are real strengths that align with §10 (Quality criteria) and §11 (Philosophy), and
should be preserved verbatim through any refactor:

- **The base line is labelled as what it is.** The "escenario base" is explicitly
  documented as *an arithmetic average, not a likely outcome* (§metBody). Most consumer
  calculators hide this.
- **Risk layer is fully disclosed.** Volatilities (15.9% / 2.3%), tail jump (~−32% at 4%
  annual probability, *additive* so the tail has no artificial ceiling), sleeve loadings
  to a common factor (0.72/0.62/0.55) — all published in the "Método y supuestos"
  accordion. This is exactly §6.4 (Transparency) and §3.1(F) (classified assumptions).
- **Reproducibility is real.** Fixed seed `20260424` via a documented LCG; two identical
  runs produced identical medians in the harness (§4.4 satisfied at the engine level).
- **Sampling error is quantified and N is published.** The method note states band edges
  carry ~2–4% sampling error and discloses the trial count in `mcNota`. §3.2(7) —
  illustrative outputs are not passed off as forecasts.
- **Uncertainty is communicated honestly and in plain language.** Median is separated
  from the mean ("bad years compound"); `pUnder` and `pUnderReal` (chance of finishing
  below what you put in, nominal vs. real) are surfaced; drawdown is defined *ex
  contributions*; the "what this model cannot answer" accordion is a model **Limitations**
  section (§3.1 H) living inside the product.
- **Two-phase cascade logic is economically sensible** and the conceptual diagram
  (SVG) makes the mechanism explicit (§3.1 C).
- **Bilingual ES/EN** with locale-aware number formatting and a glossary that explains
  geometric vs. arithmetic mean, TER, drawdown. Strong on §5.1 (make it understandable)
  and §10 (documentation quality).

**Numerical claims audit (harness results):**

| Documented claim | Measured | Verdict |
|---|---|---|
| effective generator mean ~5.97% (ridx 7.5%, TER 0.2%) | arith ~6.03%, geometric ~4.53% | ⚠ understated/mislabelled — see §3.1 |
| "typical / common year ~+6.8%" (paramsHint + glossary) | arithmetic ~6.0%, geometric ~4.5% | ❌ **not supported** — internal inconsistency |
| index loses in ~1 of 3 years | 34.7% | ✓ |
| 0.75% constant TER removes ~18% of 40-y outcome | 16.1% (default path; ~18% only on higher-equity paths) | ⚠ mild overstatement |
| fixed seed reproducible | identical medians | ✓ |
| volatility independent of simulated inflation | nominal path identical at infl 2.5% vs 20% | ✓ |

The **+6.8%** figure is the one to fix first: it appears in two places (the params hint
and the glossary's "Volatilidad" entry), and it is neither the arithmetic mean of the
generator (~6.0%) nor the geometric "typical" year (~4.5%). It looks like a hand
calculation of `7.5% − σ²/2 = 7.5% − 0.159²/2 ≈ 6.2%` done *without* subtracting the TER
and *before* the tail jump — i.e. it predates the v1.1 risk layer and was not re-derived.
Either recompute it from the generator (geometric ≈ 4.5% for the index sleeve, or state
the blended-portfolio typical year) or remove the specific number. The "~18%" TER claim
should be re-stated as ~16% (or made conditional: "~16–18%, larger the more equity").

---

## 3. Gaps against the spec, mapped by clause

### 3.1 §1.2 / §2 / §4.3 — Separation of model and interface (**most important gap**)

- `inputs()` reads `document.getElementById` directly → the engine depends on the DOM (§4.3
  forbids this).
- `simulate()` / `monteCarlo()` return plain JS objects — good — but they are **called from
  inside `render()`**, which immediately feeds them to `innerHTML` template functions
  (`chart1`, `chart2`, `diagram`, KPI table, scenario table, year table). Calculation and
  presentation are welded together.
- There is no importable engine: the maths only exists as a string inside one HTML page.
  The spec's payoff — *"the same model reused through different interfaces without changing
  its logic"* (§1.2, §4.3) — is currently impossible.

### 3.2 §3 — Model documentation (**absent**)

No standalone methodological document exists. The only documentation is the two in-page
accordions (`metBody`, `limBody`) and the glossary. §3.2 explicitly requires the document to
*be independent of the web application and readable without the source code* — the opposite
of the current state. Section 3.1 lists 10 required blocks (A–J); roughly half are
*implicitly* present in the page copy (problem, some assumptions, some limitations, some
references-by-name) but none are in the structured, versioned, durable form §3.2 demands.

### 3.3 §4.2 — Input/output contract (**absent**)

Defaults, clamps, types and units are scattered across `DEF`, `IDS`, the HTML `min/max/step`
attributes, and inline `clamp()` calls in `inputs()`. There is no single machine-readable
contract specifying parameter id / type / default / min / max / unit / required, nor an
output schema (id / type / unit / description / uncertainty), nor an execution-metadata
object carrying model name, version, N, seed, status, error. §4.2 asks for this "preferably
JSON". (Note the browser clamps and the HTML `max` attributes are the *only* validation —
the engine cannot validate its own inputs when called headlessly.)

### 3.4 §6.2 — Testing (**absent**)

No automated tests. §6.2 minimum categories — input validation, mathematical correctness,
boundary conditions, edge cases, numerical stability, reproducibility, regression, output
consistency — have zero coverage today. The `verify.js` harness written for this evaluation
is the seed of the correctness/regression suite but is not wired to CI.

### 3.5 §6.3 — Versioning (**partial**)

`VERSION="1.1.0"` exists and the change log is a comment block, but the version is also
**duplicated as literal strings** inside the ES/EN copy (`footLine`, `title`) — three places
to change per release. Documentation version is not separately identified (§6.3 wants doc,
engine, UI versions each identifiable and a release naming the compatible trio). No
machine-readable change log.

### 3.6 §4.4 — Reproducibility metadata

Seed and N are reproduced correctly but N is computed *internally*
(`trials=min(10000, max(2500, 5.5e6/(per·years)))`) and only surfaces through a chart-note
string. It should be an explicit output field in the execution metadata (§4.2).

### 3.7 §7 — Publication

The page is live at `datainquiry.dev/calcs/cascada.html` but there is no dedicated
methodology-document page, no version-history page, and no published references/data-sources
section. §7 requires the publication to expose interactive model **+** methodological doc
**+** version history **+** references. Currently only the interface is "operational" — which
§7 explicitly says is *not* completion.

### 3.8 §8 / §9 — Portfolio and workflow

Cascada is the first of the four proposed models (Cascada, Credit, Resilience, Liquidity).
None of the four-stage shared-architecture benefits (§1.3 objective 5) are realisable yet
because the shared engine/contract/test scaffolding does not exist — every model today
would have to re-derive its own copy of the RNG, percentile helper, chart frame and i18n.

### 3.9 Minor internal inconsistencies to fix regardless of architecture

- **Asymmetric loss floors (undocumented).** The deterministic base caps the index sleeve at
  `max(ridx−costo, −0.5)` = −50%/yr, while Monte-Carlo caps it at `max(rIdx, −0.9)` = −90%/yr
  (and −50% for the safe sleeves). The two paths therefore use different worst-case bounds;
  add a line to the method note or unify them. FLAG.
- **`pUnderReal` — verified CORRECT, not a bug (was flagged, retracted).** The comparison
  `terminal/deflator < paidPV` is consistent: both sides are in today's money
  (`paidPV = Σ c/(1+infl)^t`). Independent re-derivation reproduces 31.4% exactly, and the
  gap over the 12.8% nominal figure is genuine economics — real geometric return is roughly
  4.5% − 2.5% ≈ 2%, so a ~31% chance of failing to preserve purchasing power over 10 years is
  correct. No change needed beyond adding a test that locks this definition (see §6 item 2).
- **`inicial` + FE-indexation interaction.** Initial capital above the FE target is split by
  `pesoIdx` in both `simulate` and `monteCarlo` and the indexed FE target `tgt` is compared
  from year 0 — behaviour is fine but currently untested; add a golden-value case to lock it
  through the extraction.

---

## 4. Recommended architecture

The spec dictates the shape; the recommendation is how to get there cheaply from a single
HTML file.

```
models/
  cascada/
    spec/
      cascada.md            # §3 standalone methodology doc (10 blocks A–J), + generated HTML
      contract.json         # §4.2 input/output contract: params, outputs, metadata (single source of truth)
      CHANGELOG.md          # §6.3 releases naming compatible doc/engine/UI versions
    engine/                 # §2.2/§4.3 — the extracted model, framework-free
      rng.js                # makeRng, randn
      risk.js               # SIG_*, P_JUMP, JUMP_MU/SD, RHO  (single source, imported by copy+test)
      simulate.js           # deterministic base
      monte-carlo.js        # fan + pUnder/pUnderReal/ddMed + N (returns structured result)
      validate.js           # validates inputs against contract.json (browser-independent)
      index.js              # run(params, seed, trials) -> { outputs, metadata }   <-- the reusable entry
    tests/                  # §6.2 unit + property + reproducibility + golden-value regression
      *.test.js
    ui/                     # §2.3 — imports engine only; owns DOM, SVG charts, i18n copy
      cascada.html
      app.js                # reads inputs -> engine.run() -> renders; no maths
```

Key rules to enforce (they make §4.3 self-evident):
- **`engine/` has zero `document`/`window` references** and no `innerHTML`. It can run under
  Node — that is the §4.3 acceptance test and a CI gate.
- **`contract.json` is the single source of truth** for defaults/ranges/units: `validate.js`,
  the UI's `min/max/step` attributes, and the doc's parameter table all derive from it (a
  small build step can inject them), killing the current duplication (§6.3, §4.2).
- **`risk.js` constants are imported, never re-typed** into copy, so the methodology note
  and the code cannot drift again (the root cause of the +6.8% bug in §2).
- A build step renders the Markdown spec + contract tables into the website's HTML
  methodology page, satisfying §3.2 / §7.

---

## 5. Recommended language stack

The spec is explicitly **implementation-agnostic** (§4.3 only forbids browser-dependence;
§3.2 prefers Markdown; §4.2 prefers JSON). So the stack should be chosen to (a) let the
*same* engine serve the browser UI **and** future non-browser consumers (the spec's §1.3(5)
"reusable architecture", §1.6 "free public tools **and** potentially commercial research
products" — implying a CLI/API/research path), (b) stay transparent and auditable for a
research brand, and (c) be cheap enough that four models share one scaffold.

**Primary recommendation — TypeScript, end-to-end, zero heavy runtime dependencies:**

- **Language: TypeScript (strict mode).**
  - Types give §4.2's input/output contract *at compile time*, not just in a doc.
  - One language for engine + UI + tests → the whole portfolio is cross-verifiable.
  - **Ecosystem fit for finance/econometrics:** mature RNG/statistics/distribution libraries
    when the stochastic layer grows (Copula dependence, distributions, percentile
    bootstrap), which plain JS makes easy and heavier languages make awkward.
- **Engine runtime: plain ESM TypeScript, no framework, no DOM.** Compiled to both browser
  ESM and Node; runs in the browser directly and under Node for CLI/tests/API. This single
  choice satisfies §4.3 and unlocks the §1.6 "commercial research product" path (a Node CLI
  or thin HTTP wrapper over `engine/index.js` reuses the exact published numbers).
- **Numeric types:** plain `number` (IEEE-754 double) is sufficient and *keeps the current
  seed-reproducible LCG bit-identical across V8/browser*. Do **not** adopt BigInt/WASM-fixed
  point here — it would break the documented reproducibility promise. Just test against
  golden values.
- **Randomness:** keep a small, self-contained, *documented* PRNG (the current LCG, or a
  tested Mulberry32/splitmix) with a **normal sampler independent of the global
  `Math.random()`**. Reproducibility (§4.4) requires a seedable generator; `Math.random()` is
  not seedable. Make the RNG algorithm name + seed part of execution metadata (§4.2).
- **Tests: Vitest** (fast, TS-native, snapshot + property + golden-value regression).
  Add a **reproducibility test** that runs the engine twice and asserts identical fan
  percentiles, plus golden-value tests for the reference table in the methodology doc.
- **Build: esbuild or Vite.** Vite if the UI stays a multi-page static site (it is now) —
  esbuild for the engine bundle. Output to the website's `source/`.
- **UI layer:** keep it **vanilla** (plain HTML + the existing hand-rolled SVG charts +
  i18n map). For a transparency-first research tool, dependency-free hand-drawn charts are a
  *feature* (auditable, no chart-lib black box, small payload, works offline/file://) and the
  current SVG code is clean. Only reach for a lib (e.g. **D3-scale** for axes/ticks, or
  **Lightweight-charts**) if interactivity (zoom, brushing, crosshairs) becomes a requirement.
  Avoid React/heavy SPA — it fights the file://, zero-build-portability, educational-material
  posture.
- **Documentation: Markdown (CommonMark/GFM with LaTeX math via MathJax/KaTeX) → static
  HTML** on the site. §3.2 explicitly prefers Markdown with an HTML version; this is the
  least-friction, most durable choice for a research methodology document (git-diffable,
  offline-readable).
- **Contract: JSON** (`contract.json`) as required by §4.2, optionally validated with
  **JSON Schema** so `validate.js`, UI ranges, and docs all derive from one file and CI can
  check the schema.
- **Version control:** git; the CHANGELOG + tagged releases naming (doc, engine, UI) versions
  per §6.3.

**Why not Python / Nim / R for the engine (considered, rejected as primary):**
- **Python + NumPy/pandas/scipy** is the natural *research* stack and is excellent for
  Stage 1–4 (validation, sensitivity studies, producing the reference tables in the doc).
  Recommended as a **secondary/validation tool** — use it to independently reproduce the
  Monte-Carlo percentiles and cross-check the TS engine — but **not** as the shipped browser
  engine (can't run client-side without Pyodide, which is a multi-MB payload antithetical to
  a free lightweight educational page).
- **Nim/WASM** could give near-native speed for very large simulations, but adds a toolchain,
  complicates §4.4 reproducibility (float/vectorisation ordering), and is unnecessary:
  2,500–10,000 paths × ≤40 years is microseconds in plain TS. Keep the engine fast enough and
  auditable. (Noted: the operator also works in Nim elsewhere — this project should stay
  TS for browser+Node portability.)
- **R** is great for the statistical documentation/sensitivity exhibits but has no clean
  path to the browser engine and would split the stack.

**Recommended final stack, one line:**
> **TypeScript (strict) + Vitest + Vite/esbuild engine in zero-dep ESM; vanilla HTML/SVG UI;
> JSON contract (+JSON Schema); Markdown→HTML (KaTeX) methodology docs; Python/NumPy used
> out-of-band to independently validate the reference tables.**

---

## 6. Prioritized action list

| # | Action | Spec | Effort | Why now |
|---|---|---|---|---|
| 1 | Fix the **+6.8%** "typical year" figure; re-derive from generator; re-state "~18%" TER → ~16% | §10, §3.2(7) | Low | Live copy that contradicts the code undermines the transparency brand |
| 2 | Add a test locking the (correct) **`pUnderReal`** deflation definition + FE-indexation/initial-capital golden values | §6.2, §3.1(G) | Low | Behaviour is right but unprotected; guard it before extraction |
| 3 | Extract `engine/` (zero DOM), make `run(params,seed,trials)` the reusable entry | §1.2, §2.2, §4.3 | Med | Unblocks everything else; the spec's whole premise |
| 4 | Write `contract.json` (params, defaults, ranges, units, outputs, metadata) + `validate.js` | §4.2 | Med | Removes duplicated constants; enables headless validation |
| 5 | Author `cascada.md` methodology doc (blocks A–J) → publish HTML page + version history | §3, §7 | Med | §7: interface alone is not "complete" |
| 6 | Build Vitest suite: reproducibility, golden values, boundary/edge, numerical-stability | §6.2 | Med | Guards the extraction; satisfies §6.2 minimums |
| 7 | Wire UI (`ui/app.js`) to `engine.run()` only; charts/i18n/DOM stay UI-side | §2.3, §5.3 | Med | Enforces §4.3 by construction |
| 8 | Add CI gate: engine must import & run under Node with no `document`; tests green | §4.3, §6.2 | Low | Makes the architecture durable across all 4 models |
| 9 | Factor shared scaffold (RNG, percentiles, contract loader, i18n, chart frame) for Credit/Resilience/Liquidity | §1.3(5), §8 | Later | Reuse payoff; do after Cascada extraction is clean |
| 10 | Publish Python/NumPy validation notebook reproducing reference-table percentiles | §3.1(I), §6.4 | Later | Independent verification = credibility for a research product |

---

## 7. Appendix — what was verified and how

`verify.js` (in the Parvo project state dir) extracts `simulate()` and `monteCarlo()`
verbatim from the HTML and re-runs them in Node with the default parameter set. Claims
tested and results are in the §2 table. The harness doubles as the starting point for the
§6.2 golden-value test suite once the engine is extracted (item 3→6).
