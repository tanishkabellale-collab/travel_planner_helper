import type { VisaTravelMode } from "../types";

export const POPULAR_COUNTRIES_BY_MODE: Record<VisaTravelMode, readonly string[]> = {
  outbound: ["United Kingdom", "Singapore", "Japan", "Thailand", "United States", "France"],
  inbound: [
    "United Kingdom (UK)",
    "United States of America (USA)",
    "Japan",
    "Australia",
    "Germany",
    "France",
  ],
  domestic: ["Nagaland", "Arunachal Pradesh", "Mizoram"],
};

export function filterCountryOptions(options: readonly string[], query: string): string[] {
  const q = query.trim().toLowerCase();
  if (!q) return [...options];
  const starts: string[] = [];
  const contains: string[] = [];
  for (const opt of options) {
    const lower = opt.toLowerCase();
    if (lower.startsWith(q)) starts.push(opt);
    else if (lower.includes(q)) contains.push(opt);
  }
  return [...starts, ...contains];
}
