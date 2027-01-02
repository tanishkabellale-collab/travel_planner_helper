/**
 * Feature #8 — Transparent Rule-Based Scam Risk Detector (0–100 Score).
 *
 * IMPORTANT:
 * - Deterministic pattern & price-ratio scoring (no fake AI API claims).
 * - Never accuses an individual or named business of criminal activity based
 *   on unverified descriptions or heuristics.
 */

export type ScamRiskLevel = 'low' | 'medium' | 'high' | 'critical';

export interface ScamRiskInput {
  description: string;
  category?: string;
  quotedPrice?: number | null;
  expectedTypicalPrice?: number | null;
  paymentMethod?: 'cash' | 'card' | 'upi_qr' | 'wire_transfer' | 'platform_escrow' | 'unknown';
  approachedByStranger?: boolean;
  refusesMeterOrReceipt?: boolean;
  pressureToPayNow?: boolean;
}

export interface ScamRiskResult {
  score: number; // 0..100
  level: ScamRiskLevel;
  matchedSignals: string[];
  warningSigns: string[];
  explanation: string;
  preventionAdvice: string[];
  immediateActions: string[];
  disclaimer: string;
}

interface PatternRule {
  id: string;
  label: string;
  weight: number;
  keywords: RegExp;
  warning: string;
  prevention: string;
}

const PATTERN_RULES: readonly PatternRule[] = [
  {
    id: 'broken_meter',
    label: 'Meter refusal / flat-rate pressure',
    weight: 22,
    keywords: /\b(broken meter|meter not working|no meter|fixed price|flat fare|flat rate|meter is off)\b/i,
    warning: 'Refusal to use an official meter is a common transport overcharging pattern.',
    prevention: 'Use official prepaid counters, metered queues, or verified ride-hailing apps.',
  },
  {
    id: 'qr_payment_fraud',
    label: 'Suspicious QR / UPI / payment diversion',
    weight: 28,
    keywords: /\b(qr code|scan (?:this|the) qr|upi|advance transfer|wire transfer|off[- ]platform|crypto|gift card|western union|send deposit)\b/i,
    warning: 'Requests to scan unknown QR codes or pay off-platform remove buyer protection and fraud recourse.',
    prevention: 'Keep accommodation/tour payments inside verified platforms and verify recipient names before paying.',
  },
  {
    id: 'closed_venue_redirect',
    label: 'Closed-venue / commission detour claim',
    weight: 24,
    keywords: /\b(closed today|closed for renovation|under renovation|festival closed|special showroom|gem shop|emporium|tailor shop|commission|alternative hotel)\b/i,
    warning: 'Claiming a major landmark or hotel is closed is frequently used to divert travellers to commission shops.',
    prevention: 'Verify opening hours directly on official portals or walk to the main public gate.',
  },
  {
    id: 'fake_credentials',
    label: 'Unverified guide / ticket / operator signal',
    weight: 20,
    keywords: /\b(fake ticket|fake guide|no badge|no receipt|handwritten bill|unofficial|personal phone|whatsapp only|no website|deleted listing)\b/i,
    warning: 'Unlicensed sellers or non-itemized receipts make disputes and refunds very difficult.',
    prevention: 'Ask for official ID badges, printed itemized bills, and stamped/QR-verifiable tickets.',
  },
  {
    id: 'urgency_intimidation',
    label: 'High-pressure urgency or threat',
    weight: 22,
    keywords: /\b(urgent|last chance|pay now|cash only right now|police will|fine right now|arrest|threat|intimidat|surrounded)\b/i,
    warning: 'Urgent deadlines or intimidation tactics are designed to prevent careful verification.',
    prevention: 'Pause, step into a public/staffed area, and verify the claim independently.',
  },
  {
    id: 'route_diversion',
    label: 'Suspicious route diversion',
    weight: 24,
    keywords: /\b(wrong direction|different route|detour|locked doors|unplanned stop|dropped off far|refused to stop)\b/i,
    warning: 'Unplanned detours or refusing to follow the agreed route is a safety and fare-inflation indicator.',
    prevention: 'Track your ride on a map and share live coordinates with a trusted contact.',
  },
  {
    id: 'fake_hotel_booking',
    label: 'Accommodation cancellation / phishing pattern',
    weight: 24,
    keywords: /\b(double booked|cancelled your room|verify card link|confirm booking link|re-verify payment|extra security deposit)\b/i,
    warning: 'Unsolicited links or sudden "double-booked" demands are common accommodation fraud signals.',
    prevention: 'Contact the property only through the official booking platform app or verified phone number.',
  },
];

export function classifyRiskLevel(score: number): ScamRiskLevel {
  if (score >= 70) return 'critical';
  if (score >= 45) return 'high';
  if (score >= 20) return 'medium';
  return 'low';
}

export function analyzeScamRisk(input: ScamRiskInput): ScamRiskResult {
  const text = String(input.description || '').trim();
  const matchedSignals: string[] = [];
  const warningSigns: string[] = [];
  const preventionSet = new Set<string>();
  let score = 0;

  for (const rule of PATTERN_RULES) {
    if (rule.keywords.test(text)) {
      score += rule.weight;
      matchedSignals.push(rule.label);
      warningSigns.push(rule.warning);
      preventionSet.add(rule.prevention);
    }
  }

  // Structured risk flags
  if (input.approachedByStranger) {
    score += 12;
    matchedSignals.push('Unsolicited approach by stranger/tout');
    warningSigns.push('Unsolicited offers inside arrivals or near monuments carry elevated commission/scam risk.');
    preventionSet.add('Use official marked counters rather than unsolicited intermediaries.');
  }
  if (input.refusesMeterOrReceipt) {
    score += 15;
    matchedSignals.push('Refuses meter or written receipt');
    warningSigns.push('Lack of an official meter or itemized receipt removes fare transparency.');
    preventionSet.add('Confirm total price and receipt availability before beginning service.');
  }
  if (input.pressureToPayNow) {
    score += 15;
    matchedSignals.push('High-pressure immediate payment request');
    warningSigns.push('Pressure to pay immediately without verification is a classic fraud indicator.');
    preventionSet.add('Take time to verify pricing against local benchmarks before committing funds.');
  }

  if (input.paymentMethod === 'wire_transfer') {
    score += 22;
    matchedSignals.push('Irreversible wire/bank transfer requested');
    preventionSet.add('Avoid direct wire transfers for unfamiliar travel operators.');
  } else if (input.paymentMethod === 'upi_qr') {
    score += 10;
    matchedSignals.push('QR/UPI payment requires recipient check');
    preventionSet.add('Verify merchant name and exact amount before authorizing any UPI/QR payment.');
  } else if (input.paymentMethod === 'platform_escrow') {
    score = Math.max(0, score - 10);
  }

  // Price overcharge ratio check
  const quoted = Number(input.quotedPrice);
  const typical = Number(input.expectedTypicalPrice);
  if (Number.isFinite(quoted) && quoted > 0 && Number.isFinite(typical) && typical > 0) {
    const ratio = quoted / typical;
    if (ratio >= 2.0) {
      score += 28;
      matchedSignals.push(`Quoted price is ${ratio.toFixed(1)}× typical benchmark`);
      warningSigns.push('A quote at 2× or more of the typical reference strongly warrants verification.');
    } else if (ratio >= 1.45) {
      score += 16;
      matchedSignals.push(`Quoted price is ${Math.round((ratio - 1) * 100)}% above typical benchmark`);
      warningSigns.push('Quote is significantly above the typical local benchmark.');
    } else if (ratio <= 0.45) {
      score += 14;
      matchedSignals.push('Abnormally low "too good to be true" price');
      warningSigns.push('Prices far below local norms can indicate hidden fees, fake tickets, or commission stops.');
    }
  }

  score = Math.max(0, Math.min(100, Math.round(score)));
  const level = classifyRiskLevel(score);

  if (preventionSet.size === 0) {
    preventionSet.add('Confirm total price, inclusions, and cancellation policy before paying.');
    preventionSet.add('Prefer official counters, licensed guides, and reputable booking platforms.');
  }

  const immediateActions: string[] = [];
  if (level === 'critical' || level === 'high') {
    immediateActions.push('Pause payment and step away to a safe, populated area.');
    immediateActions.push('For immediate personal safety emergencies in India, call 112 via Help Now.');
    immediateActions.push('For UPI/card/financial fraud, call 1930 and notify your bank immediately.');
  } else if (level === 'medium') {
    immediateActions.push('Double-check the quoted price in the Fair Price Checker before agreeing.');
    immediateActions.push('Request an itemized written quote or official meter before proceeding.');
  } else {
    immediateActions.push('No major red flags detected — still keep receipts and standard travel caution.');
  }

  const explanation =
    matchedSignals.length === 0
      ? 'No high-risk keyword patterns or severe price anomalies were detected in the provided details.'
      : `Risk score ${score}/100 (${level.toUpperCase()}) derived from ${matchedSignals.length} indicator(s): ${matchedSignals.join('; ')}.`;

  return {
    score,
    level,
    matchedSignals,
    warningSigns,
    explanation,
    preventionAdvice: [...preventionSet],
    immediateActions,
    disclaimer:
      'Automated risk indicator only — not legal advice or a finding of criminal conduct. Do not accuse any individual or business based solely on unverified reports or heuristic scores.',
  };
}
