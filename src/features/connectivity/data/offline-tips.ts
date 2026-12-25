import type { OfflineConnectivityTip } from "@/features/connectivity/types";

export const PUNE_MAP_CENTER = {
  lat: 18.5362,
  lng: 73.8615,
} as const;

export const OFFLINE_CONNECTIVITY_TIPS: readonly OfflineConnectivityTip[] = [
  {
    id: "offline-maps",
    title: "Download Pune offline map areas before leaving WiFi",
    summary:
      "Save Pune metropolitan tiles (Lohegaon, Koregaon Park, Camp, Baner, Hinjewadi) so navigation works during dead zones.",
    checklist: [
      "Pin airport, hotel, and transit station coordinates offline.",
      "Save emergency contacts and local addresses as plain text.",
    ],
  },
  {
    id: "offline-docs",
    title: "Cache tickets, eSIM QR codes, and IDs locally",
    summary:
      "Airport arrivals and cellular handoffs often stall while loading cloud PDFs or OTP emails.",
    checklist: [
      "Store boarding passes and hotel confirmations in offline files.",
      "Screenshot eSIM activation QR codes before boarding.",
    ],
  },
  {
    id: "offline-data-saver",
    title: "Prepare low-bandwidth and translation fallbacks",
    summary:
      "Pre-download Marathi and Hindi offline language packs and enable low-data mode on mobile data.",
    checklist: [
      "Disable automatic cloud photo backups on cellular/roaming.",
      "Use a VPN before authenticating on open or portal WiFi.",
    ],
  },
];
