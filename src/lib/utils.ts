import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

export function formatShortDate(iso: string | null | undefined): string {
  if (!iso) return "Not checked";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "Unknown date";
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

export function formatFactValue(
  value: unknown,
  unit?: string | null
): string {
  if (value === null || value === undefined || value === "") {
    return "Unknown";
  }
  if (typeof value === "boolean") {
    return value ? "Yes" : "No";
  }
  if (Array.isArray(value)) {
    return value.length > 0 ? value.join(", ") : "None listed";
  }
  if (typeof value === "number") {
    return unit ? `${value} ${unit}` : String(value);
  }
  if (typeof value === "string") {
    return unit ? `${value} ${unit}` : value;
  }
  return JSON.stringify(value);
}

export function formatDistance(meters: number | null | undefined): string | null {
  if (meters === null || meters === undefined || Number.isNaN(meters)) {
    return null;
  }
  if (meters < 1000) {
    return `${Math.round(meters)} m`;
  }
  return `${(meters / 1000).toFixed(1)} km`;
}

/**
 * Opens the user's preferred maps app with exact coordinates.
 * Works cleanly without any API key or tracking.
 */
export function getDirectionsUrl(lat: number, lng: number, label?: string): string {
  const query = label
    ? `${lat},${lng} (${encodeURIComponent(label)})`
    : `${lat},${lng}`;
  return `https://www.google.com/maps/search/?api=1&query=${lat},${lng}&query_place_id=&destination=${query}`;
}

/**
 * Only allows localhost admin access when running in Demo Mode.
 * Never trusts x-forwarded-for blindly in production.
 */
export function isLocalHost(hostHeader: string | null | undefined): boolean {
  if (!hostHeader) return false;
  const host = hostHeader.split(":")[0]?.toLowerCase() ?? "";
  return host === "localhost" || host === "127.0.0.1" || host === "[::1]";
}
