// Verified 2026-10-22 against ygrene.com, ygrene.com/faq/ and svcfin.com/faqs.
// Service Finance rates/promotions are SonShine's existing program examples;
// the provider's public FAQ does not confirm their current availability.
export const FINANCING_TERMS = {
  ygrene: {
    annualInterestRate: 0.0849,
    rateLabel: '8.49%',
    maxFirstPaymentDelayMonths: 17,
    eligibility: [
      'At least 10% home equity and sufficient income to meet Ygrene’s ability-to-repay requirements.',
      'Property taxes paid current for at least the past three years, with mortgage payments current.',
      'Bankruptcy history is reviewed over five years, with exceptions for discharged cases and a two-year timeframe for dismissed cases.',
      'All owners on the property title must apply. Property and program restrictions also apply; Ygrene confirms final eligibility.',
    ],
    disclosure:
      'Interest accrues after funding, including before payments begin. The rate shown is Ygrene’s calculator illustration. Confirm your actual rate, APR, fees and total cost in the financing documents.',
  },
  serviceFinance: {
    annualInterestRate: 0.079,
    rateLabel: '7.9%',
    promotionMonths: 12,
    eligibility: [
      'Basic identity details and a separate credit application, subject to lender approval.',
      'An estimated project total to establish the amount you want to finance.',
      'Income and employment information for the lender’s review.',
    ],
    disclosure:
      'Ask which programs are currently available and confirm the APR and full terms. No-interest and deferred-interest offers differ: a deferred-interest offer may charge accrued interest if its payoff conditions are not met.',
  },
} as const;

export function monthlyPayment(principal: number, annualRate: number, months: number): number {
  const amount = Math.max(1000, Math.round(Number.isFinite(principal) ? principal : 0));
  const rate = annualRate / 12;
  if (rate === 0) return amount / months;
  return (amount * rate) / (1 - Math.pow(1 + rate, -months));
}
