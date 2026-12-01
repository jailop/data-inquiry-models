// Breather engine tests — spec block I (validation & verification).
// Run: node --test tests/   (Node 24 strips TS types natively)
import { test } from "node:test";
import assert from "node:assert/strict";
import { run, validate } from "../engine/engine.ts";
import type { ModelInput } from "../engine/types.ts";

const base = (o: Partial<ModelInput>): ModelInput => ({
  horizon: 12, income: 4200, expenses: 3300, initialLiquidity: 1000,
  targetLiquidity: 0,
  debts: [{ id: "a", balance: 5000, annualRate: 0.24, minRule: "fixed", minAmount: 200 }],
  repayment: { strategy: "minimum" },
  ...o,
});

// ---------- I.2 reference calculation: single debt, exact hand arithmetic ----------

test("reference: single debt, fixed payment, 24%/12 monthly — 3 months exact", () => {
  const out = run(base({
    horizon: 3, income: 1000, expenses: 0, initialLiquidity: 0,
    debts: [{ id: "a", balance: 1000, annualRate: 0.24, minRule: "fixed", minAmount: 100 }],
    repayment: { strategy: "minimum" },
  }));
  // B'=1000, r_m=0.02: t1 I=20, pay 100 -> 920 ; t2 I=18.4 -> 838.4 ; t3 I=16.768 -> 755.168
  assert.ok(Math.abs(out.series[0].debts[0].closing - 920) < 1e-6, "t1 balance");
  assert.ok(Math.abs(out.series[1].debts[0].closing - 838.4) < 1e-6, "t2 balance");
  assert.ok(Math.abs(out.series[2].debts[0].closing - 755.168) < 1e-6, "t3 balance");
  assert.ok(Math.abs(out.indicators.totalInterest - (20 + 18.4 + 16.768)) < 1e-6, "total interest");
});

test("reference: debt fully cleared — payment capped at payoff, no negative balance", () => {
  const out = run(base({
    horizon: 6, income: 1000, expenses: 0, initialLiquidity: 0,
    debts: [{ id: "a", balance: 100, annualRate: 0.12, minRule: "fixed", minAmount: 50 }],
    repayment: { strategy: "avalanche" },
  }));
  // t1: I=1, B'=101, extra capacity makes payment 101 -> 0. Never > payoff.
  assert.equal(out.series[0].debts[0].closing, 0);
  assert.ok(out.series[0].debts[0].payment <= 101 + 1e-9, "payment never exceeds payoff");
  assert.equal(out.indicators.perDebtPayoff["a"], 1);
  assert.equal(out.indicators.debtFreePeriod, 1);
});

test("reference: minimum == payoff amount clears in one period (zero-rate edge)", () => {
  // with r>0 the accrued payoff is balance+interest; contractual minimum 100 == balance 100
  const out = run(base({
    horizon: 4, income: 1000, expenses: 0, initialLiquidity: 0,
    debts: [{ id: "a", balance: 100, annualRate: 0, minRule: "fixed", minAmount: 100 }],
  }));
  assert.equal(out.series[0].debts[0].closing, 0);
  assert.equal(out.indicators.debtFreePeriod, 1);
});

test("reference: zero-interest debt — balance falls by principal only", () => {
  const out = run(base({
    horizon: 3, income: 1000, expenses: 0, initialLiquidity: 0,
    debts: [{ id: "a", balance: 300, annualRate: 0, minRule: "fixed", minAmount: 100 }],
  }));
  assert.equal(out.indicators.totalInterest, 0);
  assert.ok(Math.abs(out.series[2].debts[0].closing - 0) < 1e-9);
  assert.equal(out.indicators.debtFreePeriod, 3);
});

// ---------- I.4 scenario consistency: avalanche <= snowball in interest ----------

test("avalanche interest <= snowball interest from identical initial state", () => {
  const debts = [
    { id: "hi", balance: 4000, annualRate: 0.22, minRule: "fixed" as const, minAmount: 150 },
    { id: "mid", balance: 1500, annualRate: 0.10, minRule: "fixed" as const, minAmount: 100 },
    { id: "lo", balance: 3000, annualRate: 0.04, minRule: "fixed" as const, minAmount: 120 },
  ];
  const common = { horizon: 48, income: 5000, expenses: 3000, initialLiquidity: 0, debts };
  const av = run(base({ ...common, repayment: { strategy: "avalanche" } }));
  const sn = run(base({ ...common, repayment: { strategy: "snowball" } }));
  assert.equal(av.indicators.debtInitial, sn.indicators.debtInitial, "identical initial state");
  assert.ok(av.indicators.totalInterest <= sn.indicators.totalInterest + 1e-9,
    `avalanche ${av.indicators.totalInterest} should be <= snowball ${sn.indicators.totalInterest}`);
});

test("equal rates -> avalanche and snowball coincide", () => {
  const debts = [
    { id: "x", balance: 1000, annualRate: 0.12, minRule: "fixed" as const, minAmount: 100 },
    { id: "y", balance: 2000, annualRate: 0.12, minRule: "fixed" as const, minAmount: 100 },
  ];
  const av = run(base({ horizon: 36, income: 3000, expenses: 0, initialLiquidity: 0, debts, repayment: { strategy: "avalanche" } }));
  const sn = run(base({ horizon: 36, income: 3000, expenses: 0, initialLiquidity: 0, debts, repayment: { strategy: "snowball" } }));
  assert.ok(Math.abs(av.indicators.totalInterest - sn.indicators.totalInterest) < 1e-6);
});

// ---------- I.1 accounting identities (must hold EVERY period) ----------

test("identities I.1–I.3 + cash conservation hold for a mixed 60m run", () => {
  const out = run(base({
    horizon: 60, income: 4500, expenses: 2800, initialLiquidity: 500, targetLiquidity: 1200,
    debts: [
      { id: "c1", balance: 6000, annualRate: 0.20, minRule: "percent", minPercent: 0.02, minFloor: 25 },
      { id: "c2", balance: 2500, annualRate: 0.08, minRule: "fixed", minAmount: 120 },
      { id: "c3", balance: 900, annualRate: 0.30, minRule: "fixed", minAmount: 60, fee: 5 },
    ],
    repayment: { strategy: "liquidity-first", liquidityTarget: 1200, secondary: "avalanche" },
    stress: [{ id: "s1", startPeriod: 24, incomeFactor: 0, duration: 3 }],
  }));
  for (const p of out.series) {
    for (const d of p.debts) {
      const rhs = d.opening + d.interest + d.fee - d.payment;
      assert.ok(Math.abs(d.closing - Math.max(0, rhs)) < 1e-6, `t${p.t} ${d.id}: B= max(0, B'+...-p)`);
      assert.ok(d.closing >= 0, "closing balance >= 0");
      assert.ok(d.payment <= d.opening + d.interest + d.fee + 1e-6, "payment never exceeds payoff");
      assert.ok(Math.abs(d.payment - (d.minimum + d.additional)) < 1e-9, "p = m + q");
    }
    // liquidity identity L_t = L_{t-1} + A_t - W_t
    assert.ok(Math.abs(p.liquidityClosing - (p.liquidityOpening + p.toLiquidity - p.withdrawal)) < 1e-6,
      `t${p.t}: liquidity identity`);
    assert.ok(p.liquidityClosing >= -1e-9, "L >= 0");
    // single allocation A+Q = max(C,0)
    assert.ok(Math.abs(p.toLiquidity + p.toExtraRepayment - Math.max(p.capacity, 0)) < 1e-6,
      `t${p.t}: A+Q = max(C,0)`);
    // cash conservation: payments + deposits <= F + withdrawals
    const paid = p.debts.reduce((s, d) => s + d.payment, 0);
    assert.ok(paid + p.toLiquidity <= Math.max(p.freeCashFlow, 0) + p.withdrawal + 1e-6,
      `t${p.t}: no resource allocated twice`);
    assert.ok(Math.abs(p.shortfall - Math.max(-p.capacity, 0)) < 1e-9);
    assert.ok(p.unfundedDeficit <= p.shortfall + 1e-9, "unfunded <= shortfall");
  }
});

// ---------- I.3 boundary conditions ----------

test("zero capacity: F <= M -> no extra payment, deficit drawn from reserve", () => {
  const out = run(base({
    horizon: 3, income: 250, expenses: 0, initialLiquidity: 1000,
    debts: [{ id: "a", balance: 5000, annualRate: 0.12, minRule: "fixed", minAmount: 400 }],
    repayment: { strategy: "avalanche" },
  }));
  for (const p of out.series) {
    assert.equal(p.toExtraRepayment, 0, "no extra payment while minimums uncovered");
    assert.ok(p.withdrawal > 0, "reserve funds the deficit");
  }
  assert.equal(out.indicators.periodsWithShortfall, 3);
});

test("insufficient reserve -> unfunded deficit reported, never new borrowing", () => {
  const out = run(base({
    horizon: 6, income: 0, expenses: 100, initialLiquidity: 200,
    debts: [{ id: "a", balance: 2000, annualRate: 0.2, minRule: "fixed", minAmount: 200 }],
  }));
  assert.ok(out.series.some((p) => p.unfundedDeficit > 0), "unfunded deficit present");
  assert.ok(out.indicators.periodsWithShortfall > 0);
  assert.ok(out.warnings.length > 0, "warnings emitted");
  // debt still exists and grew by interest only — balance never negative
  assert.ok(out.series.every((p) => p.debts.every((d) => d.closing >= 0)));
});

test("income equals expenses: F=0 exactly", () => {
  const out = run(base({ income: 1000, expenses: 1000, horizon: 2 }));
  assert.equal(out.series[0].freeCashFlow, 0);
});

test("empty debt list rejected by validation", () => {
  assert.throws(() => run({ ...base({}), debts: [] }), /invalid input/);
});

test("reserve initially at target -> liquidity-first hits target at t0", () => {
  const out = run(base({
    horizon: 12, income: 2000, expenses: 0, initialLiquidity: 1500,
    targetLiquidity: 1500,
    debts: [{ id: "a", balance: 3000, annualRate: 0.2, minRule: "fixed", minAmount: 100 }],
    repayment: { strategy: "liquidity-first", liquidityTarget: 1500, secondary: "avalanche" },
  }));
  assert.equal(out.indicators.periodsToTarget, 0);
  assert.ok(out.series[0].toExtraRepayment > 0, "surplus flows to repayment immediately");
});

test("percent minimum never exceeds payoff and never revives cleared debt", () => {
  const out = run(base({
    horizon: 24, income: 3000, expenses: 0, initialLiquidity: 0,
    debts: [{ id: "a", balance: 500, annualRate: 0.24, minRule: "percent", minPercent: 0.03, minFloor: 10 }],
    repayment: { strategy: "minimum" },
  }));
  for (const p of out.series) for (const d of p.debts)
    assert.ok(d.payment <= d.opening + d.interest + d.fee + 1e-6);
  // after payoff no further rows for that debt
  const cleared = out.indicators.perDebtPayoff["a"];
  if (cleared != null && cleared > 0)
    assert.ok(!out.series.slice(cleared).some((p) => p.debts.some((d) => d.id === "a")));
});

// ---------- I.5 determinism ----------

test("determinism: identical inputs -> bit-identical series", () => {
  const inp = base({
    horizon: 36,
    debts: [
      { id: "a", balance: 4000, annualRate: 0.19, minRule: "fixed", minAmount: 150 },
      { id: "b", balance: 1200, annualRate: 0.09, minRule: "percent", minPercent: 0.04 },
    ],
    repayment: { strategy: "custom", customShare: 0.7, customWeights: { a: 2, b: 1 } },
    stress: [{ id: "u", startPeriod: 10, oneTimeExpense: 900 }],
  });
  const s1 = JSON.stringify(run(inp));
  const s2 = JSON.stringify(run(inp));
  assert.equal(s1, s2);
});

// ---------- strategy semantics ----------

test("custom share routes 1-kappa to liquidity", () => {
  const out = run(base({
    horizon: 1, income: 2000, expenses: 0, initialLiquidity: 0,
    debts: [{ id: "a", balance: 100000, annualRate: 0.1, minRule: "fixed", minAmount: 100 }],
    repayment: { strategy: "custom", customShare: 0.5, customWeights: { a: 1 } },
  }));
  const p = out.series[0];
  assert.ok(Math.abs(p.toLiquidity - (p.capacity * 0.5)) < 1e-6);
  assert.ok(Math.abs(p.toExtraRepayment - (p.capacity * 0.5)) < 1e-6);
});

test("avalanche targets highest rate first", () => {
  const out = run(base({
    horizon: 1, income: 1000, expenses: 0, initialLiquidity: 0,
    debts: [
      { id: "lo", balance: 500, annualRate: 0.02, minRule: "fixed", minAmount: 0 },
      { id: "hi", balance: 500, annualRate: 0.5, minRule: "fixed", minAmount: 0 },
    ],
    repayment: { strategy: "avalanche" },
  }));
  const hi = out.series[0].debts.find((d) => d.id === "hi")!;
  const lo = out.series[0].debts.find((d) => d.id === "lo")!;
  // highest rate must be settled first: hi cleared entirely (payoff = 500*1.5/12+500)
  assert.equal(hi.closing, 0, "highest-rate debt fully paid first");
  assert.ok(hi.additional >= 502, "extra flows to hi up to its payoff");
  // leftover capacity redirects to lo in the SAME period (pool exhausted)
  assert.ok(lo.additional > 0 && lo.closing > 0, "redirect follows once hi is settled");
});

test("snowball targets smallest opening balance first", () => {
  const out = run(base({
    horizon: 1, income: 600, expenses: 0, initialLiquidity: 0,
    debts: [
      { id: "big", balance: 5000, annualRate: 0.2, minRule: "fixed", minAmount: 0 },
      { id: "small", balance: 300, annualRate: 0.05, minRule: "fixed", minAmount: 0 },
    ],
    repayment: { strategy: "snowball" },
  }));
  const small = out.series[0].debts.find((d) => d.id === "small")!;
  assert.ok(small.additional >= 299, "smallest balance fully cleared first");
});

test("stress income interruption reduces capacity and can force reserve draw", () => {
  const calm = run(base({ horizon: 12 }));
  const stressed = run(base({
    horizon: 12, initialLiquidity: 5000,
    stress: [{ id: "x", startPeriod: 3, incomeFactor: 0, duration: 4 }],
  }));
  const hit = stressed.series[2];
  assert.equal(hit.income, 0);
  assert.ok(hit.capacity < calm.series[2].capacity);
  assert.ok(hit.withdrawal > 0 || hit.shortfall === 0);
});

test("fees add after interest, before payment", () => {
  const out = run(base({
    horizon: 1, income: 1000, expenses: 0, initialLiquidity: 0,
    debts: [{ id: "a", balance: 1000, annualRate: 0.12, minRule: "fixed", minAmount: 50, fee: 10 }],
  }));
  const d = out.series[0].debts[0];
  assert.equal(d.interest, 10);
  assert.equal(d.fee, 10);
  assert.ok(Math.abs(d.closing - (1000 + 10 + 10 - 50)) < 1e-9);
});

test("effective-annual convention gives lower monthly rate than nominal/12", () => {
  const debts = [{ id: "a", balance: 100000, annualRate: 0.25, minRule: "fixed" as const, minAmount: 100 }];
  const nom = run(base({ horizon: 1, income: 1000, expenses: 0, initialLiquidity: 0, debts, interestConvention: "nominal" }));
  const eff = run(base({ horizon: 1, income: 1000, expenses: 0, initialLiquidity: 0, debts, interestConvention: "effective" }));
  assert.ok(eff.series[0].interestAccrued < nom.series[0].interestAccrued);
});

test("validation rejects bad inputs", () => {
  assert.ok(validate(base({ horizon: 0 })).length > 0);
  assert.ok(validate(base({ income: -5 })).length > 0);
  assert.ok(validate(base({ debts: [{ id: "a", balance: 1, annualRate: -0.1, minRule: "fixed", minAmount: 1 }] })).length > 0);
  assert.ok(validate(base({ debts: [{ id: "a", balance: 1, annualRate: 0.1, minRule: "percent", minPercent: 5 }] })).length > 0);
  assert.equal(validate(base({})).length, 0);
});

// ---------- per-debt term & level amortization (contractual maturity) ----------

import { levelPayment } from "../engine/engine.ts";

test("level payment: 12k @ 6%/yr over 24m clears exactly at term", () => {
  const rm = 0.06 / 12, n = 24, b0 = 12000;
  const p = levelPayment(b0, rm, n);
  // simulate applying p each month with interest -> ~0
  let b = b0; for (let t = 0; t < n; t++) b = b * (1 + rm) - p;
  assert.ok(Math.abs(b) < 1e-6, `residual ${b} should be ~0`);
});
test("level payment: zero-rate case is simple principal split", () => {
  assert.ok(Math.abs(levelPayment(1200, 0, 12) - 100) < 1e-9);
});

test("level-rule debt self-amortizes to zero within its term", () => {
  const out = run(base({
    horizon: 30, income: 2000, expenses: 0, initialLiquidity: 0,
    debts: [{ id: "loan", balance: 12000, annualRate: 0.06, minRule: "level", termMonths: 24 }],
    repayment: { strategy: "minimum" },
  }));
  assert.equal(out.indicators.perDebtPayoff["loan"], 24, "clears exactly at term");
  assert.equal(out.indicators.debtFreePeriod, 24);
  // interest ≈ 12000*((1+rm)^24-1) - 24*p*avg; sanity: 0 < interest < 12000*0.06*2
  assert.ok(out.indicators.totalInterest > 300 && out.indicators.totalInterest < 1500);
});

test("too-short term -> balloon residual due at maturity, reported not financed", () => {
  // 12000 over 6 months at 6%: level payment is huge; here capacity can't cover it
  // -> use fixed tiny minimum so it can't clear, and a term that forces balloon due
  const out = run(base({
    horizon: 12, income: 500, expenses: 0, initialLiquidity: 0,
    debts: [{ id: "card", balance: 12000, annualRate: 0.18, minRule: "fixed", minAmount: 100, termMonths: 6 }],
    repayment: { strategy: "minimum" },
  }));
  // at t=6 the residual becomes due (m = accrued); but 500/mo can't pay ~11k -> shortfall
  assert.ok(out.indicators.perDebtMaturity["card"], "maturity event recorded");
  assert.equal(out.indicators.perDebtMaturity["card"]!.period, 6);
  assert.ok(out.indicators.perDebtMaturity["card"]!.balanceDue > 0 || out.indicators.periodsWithShortfall > 0);
  assert.ok(out.warnings.some((w: string) => /maturity|balloon|not fully repaid/.test(w)));
});

test("termMonths beyond horizon -> no maturity event within T (no extrapolation)", () => {
  const out = run(base({
    horizon: 12, income: 1000, expenses: 0, initialLiquidity: 0,
    debts: [{ id: "x", balance: 5000, annualRate: 0.1, minRule: "fixed", minAmount: 100, termMonths: 60 }],
    repayment: { strategy: "minimum" },
  }));
  assert.equal(out.indicators.perDebtMaturity["x"], null);
});

test("validation: level rule requires termMonths; bad term rejected", () => {
  assert.ok(validate(base({ debts: [{ id: "a", balance: 100, annualRate: 0.1, minRule: "level" as any }] })).length > 0);
  assert.ok(validate(base({ debts: [{ id: "a", balance: 100, annualRate: 0.1, minRule: "fixed", minAmount: 10, termMonths: 0 }] })).length > 0);
  assert.equal(validate(base({ debts: [{ id: "a", balance: 100, annualRate: 0.1, minRule: "level", termMonths: 12 }] })).length, 0);
});
