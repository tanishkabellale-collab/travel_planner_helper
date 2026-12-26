import type { FeatureDefinition } from "@/types";

export const currencyHelperFeature: FeatureDefinition = {
  slug: "currency-helper",
  number: 12,
  name: "Currency & Payment Helper",
  shortLabel: "Currency & Fees",
  description:
    "Calculator and official bank forex markups, DCC warnings, RBI LRS limits, and UPI International status.",
  plannedRoute: "/features/currency-helper",
  status: "active",
  capabilities: [
    "Manual FX & bank fee estimator",
    "Official HDFC & ICICI schedule comparison",
    "RBI LRS limits, TCS & UPI verification notices",
  ],
};

export { PAYMENT_RULES_STALE_DAYS, PAYMENTS_OFFICIAL } from "./data/payments-official-data";
export { formatPaymentCheckedDate, isPaymentRecordStale } from "./lib/payment-freshness";
export * from "./types";
