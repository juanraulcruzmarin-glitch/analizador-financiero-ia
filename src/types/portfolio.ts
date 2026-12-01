export type RiskTolerance = 'low' | 'moderate' | 'high';

export type InvestmentObjective = 'capital_growth' | 'dividends' | 'both';

export interface UserProfileInput {
  age: number;
  monthlyIncomeCop: number;
  monthlyExpensesCop: number;
  availableCapitalCop: number;
  emergencyFundCop: number;
  horizonYears: number;
  riskTolerance: RiskTolerance;
  objective: InvestmentObjective;
}

export interface StockRecommendation {
  ticker: string;
  exchange: string;
  companyName: string;
  sector: string;
  allocationPercent: number;
  amountCop: number;
  investmentStyle: string;
  fundamentalsSummary: string;
  rationale: string;
  mainRisks: string;
}

export interface FinancialHealthAssessment {
  monthlySurplusCop: number;
  savingsRatePercent: number;
  emergencyMonthsCovered: number;
  hasWarning: boolean;
  warningLevel: 'none' | 'caution' | 'critical';
  warningTitle: string;
  warningMessage: string;
  recommendedEmergencyFundCop: number;
  actionSteps: string[];
}

export interface SectorAllocation {
  sector: string;
  percent: number;
  amountCop: number;
}

export type ScenarioKey = 'pessimistic' | 'neutral' | 'optimistic';

export interface InvestmentScenario {
  key: ScenarioKey;
  label: string;
  description: string;
  annualReturnPercent: number;
  projectedValueCop: number;
  estimatedGainLossCop: number;
  horizonYears: number;
  assumptionBasis: string;
  yearlyValues: { year: number; valueCop: number }[];
}

export interface StockBetaDetail {
  ticker: string;
  companyName: string;
  weightPercent: number;
  beta: number | null;
  weightedContribution: number | null;
  monthsAnalyzed: number;
  annualizedVolatilityPercent: number | null;
  statusNote: string;
}

export interface PortfolioBetaAnalysis {
  benchmarkName: string;
  benchmarkTicker: string;
  isReliable: boolean;
  unavailableReason: string | null;
  portfolioBeta: number | null;
  volatilityComparison: 'lower' | 'similar' | 'higher' | 'unavailable';
  volatilityComparisonLabel: string;
  explanation: string;
  stockBetas: StockBetaDetail[];
}

export interface PortfolioProjections {
  initialInvestmentCop: number;
  horizonYears: number;
  dataSourceNote: string;
  disclaimer: string;
  scenarios: InvestmentScenario[];
  betaAnalysis: PortfolioBetaAnalysis;
}

export interface GeneratedPortfolio {
  generatedAt: string;
  profileSnapshot: UserProfileInput;
  financialHealth: FinancialHealthAssessment;
  strategyTitle: string;
  ageStrategyAnalysis: string;
  portfolioSummary: string;
  diversificationNote: string;
  riskCommunication: string;
  stocks: StockRecommendation[];
  sectorBreakdown: SectorAllocation[];
  projections: PortfolioProjections;
}
