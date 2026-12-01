# Cascada

**A model of household saving: emergency funds, asset allocation, and
accumulation over long horizons.**

Data Inquiry · model version 1.1.0 · December 2026

Try it:
[datainquiry.dev/calcs/cascada.html](https://datainquiry.dev/calcs/cascada.html)
(bilingual, English and Spanish) ·
[User guide](guide.md)

## The question

A household with a regular surplus — €50 a week, say — has to decide how much
to keep liquid before taking any market risk, how to split what remains between
growth assets and defensive ones, and how those answers change over five, ten,
or forty years. The research literature is unambiguous that households perform
poorly on exactly these decisions: active investors underperform the market by
several percentage points a year, mostly through costs and timing errors, and
most people misjudge what compounding does over long periods.

Cascada makes that trade-off explicit and explorable.

## How the model works

Contributions arrive in two phases. First they build an **emergency fund**,
targeted at a stated number of months of expenses and indexed to inflation,
which acts as a floor: once it is filled, the plan does not raid it.
After the fund is complete, each contribution **cascades** into a portfolio
split between a volatile index-fund sleeve and a lower-volatility short-bond
sleeve, with optional annual rebalancing.

The model answers two kinds of question:

- A **base scenario** — one deterministic path through a stated set of assumed
  rates, showing what a plan does if the assumptions hold.
- A **Monte-Carlo distribution** — thousands of simulated paths under a stated
  risk layer, showing the range of outcomes, including the bad ones.

Every rate is an adjustable assumption, never a forecast. Outcomes are presented
as distributions with explicit bands, and the risk layer is disclosed rather
than collapsed into a single reassuring number.

## What it shows, at the default assumptions

With €50 a week over ten years — €26,000 contributed — under the documented
default rates:

- the base scenario ends at **€33,960**;
- the simulation's **median** outcome is **€32,232**, with 95 % of paths falling
  between roughly €22,000 and €46,000;
- about **31 %** of simulated outcomes fail to beat the inflation-adjusted value
  of what was contributed. That is the honest failure measure: the same
  comparison made in nominal money, as most calculators do it, would report 13 %;
- a typical simulated year returns about **+6.6 %**, but the compounded
  experience over the decade is closer to **+4.5 %**. The gap is volatility
  drag, and it is one of the points the model exists to make visible;
- a **0.75 % annual fund fee removes about 16 %** of the outcome over forty
  years.

Each of these figures is recomputed from the reference implementation by an
automated assertion harness, and is marked *verified* wherever it appears in the
methodology document.

## What the model does not do

It does not forecast. It ignores taxes, entry and exit behaviour, credit
constraints, and household-specific circumstances: it models returns, not
people. Its purpose is to show how the structure of a plan — the size of the
liquidity floor, the sleeve split, the horizon, the fees, an interruption in
contributions — changes the distribution of outcomes, so that the assumptions
can be argued about directly instead of inherited.

## Under the hood

The methodology document in this folder is the authoritative reference, written
to be read without access to the code: the economic problem, the conceptual
framework, the mathematics, the computational procedure, the assumptions, the
outputs and their interpretation, and the limitations. Assumptions are labelled
as facts, assumptions, or modelling choices among alternatives throughout.

The reference implementation is a pure, dependency-free JavaScript module with a
documented JSON input/output contract and a fixed random seed, so any run can be
reproduced exactly. It is independent of the web page by construction — an
automated gate verifies that it computes correctly with no browser present.
Alongside it are the test suite, boundary and edge-case checks, the harness that
recomputes every published figure from the engine, and an independent
re-implementation in Python that reproduces the seeded median to the euro. The
full verification chain takes about fifteen seconds to run.

## Use and limitations

Educational material. It is not personalised financial advice; projected
figures are nominal and pre-tax; past performance does not guarantee future
results; no figure is assured, and markets may decline. The most significant
risk the model addresses is behavioural: selling in panic, and turning a
temporary decline into a permanent loss.
