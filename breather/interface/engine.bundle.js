"use strict";
var CreditEngine = (() => {
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

  // engine/index.ts
  var index_exports = {};
  __export(index_exports, {
    MODEL_VERSION: () => MODEL_VERSION,
    run: () => run,
    validate: () => validate
  });

  // engine/engine.ts
  var MODEL_VERSION = "1.0.0";
  var EPS = 1e-9;
  function validate(input) {
    const e = [];
    if (!input || typeof input !== "object") return ["input must be an object"];
    if (!Number.isFinite(input.horizon) || Math.floor(input.horizon) < 1) e.push("horizon must be >= 1");
    if (!Number.isFinite(input.income) || input.income < 0) e.push("income must be >= 0");
    if (!Number.isFinite(input.expenses) || input.expenses < 0) e.push("expenses must be >= 0");
    if (!Number.isFinite(input.initialLiquidity) || input.initialLiquidity < 0)
      e.push("initialLiquidity must be >= 0");
    if (input.targetLiquidity != null && (!Number.isFinite(input.targetLiquidity) || input.targetLiquidity < 0))
      e.push("targetLiquidity must be >= 0");
    if (!Array.isArray(input.debts) || input.debts.length === 0) e.push("at least one debt is required");
    const seen = /* @__PURE__ */ new Set();
    for (const d of input.debts ?? []) {
      if (!d.id) e.push("every debt needs an id");
      else if (seen.has(d.id)) e.push(`duplicate debt id: ${d.id}`);
      seen.add(d.id);
      if (!Number.isFinite(d.balance) || d.balance < 0) e.push(`debt ${d.id}: balance must be >= 0`);
      if (!Number.isFinite(d.annualRate) || d.annualRate < 0) e.push(`debt ${d.id}: annualRate must be >= 0`);
      if (d.fee != null && (!Number.isFinite(d.fee) || d.fee < 0)) e.push(`debt ${d.id}: fee must be >= 0`);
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
      for (const k of ["recurringExpense", "oneTimeExpense"])
        if (s[k] != null && (!Number.isFinite(s[k]) || s[k] < 0))
          e.push(`stress ${s.id}: ${k} must be >= 0`);
    }
    return e;
  }
  function monthlyRate(annual, conv) {
    return conv === "effective" ? Math.pow(1 + annual, 1 / 12) - 1 : annual / 12;
  }
  function minimumFor(d, t, accrued) {
    if (accrued <= EPS) return 0;
    let m = 0;
    if (d.minRule === "fixed") m = d.minAmount ?? 0;
    else if (d.minRule === "percent") {
      m = accrued * (d.minPercent ?? 0);
      if (d.minFloor != null) m = Math.max(m, d.minFloor);
    } else {
      const s = d.minSchedule ?? [];
      m = s[t - 1] ?? s[s.length - 1] ?? 0;
    }
    return Math.min(m, accrued);
  }
  function allocateGreedy(pool, order, rem) {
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
  function allocateWeights(pool, order, rem, weights) {
    let left = pool;
    let active = order.filter((s) => rem[s.id] > EPS);
    while (left > EPS && active.length) {
      let wsum = 0;
      for (const s of active) wsum += Math.max(0, weights[s.id] ?? 0);
      if (wsum <= EPS) wsum = active.length;
      let anyGiven = false;
      for (const s of active) {
        const w = weights[s.id] != null ? Math.max(0, weights[s.id]) : 1;
        const want = left * w / wsum;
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
  function run(input) {
    const errors = validate(input);
    if (errors.length) throw new Error("Credit model: invalid input\n - " + errors.join("\n - "));
    const conv = input.interestConvention ?? "nominal";
    const T = Math.floor(input.horizon);
    const rc = input.repayment;
    const Lstar = rc.strategy === "liquidity-first" ? rc.liquidityTarget ?? input.targetLiquidity ?? 0 : input.targetLiquidity ?? 0;
    const secondary = rc.secondary ?? "avalanche";
    const B = {};
    const payoff = {};
    for (const d of input.debts) {
      B[d.id] = d.balance;
      payoff[d.id] = d.balance <= EPS ? 0 : null;
    }
    let L = input.initialLiquidity;
    const series = [];
    let totalInterest = 0, totalPayments = 0, totalPrincipal = 0;
    let nShort = 0, nDepleted = 0, nBelow = 0;
    let liqSum = 0, liqMin = L;
    let targetHit = Lstar <= EPS || L >= Lstar - EPS ? 0 : null;
    const warnings = [];
    for (let t = 1; t <= T; t++) {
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
      const live = [];
      const rem = {};
      let M = 0;
      for (const d of input.debts) {
        const opening = B[d.id];
        if (opening <= EPS) continue;
        const interest = opening * monthlyRate(d.annualRate, conv);
        const fee = d.fee ?? 0;
        const accrued = opening + interest + fee;
        const m = minimumFor(d, t, accrued);
        M += m;
        rem[d.id] = accrued;
        live.push({ id: d.id, opening, interest, fee, payment: 0, minimum: m, additional: 0, closing: accrued });
      }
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
      for (const st of live) {
        const p = st.minimum * payRatio;
        st.payment = p;
        rem[st.id] -= p;
      }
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
          Q = X;
        }
      }
      if (Q > EPS && live.length === 0) {
        A += Q;
        Q = 0;
      }
      if (Q > EPS && live.length) {
        const strat = rc.strategy === "liquidity-first" ? secondary : rc.strategy;
        let order;
        let leftover;
        if (strat === "custom") {
          order = live.slice();
          leftover = allocateWeights(Q, order, rem, rc.customWeights ?? {});
        } else {
          order = live.slice().sort(
            strat === "snowball" ? (a, b) => a.opening - b.opening : (a, b) => rateOf(input, b.id) - rateOf(input, a.id)
          );
          leftover = allocateGreedy(Q, order, rem);
        }
        if (leftover > EPS) {
          A += leftover;
          Q -= leftover;
        }
        for (const st of live) {
          st.payment += st.additional;
        }
      }
      let periodInterest = 0, periodPayments = 0;
      for (const st of live) {
        st.closing = Math.max(0, rem[st.id]);
        const principalPart = Math.min(Math.max(0, st.payment - st.interest - st.fee), st.opening);
        st.paidOffAt = st.closing <= EPS ? t : void 0;
        B[st.id] = st.closing;
        if (st.closing <= EPS && payoff[st.id] === null) payoff[st.id] = t;
        periodInterest += st.interest;
        periodPayments += st.payment;
        totalInterest += st.interest;
        totalPayments += st.payment;
        totalPrincipal += principalPart;
      }
      L = L - W + A;
      series.push({
        t,
        income: Y,
        expenses: Ex,
        freeCashFlow: F,
        minimumRequired: M,
        capacity: C,
        shortfall,
        unfundedDeficit: unfunded,
        toLiquidity: A,
        toExtraRepayment: Q,
        withdrawal: W,
        liquidityOpening: series.length ? series[series.length - 1].liquidityClosing : input.initialLiquidity,
        liquidityClosing: L,
        interestAccrued: periodInterest,
        debts: live
      });
      liqSum += L;
      if (L < liqMin) liqMin = L;
      if (unfunded > EPS) nDepleted++;
      if (Lstar > 0) {
        if (targetHit === null && L >= Lstar - EPS) targetHit = t;
        if (L < Lstar - EPS) nBelow++;
      }
    }
    if (nShort > 0) warnings.push(`${nShort} period(s) with payment shortfall (capacity below contractual minimums; minimums paid at reduced ratio when reserves were insufficient)`);
    if (nDepleted > 0) warnings.push(`${nDepleted} period(s) with unfunded deficit after full reserve drawdown`);
    const notCleared = input.debts.filter((d) => payoff[d.id] === null).map((d) => d.id);
    if (notCleared.length) warnings.push(`debts not fully repaid within horizon: ${notCleared.join(", ")} (no extrapolation beyond T)`);
    if (series.length && Math.abs(totalPrincipal - (input.debts.reduce((s, d) => s + d.balance, 0) - Object.values(B).reduce((s, v) => s + v, 0))) > 0.01)
      warnings.push("principal conservation check deviation");
    const debtInitial = input.debts.reduce((s, d) => s + d.balance, 0);
    const debtFinal = Object.values(B).reduce((s, v) => s + v, 0);
    const avgOpening = series.length ? series.reduce((s, p) => s + p.debts.reduce((x, d) => x + d.opening, 0), 0) / series.length : debtInitial;
    const allPaid = input.debts.every((d) => payoff[d.id] !== null);
    return {
      meta: {
        model: "credit",
        version: MODEL_VERSION,
        currency: input.meta?.currency ?? "USD",
        horizon: T,
        strategy: rc.strategy,
        interestConvention: conv,
        deterministic: true
      },
      warnings,
      indicators: {
        debtInitial,
        debtFinal,
        totalInterest,
        totalPayments,
        totalPrincipalRepaid: totalPrincipal,
        avgInterestCostAnnual: avgOpening > EPS && T > 0 ? totalInterest / avgOpening * (12 / T) : 0,
        debtFreePeriod: allPaid ? Math.max(...input.debts.map((d) => payoff[d.id])) : null,
        perDebtPayoff: payoff,
        periodsWithShortfall: nShort,
        periodsReserveDepleted: nDepleted,
        liquidityInitial: input.initialLiquidity,
        liquidityFinal: L,
        liquidityAverage: series.length ? liqSum / series.length : L,
        liquidityMinimum: liqMin,
        targetLiquidity: Lstar,
        periodsToTarget: targetHit,
        periodsBelowTarget: nBelow
      },
      series
    };
  }
  function rateOf(input, id) {
    return input.debts.find((d) => d.id === id)?.annualRate ?? 0;
  }
  return __toCommonJS(index_exports);
})();
