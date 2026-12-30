import type { FlightSourceKey, FlightSourceRecord } from "../types";

export const FLIGHT_RULES_STALE_DAYS = 30;

export const AIRSEWA_PORTAL_URL = "https://airsewa.gov.in/";

export const FLIGHT_OFFICIAL_SOURCES: Record<FlightSourceKey, FlightSourceRecord> = {
  dgca_m4: {
    id: "dgca_m4",
    citation:
      "DGCA CAR Section 3, Series M, Part IV (Issue I, 6 Aug 2010; Rev. 4, 25 Jan 2023; Effective 15 Feb 2023)",
    sourceUrl:
      "https://www.dgca.gov.in/digigov-portal/Upload?flag=iframeAttachView&attachId=we1PSlOuQhYdHcwKKrm7ew%3D%3D",
    publisher: "Directorate General of Civil Aviation (DGCA), Government of India",
    licence: "Government of India regulatory document",
    publishedDate: "2023-01-25",
    effectiveDate: "2023-02-15",
    fetchedAt: "2026-12-26T14:05:31.001Z",
    status: "verified_official",
  },
  dgca_m2: {
    id: "dgca_m2",
    citation:
      "DGCA CAR Section 3, Series M, Part II (Ticket Refunds; header shows 22 May 2008 / Feb 2019; signed by Faiz Ahmed Kidwai)",
    sourceUrl:
      "https://www.dgca.gov.in/digigov-portal/Upload?flag=iframeAttachView&attachId=NEYrfyUarqXt9W7QigEe3Q%3D%3D&baseLocale=en_US",
    publisher: "Directorate General of Civil Aviation (DGCA), Government of India",
    licence: "Government of India regulatory document",
    publishedDate: "2019-02",
    fetchedAt: "2026-12-26T14:05:51.701Z",
    status: "verified_official",
    note: "PDF page 1 header states 22 May 2008 while pages 2-3 state Feb 2019, and text contains 48-hour look-in and 24-hour name correction clauses signed by DG Faiz Ahmed Kidwai. Verify direct-booking and departure lead-time applicability on DGCA before relying on look-in or name-correction clauses.",
  },
  airsewa: {
    id: "airsewa",
    citation: "AirSewa Portal (Ministry of Civil Aviation grievance portal)",
    sourceUrl: AIRSEWA_PORTAL_URL,
    publisher: "Ministry of Civil Aviation, Government of India",
    licence: "Government of India public portal",
    publishedDate: null,
    fetchedAt: "2026-12-26T14:03:19.289Z",
    status: "verified_official",
  },
  montreal_convention: {
    id: "montreal_convention",
    citation:
      "Montreal Convention 1999, Article 22(2) (2024 review, effective 28 Dec 2024 — published by Canadian Transportation Agency)",
    sourceUrl: "https://otc-cta.gc.ca/eng/limits-liability-passengers-and-goods",
    publisher: "Canadian Transportation Agency (Government of Canada regulator) / ICAO treaty",
    licence: "Government public regulatory notice",
    publishedDate: "2024-12-27",
    effectiveDate: "2024-12-28",
    fetchedAt: "2026-12-26T18:57:00.000Z",
    status: "verified_official",
    note: "Verified from official Canadian Transportation Agency table: checked/unchecked baggage cap is 1,519 SDR per passenger (Article 22(2)) and passenger delay cap is 6,303 SDR (Article 22(1)), effective 28 Dec 2024. Actual SDR-to-INR value depends on IMF daily exchange rates.",
  },
  sansad_baggage_2026: {
    id: "sansad_baggage_2026",
    citation:
      "Lok Sabha Unstarred Question No. 3446 (12 March 2026) — Ministry of Civil Aviation reply on baggage liability",
    sourceUrl:
      "https://sansad.in/getFile/lsapps/loksabhaquestions/annex/187/AU3446_7Wo3BC.pdf?source=lsapps",
    publisher: "Parliament of India / Ministry of Civil Aviation (MoS Shri Murlidhar Mohol)",
    licence: "Official Parliamentary answer (public government record)",
    publishedDate: "2026-03-12",
    fetchedAt: "2026-12-30T14:30:00.000Z",
    status: "verified_official",
    note: "States domestic carrier liability caps of Rs. 20,000 per passenger for baggage (loss, delay, or damage) and Rs. 350/kg for cargo. Note: For international carriage, this March 2026 reply still cites the pre-review 1,131 SDR baggage cap (19 SDR/kg cargo), whereas ICAO's 2024 review effective 28 Dec 2024 raised the Montreal Convention ceiling to 1,519 SDR.",
  },
};
