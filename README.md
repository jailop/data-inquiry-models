# Data Inquiry Models

A collection of independent computational models for understanding the economic
and financial problems that affect households and small businesses.

Each model turns published research into an interactive analytical instrument:
not a black-box calculator, but a tool that lets readers question assumptions,
compare scenarios, see how results are produced, and understand what the
numbers do not say. Every model ships with a methodology document that is
readable without access to the code, and a reference implementation whose
quoted figures can be recomputed.

The organising principle is that **a model is independent of its interface**.
The methodology, the computational engine, and the user interface are separate,
replaceable components — the same model can serve a web page, a command line,
or a research pipeline without changing its logic.

## Models

| Model | What it explores | Status |
|---|---|---|
| [Cascada](cascada/) | Household saving: emergency funds, asset allocation, accumulation over long horizons | Published — interactive calculator in English and Spanish |
| [Breather](breather/) | Household debt: repayment strategies versus keeping liquidity | Published — interactive calculator in English and Spanish |
| Resilience | Household financial vulnerability under income shocks and unexpected expenses | In development |
| Liquidity | Small-business cash flow, payment delays, working-capital needs | In development |

Try the published tools at
[datainquiry.dev/calcs/cascada.html](https://datainquiry.dev/calcs/cascada.html)
and
[datainquiry.dev/calcs/breather.html](https://datainquiry.dev/calcs/breather.html).

## What each model provides

- **Methodology document** — the problem, the conceptual framework, the
  mathematics, the assumptions, the outputs, and the limitations, written so
  that a technically informed reader could reproduce the calculations. Figures
  are labelled as verified, assumed, or a modelling choice among alternatives.
- **Computational engine** — a dependency-light implementation with an explicit
  input/output contract, deterministic and reproducible behaviour, and automated
  tests and cross-checks against an independent re-implementation.
- **User interface** — an interactive page that visualises the model and exposes
  its assumptions, without duplicating any of its arithmetic.
- **User guide** — a plain-language walkthrough of the tool: what each field
  asks for, how to read every chart and table, and what the results mean.
- **Verification harness** — a runnable set of assertions that recomputes every
  number quoted in the documentation from the engine itself.

## A note on scope

These models are analytical and educational. They are designed to make
trade-offs and uncertainty visible, not to forecast, and they do not constitute
personalised financial, legal, or tax advice. Each model states plainly the
questions it is built to answer and the questions it cannot.
