---
title: "Cascada: Methodology of a Two-Phase Household Saving Model with an Emergency-Fund Floor"
subtitle: "Data Inquiry Models --- Methodological Document"
author:
  - Data Inquiry
date: 2026-12-01
lang: en
bibliography: refs.bib
csl: chicago-author-date.csl
link-citations: true
numbersections: true
toc: true
header-includes:
  - \usepackage{booktabs}
  - \usepackage{amsmath}
  - \usepackage{newtxtext}
---

# Identification {#sec:identification}

| Field | Value |
|---|---|
| Model name | Cascada |
| Version documented | 1.1.0 |
| Publication date of model | 2026-11-27 (v1.1.0); first release 2026-11-27 lineage from v1.0 |
| Date of this document | 2026-12-01 |
| Author / organization | Data Inquiry |
| Category | Household finance --- periodic-contribution accumulation plan with a liquidity floor |
| Development status | Public interactive version (educational); standalone engine extracted & verified; UI rewiring pending |
| Reference implementation | `calcs/cascada.html` (self-contained bilingual ES/EN page, fixed seed 20260424) |

Cascada is an interactive accumulation model: given a periodic saving amount,
a horizon, and a set of assumed annual rates, it projects the terminal value of
a household plan that first builds an inflation-indexed emergency fund and then
splits subsequent contributions between a volatile index-fund sleeve and a
lower-volatility short-bond sleeve. It answers two families of questions --- a
deterministic "base scenario" path and a Monte-Carlo distribution of outcomes
under a stated risk layer --- and is designed for exploration of assumptions
rather than forecasting.

This document is written to be readable without access to the application or
its source code, and contains enough detail to reproduce the principal
calculations (specification §3.2 of the Data Inquiry Models project). Where a
number quoted here can be recomputed, it is marked as *verified*; where it is
an assumption, it is marked as *assumed*; where it is a modeling choice among
alternatives, it is marked as *choice*. This facts/assumptions/choices
distinction is applied throughout.

# Problem definition {#sec:problem}

## The economic problem

A household with a stable surplus flow --- say €50 a week --- faces three
interlocking decisions: how much to hold in liquid savings before taking
market risk; how to allocate the remainder between risky and defensive assets;
and how the answer changes over 5, 10, 25, 40 years. The behavioral and
academic literatures document systematically poor performance of households on
exactly these decisions. Individual investors who trade actively underperform
the market by several percentage points a year, chiefly through trading costs
and timing errors [@barber2000], and financial illiteracy about compounding,
fees, and risk is widespread and measurable in its consequences [@lusardi2014].

Two features of the problem make static calculators misleading:

1. **Sequence and volatility matter.** A fixed "expected return" entered into a
   compound-interest formula reproduces neither the typical outcome nor the
   distribution of outcomes. Volatility reduces the geometric (compounded)
   growth rate relative to the arithmetic mean, and the gap widens with
   variance. This is the arithmetic-geometric distinction debated since
   Samuelson's analysis of the long-run growth rate [@samuelson1971; @maclean2010].
2. **The emergency fund changes the algebra.** Precautionary-saving theory
   holds that households rationally hold illiquid-yet-safe balances against
   income and expense shocks, in ways not captured by a single "savings"
   bucket [@hubbard1995; @carroll1997]. In an accumulation plan, the
   emergency fund is a *floor*: contributions are diverted to it until it
   reaches an inflation-indexed target, only afterwards splitting into the
   market sleeves.

## Questions the model is designed to explore

- How much of the terminal balance is contributions versus returns, and when
  does the emergency fund complete?
- What is the difference between the deterministic "average" path, the median
  simulated outcome, and the range of outcomes --- and why are they different?
- How do fees (TER), volatility, and the index/bond split change the
  probability of finishing *below* what was contributed, in nominal and real terms?
- How does a contribution interruption (unemployment, sabbatical) compound
  through the plan?
- Why does a higher assumed equity return raise the median only mildly while
  sharply reducing downside probability (skewness of the simulated distribution)?

## Questions the model does not attempt to answer

- Optimal allocation: Cascada does not solve for any optimal weight. Its
  80/20-type split is an input, and a fixed-mix rule is known to be a naive
  heuristic relative to optimized portfolios under its own assumptions
  [@demiguel2009] --- though its robustness to estimation error is precisely
  its practical defense.
- Decumulation, withdrawal rates, or annuitization.
- Taxes, Social Security, employer plans, mortgages.
- Currency risk for non-domestic households.
- Forecasting any specific market over any specific horizon.

# Conceptual framework {#sec:framework}

## The phenomenon modeled

Cascada models a *two-phase, three-sleeve* accumulation process. Phase 1
(*protection*) diverts contributions to an emergency-fund sleeve until the
fund reaches a target that is indexed to assumed inflation. Phase 2 (*growth*)
splits each contribution between an index sleeve and a short-bond sleeve at a
fixed weight, with optional annual rebalancing. The name "cascada" (waterfall)
refers to this flow rule: money fills the first vessel before spilling into
the others.

The economics the framework encodes are mainstream:

- **Precautionary liquidity as a distinct motive.** The emergency fund behaves
  like buffer-stock savings: its target moves with the price level, and it is
  never invested in the risky sleeve [@carroll1997; @hubbard1995].
- **A risk premium that is not free.** The index sleeve's assumed return
  exceeds the bond and deposit returns; the literature on the equity premium
  stresses both the size of that gap and the difficulty of rationalizing it
  from time-additive preferences [@mehra1985], as well as the evidence that
  short-horizon loss aversion ("myopia") makes the premium painful to harvest
  in practice [@benartzi1995].
- **Costs compound.** The TER enters every period multiplicatively, so a
  fee level invisible on any statement materially shifts the terminal
  distribution.

## Main variables and mechanisms {#sec:vars-conceptual}

The state of the plan at any point is three balances --- emergency fund $F$,
index sleeve $I$, bond sleeve $B$ --- driven by four mechanisms:

1. **Contribution waterfall:** $F$ fills to target $T_t$; the residual goes
   $(w, 1-w)$ to $I, B$.
2. **Compounding at sleeve rates,** with the risky sleeve subject to a random
   annual return (Section 4.4).
3. **Annual rebalancing** of $I \cup B$ back to $(w, 1-w)$ (choice).
4. **Inflation indexation of the fund target** $T_t$ (choice), leaving the
   *return* assumptions uncoupled from the inflation assumption (a deliberate
   simplification; see Section 8).

Simplifications introduced at the conceptual level: household income and the
contribution amount are constant in nominal terms; there is no consumption
decision, no other wealth, no debt; sleeves are aggregates ("the index fund,"
"short-term bonds"), not security-selection problems.

# Mathematical specification {#sec:math}

## Parameters and units {#sec:params}

All rates are expressed as annual decimals (an input shown as "7.5 %" enters
the maths as $r_{\text{idx}} = 0.075$). All monetary amounts are in the
household's currency unit, in nominal terms unless stated otherwise.

| Symbol | Meaning | Default | Range (UI clamp) | Kind |
|---|---|---|---|---|
| (cur) | Currency symbol | $ | --- | user, display-only: changes the printed denomination, not any calculation or purchasing-power model |
| $c$ | Contribution per period | 50 | $\ge 0$ | user |
| $f$ | Frequency: weekly (52) or monthly (12) periods/yr | weekly | --- | user |
| $W_0$ | Initial balance | 0 | $\ge 0$ | user |
| $T_0$ | Emergency-fund target (year-1 level) | 5,000 | $\ge 0$ | user |
| $H$ | Horizon in years | 10 | $[1, 40]$ | user |
| $r_F$ | Deposit/emergency-fund rate | 3.0 % | $[-5, 30]$ % | user |
| $r_{\text{idx}}$ | Index sleeve expected return | 7.5 % | $[-5, 40]$ % | user |
| $r_B$ | Bond sleeve expected return | 4.0 % | $[-5, 30]$ % | user |
| $\pi$ | Inflation | 2.5 % | $[0, 50]$ % | user |
| $w$ | Weight of post-fund flow to index sleeve | 0.80 | $[0,1]$ | user |
| $\tau$ | Annual cost (TER) on fund sleeves | 0.2 % | $[0, 5]$ % | user |
| $\rho$ | Rebalancing on/off | on | --- | user |
| $u$ | Contribution interruption (months) | 0 | $[0, 24]$ | user |

Per-period conversion uses $x_{\text{per}} = (1+x)^{1/\text{per}} - 1$ with
$\text{per} \in \{52, 12\}$ (*verified*: this is geometric, not simple,
division of the annual rate).

## Temporal conventions

- $t$ counts whole years $y = 1, \dots, H$; each year has *per* periods $k = 1, \dots, \text{per}$.
- Within a period, **returns are applied before the contribution** (end-of-period
  deposit convention).
- The inflation-indexed fund target at the end of period $k$ of year $y$ is
  $T_{y,k} = T_0\,(1+\pi)^{\,y-1+(k+1)/\text{per}}$, i.e. continuous-in-time
  exponentiation from the model's origin (*verified*).
- The interruption starts at year $y_0 = \max\!\big(2, \lceil 0.2 H \rceil\big)$
  and lasts $\operatorname{round}(u \cdot \text{per}/12)$ periods (choice: a
  fixed window at 20 % of the horizon, never in year 1).
- Rebalancing (if on) happens once, at each year boundary, after the last
  period's contribution.

## Deterministic engine ("base scenario") {#sec:det}

Let $F_y, I_y, B_y$ be end-of-year-$y$ balances and $\tilde{x} = x - \tau$ the
net-of-TER fund rates (the deposit sleeve is assumed fee-free --- *choice*,
documented in the UI). Define $g(x) = (1+x)^{1/\text{per}} - 1$ and
$g_I = g(\max(\tilde{r}_{\text{idx}}, -0.5))$,
$g_B = g(\max(\tilde{r}_B, -0.5))$, $g_F = g(r_F)$.

Initialization (year 0): the initial balance fills the fund first,
$F_0 = \min(W_0, T_{0,0})$, and the remainder splits by the weight:
$I_0 = (W_0 - F_0)\,w$, $B_0 = (W_0 - F_0)\,(1-w)$.

For each period $(y, k)$, with $c_{y,k}$ the contribution (0 inside the
interruption window, else $c$):

\begin{align}
F &\leftarrow F\,(1+g_F), \qquad I \leftarrow I\,(1+g_I), \qquad B \leftarrow B\,(1+g_B) \\
\Delta &= \min\!\big(c_{y,k},\ \max(0,\ T_{y,k} - F)\big) \qquad \text{(top-up to indexed target)} \\
F &\leftarrow F + \Delta, \qquad I \leftarrow I + (c_{y,k}-\Delta)\,w, \qquad B \leftarrow B + (c_{y,k}-\Delta)\,(1-w)
\end{align}

At each year boundary, if rebalancing is on: $V = I + B$, then
$I \leftarrow V w$, $B \leftarrow V(1-w)$.

Reported aggregates:

- **Contributed** $C_y = W_0 + \sum c_{y,k}$ (nominal, interruption excluded);
- **Contributed, present value** $\text{PV}(C_y) = W_0 + \sum c_{y,k}\,(1+\pi)^{-(y-1+(k+1)/\text{per})}$;
- **Real balance** $\text{real}_y = (F_y + I_y + B_y)\,(1+\pi)^{-y}$;
- **Fund completion year** $\text{feDone} = \min\{y : F_y \ge T_{y,\text{per}} - 0.5\}$.

Closed-form sanity anchor: with $T_0 = 0$, $W_0 = 0$, no interruption and net
rate $\tilde r$, the index sleeve follows the ordinary annuity value
$c\,w\,\frac{(1+\tilde r)^H - 1}{\tilde r}$ compounded annually --- used as a
consistency check (Section 9).

## Stochastic engine {#sec:mc}

The Monte-Carlo layer keeps the deterministic cash-flow machinery of
Section 4.3 and replaces each sleeve's *annual* return by a random
draw $r^{(t)}_y$ applied at year level, then converted to periods:

**Common-factor return model.** Each year, one common shock
$Z_0^{(t,y)} \sim \mathcal N(0,1)$ and idiosyncratic shocks
$Z_j^{(t,y)} \sim \mathcal N(0,1)$ (all independent) give, for sleeve
$s \in \{F, I, B\}$ with loading $\lambda_s$ and volatility $\sigma_s$:
\begin{equation}
r_s^{(t,y)} \;=\; \mu_s \;+\; \sigma_s\Big(\sqrt{1-\lambda_s^2}\,Z_1^{(t,y)} \;+\; \lambda_s\, Z_0^{(t,y)}\Big),
\end{equation}
with $(\mu_F, \mu_I, \mu_B) = (r_F,\ \tilde r_{\text{idx}},\ \tilde r_B)$,
$(\sigma_I, \sigma_F, \sigma_B) = (0.159,\ 0.023,\ 0.023)$ and
$(\lambda_I, \lambda_B, \lambda_F) = (0.72, 0.62, 0.55)$. *Assumed* constants,
not calibrated on data (see §6.5). Implied correlations are
$\operatorname{corr}(r_i, r_j) = \lambda_i \lambda_j$: index--bond 0.446,
index--deposit 0.396, bond--deposit 0.341. The factor is best read as a
common rates/market shock hitting all sleeves at once. It is *not* a
simulated inflation shock: inflation $\pi$ remains a fixed deterministic
parameter throughout (§6.3), so the common factor is a reduced-device for
joint nominal-return surprises, not a macroeconomic mechanism.

**Total dispersion.** $\sigma_I = 0.159$ is the *Gaussian component* of the
index return only. Including the jump, the unconditional standard deviation of
the mixture in §4.4 is
$\sqrt{\sigma_I^2 + p_J(1-p_J)\mu_J^2 + p_J\sigma_J^2} = 17.2\%$ (verified
numerically: 17.15 % on $2\times10^6$ draws). Describing "15.9 % volatility"
as the full annual dispersion would understate it --- the UI copy now says
"~17 % including the jump" accordingly.

**Tail jump (additive, index sleeve only).** After the normal draw, with
probability $p_J = 0.04$ --- an i.i.d. Bernoulli trial per year and per path,
so jumps are independent across years (no clustering; see §8) ---
\begin{equation}
r_I \leftarrow r_I + J, \qquad J \sim \mathcal N(\mu_J, \sigma_J^2),\quad \mu_J = -0.317,\ \sigma_J = 0.08.
\end{equation}
This follows the jump-diffusion tradition of [@merton1976]: crashes are
modeled as a separate arrival process rather than as draws from a fatter
normal tail. Because the jump is *added* to the normal return (no floor
beyond the numerical $-90\%$ guard in the code), the annual index-return
distribution is a two-component Gaussian mixture:
\begin{equation}
r_I \sim (1-p_J)\,\mathcal N(\tilde r_{\text{idx}},\ \sigma_I^2) \;+\; p_J\,\mathcal N(\tilde r_{\text{idx}} + \mu_J,\ \sigma_I^2 + \sigma_J^2),
\end{equation}
where the mixture uses $\operatorname{var}(r \mid \text{jump}) =
\sigma_I^2 + \sigma_J^2 = 0.159^2 + 0.08^2$ since the normal draw and the
jump add independently.

**Within-year path.** Per period, $w_s = (1 + \max(r_s, a_s))^{1/\text{per}} - 1$
with floors $a_I = -0.9$, $a_F = a_B = -0.5$ (numerical guards only ---
*choice*), and the waterfall of Section 4.3 applies with these random
per-period rates. Contributions are *not* re-randomized across years beyond
$r_s$: returns are i.i.d. across years (no volatility clustering --- see
§8).

**Trial count.** $N = \min\!\big(10{,}000,\ \max(2{,}500,\ \operatorname{round}(5.5\times10^6 / (\text{per}\cdot H)))\big)$
(*verified*: 10,000 at the defaults, $\approx 5{,}288$ at 20 y, $\approx 2{,}644$ at 40 y).
Monte-Carlo standard error on a median or 2.5 % quantile with these $N$ is of
the order of 2--4 % relative, disclosed in the UI.

## Missing, zero, or invalid values

- Empty or unparsable numeric inputs fall back to the default table above
  (browser-safety rule: an empty field is never read as 0).
- Negative amounts are clamped to 0; rates are clamped to the table ranges.
- A zero horizon or zero contribution yields the trivial path (0 growth);
  these are legal, not errors.
- $W_0 > 0$ with $W_0 < T_0$ places everything in the fund; the overflow rule
  of Section 4.3 applies.
- Documented edge behaviors (*verified* against the engine,
  `../verification/edge-cases.js`): $T_0 = 0$ records completion at year 1
  (the fund is never the binding constraint); $c = W_0 = 0$ yields an all-zero
  path and the gain-percentage display is guarded to 0 (no division by zero);
  $H = 1$ with defaults leaves `feDone` = null (target unreachable in one
  year); an interruption longer than the remaining schedule simply zeroes
  every later contribution; extreme clamped rates ($r_{\text{idx}} = -5\%$,
  $\tau = 5\%$) produce finite monotone paths. The strict-zero horizon is
  not reachable: $H$ clamps to $[1, 40]$.

# Computational methodology {#sec:comp}

## Random numbers and reproducibility {#sec:rng}

Drawing uses a 32-bit linear congruential generator,
$s \leftarrow (1664525\,s + 1013904223) \bmod 2^{32}$, seeded with the fixed
value **20260424**; uniforms $u = s/2^{32}$ feed a Box--Muller transform for
normals. *Choice*: the LCG is not a high-quality generator (low bits are
short-period, and the joint quality of $(s_i, s_{i+1})$ pairs is mediocre),
but it is dependency-free, identical in any JS engine's IEEE-754 arithmetic,
and gives bit-exact reproducibility: the same inputs always produce the same
screen. The published results in this document were regenerated under the
same seed (verified by re-running the extracted engine twice: identical
medians).

Statistical cautions that follow from the design (*verified* by extraction):

- Quantiles are taken at index $\operatorname{round}(q\,(N-1))$ of the sorted
  array --- a nearest-rank estimator, no interpolation.
- Because the seed is fixed, reported probabilities carry *sampling error
  without sampling variability*: re-running cannot shrink it. The UI
  discloses the resulting 2--4 % relative uncertainty on band edges.

## Numerical methods

Everything is explicit Euler in time in the only sense that matters:
multiplicative updates on doubles; no linear algebra, no root-finding, no
optimization. Costs and floors are applied inside `Math.max` guards that
prevent $(1+r)^{1/\text{per}}$ from producing NaN on pathological inputs.

## Summary statistics produced

Per year: quantiles $\{2.5\%, 1/6, 1/2, 5/6, 97.5\%\}$ of terminal balance
(66 % and 95 % bands plus median); at horizon: $P(\text{final} < \text{contributed nominal})$
(`pUnder`); $P(\text{final}/(1+\pi)^H < \text{PV}(\text{contributions}))$
(`pUnderReal`) --- both sides deflated to today's money (*verified*
derivation); median maximum peak-to-trough decline of the *gain*
$F+I+B-\text{paid}$, counted only once the running gain exceeds
$\max(100, 0.08\,W)$ (guard against early-life noise).

# Assumptions and parameters {#sec:assumptions}

## Structural assumptions

- Two-phase waterfall with inflation-indexed fund target; fixed-mix split
  afterwards; annual rebalancing (toggleable). (*Choice* --- alternative:
  buy-and-hold drift, which the toggle exposes.)
- Constant nominal contributions; no withdrawals; no decumulation. (*Choice*,
  scope-driven.)
- Fee-free deposit sleeve; TER applied to both fund sleeves. (*Choice*;
  conservative for bank products with maintenance fees.)
- The emergency-fund volatility $\sigma_F = 0.023$ is interpreted as
  *uncertainty in the yield earned* on the reserve (deposit-rate risk), not as
  fluctuations in the nominal value of the reserve itself: a nominal deposit
  does not fall, but its realized rate varies around $r_F$. (*Choice* of
  interpretation; it is what the multiplicative update implements.)

## Behavioral assumptions

The model assumes the plan holder follows the rule for the full horizon ---
no panic selling, no allocation drift. This is not innocuous: realized
investor returns fall short of fund returns largely through behavior
[@barber2000], and myopic loss aversion is the standard account of why the
assumed premium is hard to earn [@benartzi1995]. The UI's risk messaging is
designed around this assumption rather than pretending it away.

## Financial assumptions

- Default rates $(r_F, r_{\text{idx}}, r_B, \pi) = (3.0\%, 7.5\%, 4.0\%, 2.5\%)$.
  These are *illustrative long-run planning values in a low-nominal-rate
  tradition*, not estimates of any specific market. The equity premium
  component of $r_{\text{idx}}$ (spread over bonds $\approx 3.5$ pp) is well
  inside the range surveyed in the literature (e.g. [@graham2005]); the
  Mehra--Prescott line [@mehra1985] cautions that even 7.5 % is optimistic
  relative to some historical samples under time-additive utility, while
  long-horizon studies of the volatility penalty ([@bodie2001]) note the
  premium's risk is horizon-dependent.
- Rates do **not** react to the inflation draw: nominal returns and inflation
  are independent processes. (*Choice*; see §8 for the bias
  this introduces.)

## Statistical assumptions (risk layer)

All of $\sigma_I = 0.159$, $\sigma_{F,B} = 0.023$, $\lambda = (0.72, 0.62, 0.55)$,
$p_J = 0.04$, $\mu_J = -0.317$, $\sigma_J = 0.08$ are *internally calibrated
constants, disclosed in the UI*. Their rationale:

- $\sigma_I \approx 16\%$ is the standard order of magnitude for developed
  equity indices; the choice of a *constant* $\sigma$ departs from the
  conditional-heteroskedasticity evidence [@bollerslev1986] and from the
  heavy-tail scaling literature [@mantegna1995; @cont2001]. The jump layer is
  the model's partial acknowledgment of tails beyond the mixture's own
  variance contribution.
- $\lambda$ loadings in the 0.55--0.72 range encode positive but incomplete
  stock--bond comovement, consistent with mid-range historical correlations;
  the extreme-correlation literature warns that equity correlations rise
  sharply in crashes [@longin2001], though measured "contagion" beyond
  fundamentals is contested [@forbes2002]. The single common factor gives the
  model exactly one crash state, in which all sleeves fall together ---
  the qualitative behavior is right even if the dynamics are crude.
- $p_J = 4\%$ per year with mean $-31.7\%$ reproduces roughly one $-30\%$-class
  year per generation (2.5 events per 40-year path *expected*: $40 \times 0.04 = 1.6$).

## Calibration note {#sec:calib}

No parameter was fitted to a dataset. The defaults are round planning numbers
chosen so the model teaches the intended contrasts (mean vs median vs
geometric; nominal vs real). Every simulation figure quoted in this document
is *internal to the model* and should be read as "what the machine does," not
as an empirical forecast --- per spec §3.2.7.

# Outputs and interpretation {#sec:outputs}

## Output inventory

| Output | Definition | Unit | Interpretation |
|---|---|---|---|
| Base path $(F_y, I_y, B_y, \text{total}_y)$ | Section 4.3 | currency | The arithmetic-average trajectory. It is *not* a likely outcome; typically $\text{median} < \text{base}$ at long horizons. |
| Bands (66 %, 95 %) and median | Quantiles of $N$ simulated terminal balances | currency | Cross-sectional, not temporal: at year $y$, "2 of 3 paths end inside". |
| `feDone` | First year fund target is met | years | Marks the protection/growth boundary (year 2 at defaults, verified). |
| `pUnder` | $P(\text{final} < C_H)$ | probability | Nominal failure vs contributions. Defaults: **12.8 %** at 10 y (verified). |
| `pUnderReal` | $P(\text{final}\,\text{in today's money} < \text{PV contributions})$ | probability | The honest failure metric. Defaults: **31.4 %** at 10 y (verified). |
| `ddMed` | Median max decline of *gains* from their peak (guard: gain > max(100, 8 % of contributions)) | % of the peak gain | "Typical worst round-trip **of the profit**". This is *not* a conventional portfolio drawdown (peak-to-trough of total value); balances with ongoing contributions rarely show conventional drawdowns, which would make the standard metric misleading here. Small gain denominators make it look dramatic at long horizons (−85.8 % at 40 y, verified). A future version may report both measures side by side. |
| Real (today's-money) line | Balance deflated by $(1+\pi)^y$ | currency | Purchasing-power view of the base path. |

## Reading worked reference values (defaults: 50/wk, 10 y, $T_0$=5,000, 80/20, TER 0.2 %) {#sec:ref-vals}

Verified against the reference implementation under seed 20260424:

| Quantity | Value |
|---|---|
| Base terminal total | 33,960 (of which contributed 26,000; $F$ 6,656, $I$ 21,843, $B$ 5,461) |
| Simulated median / 95 % band | 32,232 / \[22,228 -- 45,807\] ($N = 10{,}000$) |
| Median in today's money | 25,180 (vs 26,000 nominal contributed) |
| `pUnder` / `pUnderReal` | 12.8 % / 31.4 % |
| `ddMed` | −33.8 % |

Horizon profile of the *index sleeve's generator itself* (one annual draw,
defaults, $2 \times 10^6$ draws, seed 20260424):

| Statistic | Value |
|---|---|
| Arithmetic mean | +6.0 % |
| Median | +6.6 % |
| Geometric mean | +4.5 % |
| $P(r < 0)$ | 34.7 % (≈ "1 year in 3 loses") |
| 5 / 25 / 75 / 95 % quantiles | −22.7 / −4.7 / +17.5 / +33.1 % |

The gap arithmetic-mean (6.0 %) $\to$ geometric (4.5 %) is the volatility
penalty the model exists to teach; the median sitting *above* the arithmetic
mean is a mixture artifact (4 % of the mass shifted to $\approx -30$ % pulls
the mean below the median of the dominant component). Both facts are
consequences of the mixture equation in §4.4.

## When not to interpret the results

- Horizons under ~3 years: the risk layer barely has time to express itself;
  the emergency-fund logic dominates and the bands are nearly linear.
- Any question about *taxes, currency, or sequence-of-returns in retirement*:
  out of scope (§2).
- The 95 % band is a statement about the model's risk layer, not about the
  world: its width inherits the Gaussian-mixture assumption (§6.4).

# Limitations {#sec:limits}

## Methodological

1. **i.i.d. annual returns.** No mean reversion [@cecchetti1988], no
   volatility clustering [@bollerslev1986], no crash--volatility coupling.
   Real sequences are harder on drawdown than i.i.d. ones at the same
   unconditional variance.
2. **Constant parameters.** $\sigma$, $\lambda$, $p_J$ do not change with
   regime; correlations are constant, while crash-time correlation evidence
   points upward [@longin2001].
3. **Single common factor.** All cross-sleeve dependence flows through one
   normal shock; term structure, credit spread and liquidity risks are absent.
4. **Inflation independence.** Nominal returns do not react to simulated
   inflation, so high-$\pi$ scenarios understate the correlation between
   "bad" events across sleeves beyond what $\lambda$ encodes.
5. **The 1/N-style fixed mix** is naive-optimal only in the robustness sense
   of [@demiguel2009]; it is not a solution to any optimization problem the
   model states.

## Scope

No decumulation, no taxes, no FX, no liability side (mortgage), no other
savings. A one-solver model for a multi-decision life-cycle problem.

## Computational

LCG + Box--Muller quality limits; nearest-rank quantiles; fixed seed means
sampling error cannot be reduced by repetition within the shipped UI. The
engine is now UI-independent (a dependency-free module, `../engine/cascada.js`)
and machine-verified as such by a no-DOM CI gate (§9, item 10); the remaining
separation debt is that the *shipped page* still embeds its own inline copy of
the maths until it is rewired to import the engine.

## Situations where the model is inappropriate

Regulated advice; anything involving withdrawal sequencing; leveraged or
concentrated portfolios; currencies with inflation far above the clamped
range; horizons beyond 40 years (clamped).

# Validation and verification {#sec:validation}

All checks below were run against the reference implementation by extracting
its two functions verbatim into a headless harness (out-of-band Node runs).

1. **Deterministic annuity anchor.** With $T_0 = W_0 = 0$, no interruption,
   the bond sleeve follows the annuity formula of §4.3 to within
   floating-point tolerance. *Pass.*
2. **Seed reproducibility.** Two runs of `monteCarlo(defaults, seed=20260424)`
   produce identical terminal medians. *Pass.*
3. **Generator moments.** Analytic mixture mean $\tilde r_{\text{idx}} +
   p_J \mu_J = 0.073 - 0.01268 = 6.03\,\%$; simulated $N = 2\times10^6$ draws
   give mean 6.05 %, geometric 4.55 %, $P(r<0) = 34.6\,\%$ --- matching the
   engine's internal estimate (34.7 %). *Pass.*
4. **Fund-completion timing.** Defaults: `feDone` = year 2; independently
   re-simulated from the target-indexation rule of §4.2. *Pass.*
5. **Real-side probability.** `pUnderReal` = 31.4 % at defaults was
   independently re-derived (both numerator and denominator deflated by
   $(1.025)^{10} = 1.280$): a first-pass "double-deflation" suspicion was
   *retracted after clean recomputation*. *Pass --- documented to prevent
   re-flagging.*
6. **Sensitivity, 10 y defaults.** $r_{\text{idx}}$: 5.5 % / 7.5 % / 9.5 %
   $\Rightarrow$ base 32,237 / 33,960 / 35,806; `pUnderReal` 41.8 % / 31.4 % /
   22.7 %. The 2 pp rate swing moves the median only $\pm 5\,\%$ but moves
   failure probability by $\pm 10$ pp --- the model's central teaching point.
7. **TER sensitivity, 40 y base path.** $\tau$: 0 % / 0.2 % / 0.75 % / 1.5 %
   $\Rightarrow$ 459,014 / 437,841 / 385,139 / 324,665. The 0.75 % fee removes
   **16.1 %** of the 40-year base outcome (in-text claim "~16 %", corrected
   from an earlier "≈ 18 %"; see §9).
8. **No simulated-mean output exists.** The Monte-Carlo layer returns
   quantiles only; the UI KPI formerly labeled "simulated mean" displayed the
   deterministic total and was relabeled "base scenario (deterministic)"
   (2026-12-01). Median/base ratio: 0.95 at 10 y, 0.86 at 20 y,
   0.66 at 40 y (verified) --- the compounding drag is horizon-growing, as
   the mixture and periodic-conversion equations in §4.4 imply.
9. **Known discrepancies / resolved issues** {#sec:known}
   - v1.1.0 shipped two overstated copy claims, now corrected in the live
     page: "typical year ≈ +6.8 %" (actual median +6.6 %, geometric +4.5 %)
     and "0.75 % TER removes ≈ 18 % at 40 y" (actual 16.1 %).
   - The `ddMed` guard (gain must exceed 8 % of contributions before drawdown
     is recorded) suppresses early-plan noise; at 5 y it yields 0 % for the
     median path (verified) --- behavior, not bug.
   - An assertion harness ships with the consolidated model: `../verification/run-claims.js`
     re-derives every number quoted in this document from the standalone engine
     `../engine/cascada.js` (39 checks, all passing, 2026-12-01).
10. **Automated verification infrastructure.** The model directory ships a
    repeatable check chain (`../check.sh`), all green on 2026-12-01:
    (a) a built-in `node:test` suite (`../tests/engine.test.js`, 9 tests:
    reproducibility, golden values, boundary clamps, numerical stability);
    (b) the claim and edge-case harnesses (39 + 21 assertions);
    (c) a no-DOM CI gate (`../tools/ci-no-dom.js`) proving the engine imports
    and reproduces the golden 33,960 value in a `vm` context where
    `document`/`window`/`navigator`/`localStorage` are undefined --- the
    spec §4.3 independence invariant;
    (d) a contract-driven validator (`../engine/validate.js`) whose ranges come
    from `../engine/contract.json`, not duplicated constants;
    (e) an **out-of-band NumPy cross-check** (`../validation/crosscheck.py`)
    re-implementing §4 independently of the JS and reproducing the annual-return
    moments, the deterministic base total, and --- sharing the documented
    LCG/Box--Muller --- the exact Monte-Carlo median 32,232. Two implementations,
    one specification, agreement.
    The remaining open item is rewiring the *shipped page* to import the engine
    (`../evaluation.md` actions 3, 7--8): the engine is extracted and gated, the
    page still carries an inline copy.

## Version history

| Version | Date | Changes |
|---|---|---|
| 1.0 | 2026-11-27 | Initial public model: waterfall, base path, bands. |
| 1.1.0 | 2026-11-27 | TER on sleeves; inflation-indexed fund target; annual rebalancing toggle and drift display; contribution-interruption window ($y_0$ rule); additive tail jump replacing clipped lognormal; common-factor correlation; `pUnderReal`, `ddMed`; risk-layer disclosure; seed 20260424. |
| 1.1.0-copy | 2026-12-01 | Corrected "+6.8 % typical year" → "+6.6 % median / +4.5 % compounded", "≈ 18 % TER effect" → "~16 %", "~5.97 % effective mean" → "~6.0 %"; relabeled the first KPI "Central scenario (simulated mean)" → "Base scenario (deterministic)" (it displays the deterministic path --- no simulated mean exists); qualified 15.9 % as the Gaussian volatility component (~17 % including jumps). No engine change. |

# References {#sec:refs}
