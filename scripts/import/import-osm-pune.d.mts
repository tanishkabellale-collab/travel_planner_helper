export interface OsmFact {
  key: string;
  value: string | number | boolean | null;
  unit: string | null;
  status: "needs_verification" | "unknown";
}

export interface OsmNormalizedRecord {
  externalId: string;
  type: string;
  name: string;
  address: string | null;
  city: string;
  state: string;
  lat: number;
  lng: number;
  source: string;
  licence: string;
  is_demo: boolean;
  facts: OsmFact[];
}

export function mapOsmElement(el: Record<string, unknown>): {
  record?: OsmNormalizedRecord;
  rejected?: string;
};

export function normalizeOsmDump(
  raw: { elements?: Array<Record<string, unknown>> },
  existingIds?: Set<string>
): {
  totalRaw: number;
  added: number;
  duplicates: number;
  rejected: number;
  rejectedReasons: Record<string, number>;
  records: OsmNormalizedRecord[];
};
