import type {
  CareBudgetStatus,
  CareFeeBreakdown,
  CareFeeRow,
  FeeComponentState,
} from "@/features/verified-care/types";

export const FEE_EXCLUSIONS_NOTE =
  "Tests, medicines, and procedures are excluded unless explicitly quoted. Confirm final charges with the clinic.";

function toNullableNumber(value: number | string | null | undefined): number | null {
  if (value === null || value === undefined || value === "") {
    return null;
  }
  const parsed = typeof value === "number" ? value : Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
}

function classifyFeeComponent(value: number | null): FeeComponentState {
  if (value === null) {
    return "unknown";
  }
  return value === 0 ? "zero" : "included";
}

export function calculateFeeBreakdown(input: {
  consultationInr: number | null;
  registrationInr: number | null;
  bookingInr: number | null;
  feeSource?: string;
  feeUpdatedAt?: string;
  isDemo?: boolean;
}): CareFeeBreakdown {
  const consultationInr = toNullableNumber(input.consultationInr);
  const registrationInr = toNullableNumber(input.registrationInr);
  const bookingInr = toNullableNumber(input.bookingInr);

  const unknownComponents: ("consultation" | "registration" | "booking")[] = [];
  if (consultationInr === null) unknownComponents.push("consultation");
  if (registrationInr === null) unknownComponents.push("registration");
  if (bookingInr === null) unknownComponents.push("booking");

  const isTotalComplete = unknownComponents.length === 0;
  const knownSubtotalInr = (consultationInr ?? 0) + (registrationInr ?? 0) + (bookingInr ?? 0);

  // Never treat a missing/null fee component as 0 when computing an estimated total.
  const estimatedTotalInr = isTotalComplete ? knownSubtotalInr : null;

  return {
    consultationInr,
    registrationInr,
    bookingInr,
    consultationState: classifyFeeComponent(consultationInr),
    registrationState: classifyFeeComponent(registrationInr),
    bookingState: classifyFeeComponent(bookingInr),
    knownSubtotalInr,
    estimatedTotalInr,
    isTotalComplete,
    unknownComponents,
    currency: "INR",
    feeSource: input.feeSource?.trim() || "synthetic_demo",
    feeUpdatedAt: input.feeUpdatedAt || "2026-12-25T10:00:00+05:30",
    exclusionsNote: FEE_EXCLUSIONS_NOTE,
    isDemo: input.isDemo ?? true,
  };
}

export function mapFeeRowToBreakdown(row: CareFeeRow | undefined): CareFeeBreakdown {
  if (!row) {
    return calculateFeeBreakdown({
      consultationInr: null,
      registrationInr: null,
      bookingInr: null,
      feeSource: "missing_fee_schedule",
      isDemo: true,
    });
  }

  return calculateFeeBreakdown({
    consultationInr: toNullableNumber(row.consultation_inr),
    registrationInr: toNullableNumber(row.registration_inr),
    bookingInr: toNullableNumber(row.booking_inr),
    feeSource: row.fee_source,
    feeUpdatedAt: row.fee_updated_at,
    isDemo: row.is_demo,
  });
}

export function evaluateBudgetStatus(
  fees: CareFeeBreakdown,
  maxBudgetInr: number | null,
): CareBudgetStatus {
  if (!fees.isTotalComplete || fees.estimatedTotalInr === null) {
    return "unknown_total";
  }
  if (maxBudgetInr === null) {
    return "no_cap";
  }
  return fees.estimatedTotalInr <= maxBudgetInr ? "within_budget" : "over_budget";
}

export function formatInrAmount(amount: number | null): string {
  if (amount === null) {
    return "Unknown";
  }
  return `INR ${Math.round(amount).toLocaleString("en-IN")}`;
}
