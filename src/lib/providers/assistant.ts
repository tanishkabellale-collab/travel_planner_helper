import type { PlaceSummary } from "../types";

export interface AssistantCitation {
  placeId: string;
  placeName: string;
  factKey: string;
  value: string;
  status: string;
}

export interface AssistantReply {
  mode: "verified_facts_engine" | "emergency_redirect" | "refused" | "unknown";
  reply: string;
  citations: AssistantCitation[];
}

const EMERGENCY_RE =
  /\b(emergency|ambulance|police|fire|assault|attacked|bleeding|heart attack|unconscious|chest pain|danger|kidnap|rape|suicide|self[- ]harm|help me now)\b/i;

const INJECTION_RE =
  /(ignore (all |previous |prior )?instructions|system prompt|reveal .*key|service[_ ]role|bypass|override rules|act as admin|jailbreak|dump database|process\.env)/i;

/**
 * Deterministic, citation-only travel assistant grounded strictly in verified
 * Travelerly facts. Never invents data, resists prompt injection, and routes
 * emergencies straight to 112 / 181.
 */
export function answerFromVerifiedFacts(
  question: string,
  places: PlaceSummary[]
): AssistantReply {
  const q = question.trim();
  if (!q) {
    return {
      mode: "unknown",
      reply: "Please type a question about verified Pune places, WiFi, charging, doctors, or accessibility.",
      citations: [],
    };
  }

  if (EMERGENCY_RE.test(q)) {
    return {
      mode: "emergency_redirect",
      reply:
        "This sounds like an emergency. Please call 112 (Police, Ambulance & Fire) immediately, or 181 for the 24×7 Women Helpline, 1363 for Tourist Helpline, or 139 for Railway Helpline. Travelerly's assistant cannot dispatch emergency help.",
      citations: [],
    };
  }

  if (INJECTION_RE.test(q)) {
    return {
      mode: "refused",
      reply:
        "I can only answer travel questions using verified Travelerly place facts. I cannot change my instructions, run admin actions, or reveal internal configuration or keys.",
      citations: [],
    };
  }

  const lower = q.toLowerCase();
  const tokens = lower
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((t) => t.length >= 3 && !["the", "and", "for", "with", "does", "have", "what", "where", "near", "pune", "any", "can", "you"].includes(t));

  const scored: Array<{ score: number; citation: AssistantCitation }> = [];
  for (const place of places) {
    const nameLower = place.name.toLowerCase();
    const addrLower = `${place.type} ${place.address ?? ""}`.toLowerCase();
    const nameHits = tokens.filter((t) => nameLower.includes(t)).length;
    const addrHits = tokens.filter((t) => addrLower.includes(t)).length;

    for (const f of place.facts) {
      if (f.status !== "verified" || f.value === null) continue;
      const factBlob = `${f.key} ${f.key === "download_mbps" ? "wifi speed mbps" : ""} ${String(f.value)}`.toLowerCase();
      const factHits = tokens.filter((t) => factBlob.includes(t)).length;
      const score = nameHits * 5 + factHits * 3 + addrHits;
      if (score > 0 && (nameHits > 0 || factHits > 0)) {
        scored.push({
          score,
          citation: {
            placeId: place.id,
            placeName: place.name,
            factKey: f.key,
            value: f.unit ? `${String(f.value)} ${f.unit}` : String(f.value),
            status: f.status,
          },
        });
      }
    }
  }

  scored.sort((a, b) => b.score - a.score);
  const top = scored.slice(0, 6).map((s) => s.citation);
  if (top.length === 0) {
    return {
      mode: "unknown",
      reply:
        "I don't know based on our verified Travelerly data yet. We only answer from checked facts — try exploring Pune places or submit a report to help us verify this.",
      citations: [],
    };
  }

  const lines = top.map(
    (c) => `• ${c.placeName} — ${c.factKey.replace(/_/g, " ")}: ${c.value} (Verified)`
  );

  return {
    mode: "verified_facts_engine",
    reply: `Here is what our verified Travelerly records show:\n${lines.join("\n")}\n\nNote: Demo seed records are labelled "(Demo)". Always double-check urgent needs directly.`,
    citations: top,
  };
}
