export const INSURANCE_OFFICIAL_RAW = {
  regulator: {
    irdai_url: "https://irdai.gov.in/",
    irdai_note:
      "Official regulator portal for insurance circulars, rules, and consumer notices. Verify the latest IRDAI wording updates directly on irdai.gov.in.",
    bima_bharosa_url: "https://bimabharosa.irdai.gov.in/",
    bima_bharosa_note:
      "IRDAI Bima Bharosa Grievance Redressal Portal. Escalate here if an insurer's Grievance Redressal Officer does not resolve your claim.",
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
    {
      id: "sbi-general-travel",
      insurer: "SBI General Insurance Company Limited",
      product: "Travel Insurance (Business and Holiday) Policy",
      uin: "IRDA/HLT/SBIGI/P-T/V.11/36/16-17",
      irdai_reg_no: "144",
      document_type: "Full Policy Wording (9 pages — older 2016-17 version)",
      pre_existing_lookback:
        "48 months prior to the first policy issued by the insurer (verify current wording for latest IRDAI period).",
      free_look_period:
        "At least 15 days from date of receipt of policy document (older wording; verify current endorsement).",
      covered_highlights: [
        "Emergency medical care and cashless facility (subject to schedule limits & deductible)",
        "Loss of Checked Baggage (market value up to schedule limit)",
        "Personal Accident (Accidental Death 100%, Permanent Total Disability)",
        "Personal Liability and Home Burglary (India address, per Policy Schedule)",
      ],
      key_exclusions: [
        "Pre-existing diseases within 48 months prior to first policy issued",
        "Being under the influence or abuse of drugs, alcohol, or intoxicants (unless prescribed)",
        "Participation in felony, riot, crime, misdemeanor, or civil commotion",
        "Travelling against physician advice or while awaiting declared medical treatment",
      ],
      grievance_and_claims:
        "Toll-free 1800 22 1111 / 1800 102 1111. Escalation: Insurance Ombudsman or IRDAI Bima Bharosa (https://bimabharosa.irdai.gov.in/).",
      source_url: "https://content.sbigeneral.in/uploads/b9b320ab5352464092c22d27d03d0b96.pdf",
      publisher: "SBI General Insurance Company Limited",
      licence: "Insurer public policy wording PDF",
      published_date: "2016-17",
      fetched_at: "2026-12-26T14:06:33.430Z",
      status: "needs_verification",
    },
    {
      id: "reliance-general-schengen",
      insurer: "Reliance General Insurance Company Limited",
      product: "Reliance Travel Care Policy – Schengen Plan",
      uin: "Not printed in PDF (CIN: U66603MH2000PLC128300)",
      irdai_reg_no: null,
      document_type: "Full Policy Wording (12 pages — UAT-hosted copy; verify live schedule)",
      pre_existing_lookback:
        "48 months prior to first policy (emergency life-saving stabilization covered per wording until medically stable).",
      free_look_period: "Not stated in this PDF — verify on your current Policy Schedule.",
      covered_highlights: [
        "Benefit 1 – Medical Expenses, Evacuation, and Repatriation of Mortal Remains",
        "Benefit 3 – Loss of Passport",
        "Benefit 4 – Total Loss of Checked-In Baggage",
      ],
      key_exclusions: [
        "Pre-existing diseases within 48 months prior to first policy (except emergency stabilization clauses)",
        "Whilst under the influence of intoxication, liquor, or drugs (except as medically prescribed)",
        "Mental disorder, anxiety, stress, depression, venereal disease, HIV/AIDS, or war/warlike events",
      ],
      grievance_and_claims:
        "Toll-free 1800-3009 / services.rgicl@rcap.co.in. Grievance Cell: Turbhe, Navi Mumbai 400705. Escalation: Insurance Ombudsman or Bima Bharosa.",
      source_url:
        "https://websiteuat.reliancegeneral.co.in/Downloads/Reliance%20Travel%20Care%20Policy%20-%20Schengen%20Plan.pdf",
      publisher: "Reliance General Insurance Company Limited",
      licence: "Insurer public policy wording PDF",
      published_date: null,
      fetched_at: "2026-12-26T14:06:33.430Z",
      status: "needs_verification",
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
