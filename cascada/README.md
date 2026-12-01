# Cascada — model bundle

Everything for the Cascada model lives here (Data Inquiry Models spec layout).

| Path | What it is |
|---|---|
| `spec/cascada.md` | Standalone methodology document (blocks A–J), Markdown + LaTeX math |
| `spec/refs.bib` | Bibliography — all 19 entries Crossref-DOI-verified (2026-12-01) |
| `spec/build.sh` | Renders `cascada.html` (MathJax + citeproc) and `cascada.pdf` (XeLaTeX, 13 pp) |
| `engine/cascada.js` | Pure ESM engine v1.1.0: `normalize / simulate / monteCarlo / run`, zero deps, no DOM |
| `engine/contract.json` | JSON I/O contract (spec §4.2): inputs, clamps, defaults, outputs |
| `engine/README.md` | Engine usage + provenance |
| `verification/run-claims.js` | 39 assertions: every number quoted in the docs, recomputed from the engine (`node verification/run-claims.js` → ALL CLAIMS VERIFIED) |
| `verification/generator-stats.js` | Annual-return mixture stats (mean/median/geo/quantiles) |
| `evaluation.md` | Spec-gap analysis + recommended TypeScript stack (2026-12-01) |
| `review.md` | Model-specific observations (Nov 30) |
| `ui-cascada-snapshot.html` | Snapshot of the live bilingual page as of 2026-12-01 (copy fixes applied) |
| `banner.png` | Site banner |

Live deployment: `/home/jailop/devel/datainquiry/website/source/calcs/cascada.html`
(remains the shipped UI until the engine switch — see evaluation.md actions 3–8).

Numerical claims policy: the "+6.8% typical year" and "~18% TER" statements
were corrected on 2026-12-01 (median ≈ +6.6%, compounded ≈ +4.5%, TER effect
≈ 16.1%); pUnderReal 31.4% is correct and must not be re-flagged
(verified twice; spec doc §9.5).
