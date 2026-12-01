// Cascada model engine — v1.1.0 maths, UI-independent.
// Provenance: extracted verbatim (semantics preserved) from
// /home/jailop/devel/datainquiry/website/source/calcs/cascada.html
// (MODEL "Cascada", VERSION "1.1.0", fixed seed 20260424), 2026-12-01.
// No DOM, no globals beyond Math/Object: pure ESM, JSON in / JSON out.
// All amounts are in the household currency unit, nominal unless "real".
// All rates are annual decimals (0.075 == 7.5%).

export const MODEL = "Cascada";
export const VERSION = "1.1.0";
export const SEED = 20260424;

// Risk layer (disclosed constants; not fitted to data — spec doc §6.4).
export const SIG_IDX = 0.159, SIG_SAFE = 0.023, P_JUMP = 0.04, JUMP_MU = -0.317, JUMP_SD = 0.08;
export const RHO = { idx: 0.72, bond: 0.62, fe: 0.55 };

// Defaults mirror the UI fields (monto weekly 50, ...). freq: "weekly"|"monthly".
export const DEFAULTS = Object.freeze({
  monto: 50, freq: "weekly", cur: "$", inicial: 0, feTarget: 5000, anios: 10,
  rfe: 3.0, ridx: 7.5, rbond: 4.0, infl: 2.5, peso: 80, costo: 0.2,
  rebal: "anual", interrup: 0,
});

const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));

// Validate + normalize a raw input object (UI clamps applied as in inputs()).
export function normalize(raw = {}) {
  const p = { ...DEFAULTS, ...raw };
  if (p.freq !== "weekly" && p.freq !== "monthly") p.freq = "weekly";
  if (p.rebal !== "anual" && p.rebal !== "no") p.rebal = "anual";
  p.cur = String(p.cur ?? "$").slice(0, 3) || "$";
  const n = (v, d) => (typeof v === "number" && isFinite(v) ? v : (typeof v === "string" && v.trim() !== "" && isFinite(parseFloat(v.replace(",", "."))) ? parseFloat(v.replace(",", ".")) : d));
  p.monto = Math.max(0, n(p.monto, DEFAULTS.monto));
  p.inicial = Math.max(0, n(p.inicial, 0));
  p.feTarget = Math.max(0, n(p.feTarget, DEFAULTS.feTarget));
  p.anios = Math.min(40, Math.max(1, Math.round(n(p.anios, DEFAULTS.anios))));
  p.rfe = clamp(n(p.rfe, DEFAULTS.rfe), -5, 30) / 100;
  p.ridx = clamp(n(p.ridx, DEFAULTS.ridx), -5, 40) / 100;
  p.rbond = clamp(n(p.rbond, DEFAULTS.rbond), -5, 30) / 100;
  p.infl = clamp(n(p.infl, DEFAULTS.infl), 0, 50) / 100;
  p.costo = clamp(n(p.costo, DEFAULTS.costo), 0, 5) / 100;
  p.pesoIdx = Math.min(100, Math.max(0, n(p.peso, DEFAULTS.peso))) / 100;
  p.interrup = Math.min(24, Math.max(0, Math.round(n(p.interrup, 0))));
  return p;
}

// Deterministic base path: array of year states, index 0 == year 0.
export function simulate(p) {
  const per = p.freq === "weekly" ? 52 : 12;
  const g = ann => Math.pow(1 + ann, 1 / per) - 1;
  const gIdx = g(Math.max(p.ridx - p.costo, -0.5)), gFe = g(p.rfe), gBd = g(Math.max(p.rbond - p.costo, -0.5));
  const y0 = Math.max(2, Math.ceil(p.anios * 0.2));
  let skipLeft = Math.round(p.interrup * per / 12);
  let fe = 0, idx = 0, bnd = 0, contributed = 0, contribPV = 0, feDone = null;
  if (p.inicial > 0) { fe = Math.min(p.inicial, p.feTarget); const rest = p.inicial - fe; idx = rest * p.pesoIdx; bnd = rest * (1 - p.pesoIdx); contributed = p.inicial; contribPV = p.inicial; }
  const years = [{ y: 0, contributed, contribPV, fe, idx, bnd, total: fe + idx + bnd, real: fe + idx + bnd, feDone }];
  for (let y = 1; y <= p.anios; y++) {
    let tgt = 0;
    for (let k = 0; k < per; k++) {
      fe *= (1 + gFe); idx *= (1 + gIdx); bnd *= (1 + gBd);
      let paused = false, c = p.monto;
      if (y >= y0 && skipLeft > 0) { skipLeft--; c = 0; paused = true; }
      tgt = p.feTarget * Math.pow(1 + p.infl, y - 1 + (k + 1) / per);
      if (fe < tgt) { const room = tgt - fe; const toFe = Math.min(c, room); fe += toFe; c -= toFe; }
      idx += c * p.pesoIdx; bnd += c * (1 - p.pesoIdx);
      if (!paused) { contributed += p.monto; contribPV += p.monto / Math.pow(1 + p.infl, y - 1 + (k + 1) / per); }
    }
    if (p.rebal === "anual") { const v = idx + bnd; idx = v * p.pesoIdx; bnd = v * (1 - p.pesoIdx); }
    if (feDone === null && fe >= tgt - 0.5) feDone = y;
    const total = fe + idx + bnd;
    years.push({ y, contributed, contribPV, fe, idx, bnd, total, real: total / Math.pow(1 + p.infl, y), feDone });
  }
  return years;
}

function makeRng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

// Monte-Carlo layer: per-year quantiles, failure probabilities, median gain-drawdown.
export function monteCarlo(p, trials, seed = SEED) {
  const per0 = p.freq === "weekly" ? 52 : 12;
  trials = trials || Math.min(10000, Math.max(2500, Math.round(5.5e6 / (per0 * p.anios))));
  const rnd = makeRng(seed);
  const randn = () => { let u = 0, v = 0; while (!u) u = rnd(); while (!v) v = rnd();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
  const per = per0;
  const y0 = Math.max(2, Math.ceil(p.anios * 0.2));
  const out = []; for (let y = 1; y <= p.anios; y++) out.push([]);
  const dds = [], paidT = [], paidPVt = [];
  for (let t = 0; t < trials; t++) {
    let fe = 0, idx = 0, bnd = 0, paid = p.inicial, paidPV = p.inicial, skipLeft = Math.round(p.interrup * per / 12), exPeak = 0, dd = 0;
    if (p.inicial > 0) { fe = Math.min(p.inicial, p.feTarget); const rest = p.inicial - fe; idx = rest * p.pesoIdx; bnd = rest * (1 - p.pesoIdx); }
    for (let y = 1; y <= p.anios; y++) {
      const common = randn();
      let rIdx = p.ridx - p.costo + SIG_IDX * (Math.sqrt(1 - RHO.idx * RHO.idx) * randn() + RHO.idx * common);
      if (rnd() < P_JUMP) rIdx += JUMP_MU + randn() * JUMP_SD;
      const rFe = p.rfe + SIG_SAFE * (Math.sqrt(1 - RHO.fe * RHO.fe) * randn() + RHO.fe * common);
      const rBd = p.rbond - p.costo + SIG_SAFE * (Math.sqrt(1 - RHO.bond * RHO.bond) * randn() + RHO.bond * common);
      const wIdx = Math.pow(1 + Math.max(rIdx, -0.9), 1 / per) - 1,
            wFe = Math.pow(1 + Math.max(rFe, -0.5), 1 / per) - 1,
            wBd = Math.pow(1 + Math.max(rBd, -0.5), 1 / per) - 1;
      for (let k = 0; k < per; k++) {
        fe *= 1 + wFe; idx *= 1 + wIdx; bnd *= 1 + wBd;
        let c = p.monto;
        if (y >= y0 && skipLeft > 0) { skipLeft--; c = 0; }
        paid += c; paidPV += c / Math.pow(1 + p.infl, y - 1 + (k + 1) / per);
        const tgt = p.feTarget * Math.pow(1 + p.infl, y - 1 + (k + 1) / per);
        if (fe < tgt) { const room = tgt - fe; const toFe = Math.min(c, room); fe += toFe; c -= toFe; }
        idx += c * p.pesoIdx; bnd += c * (1 - p.pesoIdx);
        const ex = fe + idx + bnd - paid;
        if (ex > exPeak) exPeak = ex; if (exPeak > Math.max(100, 0.08 * paid)) dd = Math.min(dd, (ex - exPeak) / exPeak);
      }
      if (p.rebal === "anual") { const v = idx + bnd; idx = v * p.pesoIdx; bnd = v * (1 - p.pesoIdx); }
      out[y - 1].push(fe + idx + bnd);
    }
    dds.push(dd); paidT.push(paid); paidPVt.push(paidPV);
  }
  const q = (a, f) => { a.sort((x, y) => x - y); return a[Math.min(a.length - 1, Math.max(0, Math.round(f * (a.length - 1))))]; };
  const res = out.map(a => ({ lo95: q(a, 0.025), lo66: q(a, 1 / 6), med: q(a, 0.5), hi66: q(a, 5 / 6), hi95: q(a, 0.975) }));
  const defl = Math.pow(1 + p.infl, p.anios), last = out[out.length - 1];
  res.pUnder = last.filter((v, i) => v < paidT[i]).length / trials;
  res.pUnderReal = last.filter((v, i) => v / defl < paidPVt[i]).length / trials;
  res.ddMed = q(dds, 0.5);
  res.N = trials;
  return res;
}

// Full run: normalize -> deterministic + stochastic -> JSON-able result.
export function run(raw = {}, opts = {}) {
  const p = normalize(raw);
  const years = simulate(p);
  const mc = monteCarlo(p, opts.trials, opts.seed);
  const last = years[years.length - 1];
  const mcl = mc[mc.length - 1];
  return {
    model: MODEL, version: VERSION, seed: opts.seed ?? SEED,
    params: p,
    base: {
      total: last.total, contributed: last.contributed, contribPV: last.contribPV,
      real: last.real, fe: last.fe, idx: last.idx, bnd: last.bnd, feDone: last.feDone,
      gainPct: last.contributed ? (last.total - last.contributed) / last.contributed * 100 : 0,
      years,
    },
    mc: {
      N: mc.N, pUnder: mc.pUnder, pUnderReal: mc.pUnderReal, ddMed: mc.ddMed,
      byYear: mc.map(r => ({ lo95: r.lo95, lo66: r.lo66, med: r.med, hi66: r.hi66, hi95: r.hi95 })),
      final: { lo95: mcl.lo95, lo66: mcl.lo66, med: mcl.med, hi66: mcl.hi66, hi95: mcl.hi95 },
    },
  };
}

// CLI: `node cascada.js < in.json > out.json`; argv overrides keys, e.g.
// `node cascada.js anios=20 costo=0.75`.
if (import.meta.url === `file://${process.argv[1]}`) {
  let src = "";
  process.stdin.setEncoding("utf8");
  process.stdin.on("data", d => src += d);
  process.stdin.on("end", () => {
    let raw = {};
    if (src.trim()) raw = JSON.parse(src);
    for (const a of process.argv.slice(2)) {
      const i = a.indexOf("="); if (i > 0) raw[a.slice(0, i)] = JSON.parse(a.slice(i + 1));
    }
    const out = run(raw);
    if (!raw.full) delete out.base.years;   // compact unless "full": true
    process.stdout.write(JSON.stringify(out) + "\n");
  });
}
