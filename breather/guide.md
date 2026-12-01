# Using the Breather Calculator

A short guide to the interactive Breather model — what each field asks for, how
to read the results, and what the numbers do and do not mean.

Breather projects a household's debts and cash reserve, **month by month**, under
five repayment rules that all start from the *same* position. It does not
recommend a strategy or predict your future: it quantifies what each rule costs —
in interest, in time, and in financial resilience.

The calculator is bilingual (Spanish and English) and runs entirely in your
browser: nothing you type is sent anywhere.

Open it: https://datainquiry.dev/calcs/breather.html

---

## The idea in one paragraph

Every month, income covers spending, the **minimum payments** on each debt are
made, and whatever is left over — the *spare capacity* — is split between two
competing uses: **paying debt down faster** and **building a cash reserve**. The
repayment strategy you choose is simply the rule for that split. Because all five
strategies start from an identical position, the only thing that differs in the
results is the rule itself. That is what makes the comparison meaningful.

---

## Part 1 — Your debt portfolio

Add each debt you carry. The page opens with a realistic three-debt example — a
credit card, a car loan, and a medical balance — which you can edit or clear.
For every debt you set:

**Name** — a label (CC, Car, …).

**Balance** — what you owe now.

**Rate %/yr** — the nominal annual interest rate. Interest compounds monthly at
one-twelfth of this figure.

**Minimum-payment rule** — how the required payment is computed. Pick the one
that matches the product:

- **Fixed min** — a flat dollar minimum each month (typical of credit cards).
  The *Payment* field holds that amount.
- **% of balance** — a percentage of the outstanding balance, with an optional
  floor. Models revolving debt.
- **Fully amortizing (level)** — a fixed payment that retires the debt exactly at
  its term. Use this for a car loan or an installment loan with a set payoff.
- **Schedule** — a bespoke minimum for each period, if you have one.

**Term / maturity (months)** — the contractual end date. Its meaning depends on
the rule:

- For a **fully amortizing** debt it is required — the loan pays off then.
- For **fixed / percent** minimums it is the maturity at which anything still
  owed becomes a **balloon payment**. Leave it blank for open-ended revolving
  debt. Breather reports a balloon honestly as "due at maturity" — it does **not**
  pretend the debt is refinanced away.

You can add or remove debts freely.

---

## Part 2 — Household finances

**Net monthly income.**

**Monthly expenses (excluding debt payments).** This one matters: leave the debt
payments out, because the model adds minimums separately. Including them here
would count the same money twice.

**Initial liquid reserve** — cash you already hold at the start.

**Reserve target** — the buffer level you want to reach. It is what the
*liquidity-first* strategy tops the reserve up to before it starts extra
repayment, and it is the reserve the other strategies are measured against.

**Projection horizon (months)** — how long to simulate (1 to 1200 months, i.e. up
to a century). If debts are not cleared within the horizon, the model says so
plainly and shows the remaining balance rather than extrapolating.

---

## Part 3 — Repayment strategy

Choose the rule to feature. The page also runs *all five* for the comparison
table, so this choice selects which one the main charts show.

- **Minimum payments only** — pay only the minimums; every spare dollar goes to
  the reserve. The reference scenario. On low minimums, some debts may never
  clear within the horizon.
- **Avalanche — highest rate first** — after the minimums, spare cash attacks the
  highest-rate debt, then the next. This **minimises total interest** under the
  model's assumptions (fixed rates, no fees, common timing).
- **Snowball — smallest balance first** — spare cash clears the smallest balance
  first, then rolls forward. Interest is usually a little higher than avalanche;
  the early win is the argument for it.
- **Custom — fixed share to repayment** — a set fraction of spare cash goes to
  extra repayment (with your per-debt weights), the rest to liquidity. When you
  pick this, a **share** field appears (0 to 1).
- **Liquidity-first — fill reserve, then repay** — top the reserve up to the
  target *before* any extra repayment; after that, follow the avalanche rule.
  This is the one that **prices the buffer**: it shows the extra interest and
  time you pay in exchange for resilience.

Press **Run model**.

---

## Reading the results

### Headline indicators

A row of key figures for the selected strategy:

- **Total interest paid** — the money the debt structure cost you over the run.
- **Debt-free** — the month the last balance cleared, or "not within horizon."
- **Remaining debt** — what is still owed at the horizon's end (zero if you
  cleared everything).
- **Minimum reserve** — the lowest the cash buffer ever fell — how thin things
  got at the worst moment.
- **Average reserve** — the typical buffer held.
- **Months to reserve target** — how long until the buffer reached its target.
- **Shortfall months** — months where income could not even cover the minimums.
- **Total paid** — everything sent to debts plus fees over the run.

### The charts

One shows **total debt versus reserve over time** — you can watch liabilities
fall and the buffer rise (or not), depending on the strategy. The other shows the
**monthly cash-flow allocation**, where spare cash goes period by period.

### Strategy comparison

The most useful table. It runs all five rules from your exact starting position
and lines them up on interest paid, months to clear, minimum reserve held,
shortfalls, and final debt. This is where the trade-offs become concrete rather
than theoretical.

### Debt summary

A per-debt view: opening balance, interest accrued, when (or whether) each debt
paid off, and its closing balance — so you can see where money actually went.

---

## A worked example (the default scenario)

The three default debts total **$16,800**; income $4,200 and non-debt expenses
$3,300 give **$900 a month of free cash flow**; horizon 60 months. Each figure
below is recomputed from the model by its own test harness:

| Strategy | Total interest | Debt-free at | Notes |
|---|---|---|---|
| Minimum only | **$5,451** | not in 60 mo | ~$912 still owed — minimums barely beat the interest |
| **Avalanche** | **$1,568** | month 21 | cheapest path; clears every debt in under two years |
| Snowball | $1,663 | month 21 | ~$95 more interest than avalanche, same end month |
| Liquidity-first | $1,705 | month 22 | ~$137 more than avalanche and one extra month — that is the *price of the buffer* |

Read it as a story. Paying only minimums costs more than **triple** the interest
and does not clear the debt within five years. Between the serious strategies the
spread is modest: avalanche is cheapest, snowball costs a little more, and
choosing to fill the cash reserve first costs about $137 in extra interest and
one extra month. Whether $137 is worth a protected buffer is exactly the question
Breather puts in front of you — it is a value judgement, not a computation.

---

## Things worth trying

Once your own numbers are in:

- **Compare avalanche and snowball** on your actual debts. The interest gap is
  usually small — see whether the "early win" framing is worth it to you.
- **Set a high reserve target and pick liquidity-first.** Watch how much extra
  interest and time it buys you a stronger minimum reserve. This is the price of
  safety, in dollars.
- **Change one minimum-payment rule** from a fixed dollar amount to a percentage
  of balance, and watch how long a low-minimum credit card takes to clear. It is
  a vivid demonstration of why revolving minimums are a trap.
- **Shorten the horizon** until some debts stop clearing. The "not within
  horizon" warning shows the debt that would outlive your plan — often the
  low-minimum card.
- **Add a long, low-rate amortizing loan** next to a high-rate card. The
  comparison table makes "pay the card first, not the mortgage" obvious.

---

## What the model cannot answer

The page has a "What this model cannot answer" section; its main limits:

- **Fixed rates only** — no promotional APRs, no variable rates, no rate changes
  mid-plan.
- **No credit-score, eligibility, or approval view** — it models money, not
  lending decisions.
- **No refinancing or product recommendations** — a balloon due at maturity is
  reported, not refinanced.
- **Income and expenses are constant** across the horizon in this calculator.
  (The underlying engine supports deterministic stress events — an income
  interruption or a one-off expense — but the v1.0 page does not expose those
  controls.)
- **No taxes**, and no credit-limit dynamics on revolving debt.
- It does **not** declare a single best strategy. Under its simplifying
  assumptions avalanche minimises interest — but the model states that only
  conditionally and will not generalise it to real products with fees,
  promotional rates, or varying terms.

One design choice worth understanding: deficits (months where obligations exceed
income) are covered **only from the opening reserve**. If the reserve runs out,
the model reports an **unfunded deficit** rather than quietly assuming you
borrowed more. That refusal to paper over a shortfall is deliberate — it shows
where a plan actually breaks.

*Analytical and educational material, not personalised financial, legal, or
credit advice.*
