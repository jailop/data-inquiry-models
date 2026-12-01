# Cascada — model bundle

Everything for the Cascada model lives here (Data Inquiry Models spec layout).
Run `./check.sh` to verify the whole chain in one go (needs only node ≥ 18 and
python3 + numpy; all green as of 2026-12-01).

| Path | What it is |
|---|---|
| `spec/cascada.md` | Standalone methodology document (blocks A–J), Markdown + LaTeX math |
| `spec/refs.bib` | Bibliography — all 19 entries Crossref-DOI-verified (2026-12-01) |
| `spec/build.sh` | Renders `cascada.html` (MathJax + citeproc) and `cascada.pdf` (XeLaTeX, 14 pp) |
| `spec/build-page.sh` | Builds ONE self-contained `cascada-methodology.html` (CSS inlined, site header/footer, MathJax via CDN) — ready to drop into the website folder; takes an optional output path arg |
| `engine/cascada.js` | Pure ESM engine v1.1.0: `normalize / simulate / monteCarlo / run`, zero deps, no DOM |
| `engine/contract.json` | JSON I/O contract (spec §4.2): inputs, clamps, defaults, outputs |
| `engine/validate.js` | Contract-driven input validator (ranges come from contract.json, not duplicated constants) |
| `engine/README.md` | Engine usage + provenance |
| `tests/engine.test.js` | `node:test` suite (spec §6.2): reproducibility, golden values, boundaries, stability |
| `verification/run-claims.js` | 39 assertions: every number quoted in the docs, recomputed from the engine |
| `verification/edge-cases.js` | 21 boundary-behavior assertions (review §4.4) |
| `verification/generator-stats.js` | Annual-return mixture stats (mean/median/geo/quantiles) |
| `tools/ci-no-dom.js` | CI gate (spec §4.3): engine must import + compute with `document`/`window` undefined |
| `validation/crosscheck.py` | Out-of-band NumPy re-implementation of spec §4; agrees incl. exact seeded median |
| `check.sh` | Master runner: tests + harnesses + gates + cross-check (`--with-docs` also rebuilds) |
| `ui/cascada-snapshot.html` | Snapshot of the live bilingual page as of 2026-12-01 (copy + label fixes applied) |
| `evaluation.md` | Spec-gap analysis + recommended TypeScript stack (2026-12-01) |
| `review.md` | Independent model review (Nov 30) — all actionable items addressed; remaining: UI rewiring |
| `banner.png` | Site banner |

Live deployment: `/home/jailop/devel/datainquiry/website/source/calcs/cascada.html`
(remains the shipped UI until the engine switch — see evaluation.md actions 3,
7–8; the engine here is extracted and CI-gated already).

Numerical-claims policy: "+6.8 % typical year", "~18 % TER @40 y", "~5.97 %
effective mean" and the "simulated mean" KPI label were corrected on
2026-12-01 (median ≈ +6.6 %, compounded ≈ +4.5 %, TER effect ≈ 16.1 %,
KPI is deterministic). pUnderReal 31.4 % is correct and must not be
re-flagged (verified twice; spec doc §9 item 5).

Quick start:

```bash
./check.sh                                   # full verification, ~15 s
node engine/cascada.js < input.json          # run model from JSON
echo '{"anios":55,"ridx":99}' | node engine/validate.js --stdin
cd spec && ./build.sh                        # cascada.html + cascada.pdf
cd spec && ./build-page.sh                   # single self-contained HTML page
./check.sh --with-docs                        # everything + rebuild all outputs
```
