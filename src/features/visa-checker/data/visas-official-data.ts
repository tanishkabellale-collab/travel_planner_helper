import type { CuratedVisaRecord, IndiaEvisaRecord, MeaOutboundRecord } from "../types";
import { CURATED_VISAS_DATA } from "./visas-curated-data";
import { INDIA_EVISA_FEES_DATA } from "./visas-evisa-data";
import { MEA_OUTBOUND_DATA } from "./visas-mea-data";

export const VISA_RULES_STALE_DAYS = 30;

export const MEA_VISA_FACILITY_URL = "https://www.mea.gov.in/vffin";
export const INDIA_EVISA_PORTAL_URL = "https://indianvisaonline.gov.in/evisa/tvoa.html";
export const INDIA_VISA_PORTAL_URL = "https://indianvisaonline.gov.in/";

export const MEA_OUTBOUND: readonly MeaOutboundRecord[] = MEA_OUTBOUND_DATA;
export const INDIA_EVISA_FEES: readonly IndiaEvisaRecord[] = INDIA_EVISA_FEES_DATA;
export const CURATED_VISAS: readonly CuratedVisaRecord[] = CURATED_VISAS_DATA;
