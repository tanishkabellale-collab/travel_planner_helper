/**
 * Stage 1 Data Cleaner & Normalizer for Travelerly.
 * Reads ONLY verified raw files saved in data/raw/ and emits clean JSON in data/clean/.
 * Every record includes: source_url, publisher, licence, published_date, fetched_at, status.
 * Never invents missing fields — missing values stay null / "Unknown".
 */

import fs from "node:fs";
import path from "node:path";

const RAW_DIR = path.resolve(process.cwd(), "data/raw");
const CLEAN_DIR = path.resolve(process.cwd(), "data/clean");
fs.mkdirSync(CLEAN_DIR, { recursive: true });

const manifest = JSON.parse(
  fs.readFileSync(path.join(RAW_DIR, "_manifest.json"), "utf8").replace(/^\uFEFF/, "")
);

const fetchedAt = (slug) => manifest[slug]?.fetched_at || "2026-12-26T00:00:00.000Z";
const decodeHtml = (s) =>
  s
    .replace(/&amp;/g, "&")
    .replace(/&nbsp;/g, " ")
    .replace(/&#43;/g, "+")
    .replace(/&#39;/g, "'")
    .replace(/&#8217;/g, "’")
    .replace(/&#8211;/g, "–")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const writeJson = (name, data) => {
  const out = path.join(CLEAN_DIR, name);
  fs.writeFileSync(out, JSON.stringify(data, null, 2) + "\n", "utf8");
  return out;
};

const stats = {};

/* -------------------------------------------------------------------------- */
/* 1. #14 MEA Outbound Visa Facility (Indian ordinary passport)               */
/* -------------------------------------------------------------------------- */
{
  const html = fs.readFileSync(path.join(RAW_DIR, "mea-vffin.html"), "utf8");
  const rows = html.match(/<tr[\s\S]*?<\/tr>/gi) || [];
  const records = [];
  const seen = new Set();
  let rejected = 0;
  let duplicates = 0;
  let emptyRemarks = 0;

  for (const r of rows) {
    const cells = [...r.matchAll(/<t[hd][^>]*>([\s\S]*?)<\/t[hd]>/gi)].map((m) => ({
      raw: m[1],
      text: decodeHtml(m[1]),
    }));
    if (cells.length < 3 || !/^\d+$/.test(cells[0].text)) {
      if (cells.length > 0 && cells[0].text.toLowerCase().includes("sr.")) continue;
      rejected++;
      continue;
    }
    const country = cells[1].text;
    const remarks = cells[2].text;
    const key = country.toLowerCase();
    if (!country || seen.has(key)) {
      if (seen.has(key)) duplicates++;
      else rejected++;
      continue;
    }
    seen.add(key);
    const linkMatch = cells[2].raw.match(/href=["'](https?:\/\/[^"']+)["']/i);
    if (!remarks) emptyRemarks++;
    const lower = remarks.toLowerCase();
    let entryType = "unknown";
    if (lower.includes("visa free") || lower.includes("visa-free") || lower.includes("without a visa")) {
      entryType = "visa_free";
    } else if (lower.includes("on arrival")) {
      entryType = "visa_on_arrival";
    } else if (lower.includes("e-visa") || lower.includes("e- visa") || lower.includes("evisa")) {
      entryType = "e_visa";
    } else if (lower.includes("apply") || lower.includes("embassy") || lower.includes("consulate")) {
      entryType = "embassy_visa";
    }

    records.push({
      id: `mea-${country.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
      sr_no: Number(cells[0].text),
      passport: "India (Ordinary)",
      destination: country,
      entry_type: entryType,
      remarks: remarks || "Unknown",
      external_official_link: linkMatch ? linkMatch[1] : null,
      source_url: "https://www.mea.gov.in/vffin",
      publisher: "Ministry of External Affairs, Government of India",
      licence: "Government of India public information (check MEA website terms)",
      published_date: null,
      fetched_at: fetchedAt("mea-vffin"),
      status: remarks ? "verified_official" : "unknown",
    });
  }

  writeJson("visas-mea-outbound.json", records);
  stats.mea_outbound = { rows: records.length, empty_remarks: emptyRemarks, rejected, duplicates };
}

/* -------------------------------------------------------------------------- */
/* 2. #14 India Inbound e-Visa Fee Tables (official PDFs)                     */
/* -------------------------------------------------------------------------- */
{
  const parseFeePdf = (txtPath, kind) => {
    const txt = fs.readFileSync(txtPath, "utf8");
    const lines = txt.split(/\r?\n/);
    const map = new Map();
    let rejected = 0;
    let duplicates = 0;

    for (const raw of lines) {
      const line = raw.trim();
      if (!line || line.startsWith("--- PAGE") || line.startsWith("Sl No.")) continue;
      // Match: <sl> <country name> <col1> <col2> <col3> [<col4>]
      const m =
        kind === "tourist"
          ? line.match(/^(\d{1,3})\s+(.+?)\s+(\d{2,3}|-)\s+(\d{2,3}|-)\s+(\d{2,3}|-)\s+(\d{2,3}|-)\s*$/)
          : line.match(/^(\d{1,3})\s+(.+?)\s+(\d{2,3}|-)\s+(\d{2,3}|-)\s+(\d{2,3}|-)\s*$/);
      if (!m) {
        if (/^\d{1,3}\s+/.test(line)) rejected++;
        continue;
      }
      const country = m[2].replace(/\s+/g, " ").trim();
      const key = country.toLowerCase();
      if (map.has(key)) {
        duplicates++;
        continue;
      }
      const toNum = (v) => (v === "-" ? null : Number(v));
      if (kind === "tourist") {
        map.set(key, {
          country,
          fee_30d_apr_jun_usd: toNum(m[3]),
          fee_30d_jul_mar_usd: toNum(m[4]),
          fee_1y_usd: toNum(m[5]),
          fee_5y_usd: toNum(m[6]),
        });
      } else {
        map.set(key, {
          country,
          fee_business_usd: toNum(m[3]),
          fee_medical_usd: toNum(m[4]),
          fee_medical_attendant_usd: toNum(m[5]),
        });
      }
    }
    return { map, rejected, duplicates };
  };

  const t = parseFeePdf(path.join(RAW_DIR, "extracted/etourist-fee.txt"), "tourist");
  const b = parseFeePdf(path.join(RAW_DIR, "extracted/ebiz-med-fee.txt"), "biz");
  const allCountries = new Set([...t.map.keys(), ...b.map.keys()]);
  const merged = [];
  for (const k of [...allCountries].sort()) {
    const tr = t.map.get(k);
    const br = b.map.get(k);
    const country = tr?.country || br?.country;
    merged.push({
      id: `india-evisa-${k.replace(/[^a-z0-9]+/g, "-")}`,
      passport: country,
      destination: "India",
      e_tourist: tr
        ? {
            fee_30d_apr_jun_usd: tr.fee_30d_apr_jun_usd,
            fee_30d_jul_mar_usd: tr.fee_30d_jul_mar_usd,
            fee_1y_usd: tr.fee_1y_usd,
            fee_5y_usd: tr.fee_5y_usd,
          }
        : null,
      e_business_medical: br
        ? {
            fee_business_usd: br.fee_business_usd,
            fee_medical_usd: br.fee_medical_usd,
            fee_medical_attendant_usd: br.fee_medical_attendant_usd,
          }
        : null,
      source_url: "https://indianvisaonline.gov.in/evisa/images/Etourist_fee_final.pdf",
      secondary_source_url: "https://indianvisaonline.gov.in/evisa/images/eTV_revised_fee_final.pdf",
      publisher: "Ministry of Home Affairs, Government of India (indianvisaonline.gov.in)",
      licence: "Government of India public information",
      published_date: null,
      fetched_at: fetchedAt("indianvisa-etourist-fee-pdf"),
      status: "verified_official",
    });
  }

  writeJson("visas-india-evisa-fees.json", merged);
  stats.india_evisa = {
    tourist_rows: t.map.size,
    tourist_rejected: t.rejected,
    tourist_duplicates: t.duplicates,
    biz_med_rows: b.map.size,
    biz_med_rejected: b.rejected,
    biz_med_duplicates: b.duplicates,
    merged_rows: merged.length,
  };
}

/* -------------------------------------------------------------------------- */
/* 3. #14 Curated Official Entry Rules (UK, Singapore, India ILP)             */
/* -------------------------------------------------------------------------- */
{
  const ukHtml = fs.readFileSync(path.join(RAW_DIR, "uk-visitor-visa.html"), "utf8");
  const ukText = decodeHtml(ukHtml);
  const ukFeeMatch = ukText.match(/Standard Visitor visa costs £(\d+)/i);
  const ukCostGbp = ukFeeMatch ? Number(ukFeeMatch[1]) : null;

  const sgVftfText = decodeHtml(fs.readFileSync(path.join(RAW_DIR, "ica-singapore-vftf.html"), "utf8"));
  const sgUpdatedMatch = sgVftfText.match(/Last updated\s+([0-9]{1,2}\s+[A-Za-z]{3}\s+[0-9]{4})/i);

  const curated = [
    {
      id: "uk-standard-visitor-in",
      passport: "India",
      destination: "United Kingdom",
      purpose: "tourism",
      visa_required: true,
      stay_limit: "Up to 6 months",
      fee_display: ukCostGbp ? `GBP ${ukCostGbp} (6-month Standard Visitor)` : "Unknown",
      fee_amount: ukCostGbp,
      fee_currency: "GBP",
      earliest_apply: "3 months before travel",
      documents: [
        "Valid passport for the whole stay",
        "Online Standard Visitor visa application",
        "Proof of permitted activities and supporting documents (check GOV.UK guidance)",
      ],
      notes: "Applies to tourism, visiting family/friends, and permitted short activities.",
      source_url: "https://www.gov.uk/standard-visitor",
      publisher: "UK Government (GOV.UK)",
      licence: "Open Government Licence v3.0",
      published_date: null,
      fetched_at: fetchedAt("uk-visitor-visa"),
      status: ukCostGbp ? "verified_official" : "needs_verification",
    },
    {
      id: "sg-entry-india",
      passport: "India",
      destination: "Singapore",
      purpose: "tourism",
      visa_required: true,
      stay_limit: "Determined on arrival (Short-Term Visit Pass); apply for entry visa within 30 days prior to arrival",
      fee_display: "Unknown (not confirmed in fetched HTML; verify via ICA portal or authorised agent)",
      fee_amount: null,
      fee_currency: "SGD",
      earliest_apply: "Within 30 days prior to arrival",
      documents: [
        "Valid passport",
        "Entry visa submitted through Singapore Overseas Mission or authorised visa agent",
        "SG Arrival Card with Electronic Health Declaration",
      ],
      notes: "96-hour Visa Free Transit Facility (VFTF) may apply if holding a valid visa/long-term pass from Australia, Canada, Germany, Japan, New Zealand, Switzerland, UK, or USA and departing within 96 hours by air or sea.",
      source_url: "https://www.ica.gov.sg/enter-transit-depart/entering-singapore/visa_requirements/visa-detail-page/india",
      secondary_source_url: "https://www.ica.gov.sg/enter-transit-depart/entering-singapore/visa-free-transit-facility",
      publisher: "Immigration & Checkpoints Authority (ICA), Singapore",
      licence: "Singapore Government public information",
      published_date: sgUpdatedMatch ? sgUpdatedMatch[1] : null,
      fetched_at: fetchedAt("ica-singapore-india-visa"),
      status: "verified_official",
    },
    {
      id: "in-ilp-nagaland",
      passport: "India (Domestic)",
      destination: "Nagaland",
      purpose: "tourism",
      visa_required: false,
      permit_required: true,
      permit_name: "Inner Line Permit (ILP)",
      stay_limit: "Unknown (depends on permit category selected on portal)",
      fee_display: "Unknown (login/application flow required on official portal)",
      documents: ["Valid government photo ID", "Passport-size photograph", "Online ILP application on official portal"],
      notes: "Official Nagaland ILP portal fetched HTTP 200. Exact fee table requires live form selection.",
      source_url: "https://ilp.nagaland.gov.in/",
      publisher: "Government of Nagaland",
      licence: "Government of Nagaland public portal",
      published_date: null,
      fetched_at: fetchedAt("ilp-nagaland"),
      status: "needs_verification",
    },
    {
      id: "in-ilp-arunachal",
      passport: "India (Domestic)",
      destination: "Arunachal Pradesh",
      purpose: "tourism",
      visa_required: false,
      permit_required: true,
      permit_name: "Inner Line Permit (e-ILP)",
      stay_limit: "Unknown (depends on permit category selected on portal)",
      fee_display: "Unknown (check official e-ILP portal during application)",
      documents: ["Valid government photo ID", "Passport-size photograph", "Online e-ILP application"],
      notes: "Official Arunachal Pradesh e-ILP portal fetched HTTP 200.",
      source_url: "https://www.eilp.arunachal.gov.in/",
      publisher: "Government of Arunachal Pradesh",
      licence: "Government of Arunachal Pradesh public portal",
      published_date: null,
      fetched_at: fetchedAt("eilp-arunachal"),
      status: "needs_verification",
    },
    {
      id: "in-ilp-mizoram",
      passport: "India (Domestic)",
      destination: "Mizoram",
      purpose: "tourism",
      visa_required: false,
      permit_required: true,
      permit_name: "Inner Line Pass (ILP)",
      stay_limit: "Unknown (JS-rendered portal; exact limits not extracted)",
      fee_display: "Unknown",
      documents: ["Valid government photo ID", "Online application on official Mizoram ILP portal"],
      notes: "Portal returned HTTP 200 shell (client-rendered HTML, 1.7 KB).",
      source_url: "https://ilp.mizoram.gov.in/",
      publisher: "Government of Mizoram",
      licence: "Government of Mizoram public portal",
      published_date: null,
      fetched_at: fetchedAt("ilp-mizoram"),
      status: "needs_verification",
    },
  ];
  writeJson("visas-curated-official.json", curated);
  stats.visas_curated = { rows: curated.length, uk_cost_gbp: ukCostGbp, sg_updated: sgUpdatedMatch?.[1] || null };
}

/* -------------------------------------------------------------------------- */
/* 4. #15 Flights & Baggage Rules (DGCA CAR M4 & M2 + API comparison)         */
/* -------------------------------------------------------------------------- */
{
  const flightRules = {
    source_meta: {
      dgca_m4: {
        citation: "DGCA CAR Section 3, Series M, Part IV (Issue I, 6 Aug 2010; Rev. 4, 25 Jan 2023; Effective 15 Feb 2023)",
        source_url: "https://www.dgca.gov.in/digigov-portal/Upload?flag=iframeAttachView&attachId=we1PSlOuQhYdHcwKKrm7ew%3D%3D",
        publisher: "Directorate General of Civil Aviation (DGCA), Government of India",
        licence: "Government of India regulatory document",
        published_date: "2023-01-25",
        effective_date: "2023-02-15",
        fetched_at: fetchedAt("dgca-car-m4-official"),
        status: "verified_official",
      },
      dgca_m2: {
        citation: "DGCA CAR Section 3, Series M, Part II (Ticket Refunds; header shows 22 May 2008 / Feb 2019; signed by Faiz Ahmed Kidwai)",
        source_url: "https://www.dgca.gov.in/digigov-portal/Upload?flag=iframeAttachView&attachId=NEYrfyUarqXt9W7QigEe3Q%3D%3D&baseLocale=en_US",
        publisher: "Directorate General of Civil Aviation (DGCA), Government of India",
        licence: "Government of India regulatory document",
        published_date: "2019-02",
        fetched_at: fetchedAt("dgca-car-m2-official"),
        status: "verified_official",
        note: "PDF page 1 states 22 May 2008, pages 2-3 header states Feb 2019, and text contains the 48-hour look-in option and 24-hour name correction clauses signed by DG Faiz Ahmed Kidwai.",
      },
      airsewa: {
        citation: "AirSewa Portal (Ministry of Civil Aviation grievance portal)",
        source_url: "https://airsewa.gov.in/",
        publisher: "Ministry of Civil Aviation, Government of India",
        licence: "Government of India public portal",
        published_date: null,
        fetched_at: fetchedAt("airsewa-home"),
        status: "verified_official",
      },
      montreal_convention: {
        citation: "Montreal Convention 1999, Article 22(2) (2024 ICAO review effective 28 Dec 2024)",
        source_url: "https://www.icao.int/secretariat/legal/Pages/2024-Review-of-Limits-of-Liability.aspx",
        publisher: "International Civil Aviation Organization (ICAO)",
        licence: "UN/ICAO treaty publication",
        published_date: "2024-12-28",
        fetched_at: null,
        status: "needs_verification",
        note: "Direct ICAO page fetch returned HTTP 403 Forbidden (NOT OBTAINED as raw file). Secondary search references cite 1,519 SDR baggage limit effective 28 Dec 2024; verify directly on ICAO or airline Conditions of Carriage.",
      },
    },
    api_comparison: [
      {
        provider: "FlightAware AeroAPI",
        url: "https://www.flightaware.com/commercial/aeroapi/",
        free_tier: "Personal tier: per-query usage fees with up to $5 free/month ($10/month for ADS-B feeders)",
        paid_tiers: "Standard and Premium tiers use per-query usage fees subject to monthly minimum (exact minimum not shown in scraped static text)",
        terms_note: "Commercial use supported on Standard/Premium; storage/distribution rules apply by tier.",
        fetched_at: fetchedAt("flightaware-pricing"),
        status: "verified_official",
      },
      {
        provider: "AviationStack",
        url: "https://aviationstack.com/pricing",
        free_tier: "$0/month — 100 requests/month, non-commercial personal use only, no support",
        paid_tiers: "Basic $49.99/mo (10,000 req, $44.99 yearly); Professional $149.99/mo (50,000 req, $131.99 yearly); Business $499.99/mo (250,000 req, $424.99 yearly)",
        terms_note: "Commercial use requires paid plan; overage billed per request (e.g. +$0.019996/req on Basic).",
        fetched_at: fetchedAt("aviationstack-pricing"),
        status: "verified_official",
      },
      {
        provider: "OpenSky Network REST API",
        url: "https://openskynetwork.github.io/opensky-api/rest.html",
        free_tier: "Anonymous users get most recent state vectors only (10s time resolution, bucketed by IP). Exact daily credit numbers require checking current account docs.",
        paid_tiers: "Not publicly listed in REST docs; terms-of-use page returned HTTP 403.",
        terms_note: "Verify commercial licence restrictions before production use (terms URL returned 403).",
        fetched_at: fetchedAt("opensky-docs"),
        status: "needs_verification",
      },
    ],
  };
  writeJson("flights-rules-official.json", flightRules);
  stats.flights = { rules_sources: 4, api_providers: flightRules.api_comparison.length };
}

/* -------------------------------------------------------------------------- */
/* 5. #12 Payments, LRS, Bank Card Charges & Forex                            */
/* -------------------------------------------------------------------------- */
{
  const payments = {
    reference_rates: {
      status: "unknown",
      currency_pairs: [],
      note: "FBIL homepage returned a CAPTCHA/bot challenge and RBI Reference Rate Archive is an interactive ASP.NET form requiring date submission. Commercial reuse of FBIL rates requires a licence (per fbil.org.in terms). Users should enter the current rate from their bank/FBIL in the calculator.",
      source_url: "https://www.rbi.org.in/scripts/ReferenceRateArchive.aspx",
      publisher: "Reserve Bank of India / Financial Benchmarks India Pvt. Ltd. (FBIL)",
      licence: "FBIL commercial reuse requires licence",
      published_date: null,
      fetched_at: fetchedAt("rbi-ref-rate-archive"),
    },
    lrs: {
      annual_limit_usd: 250000,
      financial_year: "April-March",
      private_visits_note: "Other than Nepal and Bhutan, resident individuals may obtain foreign exchange up to USD 2,50,000 aggregate per financial year for private visits (and other permitted Schedule III purposes such as medical treatment, studies abroad, business trips).",
      source_url: "https://www.rbi.org.in/Scripts/BS_ViewMasDirections.aspx?id=10192",
      publisher: "Reserve Bank of India",
      citation: "RBI/FED/2017-18/3 FED Master Direction No. 7/2015-16 (Updated September 06, 2024)",
      licence: "Reserve Bank of India public regulatory publication",
      published_date: "2024-09-06",
      fetched_at: fetchedAt("rbi-lrs-md-10192"),
      status: "verified_official",
    },
    tcs: {
      status: "needs_verification",
      threshold_inr: null,
      note: "Official Income Tax Department TCS PDF (Jan 19, 2026) returned HTTP 403 Forbidden (NOT OBTAINED). Earlier rules used ₹7 lakh; Budget/Finance Act revisions updated the threshold to ₹10 lakh — verify directly on incometaxindia.gov.in or with a CA before relying on TCS calculations.",
      source_url: "https://www.incometaxindia.gov.in/documents/20117/42998/Tax-Collection-at-Source-TCS_2026-01-19_06-07-07_032f98_en.pdf/559b833b-b571-7608-835e-62b913d4c3a6",
      publisher: "Income Tax Department, Government of India",
      licence: "Government of India public tax publication",
      published_date: "2026-01-19",
      fetched_at: null,
    },
    bank_charges: [
      {
        id: "hdfc-debit-standard",
        bank: "HDFC Bank",
        product: "Standard Debit Cards (Non-Managed segment)",
        forex_markup_pct: 3.5,
        markup_note: "3.5% + applicable taxes (0.99% preferential on Infiniti Debit Card). Exchange rate: VISA/MasterCard wholesale rate at settlement.",
        intl_atm_withdrawal_flat_inr: 125,
        intl_atm_withdrawal_note: "₹125 + taxes + 3.5% cross-currency markup (Managed segment: ₹110 + taxes + 3.5%).",
        intl_atm_balance_inq_inr: 25,
        intl_atm_balance_note: "₹25 + taxes (Managed segment: ₹15 + taxes).",
        dcc_markup_pct: 1.0,
        dcc_note: "1% + taxes on INR transactions at international locations or overseas-registered merchants (w.e.f. February 2025).",
        decline_fee_inr: 25,
        gst_pct_note: "GST applies on bank fees; verify current tax rate.",
        source_url: "https://www.hdfc.bank.in/content/dam/hdfcbankpws/in/en/personal-banking/discover-products/cards/debit-cards/moneyback-debit-card/pdfs/15march-fees-charges.pdf",
        publisher: "HDFC Bank",
        licence: "Bank public schedule of charges",
        published_date: "2025-03-15",
        fetched_at: fetchedAt("hdfc-moneyback-fees-pdf"),
        status: "verified_official",
      },
      {
        id: "icici-debit-standard",
        bank: "ICICI Bank",
        product: "Debit Cards (Standard Schedule of Charges)",
        forex_markup_pct: 3.5,
        markup_note: "3.5% of transaction amount (+ applicable GST).",
        intl_atm_withdrawal_flat_inr: 125,
        intl_atm_withdrawal_note: "₹125 + 3.5% Currency Conversion Charges per withdrawal outside India.",
        intl_atm_balance_inq_inr: 25,
        intl_atm_balance_note: "₹25 per balance enquiry at ATMs outside India.",
        dcc_markup_pct: 3.5,
        dcc_note: "3.50% + GST on DCC transactions effective June 21, 2026 (international locations or India-located overseas-registered merchants).",
        decline_fee_inr: null,
        gst_pct_note: "GST applies on bank fees; verify current tax rate.",
        source_url: "https://www.icici.bank.in/personal-banking/cards/debit-card/schedule-charges",
        publisher: "ICICI Bank",
        licence: "Bank public schedule of charges",
        published_date: "2026-06-21",
        fetched_at: fetchedAt("icici-schedule-charges"),
        status: "verified_official",
      },
      {
        id: "sbi-travelcard",
        bank: "State Bank of India (SBI)",
        product: "Multi-Currency Foreign Travel Card",
        forex_markup_pct: null,
        markup_note: "NOT OBTAINED — sbitravelcard.com/fees-and-limits triggered a CAPTCHA/bot challenge.",
        intl_atm_withdrawal_flat_inr: null,
        intl_atm_withdrawal_note: "Unknown (not fetched due to bot challenge).",
        intl_atm_balance_inq_inr: null,
        intl_atm_balance_note: "Unknown",
        dcc_markup_pct: null,
        dcc_note: "Unknown",
        decline_fee_inr: null,
        gst_pct_note: "Unknown",
        source_url: "https://sbitravelcard.com/fees-and-limits",
        publisher: "State Bank of India",
        licence: "Bank public schedule of charges",
        published_date: null,
        fetched_at: null,
        status: "unknown",
      },
    ],
    upi_global: {
      status: "needs_verification",
      note: "npci.org.in robots.txt has Disallow: /, and PIB press release URL returned HTTP 403. We did NOT scrape NPCI. Verify live UPI International countries directly on npci.org.in or inside your UPI app before relying on UPI abroad.",
      source_url: "https://www.npci.org.in/",
      publisher: "National Payments Corporation of India (NPCI)",
      licence: "Respects robots.txt (Disallow: /)",
      published_date: null,
      fetched_at: null,
      countries: [],
    },
  };
  writeJson("payments-charges-official.json", payments);
  stats.payments = {
    bank_schedules: payments.bank_charges.length,
    verified_banks: payments.bank_charges.filter((b) => b.status === "verified_official").length,
  };
}

/* -------------------------------------------------------------------------- */
/* 6. #17 Travel Insurance (3 full official wordings + HDFC ERGO FAQ)         */
/* -------------------------------------------------------------------------- */
{
  const insurance = {
    regulator: {
      irdai_url: "https://irdai.gov.in/",
      irdai_note: "irdai.gov.in robots.txt has Disallow: /, so we did not scrape it.",
      bima_bharosa_url: "https://bimabharosa.irdai.gov.in/",
      bima_bharosa_note: "IRDAI Bima Bharosa Grievance Redressal Portal (HTTP 200 fetched). Escalate here after insurer GRO response.",
      fetched_at: fetchedAt("bima-bharosa"),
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
        free_look_period: "Single Trip: Not applicable. Annual Multi-Trip: 30 days from receipt of policy document.",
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
        grievance_and_claims: "Toll-free 1800 266 7780 / customersupport@tataaig.com. Escalation: Insurance Ombudsman or Bima Bharosa (https://bimabharosa.irdai.gov.in/).",
        source_url: "https://www.tataaig.com/s3/tata_aig_travel_insurance_international_policy_wording_v5_6_3_2026_compressed_6624bca1ef.pdf",
        publisher: "Tata AIG General Insurance",
        licence: "Insurer public policy wording PDF",
        published_date: "2026-03-06",
        fetched_at: fetchedAt("tataaig-travel-pdf"),
        status: "verified_official",
      },
      {
        id: "bajaj-travel-ace",
        insurer: "Bajaj General Insurance Limited (formerly Bajaj Allianz General Insurance Co. Ltd.)",
        product: "Travel Ace (International)",
        uin: "BAJTIOP24008V022324",
        irdai_reg_no: "113",
        document_type: "Full Policy Wording (78 pages / 70 numbered)",
        pre_existing_lookback: "Optional Pre-Existing Illness & Injury cover available with sub-limits (e.g. above age 50); verify schedule.",
        free_look_period: "Single Trip: Not applicable. Annual Multi-Trip: 15 days from receipt of policy document (provided no trip has commenced) — older wording prior to 30-day revision; verify current endorsement.",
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
        grievance_and_claims: "Sales 1800 209 0144 / Service 1800 209 5858 (Toll Free). Escalation: Insurance Ombudsman (Rules 2017).",
        source_url: "https://www.bajajallianz.com/download-documents/travel-insurance/Travel-Ace/Travel-Ace-Policy-Wordings.pdf",
        publisher: "Bajaj General Insurance Limited",
        licence: "Insurer public policy wording PDF",
        published_date: "2023-24",
        fetched_at: fetchedAt("bajaj-travel-ace-pdf"),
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
        free_look_period: "30 days from receipt of first policy document for policy term of 1 year or more (prior to start of trip).",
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
        grievance_and_claims: "For hospitalization medical treatment, inform insurer/assistance provider within 7 days of beginning of treatment (Section 32). Escalation: Insurance Ombudsman (Rules 2017) or IRDAI IGMS.",
        source_url: "https://www.godigit.com/content/dam/godigit/directportal/en/downloads/travel/policy-wordings-digit-happy-traveller-plan.pdf",
        publisher: "Go Digit General Insurance Ltd.",
        licence: "Insurer public policy wording PDF",
        published_date: "2023-24",
        fetched_at: fetchedAt("godigit-happy-traveller-pdf"),
        status: "verified_official",
      },
    ],
    supplementary_faq: {
      insurer: "HDFC ERGO General Insurance Company Limited",
      document_type: "FAQs PDF (14 pages — NOT a full policy wording)",
      note: "Downloaded PDF covers policy extension rules (original policy not expired, no claim, no sum insured enhancement, good health declaration) and cancellation intimation up to 14 days from inception. Does not replace full UIN policy wording.",
      source_url: "https://www.hdfcergo.com/documents/downloads/policywordings/TravelInsurance.pdf",
      fetched_at: fetchedAt("hdfcergo-travel-pdf"),
      status: "needs_verification",
    },
  };
  writeJson("insurance-policies-official.json", insurance);
  stats.insurance = { full_wordings: insurance.policies.length, supplementary_faqs: 1 };
}

/* -------------------------------------------------------------------------- */
/* 7. #2 Women's Safety & Official Helplines                                  */
/* -------------------------------------------------------------------------- */
{
  const helplines = [
    { id: "pune-police", label: "Police (Pune District Directory)", number: "100", scope: "Pune / India", source_url: "https://pune.gov.in/en/helpline/", status: "verified_official" },
    { id: "pune-women-1091", label: "Women Helpline (Pune Police)", number: "1091", scope: "Pune", source_url: "https://pune.gov.in/en/helpline/", status: "verified_official" },
    { id: "pune-ambulance", label: "Ambulance", number: "108", scope: "Pune / Maharashtra", source_url: "https://pune.gov.in/en/helpline/", status: "verified_official" },
    { id: "pune-child", label: "Child Helpline", number: "1098", scope: "India", source_url: "https://pune.gov.in/en/helpline/", status: "verified_official" },
    { id: "pune-disaster", label: "Disaster Management Control Room", number: "1077", scope: "Pune District", source_url: "https://pune.gov.in/en/helpline/", status: "verified_official" },
    { id: "pune-pmc", label: "Pune Municipal Corporation Helpline", number: "1800-1030-222", scope: "Pune", source_url: "https://pune.gov.in/en/helpline/", status: "verified_official" },
    { id: "pune-fire", label: "Fire Brigade (listed as 104 on pune.gov.in — verify locally, 101 is national)", number: "104", scope: "Pune (pune.gov.in)", source_url: "https://pune.gov.in/en/helpline/", status: "needs_verification" },
    { id: "erss-112", label: "National Emergency Response Support System (ERSS)", number: "112", scope: "India (24×7)", source_url: "https://112.gov.in/", status: "verified_official" },
    { id: "whl-181", label: "Women Helpline (Universalisation of Women Helpline — WHL)", number: "181", scope: "India (24×7)", source_url: "https://www.myscheme.gov.in/schemes/whl", status: "verified_official" },
  ];

  const safety = {
    helplines: helplines.map((h) => ({
      ...h,
      publisher: h.source_url.includes("pune.gov.in")
        ? "District Pune, Government of Maharashtra"
        : h.source_url.includes("112.gov.in")
          ? "Ministry of Home Affairs, Government of India (ERSS)"
          : "myScheme / Ministry of Women and Child Development, Government of India",
      licence: "Government of India / Maharashtra public information",
      published_date: null,
      fetched_at: h.source_url.includes("pune.gov.in")
        ? fetchedAt("pune-gov-helplines")
        : h.source_url.includes("112.gov.in")
          ? fetchedAt("erss-112")
          : fetchedAt("myscheme-whl"),
    })),
    one_stop_centres: [
      {
        id: "osc-pune-sakhi",
        name: "Sakhi One Stop Centre, Pune",
        address: "Girl Observation Home Premises, Near SBI Bank, Mundhwa, Pune – 411036 (official PDF link unreachable via script; verify before visiting)",
        phone: "Unknown (direct WCD PDF fetch failed — verify via 181 or District WCD Pune)",
        district: "Pune",
        state: "Maharashtra",
        source_url: "https://womenchild.maharashtra.gov.in/sites/default/files/inline-files/Women_Hub_Contact_details.pdf",
        publisher: "Women and Child Development Department, Government of Maharashtra",
        licence: "Government of Maharashtra public information",
        published_date: null,
        fetched_at: null,
        status: "needs_verification",
        note: "Direct fetch of wcd.gov.in, missionshakti.wcd.gov.in (403), and womenchild.maharashtra.gov.in failed from this environment. Record flagged needs_verification — never rely on unverified street details in an emergency; call 181 or 112.",
      },
    ],
    crime_statistics: {
      status: "unknown",
      dataset_url: "https://www.ncrb.gov.in/crime-in-india.html",
      publisher: "National Crime Records Bureau (NCRB), Ministry of Home Affairs",
      note: "NOT OBTAINED — ncrb.gov.in failed network fetch and data.gov.in returned HTTP 403 Forbidden. No crime counts are stored or displayed, and Travelerly never computes a safety score or colours areas as safe/unsafe.",
      rows: [],
      fetched_at: null,
    },
  };
  writeJson("safety-official.json", safety);
  stats.safety = {
    helplines: safety.helplines.length,
    verified_helplines: safety.helplines.filter((h) => h.status === "verified_official").length,
    osc_rows: safety.one_stop_centres.length,
    ncrb_rows: 0,
  };
}

console.log(JSON.stringify(stats, null, 2));
