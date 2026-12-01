export type InterestConvention = "nominal" | "effective";
export type MinRule = "fixed" | "percent" | "schedule" | "level";
export type Strategy = "minimum" | "avalanche" | "snowball" | "custom" | "liquidity-first";
export type SecondaryStrategy = Exclude<Strategy, "minimum" | "liquidity-first">;

export interface DebtInput {
  id: string;
  label?: string;
  balance: number;            // initial principal B_{i,0}, > 0
  annualRate: number;         // r_i, decimal (0.24 = 24%)
  minRule: MinRule;
  minAmount?: number;         // fixed
  minPercent?: number;        // percent rule
  minFloor?: number;          // optional absolute floor for percent rule
  minSchedule?: number[];     // schedule rule (monthly, 1-based t -> index t-1)
  termMonths?: number;        // level rule: contractual term n (maturity at t0+n)
  fee?: number;               // periodic fee f_i (monthly), default 0
}

export interface StressEvent {
  id: string;
  label?: string;
  startPeriod: number;        // 1-based
  incomeFactor?: number;      // phi, multiplies Y_t during the window (0..1)
  duration?: number;          // months for incomeFactor window (default 1)
  recurringExpense?: number;  // permanent +dE from startPeriod
  oneTimeExpense?: number;    // added to E at startPeriod
  oneTimeExpensePeriod?: number; // override period for the one-time expense
}

export interface RepaymentConfig {
  strategy: Strategy;
  customShare?: number;        // kappa in [0,1] (custom): fraction to repayment
  customWeights?: Record<string, number>; // alpha_i (custom)
  liquidityTarget?: number;    // L^* for liquidity-first / reserve policy
  secondary?: SecondaryStrategy; // rule after target met (liquidity-first)
}

export interface ModelInput {
  meta?: { currency?: string; label?: string; scenarioName?: string };
  horizon: number;             // T months
  interestConvention?: InterestConvention;
  income: number;              // Y_t (net monthly), default profile
  expenses: number;            // E_t (excluding debt service)
  initialLiquidity: number;    // L_0
  targetLiquidity?: number;    // L^* (default 0 = no reserve goal)
  debts: DebtInput[];
  repayment: RepaymentConfig;
  stress?: StressEvent[];
}

export interface DebtPeriodState {
  id: string;
  opening: number;
  interest: number;
  fee: number;
  payment: number;             // total p_{i,t} (min + extra)
  minimum: number;             // m_{i,t}
  additional: number;          // q_{i,t}
  closing: number;
  paidOffAt?: number;          // period index where balance hit 0
}

export interface PeriodState {
  t: number;
  income: number;
  expenses: number;
  freeCashFlow: number;        // F_t
  minimumRequired: number;     // M_t
  capacity: number;            // C_t = F_t - M_t
  shortfall: number;           // max(-C_t, 0)
  unfundedDeficit: number;     // deficit not covered by reserve
  toLiquidity: number;         // A_t
  toExtraRepayment: number;    // Q_t
  withdrawal: number;          // W_t
  liquidityOpening: number;    // L_{t-1}
  liquidityClosing: number;    // L_t
  interestAccrued: number;
  debts: DebtPeriodState[];
}

export interface MaturityInfo {
  period: number;              // t where maturity date was reached (termMonths elapsed)
  balanceDue: number;          // unpaid balance at maturity (0 if cleared)
}

export interface ModelOutput {
  meta: {
    model: "breather";
    version: string;
    currency: string;
    horizon: number;
    strategy: Strategy;
    interestConvention: InterestConvention;
    deterministic: true;
  };
  warnings: string[];
  indicators: {
    debtInitial: number;
    debtFinal: number;
    totalInterest: number;
    totalPayments: number;
    totalPrincipalRepaid: number;
    avgInterestCostAnnual: number;
    debtFreePeriod: number | null;
    perDebtPayoff: Record<string, number | null>;
    /* level-rule debts that reached contractual maturity still owing: the
       model reports the residual as due; refinancing/new borrowing is not assumed */
    perDebtMaturity: Record<string, MaturityInfo | null>;
    periodsWithShortfall: number;
    periodsReserveDepleted: number;
    liquidityInitial: number;
    liquidityFinal: number;
    liquidityAverage: number;
    liquidityMinimum: number;
    targetLiquidity: number;
    periodsToTarget: number | null;
    periodsBelowTarget: number;
  };
  series: PeriodState[];
}
