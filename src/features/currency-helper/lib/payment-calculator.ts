export type BankCardId = "hdfc-debit-standard" | "icici-debit-standard" | "sbi-travelcard";

export type TcsPurpose =
  | "education_medical"
  | "education_loan_80e"
  | "other_lrs"
  | "tour_package";

export interface CardFeeEstimate {
  id: BankCardId;
  bank: string;
  product: string;
  baseInr: number;
  markupPct: number;
  markupFeeInr: number;
  dccPct: number;
  dccFeeInr: number;
  atmFlatInr: number;
  gstInr: number;
  totalFeeInr: number;
  totalChargeInr: number;
}

export interface TcsEstimate {
  purpose: TcsPurpose;
  amountInr: number;
  thresholdInr: number;
  taxableAt5PctInr: number;
  taxableAt20PctInr: number;
  tcsInr: number;
  effectiveRatePct: number;
  ruleSummary: string;
}

const round2 = (n: number) => Math.round(n * 100) / 100;

export const TCS_THRESHOLD_INR = 1_000_000; // Rs. 10 lakh/FY (ITD TCS PDF, 19 Jan 2026)

/**
 * Pure side-by-side comparison across verified HDFC, ICICI, and SBI fee schedules.
 * SBI ATM fee is per foreign currency (shown separately in notes), not hardcoded INR.
 */
export function compareBankCardFees(params: {
  baseInr: number;
  includeDcc: boolean;
  includeAtm: boolean;
  includeGst: boolean;
  gstPct?: number;
}): CardFeeEstimate[] {
  const base = Number.isFinite(params.baseInr) && params.baseInr >= 0 ? params.baseInr : 0;
  const gstRate = params.includeGst ? Math.max(0, params.gstPct ?? 18) / 100 : 0;

  const cards: Array<{
    id: BankCardId;
    bank: string;
    product: string;
    markupPct: number;
    dccPct: number;
    atmFlatInr: number;
  }> = [
    {
      id: "hdfc-debit-standard",
      bank: "HDFC Bank",
      product: "Standard Debit Card",
      markupPct: 3.5,
      dccPct: 1.0,
      atmFlatInr: 125,
    },
    {
      id: "icici-debit-standard",
      bank: "ICICI Bank",
      product: "Standard Debit Card",
      markupPct: 3.5,
      dccPct: 3.5,
      atmFlatInr: 125,
    },
    {
      id: "sbi-travelcard",
      bank: "SBI",
      product: "Multi-Currency Travel Card (cross-FX)",
      markupPct: 3.0,
      dccPct: 0,
      atmFlatInr: 0,
    },
  ];

  return cards.map((card) => {
    const markupFeeInr = round2(base * (card.markupPct / 100));
    const dccFeeInr = params.includeDcc ? round2(base * (card.dccPct / 100)) : 0;
    const atmFlatInr = params.includeAtm ? card.atmFlatInr : 0;
    const preTaxFee = markupFeeInr + dccFeeInr + atmFlatInr;
    const gstInr = round2(preTaxFee * gstRate);
    const totalFeeInr = round2(preTaxFee + gstInr);
    return {
      id: card.id,
      bank: card.bank,
      product: card.product,
      baseInr: round2(base),
      markupPct: card.markupPct,
      markupFeeInr,
      dccPct: params.includeDcc ? card.dccPct : 0,
      dccFeeInr,
      atmFlatInr,
      gstInr,
      totalFeeInr,
      totalChargeInr: round2(base + totalFeeInr),
    };
  });
}

/**
 * Section 206C(1G) TCS estimator verified against Income Tax Department PDF (19 Jan 2026).
 */
export function estimateTcs206C1G(params: {
  purpose: TcsPurpose;
  amountInr: number;
  hasPan?: boolean;
}): TcsEstimate {
  const amount = Number.isFinite(params.amountInr) && params.amountInr > 0 ? round2(params.amountInr) : 0;
  const hasPan = params.hasPan ?? true;

  if (params.purpose === "education_loan_80e") {
    return {
      purpose: params.purpose,
      amountInr: amount,
      thresholdInr: TCS_THRESHOLD_INR,
      taxableAt5PctInr: 0,
      taxableAt20PctInr: 0,
      tcsInr: 0,
      effectiveRatePct: 0,
      ruleSummary: "Exempt (0%) when remittance is funded by an education loan under Section 80E.",
    };
  }

  if (params.purpose === "education_medical") {
    const excess = Math.max(0, round2(amount - TCS_THRESHOLD_INR));
    const rate = hasPan ? 0.05 : 0.1;
    const tcsInr = round2(excess * rate);
    return {
      purpose: params.purpose,
      amountInr: amount,
      thresholdInr: TCS_THRESHOLD_INR,
      taxableAt5PctInr: excess,
      taxableAt20PctInr: 0,
      tcsInr,
      effectiveRatePct: amount > 0 ? round2((tcsInr / amount) * 100) : 0,
      ruleSummary: hasPan
        ? "5% TCS on LRS amount exceeding ₹10 lakh/FY for education or medical treatment."
        : "10% TCS (no PAN) on LRS amount exceeding ₹10 lakh/FY for education or medical treatment.",
    };
  }

  if (params.purpose === "other_lrs") {
    const excess = Math.max(0, round2(amount - TCS_THRESHOLD_INR));
    const tcsInr = round2(excess * 0.2);
    return {
      purpose: params.purpose,
      amountInr: amount,
      thresholdInr: TCS_THRESHOLD_INR,
      taxableAt5PctInr: 0,
      taxableAt20PctInr: excess,
      tcsInr,
      effectiveRatePct: amount > 0 ? round2((tcsInr / amount) * 100) : 0,
      ruleSummary: "20% TCS on LRS amount exceeding ₹10 lakh/FY for other permitted purposes.",
    };
  }

  // Overseas tour program package: 5% (10% no PAN) up to ₹10 lakh, 20% on excess
  const tier1 = Math.min(amount, TCS_THRESHOLD_INR);
  const tier2 = Math.max(0, round2(amount - TCS_THRESHOLD_INR));
  const rate1 = hasPan ? 0.05 : 0.1;
  const tcsInr = round2(tier1 * rate1 + tier2 * 0.2);
  return {
    purpose: params.purpose,
    amountInr: amount,
    thresholdInr: TCS_THRESHOLD_INR,
    taxableAt5PctInr: tier1,
    taxableAt20PctInr: tier2,
    tcsInr,
    effectiveRatePct: amount > 0 ? round2((tcsInr / amount) * 100) : 0,
    ruleSummary: hasPan
      ? "Overseas tour package: 5% up to ₹10 lakh/FY and 20% on the amount above ₹10 lakh."
      : "Overseas tour package (no PAN): 10% up to ₹10 lakh/FY and 20% on the amount above ₹10 lakh.",
  };
}

export interface DccComparison {
  localCurrencyTotalInr: number;
  dccTotalInr: number;
  extraCostInr: number;
  extraCostPct: number;
}

/**
 * Compares paying in local currency vs accepting merchant Dynamic Currency Conversion (DCC).
 * Uses verified bank markup percentages; merchantSpreadPct is user-controlled because each
 * terminal sets its own exchange spread.
 */
export function estimateDccComparison(params: {
  baseInr: number;
  bankForexMarkupPct: number;
  bankDccMarkupPct: number;
  merchantSpreadPct: number;
  includeGst?: boolean;
}): DccComparison {
  const base = Number.isFinite(params.baseInr) && params.baseInr > 0 ? params.baseInr : 0;
  const gstMult = params.includeGst ? 1.18 : 1;
  const spread = Math.max(0, Number.isFinite(params.merchantSpreadPct) ? params.merchantSpreadPct : 0);

  const localFee = base * (Math.max(0, params.bankForexMarkupPct) / 100) * gstMult;
  const localCurrencyTotalInr = round2(base + localFee);

  const merchantBase = base * (1 + spread / 100);
  const dccFee = merchantBase * (Math.max(0, params.bankDccMarkupPct) / 100) * gstMult;
  const dccTotalInr = round2(merchantBase + dccFee);

  const extraCostInr = round2(dccTotalInr - localCurrencyTotalInr);
  const extraCostPct =
    localCurrencyTotalInr > 0 ? round2((extraCostInr / localCurrencyTotalInr) * 100) : 0;

  return { localCurrencyTotalInr, dccTotalInr, extraCostInr, extraCostPct };
}
