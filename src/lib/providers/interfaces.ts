// Future Phase 2+ provider interfaces.
// Keep implementations behind these adapters and ask before adding external APIs or paid services.

export interface HospitalRecordInput {
  externalId: string;
  name: string;
  address: string;
  city: string;
  state: string;
  lat: number;
  lng: number;
  sourceUrl: string;
}

/** Future adapter for data.gov.in hospital directory (NOT wired in Phase 1). */
export interface HospitalDirectoryProvider {
  readonly name: string;
  fetchByCity(city: string): Promise<HospitalRecordInput[]>;
}

/** Future adapter for Bhashini translation API (NOT wired in Phase 1). */
export interface TranslationProvider {
  readonly name: string;
  translate(text: string, fromLang: string, toLang: string): Promise<string>;
}

/** Future adapter for AI Travel Assistant (NOT wired in Phase 1). */
export interface AssistantProvider {
  readonly name: string;
  answer(prompt: string, contextPlaceIds: string[]): Promise<{ reply: string; citedPlaceIds: string[] }>;
}

export const unconfiguredHospitalProvider: HospitalDirectoryProvider = {
  name: "data.gov.in (not configured in Phase 1)",
  async fetchByCity() {
    throw new Error("Hospital directory provider is planned for Phase 3.");
  },
};

export const unconfiguredTranslationProvider: TranslationProvider = {
  name: "Bhashini (not configured in Phase 1)",
  async translate() {
    throw new Error("Translation provider is planned for Phase 4.");
  },
};

export const unconfiguredAssistantProvider: AssistantProvider = {
  name: "AI Assistant (not configured in Phase 1)",
  async answer() {
    throw new Error("Assistant provider is planned for Phase 5.");
  },
};
