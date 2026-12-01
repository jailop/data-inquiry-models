# Credit — Household Debt Repayment and Liquidity Model (Data Inquiry)

Deterministic monthly simulation of the trade-off between repaying debt and
preserving liquidity. Implements `credit-model.txt` v1.0 and the standalone
methodology in `spec/`.

## Layout

- `spec/credit.md` — methodological documentation (blocks A–J, models.txt §3.1)
- `spec/refs.bib` — 19 references, all verified via Crossref (2026-12-01)
- `spec/build.sh` — renders `credit.html` + `credit.pdf` (pandoc --citeproc → xelatex)
- `engine/` — TypeScript engine, zero dependencies, no DOM (spec §9.4)
  - `engine.ts` — core integrator + validation
  - `types.ts` — input/output contracts
  - `cli.ts` — JSON stdin → JSON stdout (exit 2 on invalid input)
  - `index.ts` — module entry
- `contracts/contract.json` — I/O contract + invariants (spec §4.2/§9.3)
- `tests/engine.test.ts` — 21 node:test cases: reference arithmetic, accounting
  identities (every period), strategy semantics, boundaries, determinism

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

Engine + documentation complete (stages 2–5 of the spec workflow).
Next: interface (stage 7), then publication bundle for datainquiry.dev.
See parvo journals for session history.
