import type {
  EscalationGuidance,
  HelpIncidentCategory,
  HelpIncidentSeverity,
  OfficialConsularPortal,
  OfficialEmergencyContact,
} from "../types";

export const HELP_INCIDENT_CATEGORIES: readonly { id: HelpIncidentCategory; label: string }[] = [
  { id: "lost_passport", label: "Lost passport or documents" },
  { id: "theft_robbery", label: "Theft or robbery" },
  { id: "medical_emergency", label: "Medical emergency" },
  { id: "accident", label: "Accident" },
  { id: "tourist_scam", label: "Tourist scam or overcharging" },
  { id: "accommodation_issue", label: "Accommodation problem" },
  { id: "transport_issue", label: "Transport / flight problem" },
  { id: "harassment_safety", label: "Harassment or personal safety" },
  { id: "lost_belongings", label: "Lost belongings" },
  { id: "other", label: "Other travel issue" },
];

export const INDIA_EMERGENCY_NUMBERS: readonly OfficialEmergencyContact[] = [
  { number: "112", label: "ERSS — Police, Fire, Ambulance", scope: "All India (24×7)", sourceUrl: "https://112.gov.in/" },
  { number: "181", label: "Women Helpline (WHL)", scope: "All India (24×7)", sourceUrl: "https://www.myscheme.gov.in/schemes/whl" },
  { number: "1930", label: "National Cybercrime / UPI Fraud", scope: "All India (24×7)", sourceUrl: "https://cybercrime.gov.in/" },
  { number: "1363", label: "Tourist Helpline (Ministry of Tourism)", scope: "All India (24×7)", sourceUrl: "https://tourism.gov.in/" },
  { number: "139", label: "RailMadad / Railway Security", scope: "All India Railways", sourceUrl: "https://railmadad.indianrailways.gov.in/" },
  { number: "108", label: "Emergency Ambulance", scope: "All India (most states)", sourceUrl: "https://112.gov.in/" },
  { number: "1091", label: "Women in Distress (Police desk)", scope: "All India", sourceUrl: "https://pune.gov.in/en/helpline/" },
  { number: "1098", label: "Child Helpline (Childline)", scope: "All India", sourceUrl: "https://pune.gov.in/en/helpline/" },
];

export const OFFICIAL_CONSULAR_PORTALS: readonly OfficialConsularPortal[] = [
  {
    region: "India / Global Consular",
    label: "Ministry of External Affairs — Consular Services",
    url: "https://www.mea.gov.in/",
    note: "Official Indian embassy and mission directory worldwide.",
  },
  {
    region: "United States",
    label: "U.S. Department of State — Embassies & Advisories",
    url: "https://travel.state.gov/",
    note: "Official U.S. consular directory and emergency assistance guidance.",
  },
  {
    region: "United Kingdom",
    label: "UK FCDO — Foreign Travel Advice",
    url: "https://www.gov.uk/foreign-travel-advice",
    note: "Country-by-country emergency and embassy guidance.",
  },
  {
    region: "European Union",
    label: "EU Emergency Number 112 Portal",
    url: "https://digital-strategy.ec.europa.eu/en/policies/112",
    note: "Emergency access rules across EU member states.",
  },
];

const GUIDANCE_STEPS: Record<HelpIncidentCategory, readonly string[]> = {
  lost_passport: [
    "Move to a safe location and secure remaining payment cards and IDs.",
    "Check any backup copy of your passport bio-page and visa before visiting the police station.",
    "File a lost-document report with local police if required for replacement or insurance.",
    "Contact your country's nearest embassy or consulate via the official portal below for an emergency travel document.",
  ],
  theft_robbery: [
    "Prioritize personal safety — move to a populated, well-lit, staffed location.",
    "Call 112 (or local police) for immediate help and to obtain an official report.",
    "Freeze or cancel stolen cards immediately through your bank's official app or hotline.",
    "For unauthorized UPI or online fraud in India, report immediately on 1930.",
  ],
  medical_emergency: [
    "Call 112 or 108 immediately for urgent ambulance/medical care.",
    "Keep your travel insurance policy number and UIN handy (see Travel Insurance #17).",
    "Use Language & Phrase Helper (#9) to communicate symptoms or allergies if needed.",
  ],
  accident: [
    "Move to safety if possible and call 112 immediately if anyone is injured.",
    "Document date, location, and vehicle numbers only when safe to do so.",
    "Notify your insurer and embassy/consulate if seriously affected.",
  ],
  tourist_scam: [
    "Disengage safely — avoid escalating confrontations.",
    "Keep receipts, menus, screenshots, and vehicle plates for disputes.",
    "Call 1363 (Tourist Helpline) or 1930 (payment/cyber fraud) where relevant.",
  ],
  accommodation_issue: [
    "Keep all messages inside your official booking platform; avoid off-platform transfers.",
    "Photograph safety or condition defects with timestamps.",
    "Escalate through the booking platform's official dispute desk.",
  ],
  transport_issue: [
    "Save tickets, PNR numbers, boarding passes, and written delay notices.",
    "For Indian flights, check DGCA CAR passenger rights in Flight & Baggage Assist (#15) and AirSewa.",
    "For Indian railways, contact RailMadad on 139.",
  ],
  harassment_safety: [
    "Move immediately to a public, staffed, or secure location.",
    "Call 112 (ERSS) or 181 (Women Helpline) if you feel threatened or unsafe.",
    "Use Women-First Safety (#2) to share your current location manually with trusted contacts.",
  ],
  lost_belongings: [
    "Retrace your route and contact the venue, hotel, or carrier's official lost-and-found desk.",
    "File a written report if the item is high-value or needed for an insurance claim.",
  ],
  other: [
    "Record exact facts (date, time, location, reference numbers) while fresh.",
    "Contact official local authorities, your insurer, or embassy as appropriate.",
  ],
};

export function getEscalationGuidance(
  category: HelpIncidentCategory,
  severity: HelpIncidentSeverity,
): EscalationGuidance {
  const isUrgent =
    severity === "critical" ||
    severity === "high" ||
    category === "medical_emergency" ||
    category === "theft_robbery" ||
    category === "harassment_safety";

  const links: { label: string; href: string }[] = [];
  if (category === "tourist_scam") {
    links.push({ label: "Open Fair Price & Scam Guide (#8)", href: "/features/fair-price" });
  }
  if (category === "transport_issue") {
    links.push({ label: "Open Flight & Baggage Assist (#15)", href: "/features/flight-assist" });
  }
  if (category === "medical_emergency" || category === "accident") {
    links.push({ label: "Open Verified Care Finder (#4)", href: "/features/verified-care" });
    links.push({ label: "Open Travel Insurance (#17)", href: "/features/travel-insurance" });
  }
  if (category === "harassment_safety") {
    links.push({ label: "Open Women-First Safety (#2)", href: "/features/women-safety" });
  }
  links.push({ label: "Open Language & Phrase Helper (#9)", href: "/features/language-helper" });

  return {
    isUrgent,
    disclaimer:
      "Important: Safar Go does not dispatch police, ambulances, embassies, or live agents. Call local emergency services directly if you need immediate help.",
    steps: GUIDANCE_STEPS[category] ?? GUIDANCE_STEPS.other,
    links,
  };
}
