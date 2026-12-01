# Breather — Household Debt Repayment and Liquidity Model (Data Inquiry)

(Model name: **Breather**; early working title "Credit" in `credit-model.txt`.)

Deterministic monthly simulation of the trade-off between repaying debt and
preserving liquidity. Implements `credit-model.txt` v1.0 and the standalone
methodology in `spec/`.

## Layout

- `spec/breather.md` — methodological documentation (blocks A–J, models.txt §3.1)
- `spec/refs.bib` — 19 references, all verified via Crossref (2026-12-01)
- `spec/build.sh` — renders `breather.html` + `breather.pdf` (pandoc --citeproc → xelatex)
- `engine/` — TypeScript engine, zero dependencies, no DOM (spec §9.4)
  - `engine.ts` — core integrator + validation
  - `types.ts` — input/output contracts
  - `cli.ts` — JSON stdin → JSON stdout (exit 2 on invalid input)
  - `index.ts` — module entry
- `contracts/contract.json` — I/O contract + invariants (spec §4.2/§9.3)
- `tests/engine.test.ts` — 21 node:test cases: reference arithmetic, accounting
  identities (every period), strategy semantics, boundaries, determinism
  (`node --test tests/engine.test.ts` — pass the file, dir-glob is finicky)
- `interface/breather.html` — bilingual EN/ES UI source (all math delegated to the
  engine bundle; zero duplicated financial logic, spec §9.4)
- `scripts/inline.py` — bundles + inlines the engine into one self-contained page
- `Makefile` — **`make build` -> `dist/breather.html`** (the single deployable
  page; copy it to the website's `source/calcs/` manually). Also `make docs`,
  `make test`, `make all`, `make clean`.
- `tests/uitest.mjs` — jsdom headless check: standalone page KPIs match the CLI
  engine output exactly; usage `node tests/uitest.mjs [path.html]`
- `tsconfig.json` — strict, lib-less (es2022, no DOM) type gate for the engine

## Run

```sh
node --test tests/engine.test.ts        # test suite (Node >= 22.6, TS strip)
node --experimental-strip-types engine/cli.ts < scenario.json
bash spec/build.sh                      # documentation -> HTML + PDF
```

## Verification record

- 21/21 tests pass (Node v24).
- Out-of-band cross-check (Python re-implementation, spec block I.6):
  60-month liquidity-first + stress scenario matches engine on total interest
  (478.393426), final debt (0), final liquidity (79,111.61), shortfall and
  unfunded-deficit period counts; allocation identity violations: none.

## Status

Stages 2–7 complete: spec, engine, contract, tests, interface. The page is
installed in the website repo at
`/home/jailop/devel/datainquiry/website/source/calcs/credit.html` (+ card in
`source/models.md`; both built into `target/`, verified). PUBLICATION PENDING:
operator runs `make upload` in the website repo (operator owns all git/deploy).

Not built (deliberately out of v1.0 UI): stress-scenario form controls (engine
+ contract support them; UI exposes strategies/comparison only), CHANGELOG.md,
methodology page rendering on the site (spec doc lives here in spec/).
