import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Safar Go — Verified India Travel Companion",
    short_name: "Safar Go",
    description:
      "Verified emergency helplines, live INR FX & card fee comparison, visa checklists, DGCA flight rights, and travel insurance wordings.",
    start_url: "/features/my-travel-kit",
    display: "standalone",
    background_color: "#f8f1e3",
    theme_color: "#173f35",
    icons: [
      {
        src: "/images/safar-go-logo.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
    ],
    shortcuts: [
      {
        name: "Women Safety & 112",
        short_name: "Safety 112",
        url: "/features/women-safety",
      },
      {
        name: "Pocket Travel Kit",
        short_name: "Travel Kit",
        url: "/features/my-travel-kit",
      },
      {
        name: "Flight & Baggage Rights",
        short_name: "Flights",
        url: "/features/flight-assist",
      },
      {
        name: "Visa & Entry Checker",
        short_name: "Visas",
        url: "/features/visa-checker",
      },
    ],
  };
}
