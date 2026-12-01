// Verification: asserts every number quoted in spec/cascada.md and the live UI
// copy, using only ../engine/cascada.js. Exit 0 = all claims hold.
// Run: node verification/run-claims.js
import { run, normalize, monteCarlo, simulate, SEED } from "../engine/cascada.js";

let fails = 0;
const ok = (name, cond, got, want) => {
  console.log(`${cond ? "PASS" : "FAIL"}  ${name}: got ${got}${want !== undefined ? ` (want ${want})` : ""}`);
  if (!cond) fails++;
};
const near = (a, b, tol) => Math.abs(a - b) <= tol;
const r1 = x => Math.round(x * 10) / 10;
const r0 = x => Math.round(x);

const D = normalize({});

// --- defaults, 10y (spec doc §7.2 reference table) ---
const r = run({});
ok("base total 10y", r0(r.base.total) === 33960, r0(r.base.total), 33960);
ok("contributed 10y", r0(r.base.contributed) === 26000, r0(r.base.contributed), 26000);
ok("sleeves F/I/B", [r.base.fe, r.base.idx, r.base.bnd].map(r0).join("/") === "6656/21843/5461",
   [r.base.fe, r.base.idx, r.base.bnd].map(r0).join("/"), "6656/21843/5461");
ok("mc median 10y", r0(r.mc.final.med) === 32232, r0(r.mc.final.med), 32232);
ok("mc band 10y", r0(r.mc.final.lo95) === 22228 && r0(r.mc.final.hi95) === 45807,
   `${r0(r.mc.final.lo95)}-${r0(r.mc.final.hi95)}`, "22228-45807");
ok("real median 10y", r0(r.mc.final.med / Math.pow(1 + D.infl, 10)) === 25180,
   r0(r.mc.final.med / Math.pow(1 + D.infl, 10)), 25180);
ok("pUnder 12.8%", r1(r.mc.pUnder * 100) === 12.8, r1(r.mc.pUnder * 100), 12.8);
ok("pUnderReal 31.4%", r1(r.mc.pUnderReal * 100) === 31.4, r1(r.mc.pUnderReal * 100), 31.4);
ok("ddMed -33.8%", r1(r.mc.ddMed * 100) === -33.8, r1(r.mc.ddMed * 100), -33.8);
ok("N=10000 at defaults", r.mc.N === 10000, r.mc.N, 10000);
ok("feDone year 2", r.base.feDone === 2, r.base.feDone, 2);

// --- horizon ladder (doc §9.8 median/base ratios; journal table) ---
for (const [H, baseW, medW, prW, N] of [[5, 14456, 14285, 35.4, 10000], [20, 97061, 83237, 25.2, 5288], [40, 437841, 290525, 19.2, 2644]]) {
  const x = run({ anios: H });
  ok(`base ${H}y`, r0(x.base.total) === baseW, r0(x.base.total), baseW);
  ok(`median ${H}y`, r0(x.mc.final.med) === medW, r0(x.mc.final.med), medW);
  ok(`pUnderReal ${H}y`, r1(x.mc.pUnderReal * 100) === prW, r1(x.mc.pUnderReal * 100), prW);
  ok(`N cap ${H}y`, x.mc.N === N, x.mc.N, N);
}
const ratio = H => { const x = run({ anios: H }); return r1(x.mc.final.med / x.base.total * 100); };
ok("med/base 10y ~95%", ratio(10) === 94.9, ratio(10), 94.9);
ok("med/base 20y ~86%", ratio(20) === 85.8, ratio(20), 85.8);
ok("med/base 40y ~66%", ratio(40) === 66.4, ratio(40), 66.4);

// --- TER table (doc §9.7; UI "~16%") ---
const b40 = c => r0(run({ anios: 40, costo: c }).base.total);
ok("TER 0% -> 459014", b40(0) === 459014, b40(0), 459014);
ok("TER 0.75% -> 385139", b40(0.75) === 385139, b40(0.75), 385139);
ok("TER reduction 16.1%", near((1 - b40(0.75) / b40(0)) * 100, 16.1, 0.05),
   ((1 - b40(0.75) / b40(0)) * 100).toFixed(2), "16.1");

// --- ridx sensitivity (doc §9.6) ---
for (const [ri, baseW, prW] of [[5.5, 32237, 41.8], [7.5, 33960, 31.4], [9.5, 35806, 22.7]]) {
  const x = run({ ridx: ri });
  ok(`ridx ${ri}: base`, r0(x.base.total) === baseW, r0(x.base.total), baseW);
  ok(`ridx ${ri}: pUnderReal`, r1(x.mc.pUnderReal * 100) === prW, r1(x.mc.pUnderReal * 100), prW);
}

// --- generator analytic mean (UI "~6.0%"; doc §9.3) ---
const analytic = (0.075 - 0.002) + 0.04 * (-0.317);
ok("analytic mixture mean 6.03%", near(analytic * 100, 6.032, 0.001), (analytic * 100).toFixed(3), "6.032");

// --- seed reproducibility ---
const a = monteCarlo(D, 5000, SEED), b2 = monteCarlo(D, 5000, SEED);
ok("seed reproducible", a[D.anios - 1].med === b2[D.anios - 1].med, a[D.anios - 1].med, "identical");

// --- annuity anchor (doc §9.1): bond sleeve with T0=W0=0, no interruption ---
const y = simulate(normalize({ feTarget: 0, inicial: 0, interrup: 0, rebal: "no", ridx: 0, rbond: 4.0, costo: 0, anios: 10 }));
const net = 0.04, per = 52, wp = (1 + net) ** (1 / per) - 1;
const exact = 0.2 * 50 * (Math.pow(1 + wp, 520) - 1) / wp;   // end-of-period annuity on the bond sleeve
ok("bond sleeve vs period-annuity closed form", near(y[10].bnd, exact, 0.01), r1(y[10].bnd), r1(exact));

console.log(fails ? `\n${fails} FAILURES` : "\nALL CLAIMS VERIFIED");
process.exit(fails ? 1 : 0);
