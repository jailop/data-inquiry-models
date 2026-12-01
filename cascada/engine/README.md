# Cascada engine (v1.1.0 maths)

Pure ESM JavaScript, no dependencies, no DOM. `cascada.js` exports:

- `normalize(raw)` — validation + UI-equivalent clamping (see spec doc §4.1)
- `simulate(p)` — deterministic base path (yearly states)
- `monteCarlo(p, trials?, seed?)` — risk layer (spec doc §4.4), default seed 20260424
- `run(raw)` — full JSON-able result (base + mc + echo of normalized params)

CLI: `echo '{"anios":20,"costo":0.75,"pretty":true}' | node cascada.js`
(add `"full": true` to include the year-by-year base path).
Units: money = household currency unit, nominal; rates = annual decimals after
`normalize` (inputs in `raw` use UI units: per-cent numbers, `peso` 0–100).

Provenance: extracted 2026-12-01 from
`/home/jailop/devel/datainquiry/website/source/calcs/cascada.html` with
semantics preserved; `../verification/run-claims.js` proves bit-identical
outputs (39 assertions incl. seed reproducibility). This is the spec §4
engine-extraction first step; the site page still ships its inline copy until
the UI switch (see ../evaluation.md, actions 3–8).
