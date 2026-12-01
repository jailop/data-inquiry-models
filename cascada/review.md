# Cascada
## Model-Specific Observations and Architectural Recommendations

**Model:** Cascada v1.1.0  
**Project:** Data Inquiry  
**Date:** November 30, 2026

## 1. General assessment

Cascada is a household savings and investment model built around a two-stage accumulation process:

1. Contributions first accumulate in an emergency fund until a specified target is reached.
2. Once the target is reached, subsequent contributions are allocated to a growth portfolio consisting of an index fund and short-term bonds.

The model combines deterministic projections with Monte Carlo simulations to explore the possible evolution of household savings and investments.

Its analytical scope is more substantial than that of a conventional savings calculator. It incorporates inflation, investment costs, portfolio allocation, rebalancing, contribution interruptions, correlated returns, and adverse market events.

The most important characteristic is its underlying financial structure: it represents the transition from financial protection to long-term capital accumulation.

This is a useful conceptual foundation for Data Inquiry because it models a household financial process rather than simply calculating compound interest.

## 2. Observations about the model itself

### 2.1. The conceptual framework is strong

The two-stage structure is the model's defining characteristic.

The emergency fund is treated as a financial objective that takes priority over investment accumulation. Once that objective is achieved, the model redirects the remaining contributions toward a portfolio.

This makes the model useful for exploring questions such as:

- How long does it take to establish an emergency fund?
- How does the savings rate affect the transition to investment accumulation?
- How does inflation change the required emergency-fund target?
- What happens when contributions are interrupted?
- How do different portfolio allocations affect long-term outcomes?
- How much uncertainty accumulates over longer investment horizons?

I would preserve this conceptual framework.

### 2.2. The deterministic and stochastic components should be treated as separate analytical outputs

Cascada has two calculation mechanisms.

**Deterministic projection**

The deterministic calculation applies fixed annual return assumptions, converted into periodic returns, throughout the projection horizon.

It provides a reference trajectory under constant assumptions.

**Monte Carlo simulation**

The stochastic component generates multiple possible trajectories using:

- Annual volatility for the three asset sleeves.
- A common factor introducing correlated movements.
- An additional negative jump component for the index fund.
- Fixed random seed.
- Multiple simulated paths.

The simulation produces percentile distributions, a median, probabilities of finishing below contributed capital, and a drawdown statistic.

These are complementary analytical outputs, but they should not be presented as equivalent.

The deterministic trajectory is not the expected outcome of the stochastic model. It is a separate scenario based on fixed returns.

The distinction should be maintained throughout the documentation, calculations, charts, and interface.

### 2.3. The risk model needs a more complete specification

The current implementation uses the following principal parameters:

| Parameter | Value |
|---|---:|
| Index fund Gaussian volatility | 15.9% |
| Emergency fund volatility | 2.3% |
| Bond volatility | 2.3% |
| Annual probability of negative jump | 4% |
| Mean jump magnitude | −31.7% |
| Jump standard deviation | 8% |
| Common factor loading: index | 0.72 |
| Common factor loading: bonds | 0.62 |
| Common factor loading: emergency fund | 0.55 |
| Random seed | 20260424 |

These parameters should be part of the formal model specification, rather than existing only as constants in the implementation and descriptions in the interface.

I would also document the following explicitly:

- The statistical distribution used for ordinary returns.
- The construction of the common factor.
- The implied pairwise correlations.
- The treatment of jump events.
- Whether jump events are independent across years.
- The effect of return floors.
- The resulting distribution of total annual returns.

An important distinction is that 15.9% represents the Gaussian volatility component of the index return generator. The additional jump component also contributes to total return dispersion. It should not be described as the complete volatility of the resulting distribution without qualification.

### 2.4. Inflation is deterministic

Inflation is used to:

- Increase the emergency-fund target.
- Calculate the real value of accumulated capital.
- Express contributions in today's purchasing power.

However, inflation itself is not simulated as a stochastic process.

The model's documentation should distinguish between inflation as an assumed parameter and inflation as a random economic variable.

The common risk factor is described as an inflation/rates shock, but the implementation does not produce a stochastic inflation path.

This is a relevant modeling simplification and should be made explicit.

### 2.5. The model's financial assumptions need clearer interpretation

Some assumptions deserve more detailed treatment in the documentation.

**Emergency-fund volatility**

The model applies 2.3% annual volatility to the emergency-fund return.

The documentation should clarify whether this represents uncertainty in the yield earned on the reserve or actual fluctuations in the nominal value of the reserve.

These are economically different concepts.

**Investment costs**

The model subtracts portfolio costs from index-fund and bond returns, while assuming no commission on the emergency-fund deposit.

This convention should be documented, including the fact that costs are modeled as a constant annual percentage.

**Contribution timing**

Balances grow during each period, and contributions are added afterward.

This implies an end-of-period contribution convention. It is reasonable as a simplifying assumption, but should be documented because alternative contribution timing changes accumulated balances.

**Initial capital**

Initial capital is first allocated to the emergency fund up to its target. Any excess is allocated to the growth portfolio according to the selected index/bond proportion.

This is an important feature that should appear in the formal specification.

## 3. Observations about the current implementation

The current implementation combines the model engine, interface, visualizations, translations, and browser persistence in a single HTML file.

This is convenient for a small independent application, but it is not the architecture I would adopt for the future Data Inquiry model portfolio.

I would extract the following components.

### 3.1. Cascada model specification

A standalone methodological document describing:

- The two-stage accumulation framework.
- The variables and parameters.
- The mathematical equations.
- The deterministic calculation.
- The Monte Carlo methodology.
- The return-generation process.
- Inflation treatment.
- Portfolio allocation and rebalancing.
- Contribution interruptions.
- Output definitions.
- Assumptions and limitations.

This document should be independent of the interface and source code.

### 3.2. Cascada computational engine

The existing implementation already has a useful conceptual separation between:

- `simulate(p)`
- `monteCarlo(p)`

I would preserve this distinction and extract both into an independent computational module.

The engine should expose a clear interface:

**Inputs**
- Contribution amount and frequency.
- Initial capital.
- Emergency-fund target.
- Projection horizon.
- Return assumptions.
- Inflation.
- Portfolio allocation.
- Investment costs.
- Rebalancing rule.
- Contribution interruption.

**Outputs**
- Deterministic yearly trajectory.
- Monte Carlo percentile trajectories.
- Final outcome distribution.
- Probability of finishing below nominal contributions.
- Probability of finishing below inflation-adjusted contributions.
- Drawdown statistics.
- Emergency-fund completion information.
- Simulation metadata.

The engine should not know anything about HTML, charts, language selection, or browser storage.

### 3.3. Cascada user interface

The current interface already contains several useful elements:

- Parameter configuration.
- A diagram of the two-stage process.
- Summary indicators.
- Capital evolution chart.
- Portfolio composition chart.
- Scenario comparison table.
- Year-by-year detail.
- Methodology accordion.
- Limitations accordion.
- Glossary.
- Spanish and English versions.

I would retain this general structure.

However, I would reconsider the amount of information presented simultaneously. The current interface exposes many parameters and indicators, which is valuable for transparency but potentially demanding for a nontechnical user.

I would organize the interface into three levels:

1. **Basic configuration:** Savings capacity, initial capital, emergency-fund target, and horizon.
2. **Investment assumptions:** Returns, inflation, allocation, costs, and rebalancing.
3. **Advanced assumptions:** Simulation settings, risk parameters, and contribution interruption.

The full methodology should remain accessible without requiring users to understand every parameter before using the model.

## 4. Specific corrections and improvements

Before using Cascada as the reference implementation for future models, I would address the following issues.

### 4.1. Correct the simulated-mean KPI

The interface labels one KPI as:

- Spanish: "Escenario central (promedio simulado)"
- English: "Central scenario (simulated mean)"

However, the value displayed is `last.total`, which comes from the deterministic simulation.

The Monte Carlo calculation produces percentile values and a median, but does not calculate the simulated mean.

The explanatory text also refers to a simulated mean that is not actually returned by the engine.

This is a substantive labeling inconsistency.

Two possible solutions:

- Rename the KPI to "Deterministic scenario" or "Base scenario".
- Calculate the actual Monte Carlo mean and display it separately.

I prefer the first option for the immediate correction. The deterministic trajectory and Monte Carlo median should remain distinct.

### 4.2. Reconcile the effective-return explanation

The methodology states that entering 7.5% produces an effective generator mean of approximately 5.97%.

The return generator combines the entered return, portfolio cost, and an additive negative jump component.

Using the displayed default parameters, a simple pre-clipping arithmetic expectation is approximately:

\[
7.5\%-0.2\%+(4\%\times-31.7\%)=6.032\%
\]

This is not necessarily the same as the final simulated or geometric mean, but it means the published 5.97% figure needs to be derived and explained explicitly.

I would calculate the theoretical arithmetic expectation, the simulated arithmetic mean, and the geometric growth measure separately.

### 4.3. Clarify the drawdown indicator

The current drawdown calculation is based on gains above cumulative contributions, rather than the conventional drawdown of total portfolio value.

This is an interesting analytical measure, but it is not a standard portfolio drawdown.

It should have its own formal definition and an appropriately descriptive name.

I would consider displaying two separate measures in a future version:

- Conventional portfolio drawdown.
- Drawdown of gains relative to contributed capital.

### 4.4. Improve edge-case handling

The implementation should explicitly test:

- Zero contributions.
- Zero emergency-fund target.
- Initial capital greater than the emergency-fund target.
- Very short projection horizons.
- Contribution interruptions extending beyond the projection horizon.
- Extreme but permitted return assumptions.
- Invalid or empty input values.

In particular, the scenario table divides gains by contributed capital. When total contributions are zero, the percentage calculation can produce invalid values.

The zero emergency-fund target also deserves a specific test to establish whether completion should be recorded at the beginning of the projection rather than at the end of the first year.

### 4.5. Improve the distinction between deterministic and stochastic charts

The portfolio composition chart currently uses the deterministic trajectory.

The evolution chart combines the deterministic trajectory with Monte Carlo percentile bands.

This should be clearly communicated. Otherwise, users may assume that both charts represent the same simulation output.

A future version could offer portfolio composition under the deterministic scenario and selected Monte Carlo percentiles.

### 4.6. Clarify the geographic and financial scope

The model allows users to enter a currency symbol, but it does not model exchange rates.

It uses an index-fund example associated with the US market and does not incorporate taxes, jurisdiction-specific investment costs, or bond credit quality.

These are important boundaries.

I would explicitly state that changing the currency symbol changes the displayed denomination, not the economic assumptions or purchasing-power model.

## 5. Recommended Cascada documentation structure

I would create the following independent documents.

| Document | Purpose |
|---|---|
| `model-overview.md` | Purpose, scope, conceptual framework, and intended questions |
| `mathematical-specification.md` | Variables, equations, constraints, and calculation conventions |
| `risk-model.md` | Monte Carlo methodology, distributions, correlation, and jump process |
| `assumptions.md` | Financial assumptions, parameter values, and their rationale |
| `outputs.md` | Definitions and interpretation of all model outputs |
| `limitations.md` | Scope restrictions and known limitations |
| `validation.md` | Mathematical checks, numerical tests, and simulation diagnostics |
| `references.md` | Academic, institutional, and data references |
| `CHANGELOG.md` | Version history and methodological changes |

These documents would collectively constitute the formal Cascada model documentation.

The interface should contain concise explanations and links to the relevant sections.

## 6. Recommended implementation structure

An illustrative structure for Cascada would be:

```text
cascada/
│
├── README.md
├── CHANGELOG.md
│
├── docs/
│   ├── model-overview.md
│   ├── mathematical-specification.md
│   ├── risk-model.md
│   ├── assumptions.md
│   ├── outputs.md
│   ├── limitations.md
│   ├── validation.md
│   └── references.md
│
├── engine/
│   ├── inputs.js
│   ├── deterministic.js
│   ├── monte-carlo.js
│   ├── outputs.js
│   └── index.js
│
├── contracts/
│   ├── inputs.schema.json
│   └── outputs.schema.json
│
├── interface/
│   ├── index.html
│   ├── app.js
│   ├── charts.js
│   ├── translations.js
│   └── styles.css
│
└── tests/
    ├── deterministic.test.js
    ├── monte-carlo.test.js
    ├── inputs.test.js
    └── edge-cases.test.js
```

The structure is illustrative. The essential requirement is that the model's calculations remain independent of the interface.

## 7. Recommended development priorities

I would not expand Cascada's features immediately.

The priority should be to improve the reliability, documentation, and architecture of the existing model.

**Priority 1 — Analytical consistency**

- Correct the simulated-mean labeling.
- Reconcile the effective-return calculation.
- Define the drawdown measure.
- Clarify inflation and emergency-fund risk assumptions.
- Verify deterministic and Monte Carlo consistency.

**Priority 2 — Formal documentation**

- Write the standalone model overview.
- Document the mathematical specification.
- Document the risk-generation process.
- Define all inputs and outputs.
- Document limitations and validation procedures.

**Priority 3 — Computational separation**

- Extract the deterministic calculation.
- Extract the Monte Carlo engine.
- Define structured inputs and outputs.
- Add automated tests.

**Priority 4 — Interface refinement**

- Organize inputs into progressive levels.
- Improve the distinction between deterministic and stochastic outputs.
- Clarify chart interpretation.
- Link to the full model documentation.

**Priority 5 — Future analytical extensions**

Only after the previous stages should new features be considered.

Potential extensions include:

- Reverse calculation of required contributions.
- Alternative emergency-fund strategies.
- Irregular contributions.
- Withdrawals and decumulation.
- More detailed household income interruptions.
- Alternative risk specifications.

These should be evaluated as changes to the analytical model, not merely as additional interface controls.

## 8. Final assessment

Cascada should become the reference model for the Data Inquiry Models initiative.

It already demonstrates several characteristics worth preserving:

- A meaningful economic problem.
- A clearly defined financial process.
- More than one analytical perspective.
- Explicit assumptions.
- Quantitative uncertainty.
- An interactive presentation.
- A willingness to expose methodological limitations.

Its most important improvement is not another feature or a more sophisticated interface.

It is the formal separation of its analytical specification, computational implementation, and user interface.

Once this is done, Cascada can serve as a reusable model that can be presented through different applications without changing its underlying analytical identity.

**The objective should be to make Cascada independently understandable, independently testable, and independently reusable.**
