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
    citation: "Montreal Convention 1999, Article 22(2) (2024 ICAO review)",
    sourceUrl:
      "https://www.icao.int/secretariat/legal/Pages/2024-Review-of-Limits-of-Liability.aspx",
    publisher: "International Civil Aviation Organization (ICAO)",
    licence: "UN/ICAO treaty publication",
    publishedDate: "2024-12-28",
    fetchedAt: null,
    status: "needs_verification",
    note: "Direct ICAO page fetch returned HTTP 403 Forbidden (not obtained as raw file). International baggage compensation limits are marked Needs verification and must be checked directly on ICAO or your airline's Conditions of Carriage.",
  },
};
