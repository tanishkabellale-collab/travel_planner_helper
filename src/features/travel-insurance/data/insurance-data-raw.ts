export const INSURANCE_OFFICIAL_RAW = {
  regulator: {
    irdai_url: "https://irdai.gov.in/",
    irdai_note: "irdai.gov.in robots.txt has Disallow: /, so we did not scrape it.",
    bima_bharosa_url: "https://bimabharosa.irdai.gov.in/",
    bima_bharosa_note:
      "IRDAI Bima Bharosa Grievance Redressal Portal (HTTP 200 fetched). Escalate here after insurer GRO response.",
    fetched_at: "2026-12-26T14:03:33.099Z",
    status: "verified_official",
  },
  policies: [
    {
      id: "tata-aig-international",
      insurer: "Tata AIG General Insurance Company Limited",
      product: "TATA AIG Travel Insurance – International",
      uin: "TATTIOP25040V042425",
      irdai_reg_no: "108",
      document_type: "Full Policy Wording (46 pages)",
      pre_existing_lookback: "36 months prior to commencement of policy",
      free_look_period:
        "Single Trip: Not applicable. Annual Multi-Trip: 30 days from receipt of policy document.",
      covered_highlights: [
        "Medical Expenses & Evacuation (subject to schedule limits & deductible)",
        "Loss of Passport",
        "Flight Delay",
        "Trip Cancellation",
        "Baggage cover (per policy schedule)",
        "Immediate Dental Treatment (within 24 hours of hazard/accident, 30 days window per wording)",
      ],
      key_exclusions: [
        "Pre-existing diseases diagnosed or treated within 36 months prior to policy start (unless specifically covered by plan)",
        "Loss/injury whilst under the influence of intoxicating liquor, drugs, or intoxicants (except where insured is not directly responsible)",
        "Participation in felony, riot, crime, misdemeanor, or civil commotion",
      ],
      grievance_and_claims:
        "Toll-free 1800 266 7780 / customersupport@tataaig.com. Escalation: Insurance Ombudsman or Bima Bharosa (https://bimabharosa.irdai.gov.in/).",
      source_url:
        "https://www.tataaig.com/s3/tata_aig_travel_insurance_international_policy_wording_v5_6_3_2026_compressed_6624bca1ef.pdf",
      publisher: "Tata AIG General Insurance",
      licence: "Insurer public policy wording PDF",
      published_date: "2026-03-06",
      fetched_at: "2026-12-26T14:05:32.484Z",
      status: "verified_official",
    },
    {
      id: "bajaj-travel-ace",
      insurer:
        "Bajaj General Insurance Limited (formerly Bajaj Allianz General Insurance Co. Ltd.)",
      product: "Travel Ace (International)",
      uin: "BAJTIOP24008V022324",
      irdai_reg_no: "113",
      document_type: "Full Policy Wording (78 pages / 70 numbered)",
      pre_existing_lookback:
        "Optional Pre-Existing Illness & Injury cover available with sub-limits (e.g. above age 50); verify schedule.",
      free_look_period:
        "Single Trip: Not applicable. Annual Multi-Trip: 15 days from receipt of policy document (provided no trip has commenced) — older wording prior to 30-day revision; verify current endorsement.",
      covered_highlights: [
        "Medical Expenses & Evacuation",
        "Baggage cover",
        "Loss of Passport",
        "Flight Delay / Trip Delay Delight (optional all-risk cover section)",
        "All Risk Trip and Event Cancellation (Section 42)",
        "Adventure Sports (subject to plan/section conditions)",
      ],
      key_exclusions: [
        "Alcohol and substance abuse (see Section 36 wording)",
        "Sub-limits and deductibles specified in Policy Schedule",
      ],
      grievance_and_claims:
        "Sales 1800 209 0144 / Service 1800 209 5858 (Toll Free). Escalation: Insurance Ombudsman (Rules 2017).",
      source_url:
        "https://www.bajajallianz.com/download-documents/travel-insurance/Travel-Ace/Travel-Ace-Policy-Wordings.pdf",
      publisher: "Bajaj General Insurance Limited",
      licence: "Insurer public policy wording PDF",
      published_date: "2023-24",
      fetched_at: "2026-12-26T14:05:33.799Z",
      status: "verified_official",
    },
    {
      id: "godigit-happy-traveller",
      insurer: "Go Digit General Insurance Ltd.",
      product: "Digit Happy Traveller Plan",
      uin: "GODTIOP24172V012324",
      irdai_reg_no: null,
      document_type: "Full Policy Wording (75 pages)",
      pre_existing_lookback: "36 months prior to effective date of policy or reinstatement",
      free_look_period:
        "30 days from receipt of first policy document for policy term of 1 year or more (prior to start of trip).",
      covered_highlights: [
        "Medical Treatment & Evacuation Exigencies (Section 1)",
        "Accidental Treatment & Evacuation Exigencies (Section 2)",
        "Personal Accident & Common Carrier cover (Sections 3–4)",
        "Home to Home Cover (Section 5)",
        "Trip Cancellation & Baggage covers",
        "Loss of Passport",
        "Hazardous or Adventure Sports (Section 29, check opt-in/schedule)",
      ],
      key_exclusions: [
        "Pre-existing ailment/disease diagnosed or treated within 36 months prior to policy effective date",
        "Consumption of alcohol or drugs (other than prescribed under medical supervision and not for treating addiction)",
        "Claims falling within deductible and/or time excess shown in Policy Schedule",
      ],
      grievance_and_claims:
        "For hospitalization medical treatment, inform insurer/assistance provider within 7 days of beginning of treatment (Section 32). Escalation: Insurance Ombudsman (Rules 2017) or IRDAI IGMS.",
      source_url:
        "https://www.godigit.com/content/dam/godigit/directportal/en/downloads/travel/policy-wordings-digit-happy-traveller-plan.pdf",
      publisher: "Go Digit General Insurance Ltd.",
      licence: "Insurer public policy wording PDF",
      published_date: "2023-24",
      fetched_at: "2026-12-26T14:06:33.430Z",
      status: "verified_official",
    },
  ],
  supplementary_faq: {
    insurer: "HDFC ERGO General Insurance Company Limited",
    document_type: "FAQs PDF (14 pages — NOT a full policy wording)",
    note: "Downloaded PDF covers policy extension rules (original policy not expired, no claim, no sum insured enhancement, good health declaration) and cancellation intimation up to 14 days from inception. Does not replace full UIN policy wording.",
    source_url: "https://www.hdfcergo.com/documents/downloads/policywordings/TravelInsurance.pdf",
    fetched_at: "2026-12-26T14:05:31.859Z",
    status: "needs_verification",
  },
} as const;
