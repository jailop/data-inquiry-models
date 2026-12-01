---
title: "Breather — Model Documentation"
subtitle: "Household Debt Repayment and Liquidity Model (Methodological Specification, v1.0)"
author:
  - Data Inquiry
date: "2026-12-01"
lang: en
bibliography: refs.bib
csl: chicago-author-date.csl
link-citations: true
toc: true
numbersections: true
---

# A. Identification {-}

| Field | Value |
|---|---|
| **Model name** | Breather |
| **Full title** | Household Debt Repayment and Liquidity Model |
| **Document type** | Standalone methodological specification |
| **Project** | Data Inquiry Models |
| **Model version** | 1.0 (proposed) |
| **Document date** | 2026-12-01 |
| **Category** | Household finance — deterministic simulation |
| **Status** | Specification (methodology frozen for reference implementation) |
| **Responsible organisation** | Data Inquiry |
| **Author** | Jaime Lopez (Data Inquiry) |

This document describes the Breather model independently of any software
implementation or user interface. It is the authoritative methodological
reference: it should be readable without access to source code, and it contains
enough detail for a technically informed reader to reproduce the model's
principal calculations. Where a figure is a *structural modelling choice*, a
*user-provided input*, an *external parameter*, or an *illustrative
assumption*, it is classified as such in Section F.

The model is analytical and educational. It does **not** produce personalised
financial, legal, or credit advice, and its outputs are not predictions of any
individual household's future.

# B. Problem definition

## B.1. The economic problem

Households that carry debt must decide, month after month, how to split a
limited flow of available resources between two objectives that pull in
opposite directions:

1. **Reducing liabilities.** Paying down principal lowers future interest
   expense and shortens the time until the household is debt-free.
2. **Preserving liquidity.** Holding cash reserves protects the household
   against income interruptions and unexpected expenses without forcing it into
   new, usually more expensive, borrowing.

A familiar rule of personal finance holds that debt should be attacked by
interest rate, highest first (the *"avalanche"*), because this minimises total
interest. A competing, popular rule attacks the smallest balance first (the
*"snowball"*), because eliminating an account early is motivating. Both rules
treat liquidity as a residual. The behavioural evidence suggests that what
households actually do differs from both: a large field study of a UK debt
advice service found that most people repay using a **balance-matching**
heuristic rather than an interest-rate or term rule, and that few choose the
interest-minimising allocation even when it is available
[@gathergood2019].

The tension the Breather model is built around is therefore not merely *which*
debt to pay first. It is the deeper trade-off between **becoming debt-free**
and **remaining financially resilient while doing so**. Accelerating repayment
with cash that would otherwise sit in a reserve reduces interest paid, but it
thins the buffer the household depends on to absorb shocks. The buffer-stock
and precautionary-saving literature formalises why that buffer has real value:
when income is uncertain and borrowing is constrained, households rationally
hold liquid wealth above the level that a certainty-equivalent calculation
would imply, and the marginal value of the last unit of liquidity can exceed the
interest saved by applying it to debt [@deaton1991; @carroll1997; @hubbard1995;
@carrollkimball2001]. Even wealthy households frequently behave as
*"hand-to-mouth"* — simultaneously holding little liquid savings while owing
illiquid debt — because the liquidity itself, not only the net worth, is what
smooths consumption [@kaplan2014].

## B.2. Why the problem matters

Household leverage has macro-critical consequences. High household debt
amplifies downturns because indebted households cut spending most when income
falls, propagating shocks through demand [@mian2017]. At the household level,
a debt overhang can suppress consumption long after the triggering shock
[@dynan2012]. The micro decision that aggregates into these outcomes is the
monthly allocation of repayment capacity between debt and reserve, which is the
object Breather models directly.

Two mechanisms make the allocation non-obvious:

- **Minimum payments are designed to defer, not resolve.** Card structures set
  minimums low enough that paying only the minimum can leave a balance
  effectively perpetual. Disclosure reforms added *time-to-payoff* and
  *interest-cost* warnings for exactly this reason, and the evidence shows the
  framing of the repayment choice (for example, an active-choice format) changes
  how much people pay [@salisbury2019; @allen2024]. The minimum itself is a
  lender-chosen lever in a supply-side market where the creditor partly controls
  the repayment waterfall [@katz2024].
- **The decision is partly behavioural.** Repayment responds to framing,
  moral and psychological incentives, self-control, and simple reminders or
  messages, not only to interest arithmetic [@bursztyn2019; @shefrin1981;
  @barboni2024]. Households also use commitment
  devices — pre-committing cash flow to a protected goal — to resolve the same
  tension, which is the behavioural logic behind the model's *liquidity-first*
  strategy [@ashraf2006].

Breather does not model preferences or self-control directly; it represents their
*financial consequences* by letting the user place cash in a reserve and observe
what each repayment rule costs and protects.

## B.3. Questions the model is designed to explore

1. How do multiple fixed-rate debts evolve under a given household cash-flow
   and a given repayment rule?
2. What is the difference in **total interest paid** and **time to
   debt-free** among minimum-only, avalanche, snowball, custom, and
   liquidity-first strategies, holding the household position fixed?
3. What is the *price of liquidity* — how much more interest or time does a
   reserve-target policy cost, and what buffer does it buy in return?
4. Under what income, expense, and reserve conditions does a chosen strategy
   become **unsustainable** (a minimum-payment shortfall), and how does the
   reserve absorb that stress?
5. How do **deterministic stress events** — an income interruption or a
   one-off unexpected expense — propagate into debt balances and reserves?

## B.4. Questions the model does **not** attempt to answer

Breather deliberately excludes, in version 1.0: credit-score estimation; credit
eligibility or loan-approval prediction; mortgage-affordability analysis; product
or refinancing recommendations; the tax treatment of debt; credit-card
promotional-rate mechanics; variable interest rates; revolving-credit facility
limit dynamics; behavioural optimisation of consumption; and stochastic income
or expenses. These are scope boundaries, stated as limitations in
Section H, not oversights. In particular the model does **not**
identify a single optimal strategy; it makes the consequences of each allocation
rule explicit so the user can judge the trade-off.

# C. Conceptual framework

## C.1. Three connected financial positions

Breather represents a household through three state vectors that interact once
per month:

1. **Debt position** — for each liability $i$: outstanding principal $B_{i,t}$,
   annual nominal rate $r_i$, required minimum payment $m_{i,t}$, and periodic
   fee $f_i$.
2. **Cash-flow position** — net income $Y_t$, expenses $E_t$ (excluding debt
   service), giving free cash flow $F_t = Y_t - E_t$.
3. **Liquidity position** — the liquid reserve balance $L_t$ and its target
   $L^\ast$.

The monthly allocation of the free cash flow across minimum payments, optional
extra repayment, and reserve accumulation is the mechanism under study. The
framework is deliberately **non-behavioural**: the strategy is a stated rule, not
an optimisation, so that the model reports what a rule does rather than
prescribing what the household should want. This keeps the avalanche/snowball
comparison faithful to the *cited* empirical result that these are allocation
heuristics with different costs, not universally correct advice [@gathergood2019].

## C.2. The recurring allocation process

At each period $t$ the model performs, in this fixed order:

1. Compute free cash flow $F_t = Y_t - E_t$ (with any stress adjustment applied
   to $Y_t, E_t$).
2. Compute the required minimum-payment total $M_t = \sum_i m_{i,t}$ over
   **live** debts.
3. Determine repayment capacity $C_t = F_t - M_t$.
4. Allocate $C_t$ according to the selected strategy into reserve deposits
   $A_t$ and additional repayment $Q_t$, subject to $A_t + Q_t = \max(C_t, 0)$.
5. Accrue interest and fees, apply total payments $p_{i,t} = m_{i,t} + q_{i,t}$,
   and roll balances $B_{i,t}$.
6. Update the reserve $L_t = L_{t-1} + A_t - W_t$, where $W_t$ covers any
   cash-flow deficit.
7. Record the period's full state for the output series.

The ordering matters: **the reserve is measured at the start of the period**, and
the same resource can never be routed both to repayment and to the reserve
(the identity $A_t + Q_t = \max(C_t,0)$ enforces single allocation). Timing
conventions are pinned in Section D.6.

```
  Y_t (net income)                    [stress-adjusted]
   |
   - E_t (expenses)
   |
  = F_t   free cash flow
   |
   - M_t  (sum of minimum payments)
   |
  = C_t   repayment capacity (may be negative)
   |
   +-----------------+     strategy rule; capacity floored at 0
   |                 |
  A_t               Q_t       with   A_t + Q_t = max(C_t, 0)
  (to reserve)      (extra repayment split q_i over live debts)
   |                 |
  L_t =             p_{i,t} = m_{i,t} + q_{i,t}
  L_{t-1}+A_t-W_t     -->  B_{i,t}
```

## C.3. The central analytical distinction

The model's organising contrast — and the reason it is more than an amortisation
table — is between **debt minimisation** and **liquidity preservation**. These
objectives coincide only when free cash flow is ample; they diverge exactly in
the region that matters for financial fragility, where $C_t \ge 0$ but the
reserve is thin. Breather quantifies the divergence rather than assuming either
objective dominates, mirroring the buffer-stock insight that the value of
liquidity is not captured by net-worth arithmetic alone [@deaton1991;
@kaplan2014].

# D. Mathematical specification

All monetary quantities are in a single currency unit and consistent nominal
values (Section F). The horizon is $t = 1,\dots,T$
in months.

## D.1. Household cash flow

Let $Y_t$ be net household income and $E_t$ be expenses excluding debt service.
Free cash flow before debt payments is

$$ F_t = Y_t - E_t. $$

$F_t > 0$ is resources available for debt service and reserve building;
$F_t < 0$ is a shortfall. The model **never** assumes a negative cash flow is
automatically financed by new borrowing; deficits draw on the reserve (see D.5)
and, if the reserve is insufficient, are reported as an unfunded deficit rather
than silently converted into new debt.

## D.2. Debt portfolio and interest convention

For each debt $i$: balance $B_{i,t}$, annual nominal rate $r_i$, minimum payment
$m_{i,t}$, total allocated payment $p_{i,t}$, interest $I_{i,t}$, fee $f_i$.

**Interest convention (structural choice).** The default is a nominal annual rate
with monthly periodic compounding:

$$ r_{i,m} = \frac{r_i}{12}. \tag{D.1} $$

An alternative effective-annual convention,
$r_{i,m} = (1+r_i)^{1/12} - 1$, is supported but must be selected explicitly;
the model never mixes the two, because they produce different interest on
high-rate products (for $r_i = 0.25$, D.1 gives $0.02083$ per month versus
$0.01925$ under the effective convention — a difference of about $8\%$ of the
monthly interest charge). For consumer credit, where the advertised rate is
conventionally quoted as a nominal rate charged monthly, D.1 is the appropriate
default [@chatterjee2007].

Interest accrues on the opening balance:

$$ I_{i,t} = B_{i,t-1}\, r_{i,m}. \tag{D.2} $$

Balance before payment, and closing balance:

$$ B'_{i,t} = B_{i,t-1} + I_{i,t} + f_i, \qquad
   B_{i,t} = \max\!\big(0,\; B'_{i,t} - p_{i,t}\big). \tag{D.3} $$

A payment may never exceed the payoff amount $B'_{i,t}$; any excess computed by
an allocation rule is redistributed or returned to the reserve (see D.4 and the
accounting identity in Section I).

## D.3. Minimum payments

Total minimum requirement over live debts:

$$ M_t = \sum_{i \in \text{live}} m_{i,t}, \qquad
   C_t = F_t - M_t. \tag{D.4} $$

The model keeps three quantities distinct — contractual minimum, voluntary
additional, and total payment — and supports four *minimum rules* that are never
silently combined:

| Rule | Definition | Notes |
|---|---|---|
| `fixed` | $m_{i,t} = m_i$ | constant amount |
| `percent` | $m_{i,t} = \max(\mu_i B_{i,t-1},\, \underline{m})$ | percentage of balance with optional floor |
| `schedule` | $m_{i,t}$ = user-specified series | full control |
| `level` | $m_{i,t} = P_i^{\text{lev}}$ (see D.3a) | fully amortizing over the debt's own term $n_i$ |

#### D.3a. Contractual term (maturity)

The term is a **per-debt** attribute $n_i$ (in months); the model does **not**
assume a common term across debts. It serves two distinct purposes, which must
not be conflated:

1. **Payment sizing.** Only the `level` rule derives its contractual payment
   from the term — the annuity that amortizes $B_{i,0}$ to zero over $n_i$ months
   at the periodic rate:

   $$ P_i^{\text{lev}} = \frac{B_{i,0}\, r_{i,m}}{1 - (1 + r_{i,m})^{-n_i}}
      \qquad (r_{i,m}>0), \qquad P_i^{\text{lev}} = \frac{B_{i,0}}{n_i} \;\; (r_{i,m}=0). \tag{D.5a} $$

   For `fixed`/`percent`/`schedule` the payment does **not** depend on $n_i$; the
   term only sets a maturity date. Revolving-style debt (cards) may legitimately
   have **no** term ($n_i$ undefined), in which case it runs to the horizon or to
   payoff.

2. **Maturity / balloon.** When $n_i$ is defined, any balance still outstanding
   at $t = n_i$ becomes contractually due that period:

   $$ t = n_i:\quad m_{i,n_i} = B'_{i,n_i}. \tag{D.5b} $$

   The residual $B_{i,n_i}$ after payment is recorded as a **balloon due** in
   `perDebtMaturity` and surfaced as a warning. The model does **not** assume the
   household refinances or borrows to meet it — consistent with the rule that new
   credit is never silently created (D.5b honesty mirrors @salisbury2019,
   @allen2024). If the household cannot cover the balloon, it appears as a
   payment shortfall.

This distinction is exactly the credit-card-versus-installment-loan contrast in
the consumer-credit literature: a card has a minimum rule and no fixed maturity,
an amortizing loan has a term that sizes the payment and, absent extra payments,
defines payoff [@chatterjee2007]. Reporting both structures under one model is
the point.

If $C_t < 0$ (resources cannot cover the contractual minimums), the model
records a **payment shortfall** $S_t = -C_t > 0$. It **does not** reduce
contractual minimums to force feasibility; shortfalls are an output, not something
to be engineered away. This honesty reflects the regulatory concern that low
minimums mask true repayment burden [@salisbury2019; @allen2024].

## D.4. Allocation of additional resources

Let the resources available for discretionary allocation be

$$ X_t = \max(C_t, 0), \qquad X_t = A_t + Q_t,\quad A_t \ge 0,\; Q_t \ge 0. \tag{D.6} $$

$A_t$ is deposited to the reserve; $Q_t$ is extra debt repayment, split into
$q_{i,t}$ across debts so that $\sum_i q_{i,t} = Q_t$ and $p_{i,t} = m_{i,t} +
q_{i,t} \le B'_{i,t}$. No live debt receives an *interest-crediting* payment;
once $B_{i,t}=0$ a debt leaves the live set and its minimum is no longer funded.
Equation (D.6) is what guarantees a unit of cash is not both repaid and saved,
directly satisfying the model's single-allocation requirement.

## D.5. Liquidity

The reserve evolves as

$$ L_t = L_{t-1} + A_t - W_t, \tag{D.7} $$

with $L_0$ given and target $L^\ast \ge 0$. The withdrawal term $W_t$ covers a
cash-flow deficit net of the reserve when $C_t < 0$:

$$ W_t = \min\!\big(L_{t-1} + A_t,\; \max(M_t - F_t,\, 0)\big), \tag{D.8} $$

so the reserve is drawn **only to the extent it exists**; any residual deficit
after the reserve is exhausted is recorded as an *unfunded shortfall*
$\max(M_t - F_t - L_{t-1}, 0)$ and carried as a warning, not as automatic new
credit. $L_t \ge 0$ always. The distinction between opening ($L_{t-1}$) and
closing ($L_t$) liquidity is preserved so that a period's deposits cannot cover
that same period's beginning-of-period deficit. This ordering is the model's way
of respecting the precautionary role of *pre-existing* buffers rather than
counting income earned this month against a shock that arrived at the start of
the month [@deaton1991; @carroll1997].

## D.6. Timing and conventions

The following conventions are **structural choices** and must be documented
alongside any figure they generate:

1. **Periodicity** — monthly; rates, income, expenses, and payments all resolve
   to a monthly grid.
2. **Interest on opening balance** — $I_{i,t}$ uses $B_{i,t-1}$ (start-of-period),
   so a payment made "this month" does not reduce interest "this month".
3. **End-of-period allocation** — free cash flow accrues over the period; the
   discretionary split $A_t, Q_t$ is applied at period end.
4. **Reserve timing** — deficit coverage draws on opening reserve $L_{t-1}$ plus
   any deposit allowed by (D.7); the target $L^\ast$ is a benchmark, not a cap
   (surplus deposits above $L^\ast$ are permitted under custom rules).
5. **Fees** — $f_i$ is added in the period, after interest, before payment.
6. **Currency** — one unit, no exchange-rate or stochastic-inflation treatment.

## D.7. Repayment completion

A debt is repaid at the first $t$ with $B_{i,t} = 0$. The model records
per-debt payoff dates, the debt-free date $\max_i$ payoff (if all live debts
clear by $T$), total interest paid, total principal + fee outflow, and the count
of shortfall periods. If not all debts clear within $T$, the model reports
remaining balances; it **does not** extrapolate a payoff date beyond the horizon.
This avoids the common presentational error of reporting a horizon-extended
"debt-free date" the model never computed.

# E. Computational methodology

## E.1. Engine structure

The engine is a deterministic, stateful integrator over $t = 1..T$. Its
responsibilities are: validate inputs; run the allocation loop of
Section C.2; expose the full monthly
series and summary indicators; and emit validation warnings and execution
metadata. It must generate no presentation content. The state carried across
periods is

$$ \mathcal{S}_t = \big(\{B_{i,t}\}_{i},\; L_t,\; \text{flags}_t\big), $$

plus the recorded history needed for outputs. Because every rule is closed-form
and there is no randomness, **identical inputs yield identical outputs** by
construction; no seed is required (a deliberate contrast with the companion
Cascada model, whose Monte-Carlo engine is seed-controlled).

## E.2. Repayment strategies (allocation rules)

All strategies share $B_{i,0}, L_0, Y, E, r_i, m_{i,t}$ and differ **only** in how
$X_t = \max(C_t,0)$ is split into $(A_t, Q_t)$ and how $Q_t$ is distributed
across live debts. Let $\mathcal{L}_t$ be the set of live debts.

1. **Minimum (`minimum`).** $Q_t = 0$; all of $X_t$ goes to reserve
   ($A_t = X_t$) until $L^\ast$ is met, then any surplus is held as reserve
   (no forced repayment). Provides the reference trajectory.

2. **Avalanche (`avalanche`).** Reserve is first filled to $L^\ast$ *only if a
   liquidity policy is also set*; in pure avalanche the surplus $X_t$ is applied
   to the live debt with the **highest** $r_i$, redirecting to the next highest
   rate once that debt clears. This is the interest-minimising greedy rule
   under equal payment timing.

3. **Snowball (`snowball`).** $X_t$ is applied to the live debt with the
   **smallest** balance $B_{i,t-1}$, then the next smallest. Empirically closer
   to observed balance-matching behaviour than avalanche [@gathergood2019].

4. **Custom (`custom`).** $Q_t = \kappa\, X_t$ for a user share
   $\kappa \in [0,1]$ (so $(1-\kappa)X_t$ goes to reserve), and $Q_t$ split by
   user weights $\{\alpha_i\}$ over live debts, renormalised to live set and
   capped at payoff amounts.

5. **Liquidity-first (`liquidity-first`).** Until $L_t$ reaches $L^\ast$,
   $A_t = X_t$ and $Q_t = 0$ (subject to minimums); once the target is met,
   subsequent surplus follows a selected secondary rule (default avalanche). This
   operationalises the buffer-stock discipline: build the buffer, then attack
   debt — the financial analogue of a commitment device that protects reserves
   from the temptation to over-repay [@ashraf2006; @carroll1997].

For avalanche and snowball, greedy allocation is **optimal** under the model's
simplifying assumptions (fixed rates, no caps, common payment timing): a
one-unit shift of repayment from a higher- to lower-rate debt cannot reduce
total interest. The model states this optimality **conditionally** and does not
generalise it to products with promotional rates, varying terms, or fees, which
are out of scope.

## E.3. Capacity, shortfalls, and the reserve interaction

The strategy never allocates more than $X_t$, never funds an extra payment
when $C_t<0$ (minimums cannot even be met), and never lets a payment exceed a
payoff amount. The reserve is the sole buffer for deficits. A period where
$C_t<0$ and $L_{t-1}$ cannot cover it yields a funded-deficit flag; this is the
model's notion of a strategy becoming **difficult to sustain**, and the number of
such periods is a headline sustainability indicator.

## E.4. Scenario comparison and stress events

Scenario comparison runs the engine several times with identical initial state
and different strategy/scenario parameters, then diffs the indicators. Stress
events are **deterministic, user-specified overlays**, not random draws:

- **Income interruption** — from start period $t_s$, for duration $d$, income
  scaled by factor $\phi \in [0,1]$ (e.g. $\phi=0$ for full stoppage).
- **One-time unexpected expense** — an amount $U$ added to $E_t$ at a chosen
  period.
- **Recurring expense increase** — a permanent additive $\Delta E$ from period $t_s$.

These enter through $Y_t, E_t$ before $C_t$ is computed, so the reserve and the
strategy's sustainability respond coherently. Modelling shocks as explicit
inputs (rather than stochastic processes) keeps the deterministic core verifiable
and the interpretation honest; stochastic income is deferred to a future version.

## E.5. Reproducibility

The engine is pure and deterministic. Reproducibility is guaranteed by (i) fixed
IEEE-754 double arithmetic, (ii) no reliance on wall-clock or randomness in the
financial path, and (iii) version-tagged inputs/outputs. Repeated runs under
identical inputs must produce bit-identical monthly series — enforced as a
regression test (Section I).

# F. Assumptions and parameters

Each assumption is classified: **[S]** structural modelling choice, **[U]**
user-provided input, **[X]** external parameter, **[I]** illustrative assumption.

## F.1. Interest-rate and compounding

- **[S]** Monthly rate = nominal annual rate divided by 12 (D.1), for consumer
  credit products conventionally quoted this way [@chatterjee2007].
- **[S]** Interest accrues on the opening balance (D.2); payments at period end
  do not reduce same-period interest.
- **[S]** Fees add after interest, before payment.

## F.2. Payment and minimum structure

- **[U]** Minimum rule per debt: `fixed`, `percent`, or `schedule`; never mixed
  silently within one debt.
- **[S]** Contractual minimums are honored when feasible; infeasibility is
  reported as a shortfall, never resolved by quietly lowering the minimum.
- **[S]** Payments are capped at the payoff amount.

## F.3. Income and expenses

- **[U]** Net monthly income $Y_t$, essential and discretionary expenses
  $E_t$, both **excluding debt service** — the interface and this document both
  warn against double-counting debt payments as expenses.
- **[I]** A baseline profile (e.g. $Y=4200$, $E=3300$, so $F=900$) is illustrative
  only; it carries no empirical claim about typical households. Financial-
  literacy heterogeneity means such defaults should be shown as editable
  placeholders, not recommendations [@lusardi2014].

## F.4. Liquidity treatment

- **[U]** Initial reserve $L_0$ and target reserve $L^\ast$.
- **[S]** The reserve earns **no** investment return in v1.0 (a simplification:
  the whole buffer is treated as non-interest-bearing cash). Its opportunity
  cost is therefore the interest the household *could* have saved by repaying
  instead — which is exactly the trade-off under study, so treating return as zero
  keeps the comparison conservative and transparent. A reserve yield parameter
  is a candidate future extension.
- **[S]** Deficit coverage draws on the **opening** reserve (D.7–D.8).

## F.5. Scope of products

- **[S]** Only fixed-rate, non-revolving-style amortising balances with explicit
  minimum rules. Promotional-rate periods, variable rates, and credit-limit
  dynamics are out of scope, which is why the interest convention can be a single
  choice for all debts in a run [@chatterjee2007].

## F.6. Currency and inflation

- **[X]** Single nominal currency; **[S]** no stochastic inflation and no FX.
  Monetary values are nominal throughout; a real-terms view is not modelled in v1.0.

# G. Outputs and interpretation

The engine returns structured (JSON) outputs in three layers.

## G.1. Debt indicators

| Output | Unit | Interpretation |
|---|---|---|
| Initial / final total debt | currency | level of $B_{i}$ summed over $t=0$ and $t=T$ |
| Total interest paid | currency | $\sum_t \sum_i I_{i,t}$ — cumulative borrowing cost |
| Total payments made | currency | $\sum_t \sum_i p_{i,t}$ (principal + interest + fees) |
| Average interest cost | % | interest ÷ average outstanding principal (annualised) |
| Debt-free date | month | first $t$ with all live debts $B_{i,t}=0$, else `null` |
| Remaining balance by debt | currency | final $B_{i,T}$ |
| Individual payoff dates | month | per-debt $t$ where $B_{i,t}=0$ |
| Balloon due at maturity | currency/month | per-debt residual $B_{i,n_i}$ due at term $n_i$, `null` when no term or cleared |

A `null` debt-free date is meaningful: repayment was not achieved within $T$, and
the model reports balances instead of extrapolating.

## G.2. Cash-flow indicators

Monthly income, expenses, free cash flow $F_t$, required minimums $M_t$,
repayment capacity $C_t$, and total shortfall periods $\#\{t: C_t<0\}$. A high
shortfall count flags a strategy that is arithmetically unsustainable for the
household as configured.

## G.3. Liquidity indicators

Initial / final / average / minimum reserve, target $L^\ast$, time-to-target
(first $t$ with $L_t \ge L^\ast$), periods below target, and periods with depleted
reserve ($L_t = 0$ with a deficit). These are the resilience half of the model;
they should be read **jointly** with debt indicators, never as a separate story.
The minimum reserve and the count of depleted periods are the quantities that
connect the micro model to the fragility literature [@kaplan2014; @mian2017].

## G.4. Comparative indicators

For each strategy vs. baseline: $\Delta$ total interest, $\Delta$ duration
(months to debt-free), $\Delta$ final balance, $\Delta$ minimum reserve,
$\Delta$ average reserve, and reserve preserved (extra liquidity held at the cost
of extra interest). These differences are the model's central deliverable: they
make the price of liquidity explicit.

## G.5. Monthly series (primary analytical artifact)

Per period: $Y_t, E_t, F_t, M_t, Q_t, A_t, W_t, \sum_i I_{i,t}, \{B_{i,t}\},
L_t, S_t, U_t$ (unfunded deficit). This series is the source of truth for charts
and for verifying the accounting identities below.

## G.6. When results should **not** be interpreted as advice

Comparative differences are conditional on: equal payment timing, no fees for
early repayment, fixed rates, and a single household profile. They are allocation
consequences, not recommendations. Where products carry promotional rates,
caps, or penalty structures, the v1.0 comparison does not apply. This caveat is
the model's version of the disclosure lesson from the credit-card literature: the
*framing* of repayment figures changes behavior, so figures must be labelled by
their assumptions [@bursztyn2019; @salisbury2019].

# H. Limitations

## H.1. Financial-product scope

No variable rates, no promotional 0%-intro mechanics, no revolving-limit
dynamics, no loans against assets, no negative amortisation, no amortisation
of origination costs beyond the flat $f_i$. Complex products may behave
qualitatively differently from the fixed-rate balances modelled here
[@chatterjee2007].

## H.2. Interest and cost simplifications

The nominal-÷-12 convention and end-of-period payment are simplifications that
shift interest totals by a small but non-zero amount relative to actual lender
waterfall schedules. The zero-return reserve assumption overstates the cost of
liquidity when reserves would in practice earn interest (conservative in the
"protect liquidity" direction).

## H.3. Deterministic scenarios

Stress events are user-specified paths, not draws from a distribution. The model
therefore reports a *consequence* of a named shock, never a probability of
distress. Statements like "this strategy fails under a 3-month income stoppage"
mean *this path*, not *this likelihood*. Stochastic extensions are deferred to
v2.0 and must be built on the validated deterministic core.

## H.4. Behavioral and macro exclusions

Preferences, self-control, present bias, and the labor-supply response to debt
are **not** modeled, though they drive observed repayment patterns
[@shefrin1981; @bursztyn2019; @gathergood2019]. Nor are the macro feedbacks
(documented in @mian2017 and @dynan2012) from many households deleveraging at
once — Breather is a partial-equilibrium, single-household tool.

## H.5. Geographic and regulatory limits

Rate conventions, minimum-payment rules, fee structures, and consumer protections
vary by jurisdiction. The model encodes user-supplied parameters, not local law;
it is not compliant advice for any specific market and should not be presented
as regulatory guidance. Changing the currency label changes the denomination on
screen, not the economics [@gross2002].

## H.6. Situations where the model is inappropriate

Households needing a full balance-sheet/retirement view; cases dominated by
variable-rate or interest-only products; situations where credit access (not
cash flow) is the binding constraint; and any use as a credit-score or approval
predictor. For high-cost short-term credit with rollover dynamics, the trap
mechanics documented in @skibatobacman2019 lie outside this model's structure.

# I. Validation and verification

## I.1. Accounting identities (must hold every period)

**Per debt:**
$$ B_{i,t} = \max\!\big(0,\; B_{i,t-1} + I_{i,t} + f_i - p_{i,t}\big), \tag{I.1} $$
reported before the floor as an auditable open/close so (I.1) can be checked
even when the floor binds.

**Per period, liquidity:**
$$ L_t = L_{t-1} + A_t - W_t,\quad L_t \ge 0. \tag{I.2} $$

**Single allocation:**
$$ A_t + Q_t = \max(C_t, 0),\quad Q_t = \sum_i q_{i,t}. \tag{I.3} $$

**Conservation of cash:** total outflow (payments + deposits) never exceeds
free cash flow available that period.

## I.2. Reference calculations

The implementation is tested against hand-computed cases:

- **Single debt, fixed payment** — closed-form amortisation reproduced to
  machine precision.
- **Two debts, different rates, avalanche vs snowball** — avalanche yields
  interest $\le$ snowball, equality only when rates are equal.
- **Full payoff within a period** — excess payment redistributed, $B=0$, no
  negative balance.
- **Minimum equals outstanding balance** — clears in one period.
- **Zero-interest debt** — $I_{i,t}=0$, balance falls by principal only.
- **Zero capacity ($F_t \le M_t$)** — no extra payment; reserve behavior
  matches D.5.
- **Reserve already at target** — liquidity-first switches to secondary rule
  immediately.

## I.3. Boundary and edge conditions

Zero income; zero expenses; $F_t = 0$ exactly; reserve exactly at $L^\ast$;
stress start/duration beyond the horizon (clamped and flagged); empty debt list
(report reserve evolution only); a debt with $r_i=0$ and $f_i>0$ (fees still
apply). Percent-minimum with a zero balance must not revive a repaid debt.

## I.4. Scenario consistency

All strategies in a comparison are run from an **identical** initial state and
identical household inputs; the only difference is the allocation rule. A test
asserts that differences in total interest and duration are non-negative/non-
positive with the correct sign and arise purely from $q_{i,t}$ routing.

## I.5. Numerical accuracy and determinism

Double precision with an explicit tolerance ($\sim10^{-6}$ relative) for identity
checks. Reproducibility test: two runs of identical inputs produce bit-identical
monthly series. No random component exists in v1.0, so this is a determinism
check rather than a seed check.

## I.6. Independent cross-check

Reference amortisation tables are re-derived out-of-band (e.g. Python/NumPy) from
the same inputs and compared to engine output, following the Data Inquiry
practice of validating engine claims with an independent calculation before
publication.

# J. References {-}

::: {#refs}
:::
