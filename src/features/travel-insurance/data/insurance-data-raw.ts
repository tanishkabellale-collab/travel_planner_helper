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
        "Toll-free 1800 22 1111 / 1800 102 1111. Escalation: Insurance Ombudsman or IRDAI Bima Bharosa (https://bimabharosa.irdai.gov.in/). Note: A newer SBI General prospectus (UIN: SBITIOP1401V011314, https://content.sbigeneral.in/uploads/28662556eda84307a528eba7bdf65852.pdf, customer.care@sbigeneral.in) was also fetched — confirm your policy schedule UIN before relying on older 2016-17 clauses.",
      source_url: "https://content.sbigeneral.in/uploads/b9b320ab5352464092c22d27d03d0b96.pdf",
      publisher: "SBI General Insurance Company Limited",
      licence: "Insurer public policy wording PDF",
      published_date: "2016-17",
      fetched_at: "2026-12-26T14:06:33.430Z",
      status: "needs_verification",
    },
    {
      id: "niva-bupa-travelassure",
      insurer: "Niva Bupa Health Insurance Company Limited",
      product: "TravelAssure (International)",
      uin: "NBHTIOP26043V022526",
      irdai_reg_no: null,
      document_type: "Full Policy Wording (61 pages, v1.5)",
      pre_existing_lookback:
        "48 months prior to the first policy issued by the insurer and renewed continuously thereafter",
      free_look_period: "Not stated in this PDF — verify on your current Policy Schedule.",
      covered_highlights: [
        "Emergency In-patient medical treatment (Section 3.1, allopathic only)",
        "Maternity and New Born Cover (Section 3.2, per schedule)",
        "Personal Liability (Section 3.13) & Hijack Daily Allowance (Section 3.14)",
        "Compassionate Visit (Section 3.15)",
        "Covid Cover for trip cancellation/interruption (Section 3.31)",
        "Total Loss of Checked-in Baggage — pro-rated payout (Section 3.36)",
      ],
      key_exclusions: [
        "Pre-existing conditions diagnosed/treated within 48 months prior to first policy",
        "Claims resulting from consumption of alcohol, drugs, or substance abuse",
        "Insolvency of tour operator, travel agent, airline, or other service provider",
        "Non-allopathic treatments and expenses incurred outside the policy period",
      ],
      grievance_and_claims:
        "Toll-free 1860-500-8888 / https://rules.nivabupa.com/customer-service/ (Senior citizens: seniorcitizensupport@nivabupa.com). Escalation: Insurance Ombudsman or IRDAI Bima Bharosa.",
      source_url:
        "https://transactions.nivabupa.com/pages/doc/policy_wording/TravelAssure-Policy-Wording.pdf?v=1.5",
      publisher: "Niva Bupa Health Insurance Company Limited",
      licence: "Insurer public policy wording PDF",
      published_date: "2025-26",
      fetched_at: "2026-12-30T14:30:00.000Z",
      status: "verified_official",
    },
    {
      id: "star-health-travel-protect",
      insurer: "Star Health and Allied Insurance Company Limited",
      product: "Star Travel Protect Insurance Policy",
      uin: "IRDA/NL-HLT/SHAI/P-T/V.I/140/13-14",
      irdai_reg_no: "129",
      document_type: "Customer Information Sheet / Know Your Policy (16 pages, v1/2024)",
      pre_existing_lookback:
        "All Pre-Existing Conditions excluded per CIS summary — verify exact wording/schedule before travel.",
      free_look_period: "Not stated in this CIS PDF — verify on your full Policy Wording/Schedule.",
      covered_highlights: [
        "Emergency Medical Expenses & Emergency Medical Transportation (Section 1)",
        "Dental Emergency Assistance for injury-related dental problems (Section 2)",
        "Personal Accident (Section 3) & Personal Liability (Section 11)",
        "Loss of Checked-in Baggage (Section 4) & Delay of Checked-in Baggage (Section 6)",
        "Loss of Passport (Section 5) & Trip Cancellation (Section 9)",
        "Aircraft Hijacking allowance (Section 10)",
      ],
      key_exclusions: [
        "Pre-Existing Conditions and travel against medical advice or for receiving medical treatment",
        "Medical expenses arising from alcohol and/or drug abuse, addiction, or overdose",
        "Winter sports, use of dry ski slopes, manual work, riot, or war/hostilities",
        "Well-child care, immunizations, and routine physical exams",
      ],
      grievance_and_claims:
        "Toll-free 1800 425 2255 / 044-69006900 / support@starhealth.in (Senior citizens: 044-40020888 / 044-69007500). Escalation: Insurance Ombudsman or IRDAI Bima Bharosa.",
      source_url:
        "https://d28c6jni2fmamz.cloudfront.net/CIS_Star_Travel_Protect_Insurance_Policy_V_1_7576e5bb8d.pdf",
      publisher: "Star Health and Allied Insurance Company Limited",
      licence: "Insurer public Customer Information Sheet PDF",
      published_date: "2024",
      fetched_at: "2026-12-30T14:30:00.000Z",
      status: "needs_verification",
    },
    {
      id: "new-india-overseas-travel-ease",
      insurer: "The New India Assurance Co. Ltd.",
      product: "Overseas Travel Ease Policy (Business & Holiday)",
      uin: "NIATIO22220V012122",
      irdai_reg_no: null,
      document_type: "Full Policy Wording (27 pages)",
      pre_existing_lookback:
        "48 months prior to the effective date of the policy issued by the insurer",
      free_look_period: "Not stated in this PDF — verify on your current Policy Schedule.",
      covered_highlights: [
        "Medical Expenses for sudden sickness/injury (Section 3.1)",
        "Loss of Checked Baggage (Section 3.6) & Delay over 12h on outbound flights (Section 3.7)",
        "Loss of Passport (Section 3.8) & Personal Liability (Section 3.9)",
        "Emergency Financial Assistance (Section 3.10) & Hijack Allowance (Section 3.11)",
        "Trip Cancellation / Interruption (Section 3.12) & Missed Connection (Section 3.13)",
      ],
      key_exclusions: [
        "Pre-existing conditions diagnosed or treated within 48 months prior to policy effective date",
        "Whilst under the influence of intoxicating liquor or drugs",
        "Hazardous activities and death/disability beyond 12 months from covered accident",
      ],
      grievance_and_claims:
        "Toll-free 1800-209-1415 / https://www.newindia.co.in/portal/readMore/Grievances (Senior citizens: seniorcitizencare.ho@newindia.co.in). Escalation: Insurance Ombudsman or IRDAI Bima Bharosa.",
      source_url:
        "https://www.newindia.co.in/assets/docs/know-more/travel/overseas-travel-policy/Policy%20Clause%20Overseas%20Travel%20Ease%20Policy%20(Business%20&%20Holiday)%20110520222.pdf",
      publisher: "The New India Assurance Co. Ltd.",
      licence: "Insurer public policy wording PDF",
      published_date: "2022-05-11",
      fetched_at: "2026-12-30T14:30:00.000Z",
      status: "verified_official",
    },
    {
      id: "chola-ms-global-travel",
      insurer: "Cholamandalam MS General Insurance Company Limited",
      product: "Global Travel Insurance",
      uin: "CHOTIOP26037V012526",
      irdai_reg_no: "123",
      document_type: "Full Policy Wording (62 pages)",
      pre_existing_lookback:
        "Pre-existing conditions excluded from scope of cover (36 months reference noted prior to commencement of overseas travel; verify exact plan/schedule endorsement).",
      free_look_period:
        "30 days from date of receipt for Annual Multi-Trip Policy (verify single-trip rules on schedule).",
      covered_highlights: [
        "Emergency Medical Expenses (Medex, incl. COVID-19 stabilisation sub-limit per schedule)",
        "Trip Cancellation & Trip Delay (subject to schedule deductible, e.g. 4 hours)",
        "Loss of Checked-in Baggage (per plan schedule)",
        "Loss of Passport and Travel Documents (per plan schedule)",
      ],
      key_exclusions: [
        "Pre-existing condition(s) / diseases / illnesses and their complications",
        "Alcoholism, drunkenness, or abuse of drugs (and treatment of alcoholism or drug dependency)",
        "Any cover limits, deductibles, and sub-limits noted in the Schedule of Benefits",
      ],
      grievance_and_claims:
        "Toll-free 1800 208 9100 / customercare@cholams.murugappa.com (Senior citizens: seniorcitizensupport@cholams.murugappa.com). Escalation: Insurance Ombudsman or IRDAI Bima Bharosa.",
      source_url:
        "https://www.cholainsurance.com/documents/20121/o/Global%20Travel%20Insurance%20CHOTIOP26037V012526-Policywording.pdf/56c81571-b849-4a5b-3666-3238706b28f8",
      publisher: "Cholamandalam MS General Insurance Company Limited",
      licence: "Insurer public policy wording PDF",
      published_date: "2025-26",
      fetched_at: "2026-12-30T17:55:00.000Z",
      status: "verified_official",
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
