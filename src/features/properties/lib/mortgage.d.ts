export interface MortgageInput {
  price: number | string;
  downPercent: number | string;
  ratePercent: number | string;
  years: number | string;
}
export interface MortgageEstimate {
  loan: number;
  downPayment: number;
  monthly: number;
  total: number;
  interest: number;
  months: number;
}
export declare const MORTGAGE_DEFAULTS: { downPercent: number; years: number; ratePercent: number };
export declare const MORTGAGE_LIMITS: { maxYears: number; maxRatePercent: number };
export declare function mortgageEstimate(input: MortgageInput): MortgageEstimate | null;
