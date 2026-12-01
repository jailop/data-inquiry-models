// Edge-case tests (review §4.4). Documents + guards the boundary behaviors so
// they cannot silently change. Run: node verification/edge-cases.js
import { run, normalize, simulate } from "../engine/cascada.js";

let fails = 0;
const ok = (name, cond, got) => {
  console.log(`${cond ? "PASS" : "FAIL"}  ${name}${got !== undefined ? `: ${got}` : ""}`);
  if (!cond) fails++;
};
const r0 = Math.round;

// 1. Zero emergency-fund target -> completion recorded at year 1 (never binding).
{ const r = run({ feTarget: 0, anios: 5 }); ok("feTarget=0 => feDone=1", r.base.feDone === 1, r.base.feDone); }
{ const r = run({ feTarget: 0, inicial: 0, monto: 0 }); ok("feTarget=0 & no flow => fe all 0", r0(r.base.fe) === 0, r.base.fe); }

// 2. Zero contributions & zero initial -> trivial all-zero path, gainPct guarded to 0 (no NaN/Inf).
{ const r = run({ monto: 0, inicial: 0, anios: 10 });
  ok("zero flow => total 0", r0(r.base.total) === 0, r.base.total);
  ok("zero flow => gainPct 0 (div-guard)", r.base.gainPct === 0 && isFinite(r.base.gainPct), r.base.gainPct); }

// 3. Initial capital > feTarget -> overflow split by pesoIdx (fund capped at target).
{ const r = run({ inicial: 20000, feTarget: 5000, anios: 1, peso: 80, monto: 0 });
  // fund = 5000 initial, compounds at rfe=3% for 1 yr (no top-up since 3%>2.5% target indexation)
  ok("W0>T0 (no flow) => fe = target*(1+rfe)", Math.abs(r.base.fe - 5000 * 1.03) < 1, r.base.fe.toFixed(1));
  const rest = r.base.idx + r.base.bnd;
  ok("W0>T0 => overflow ~= 15000 grown", rest > 15000 && rest < 15000 * 1.08, rest.toFixed(0));
  ok("W0>T0 => idx>bnd (80/20)", r.base.idx > r.base.bnd, `${r0(r.base.idx)}/${r0(r.base.bnd)}`); }

// 4. Very short horizon (H=1) -> feDone null (5k target unreachable with 50/wk in 1 yr).
{ const r = run({ anios: 1 }); ok("H=1 => feDone null", r.base.feDone === null, r.base.feDone); }

// 5. Interruption longer than remaining schedule -> contributions only before/at pause; never negative.
{ const r = run({ monto: 50, anios: 2, interrup: 24 });   // y0=max(2,ceil(0.4))=2, pause all of yr2
  ok("pause covers yr2 => contrib ~= 50*52*1", r.base.contributed === 50 * 52, r.base.contributed);
  ok("contrib non-decreasing", r.base.years.every((y, i) => i === 0 || y.contributed >= r.base.years[i - 1].contributed)); }

// 6. Extreme-but-permitted rates -> finite monotone-ish base values, no NaN.
{ const r = run({ ridx: -5, rbond: -5, rfe: -5, costo: 5, anios: 3 });
  ok("extreme negative => finite total", isFinite(r.base.total), r0(r.base.total));
  ok("extreme negative => <= contributed", r.base.total <= r.base.contributed + 1e-6, `${r0(r.base.total)}<=${r0(r.base.contributed)}`); }

// 7. Invalid / empty input values -> normalize applies UI clamps & defaults.
{ ok("normalize anios 999 -> 40", normalize({ anios: 999 }).anios === 40);
  ok("normalize anios -3 -> 1", normalize({ anios: -3 }).anios === 1);
  ok("normalize peso NaN -> default 80->0.8", normalize({ peso: "x" }).pesoIdx === 0.8);
  ok("normalize freq bad -> weekly", normalize({ freq: "daily" }).freq === "weekly");
  ok("normalize peso comma '65,5'", Math.abs(normalize({ peso: "65,5" }).pesoIdx - 0.655) < 1e-9, normalize({ peso: "65,5" }).pesoIdx);
  ok("normalize ridx>40 clamp", normalize({ ridx: 99 }).ridx === 0.40); }

// 8. Monthly frequency converts period count correctly (52 vs 12).
{ const w = run({ freq: "weekly", anios: 1, ridx: 0, rbond: 0, rfe: 0, feTarget: 0 });
  const mo = run({ freq: "monthly", anios: 1, ridx: 0, rbond: 0, rfe: 0, feTarget: 0 });
  ok("weekly 52 periods contrib", r0(w.base.contributed) === r0(50 * 52), w.base.contributed);
  ok("monthly 12 periods contrib", r0(mo.base.contributed) === r0(50 * 12), mo.base.contributed); }

// 9. Seed reproducibility of the full run (bit-identical output).
{ const a = JSON.stringify(run({ anios: 15 })), b = JSON.stringify(run({ anios: 15 }));
  ok("run() deterministic across calls", a === b); }

console.log(fails ? `\n${fails} FAILURES` : "\nALL EDGE CASES OK");
process.exit(fails ? 1 : 0);
