# Using the Cascada Calculator

A short guide to the interactive Cascada model — what each field asks for, how
to read the results, and what the numbers do and do not mean.

Cascada projects a household saving plan in two stages: contributions first
build an **emergency fund**, and once that is complete the surplus **cascades**
into a portfolio of an index fund and short-term bonds. It is built to explore
assumptions, not to forecast, and it shows results as a range because markets
move.

The calculator is bilingual (Spanish and English) and runs entirely in your
browser: nothing you type is sent anywhere.

Open it: https://datainquiry.dev/calcs/cascada.html

---

## Before you start

Have three rough figures in mind. They do not need to be exact — the point of
the tool is to see how sensitive the plan is to them:

- **How much you can set aside regularly**, and whether that is a weekly or
  monthly amount.
- **How long you are planning for**, in years.
- **How much cash you want sitting in an emergency fund** before you take any
  market risk — usually expressed as a number of months of essential spending.

If you would rather see a complete worked plan first, leave every field at its
default and read the results; the defaults are a coherent, reasonable starting
plan you can then bend toward your own situation.

---

## Part 1 — Your plan data

These describe your situation.

**Saving capacity** — the amount you contribute each period. This is money
coming from income, not from returns: it is the part of the final number you
supplied yourself rather than the market.

**Frequency** — weekly or monthly. The annual total is what matters to the
model, so the same yearly amount gives (nearly) the same result either way.

**Currency** — a symbol for display only (euro, dollar, anything). It never
changes the arithmetic, just the label on the figures.

**Initial capital (optional)** — what is already saved when the plan starts.
Leave at zero if you are starting fresh.

**Emergency fund target (in today's money)** — the liquid reserve the plan
builds *before* it invests anything. It is stated in today's purchasing power
and **indexed to inflation** automatically, so the target grows over time to
keep the same real value. The emergency fund is treated as insurance, not as an
investment: once filled, the plan does not draw it back down.

**Projection horizon (years)** — how far ahead to run the plan, from 1 to 40.
The horizon is one of the most powerful fields here: because returns compound,
the difference between, say, 10 and 25 years is not linear, and the bands of
possible outcomes widen the further out you look.

---

## Part 2 — Model parameters (your assumed rates)

These are the long-run assumptions the engine runs on. Every value is an
**adjustable assumption, not a forecast** — they are yours to argue with. The
page labels them as approximate annual rates.

**% Emergency fund** — what the cash reserve earns (default 3.0).

**% Index fund** — the long-run average return you assume for the growth sleeve
(default 7.5). Read the note below this box carefully: 7.5% is an *arithmetic
average*, not the return you will experience. With the model's volatility, a
+7.5% assumed mean turns into roughly a **+6.6% typical (median) year** and a
**~+4.5% long-run compounded rate**, and the index sleeve can lose money in
about one year in three. The gap between the number you type and the number you
live is not a bug — it is the single most important thing the model illustrates.

**% Short-term bonds** — the defensive sleeve (default 4.0).

**% Inflation** — used to grow the emergency-fund target and to convert nominal
figures into "today's money" (default 2.5).

**Contribution allocation after the fund is complete** — a single slider for how
each post-fund contribution is split between the index fund and short-term bonds
(default 80, meaning 80% index / 20% bonds). More index means more expected
growth and a wider, more uncomfortable band of outcomes; more bonds means the
opposite.

---

## Part 3 — Costs and plan rules

**Annual portfolio cost (TER, spreads)** — the fee your products take from the
balance each year (default 0.2). The hint is worth heeding: roughly **0.05–0.20%**
for index ETFs and **0.5–1.5%** for managed funds. This cost never appears on a
statement — it is quietly deducted from value — yet over a long horizon it is
decisive: a constant 0.75% cost removes about **16% of the 40-year outcome**.
Try setting this field to 0 and then to 1.5 to feel how much of your plan's
future is being decided by fees rather than markets.

**Rebalancing** — either return to your chosen index/bond split every year, or
let the portfolio drift. Without rebalancing, the sleeve that rose fastest
gradually dominates the mix, so the risk silently changes over time.

**Contribution pause** — a realistic stress test: 6, 12, or 24 months where
contributions stop (for example, a spell of unemployment). It shows how a
buffer-and-then-invest plan absorbs a break in savings.

Press **Calculate** to run the plan, or **Reset to defaults** to return to the
reference plan.

---

## Reading the results

### The summary numbers

- **Capital contributed** — what you put in over the horizon (the default plan
  contributes about €26,000 over ten years). Not a gain.
- **Base scenario (deterministic)** — the single smooth path you would get if
  your assumed rates arrived exactly on schedule every year. It is an
  *arithmetic average*, not a likely outcome: in reality no year matches it.
- **Typical outcome (median)** — the result that half of all simulated paths
  fall below. This is the figure closest to "what usually happens," and it is
  *lower* than the base scenario because bad years compound.
- **Typical max drop of gains** — how far the plan's accumulated *gains*
  (not the whole balance) can fall in a bad stretch. It is the number that tells
  you what you are signing up for emotionally.
- **Gain from returns** and **in today's money** — the gain in percent, and the
  final figure expressed in current purchasing power after inflation.
- **When the emergency fund completes** — the year the first phase ends and
  investing begins (year 2 in the default plan).

### The growth chart

One line and two shaded bands:

- The **line** is the deterministic base scenario.
- The **inner band** is the range two out of three outcomes land in.
- The **outer band** is the range nineteen out of twenty land in.

The band that widens over time is not an error; it is uncertainty accumulating.
Good and bad years alternate, and the spread grows the further ahead you look.

### The outcomes table

The "Outcomes at the end of the horizon" table lists five paths from the
simulation — very unfavorable, unfavorable, typical (median), favorable, and
very favorable — with the value and the gain for each. It is the same
information as the bands, in numbers you can read exactly.

### Year-by-year detail

A full table of contributed capital, emergency fund, index sleeve, bonds, total,
and the real (inflation-adjusted) value, one row per year. This is where you can
watch the two phases happen: the fund filling, then the portfolio growing.

---

## A worked example (the default plan)

Saving €50 a week for ten years, with the default assumptions, produces these
results — each one recomputed from the model by an automated check:

- You contribute **€26,000**.
- The **base scenario** ends at **€33,960**.
- The **median simulated outcome is €32,232**, with nineteen out of twenty paths
  between roughly **€22,000 and €46,000**.
- About **31% of outcomes fail to beat what you contributed once inflation is
  counted** — the honest comparison. The same test in plain nominal money would
  report only 13%, which is why the model shows both.
- The emergency fund is complete around **year 2**, after which contributions
  flow into the index/bond portfolio.

That spread — a 33,960 base line against a 22k–46k realistic range — is the
whole point. The plan is probably fine, but the smooth line is the *optimistic
reading*, and the honest number is the band.

---

## Things worth trying

Once your own plan is set, explore the levers one at a time:

- **Horizon** — move from 10 to 25 years and watch how much the median rises
  with no other change. Compounding is the effect you are looking at.
- **Cost** — set the annual cost from 0.2 to 1.5 and compare the base scenario.
  The drop is the price of a pricier product, invisible on any statement.
- **Allocation** — slide from mostly-bonds to mostly-index and see the median
  barely move while the band widens sharply. That is risk and reward, shown
  honestly.
- **A pause** — set a 12-month contribution pause and watch how the emergency
  fund, not the portfolio, is what absorbs it.
- **Inflation** — raise it and compare the nominal and real end figures: the
  gap between the "gain" and the "today's money" number is what inflation took.

---

## What the model cannot answer

The page has a "What this model cannot answer" section; its main points:

- It does **not** solve in reverse — there is no "how much must I save to reach
  X?" feature. It is a forward projection only.
- It assumes **regular contributions and constant rates**, with no withdrawals,
  no decumulation (spending-down in retirement), and **no taxes** or exchange
  rates for non-US households.
- For horizons **under about three years**, or when the real goal is only the
  emergency fund itself, use the output as a comparison rather than a forecast —
  at short ranges the fund logic dominates and the market layer says little.
- The bands come from a fixed, disclosed risk layer with a fixed random seed, so
  they are **reproducible**; the band edges themselves carry about 2–4% sampling
  uncertainty.

And the framing to keep in mind: returns are assumptions, not promises, and
nominal figures are pre-tax. The largest risk the model can point at is not the
market — it is **selling in panic and turning a temporary decline into a
permanent loss.**

*Educational material, not personalised financial advice.*
