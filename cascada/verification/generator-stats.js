// Annual index-return distribution of the generator (large sample, deterministic
// seed). Reproduces the table in spec/cascada.md §7.2 and the corrected UI copy:
// mean 6.05, median 6.56, geo 4.55, P(<0) 34.6%, q05/25/75/95 = -22.7/-4.7/+17.5/+33.1.
// Run: node verification/generator-stats.js [draws] [ridx] [costo]
import { SIG_IDX, P_JUMP, JUMP_MU, JUMP_SD, SEED } from "../engine/cascada.js";

const N = +(process.argv[2] || 2_000_000);
const mu = +(process.argv[3] || 7.5) / 100, tau = +(process.argv[4] || 0.2) / 100;

let s = SEED >>> 0;
const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
const randn = () => { let u = 0, v = 0; while (!u) u = rnd(); while (!v) v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };

const r = new Float64Array(N);
for (let i = 0; i < N; i++) {
  let x = mu - tau + SIG_IDX * randn();
  if (rnd() < P_JUMP) x += JUMP_MU + randn() * JUMP_SD;
  r[i] = x;
}
const sorted = Float64Array.from(r).sort();
const q = f => sorted[Math.round(f * (N - 1))];
let m = 0, g = 0, neg = 0;
for (const x of r) { m += x; g += Math.log(1 + x); if (x < 0) neg++; }
const pc = x => (x * 100).toFixed(2) + "%";
console.log(JSON.stringify({
  N, ridx: mu, costo: tau,
  mean: pc(m / N), median: pc(q(0.5)), geometric: pc(Math.exp(g / N) - 1),
  pNeg: pc(neg / N),
  q05: pc(q(0.05)), q25: pc(q(0.25)), q75: pc(q(0.75)), q95: pc(q(0.95)),
}, null, 2));
