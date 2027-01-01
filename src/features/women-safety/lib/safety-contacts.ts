export interface TrustedContactInput {
  id: string;
  name: string;
  phone: string;
  relation: string;
}

const EMERGENCY_TRIGGERS: readonly string[] = [
  "112",
  "181",
  "100",
  "108",
  "1930",
  "emergency",
  "ambulance",
  "call police",
  "stalking",
  "following me",
  "assault",
  "bachao",
  "madad chahiye",
  "police bulao",
  "बचाओ",
  "आपातकाल",
  "वाचवा",
  "मदत करा",
  "पोलीस बोलवा",
];

/**
 * Deterministic multilingual emergency keyword check (never relies on an ML model).
 * Always surfaces 112/181 immediately when matched.
 */
export function detectEmergencyTrigger(text: string): string | null {
  const lower = text.trim().toLowerCase();
  if (!lower) return null;
  for (const phrase of EMERGENCY_TRIGGERS) {
    if (lower.includes(phrase.toLowerCase())) {
      return phrase;
    }
  }
  return null;
}

export function normalizeTrustedPhone(raw: string): string {
  return raw.replace(/[^\d+\-\s()]/g, "").trim();
}

export function parseTrustedContactsJson(jsonText: string): {
  ok: true;
  contacts: TrustedContactInput[];
} | { ok: false; error: string } {
  try {
    const parsed = JSON.parse(jsonText);
    if (!Array.isArray(parsed)) {
      return { ok: false, error: "Backup file must contain a JSON array of contacts." };
    }
    const valid: TrustedContactInput[] = [];
    for (const row of parsed.slice(0, 20)) {
      if (!row || typeof row !== "object") continue;
      const obj = row as Record<string, unknown>;
      const name = typeof obj.name === "string" ? obj.name.trim().slice(0, 80) : "";
      const phone = typeof obj.phone === "string" ? normalizeTrustedPhone(obj.phone).slice(0, 24) : "";
      const relation = typeof obj.relation === "string" ? obj.relation.trim().slice(0, 40) : "";
      if (name && phone.replace(/\D/g, "").length >= 3) {
        valid.push({
          id: typeof obj.id === "string" && obj.id.trim() ? obj.id.trim() : `tc-${Date.now()}-${valid.length}`,
          name,
          phone,
          relation,
        });
      }
    }
    if (valid.length === 0) {
      return { ok: false, error: "No valid contacts (name + phone) found in file." };
    }
    return { ok: true, contacts: valid };
  } catch {
    return { ok: false, error: "Could not read JSON file — make sure it is a valid Safar Go backup." };
  }
}

export function serializeTrustedContacts(contacts: readonly TrustedContactInput[]): string {
  return JSON.stringify(
    contacts.map(({ id, name, phone, relation }) => ({ id, name, phone, relation })),
    null,
    2,
  );
}
