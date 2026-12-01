# Breather

**A model of household debt: repayment strategies and the price of keeping
liquidity.**

Data Inquiry · model version 1.0 · December 2026

Try it:
[datainquiry.dev/calcs/breather.html](https://datainquiry.dev/calcs/breather.html)
(bilingual, English and Spanish) ·
[User guide](guide.md)

## The question

A household carrying debt makes the same decision every month: how to split a
limited surplus between reducing what is owed and keeping cash in reserve.

The best-known rule — the *avalanche*, attacking the highest interest rate
first — minimises total interest. Its popular rival, the *snowball*, clears the
smallest balance first because an early win is motivating. Both treat liquidity
as whatever happens to be left over, which is exactly backwards from how
households experience money: a thin buffer is what turns a car repair or a
month of reduced income into new, more expensive borrowing.

Breather compares these rules on the same household, and puts a number on the
trade-off they both hide.

## How the model works

A deterministic monthly simulation. Each period, income covers expenses, minimum
payments are made on every debt, and the remaining capacity is divided between
reserve deposits and extra repayment according to the chosen rule.

Five strategies run side by side from an identical starting position, so the only
difference between the results is the allocation rule itself:

- **Minimum only** — pay the minimums, bank the surplus. The reference path.
- **Avalanche** — extra payment to the highest-rate debt. Interest-minimising
  under the model's assumptions, and claimed as such only conditionally: the
  optimality does not carry over to promotional rates, varying terms, or fees.
- **Snowball** — extra payment to the smallest balance.
- **Custom** — a user-set share to debt versus reserve, with user weights across
  debts.
- **Liquidity-first** — build the buffer to target, then attack debt. The
  buffer-stock discipline made explicit.

Alongside the comparison, the model reports the **price of liquidity**: how much
additional interest and how many extra months a reserve target costs, measured
against the buffer it buys. Deterministic **stress events** — an income
interruption, a one-off unexpected expense — can be injected into any run to see
how a shock propagates into balances and reserves, and whether a strategy becomes
unsustainable because minimum payments can no longer be met.

Each debt carries its own contractual term. Balances still outstanding at
maturity are reported as balloon-due rather than quietly refinanced, and
revolving debt can be entered without a fixed term.

## What the outputs mean

The primary result is the monthly series — balances, interest, payments, reserve —
because the trajectory matters more than any single summary figure. Headline
indicators include total interest paid, time to debt-free, months of liquidity
held, the number of shortfall periods, and the gap between strategies.

The model deliberately does not name one optimal strategy. Different rules are
optimal for different objectives, and which objective a household should weight
is not a computational question. Breather makes the consequences of each rule
explicit so the trade-off can be judged rather than assumed.

## What the model does not do

Version 1.0 excludes credit scores, loan eligibility, mortgage affordability,
product or refinancing recommendations, taxes, promotional-rate mechanics,
variable rates, credit-limit dynamics, behavioural models of consumption, and
random income or expenses. These are declared scope boundaries, listed as
limitations in the methodology document.

## Under the hood

The methodology document in this folder is the authoritative reference, written
to be read without access to the code: the economic problem, the conceptual
framework, the mathematics, the allocation rules, the assumptions, the outputs
and their interpretation, and the limitations. Every parameter is classified as
a user input, an external parameter, a structural modelling choice, or an
illustrative figure.

The reference implementation is a strict, dependency-free TypeScript engine with
an explicit JSON input/output contract, invalid input rejected rather than
corrected, and no interface code in it. It is covered by a test suite checking
closed-form amortisation, the accounting identities in every period, strategy
semantics, boundary conditions, and bit-identical determinism across runs. Its
headline multi-year scenario has been re-derived independently in Python with
matching totals. The published page bundles this engine, so no financial logic is
duplicated between model and interface — and a headless test confirms the page
reports exactly what the engine computes.

## Use and limitations

Analytical and educational material. It is not personalised financial, legal, or
credit advice, and its outputs are not predictions of any individual household's
future.
