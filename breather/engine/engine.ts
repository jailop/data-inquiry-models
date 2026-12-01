import type {
  ModelInput, ModelOutput, DebtInput, PeriodState, DebtPeriodState,
  InterestConvention,
} from "./types.ts";

export const MODEL_VERSION = "1.0.0";
const EPS = 1e-9;

/**
 * Breather engine — deterministic household debt/liquidity simulator.
 * Implements spec sections 4–7 (credit.md blocks D/E). Pure function:
 * identical inputs produce identical outputs; no randomness, no clock,
 * no DOM (spec 9.4 separation requirements).
 */

// ---------- validation (spec 9.1) ----------

export function validate(input: ModelInput): string[] {
  const e: string[] = [];
  if (!input || typeof input !== "object") return ["input must be an object"];
  if (!Number.isFinite(input.horizon) || Math.floor(input.horizon) < 1) e.push("horizon must be >= 1");
  if (!Number.isFinite(input.income) || input.income < 0) e.push("income must be >= 0");
  if (!Number.isFinite(input.expenses) || input.expenses < 0) e.push("expenses must be >= 0");
  if (!Number.isFinite(input.initialLiquidity) || input.initialLiquidity < 0)
    e.push("initialLiquidity must be >= 0");
  if (input.targetLiquidity != null && (!Number.isFinite(input.targetLiquidity) || input.targetLiquidity < 0))
    e.push("targetLiquidity must be >= 0");
  if (!Array.isArray(input.debts) || input.debts.length === 0) e.push("at least one debt is required");
  const seen = new Set<string>();
  for (const d of input.debts ?? []) {
    if (!d.id) e.push("every debt needs an id");
    else if (seen.has(d.id)) e.push(`duplicate debt id: ${d.id}`);
    seen.add(d.id);
    if (!Number.isFinite(d.balance) || d.balance < 0) e.push(`debt ${d.id}: balance must be >= 0`);
    if (!Number.isFinite(d.annualRate) || d.annualRate < 0) e.push(`debt ${d.id}: annualRate must be >= 0`);
    if (d.fee != null && (!Number.isFinite(d.fee) || d.fee < 0)) e.push(`debt ${d.id}: fee must be >= 0`);
    if (d.termMonths != null && (!Number.isInteger(d.termMonths) || d.termMonths < 1))
      e.push(`debt ${d.id}: termMonths must be an integer >= 1`);
    if (d.minRule === "fixed") {
      if (d.minAmount == null || d.minAmount < 0) e.push(`debt ${d.id}: fixed rule needs minAmount >= 0`);
    } else if (d.minRule === "percent") {
      if (d.minPercent == null || d.minPercent < 0 || d.minPercent > 1)
        e.push(`debt ${d.id}: percent rule needs minPercent in [0,1]`);
      if (d.minFloor != null && d.minFloor < 0) e.push(`debt ${d.id}: minFloor must be >= 0`);
    } else if (d.minRule === "schedule") {
      if (!Array.isArray(d.minSchedule) || d.minSchedule.length === 0)
        e.push(`debt ${d.id}: schedule rule needs a non-empty array`);
      else if (d.minSchedule.some((v) => !Number.isFinite(v) || v < 0))
        e.push(`debt ${d.id}: schedule values must be >= 0`);
    } else if (d.minRule === "level") {
      if (d.termMonths == null) e.push(`debt ${d.id}: level rule needs termMonths (contractual term)`);
    } else e.push(`debt ${d.id}: unknown minRule "${d.minRule}"`);
  }
  const r = input.repayment;
  if (!r || !["minimum", "avalanche", "snowball", "custom", "liquidity-first"].includes(r.strategy))
    e.push("repayment.strategy must be one of: minimum, avalanche, snowball, custom, liquidity-first");
  if (r) {
    if (r.strategy === "custom" && r.customShare != null && (r.customShare < 0 || r.customShare > 1))
      e.push("custom.customShare must be in [0,1]");
    if (r.strategy === "liquidity-first") {
      const t = r.liquidityTarget ?? input.targetLiquidity ?? 0;
      if (!Number.isFinite(t) || t < 0) e.push("liquidityTarget must be >= 0");
      if (r.secondary != null && !["avalanche", "snowball", "custom"].includes(r.secondary))
        e.push("liquidity-first secondary must be avalanche | snowball | custom");
    }
  }
  for (const s of input.stress ?? []) {
    if (!Number.isFinite(s.startPeriod) || Math.floor(s.startPeriod) < 1) e.push(`stress ${s.id}: startPeriod >= 1 required`);
    if (s.incomeFactor != null && (s.incomeFactor < 0 || s.incomeFactor > 1))
      e.push(`stress ${s.id}: incomeFactor must be in [0,1]`);
    if (s.duration != null && Math.floor(s.duration) < 1) e.push(`stress ${s.id}: duration must be >= 1`);
    for (const k of ["recurringExpense", "oneTimeExpense"] as const)
      if (s[k] != null && (!Number.isFinite(s[k]) || (s[k] as number) < 0))
        e.push(`stress ${s.id}: ${k} must be >= 0`);
  }
  return e;
}

// ---------- helpers ----------

function monthlyRate(annual: number, conv: InterestConvention): number {
  return conv === "effective" ? Math.pow(1 + annual, 1 / 12) - 1 : annual / 12;
}

/** Level (fully amortizing) payment that clears B0 over n months at periodic rate rm. */
export function levelPayment(b0: number, rm: number, n: number): number {
  if (n <= 0) return b0;
  if (rm <= EPS) return b0 / n;
  return (b0 * rm) / (1 - Math.pow(1 + rm, -n));
}

/** Contractual minimum m_{i,t}, capped at the accrued payoff amount B'_{i,t} (spec D.3). */
function minimumFor(d: DebtInput, t: number, accrued: number, rm: number): number {
  if (accrued <= EPS) return 0;
  let m = 0;
  if (d.minRule === "fixed") m = d.minAmount ?? 0;
  else if (d.minRule === "level") m = levelPayment(d.balance, rm, d.termMonths ?? 0);
  else if (d.minRule === "percent") {
    m = accrued * (d.minPercent ?? 0);
    if (d.minFloor != null) m = Math.max(m, d.minFloor);
  } else {
    const s = d.minSchedule ?? [];
    m = s[t - 1] ?? s[s.length - 1] ?? 0;
  }
  return Math.min(m, accrued);
}

/** Greedy sequential allocation (avalanche/snowball): fill in sorted order. */
function allocateGreedy(pool: number, order: DebtPeriodState[], rem: Record<string, number>): number {
  let left = pool;
  for (const st of order) {
    if (left <= EPS) break;
    const give = Math.min(left, rem[st.id]);
    st.additional += give;
    rem[st.id] -= give;
    left -= give;
  }
  return left;
}

/** Proportional allocation with payoff caps, iterated until pool drains or debts clear (custom). */
function allocateWeights(pool: number, order: DebtPeriodState[], rem: Record<string, number>, weights: Record<string, number>): number {
  let left = pool;
  let active = order.filter((s) => rem[s.id] > EPS);
  while (left > EPS && active.length) {
    let wsum = 0;
    for (const s of active) wsum += Math.max(0, weights[s.id] ?? 0);
    if (wsum <= EPS) wsum = active.length; // no weights -> equal split
    let anyGiven = false;
    for (const s of active) {
      const w = weights[s.id] != null ? Math.max(0, weights[s.id]) : 1;
      const want = (left * w) / wsum;
      const give = Math.min(want, rem[s.id], left);
      if (give > EPS) {
        s.additional += give;
        rem[s.id] -= give;
        left -= give;
        anyGiven = true;
      }
    }
    if (!anyGiven) break;
    active = active.filter((s) => rem[s.id] > EPS);
  }
  return left;
}

// ---------- main loop (spec C.2 / E.1) ----------

export function run(input: ModelInput): ModelOutput {
  const errors = validate(input);
  if (errors.length) throw new Error("Breather model: invalid input\n - " + errors.join("\n - "));

  const conv: InterestConvention = input.interestConvention ?? "nominal";
  const T = Math.floor(input.horizon);
  const rc = input.repayment;
  const Lstar = rc.strategy === "liquidity-first"
    ? (rc.liquidityTarget ?? input.targetLiquidity ?? 0)
    : (input.targetLiquidity ?? 0);
  const secondary: string = rc.secondary ?? "avalanche";

  const B: Record<string, number> = {};
  const payoff: Record<string, number | null> = {};
  const maturity: Record<string, { period: number; balanceDue: number } | null> = {};
  for (const d of input.debts) {
    B[d.id] = d.balance; payoff[d.id] = d.balance <= EPS ? 0 : null; maturity[d.id] = null;
  }

  let L = input.initialLiquidity;
  const series: PeriodState[] = [];

  let totalInterest = 0, totalPayments = 0, totalPrincipal = 0;
  let nShort = 0, nDepleted = 0, nBelow = 0;
  let liqSum = 0, liqMin = L;
  let targetHit: number | null = Lstar <= EPS || L >= Lstar - EPS ? 0 : null;
  const warnings: string[] = [];

  for (let t = 1; t <= T; t++) {
    // 1) income / expenses with deterministic stress overlays (spec E.4)
    let Y = input.income, Ex = input.expenses;
    for (const s of input.stress ?? []) {
      if (s.incomeFactor != null) {
        const dur = s.duration ?? Infinity;
        if (t >= s.startPeriod && t < s.startPeriod + dur) Y *= s.incomeFactor;
      }
      if (s.recurringExpense != null && t >= s.startPeriod) Ex += s.recurringExpense;
      if (s.oneTimeExpense != null && t === (s.oneTimeExpensePeriod ?? s.startPeriod)) Ex += s.oneTimeExpense;
    }
    const F = Y - Ex;

    // 2) accrue interest + fees; compute contractual minimums (spec D.2, D.3)
    const live: DebtPeriodState[] = [];
    const rem: Record<string, number> = {}; // B'_{i,t} minus payments so far
    let M = 0;
    for (const d of input.debts) {
      const opening = B[d.id];
      if (opening <= EPS) continue;
      const interest = opening * monthlyRate(d.annualRate, conv);
      const fee = d.fee ?? 0;
      const accrued = opening + interest + fee;
      const rm = monthlyRate(d.annualRate, conv);
      let m = minimumFor(d, t, accrued, rm);
      // contractual maturity: the residual balance becomes due at t = termMonths
      if (d.termMonths != null && t >= d.termMonths) m = accrued;
      M += m;
      rem[d.id] = accrued;
      live.push({ id: d.id, opening, interest, fee, payment: 0, minimum: m, additional: 0, closing: accrued });
    }

    // 3) capacity, shortfall, reserve draw on OPENING reserve (spec D.4–D.5)
    const C = F - M;
    const shortfall = Math.max(-C, 0);
    let W = 0, unfunded = 0, payRatio = 1;
    if (shortfall > EPS) {
      W = Math.min(L, shortfall);
      unfunded = shortfall - W;
      const funds = Math.max(0, F + W);
      payRatio = M > EPS ? Math.min(1, funds / M) : 1;
      nShort++;
    }

    // record contractual maturity events (residual due at term; spec D.3/D.7)
    for (const st of live) {
      const d = input.debts.find(x => x.id === st.id)!;
      if (d.termMonths != null && t === d.termMonths && st.opening + st.interest + st.fee > EPS && maturity[st.id] === null)
        maturity[st.id] = { period: t, balanceDue: 0 }; // balanceDue finalized after payments below
    }

    // pay contractual minimums (scaled only when truly infeasible — reported, never hidden)
    for (const st of live) {
      const p = st.minimum * payRatio;
      st.payment = p;
      rem[st.id] -= p;
    }

    // 4) discretionary allocation X = max(C, 0): A_t + Q_t, single allocation (spec D.4, §5)
    let A = 0, Q = 0;
    const X = Math.max(C, 0);
    if (X > EPS) {
      if (rc.strategy === "minimum") {
        A = X;
      } else if (rc.strategy === "custom") {
        Q = X * (rc.customShare ?? 1);
        A = X - Q;
      } else if (rc.strategy === "liquidity-first") {
        A = Math.min(X, Math.max(0, Lstar - (L - W)));
        Q = X - A;
      } else {
        Q = X; // avalanche / snowball
      }
    }

    if (Q > EPS && live.length === 0) { A += Q; Q = 0; } // all debts cleared -> surplus accumulates in liquidity
    if (Q > EPS && live.length) {
      const strat = rc.strategy === "liquidity-first" ? secondary : rc.strategy;
      let order: DebtPeriodState[];
      let leftover: number;
      if (strat === "custom") {
        order = live.slice();
        leftover = allocateWeights(Q, order, rem, rc.customWeights ?? {});
      } else {
        order = live.slice().sort(
          strat === "snowball"
            ? (a, b) => a.opening - b.opening
            : (a, b) => rateOf(input, b.id) - rateOf(input, a.id),
        );
        leftover = allocateGreedy(Q, order, rem);
      }
      if (leftover > EPS) { A += leftover; Q -= leftover; } // all debts cleared -> back to liquidity
      for (const st of live) {
        st.payment += st.additional;
      }
    }

    // 5) close balances; record payoffs (spec D.2, D.7)
    let periodInterest = 0, periodPayments = 0;
    for (const st of live) {
      st.closing = Math.max(0, rem[st.id]);
      const principalPart = Math.min(Math.max(0, st.payment - st.interest - st.fee), st.opening);
      st.paidOffAt = st.closing <= EPS ? t : undefined;
      B[st.id] = st.closing;
      if (st.closing <= EPS && payoff[st.id] === null) payoff[st.id] = t;
      if (maturity[st.id] !== null && maturity[st.id]!.period === t && maturity[st.id]!.balanceDue === 0)
        maturity[st.id] = { period: t, balanceDue: st.closing };
      periodInterest += st.interest;
      periodPayments += st.payment;
      totalInterest += st.interest;
      totalPayments += st.payment;
      totalPrincipal += principalPart;
    }

    // 6) liquidity update: L_t = L_{t-1} + A_t - W_t (spec D.5)
    L = L - W + A;

    // 7) record period
    series.push({
      t, income: Y, expenses: Ex, freeCashFlow: F,
      minimumRequired: M, capacity: C, shortfall, unfundedDeficit: unfunded,
      toLiquidity: A, toExtraRepayment: Q, withdrawal: W,
      liquidityOpening: series.length ? series[series.length - 1].liquidityClosing : input.initialLiquidity,
      liquidityClosing: L,
      interestAccrued: periodInterest,
      debts: live,
    });

    liqSum += L;
    if (L < liqMin) liqMin = L;
    if (unfunded > EPS) nDepleted++;
    if (Lstar > 0) {
      if (targetHit === null && L >= Lstar - EPS) targetHit = t;
      if (L < Lstar - EPS) nBelow++;
    }
  }

  // warnings (spec 9.1: report, never silently fix)
  if (nShort > 0) warnings.push(`${nShort} period(s) with payment shortfall (capacity below contractual minimums; minimums paid at reduced ratio when reserves were insufficient)`);
  if (nDepleted > 0) warnings.push(`${nDepleted} period(s) with unfunded deficit after full reserve drawdown`);
  const notCleared = input.debts.filter((d) => payoff[d.id] === null).map((d) => d.id);
  if (notCleared.length) warnings.push(`debts not fully repaid within horizon: ${notCleared.join(", ")} (no extrapolation beyond T)`);
  const matured = input.debts.filter((d) => maturity[d.id] !== null && maturity[d.id]!.balanceDue > EPS).map((d) => `${d.id}: ${maturity[d.id]!.balanceDue.toFixed(2)} due at month ${maturity[d.id]!.period}`);
  if (matured.length) warnings.push(`contractual maturity reached with unpaid residual (balloon due; refinancing is not simulated): ${matured.join("; ")}`);
  if (series.length && Math.abs(totalPrincipal - (input.debts.reduce((s, d) => s + d.balance, 0) - Object.values(B).reduce((s, v) => s + v, 0))) > 0.01)
    warnings.push("principal conservation check deviation");

  const debtInitial = input.debts.reduce((s, d) => s + d.balance, 0);
  const debtFinal = Object.values(B).reduce((s, v) => s + v, 0);
  const avgOpening = series.length
    ? series.reduce((s, p) => s + p.debts.reduce((x, d) => x + d.opening, 0), 0) / series.length
    : debtInitial;
  const allPaid = input.debts.every((d) => payoff[d.id] !== null);

  return {
    meta: {
      model: "breather", version: MODEL_VERSION, currency: input.meta?.currency ?? "USD",
      horizon: T, strategy: rc.strategy, interestConvention: conv, deterministic: true,
    },
    warnings,
    indicators: {
      debtInitial, debtFinal, totalInterest, totalPayments,
      totalPrincipalRepaid: totalPrincipal,
      avgInterestCostAnnual: avgOpening > EPS && T > 0 ? (totalInterest / avgOpening) * (12 / T) : 0,
      debtFreePeriod: allPaid ? Math.max(...input.debts.map((d) => payoff[d.id] as number)) : null,
      perDebtPayoff: payoff,
      perDebtMaturity: maturity,
      periodsWithShortfall: nShort,
      periodsReserveDepleted: nDepleted,
      liquidityInitial: input.initialLiquidity, liquidityFinal: L,
      liquidityAverage: series.length ? liqSum / series.length : L,
      liquidityMinimum: liqMin, targetLiquidity: Lstar,
      periodsToTarget: targetHit, periodsBelowTarget: nBelow,
    },
    series,
  };
}

function rateOf(input: ModelInput, id: string): number {
  return input.debts.find((d) => d.id === id)?.annualRate ?? 0;
}
