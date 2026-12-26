export interface NavItemConfig {
  label: string;
  href: string;
  icon:
    | "home"
    | "compass"
    | "accessibility"
    | "sparkles"
    | "users"
    | "briefcase"
    | "calendar"
    | "file"
    | "shield"
    | "bus"
    | "plane"
    | "utensils"
    | "languages"
    | "wallet"
    | "scale"
    | "receipt"
    | "shieldAlert"
    | "stethoscope"
    | "phone"
    | "wifi"
    | "zap"
    | "messageSquare"
    | "handshake"
    | "heart"
    | "bot"
    | "flag"
    | "help"
    | "clipboardCheck";
  built?: boolean;
  badge?: string;
}

export interface NavGroupConfig {
  label: string;
  items: NavItemConfig[];
}

export const NAV_GROUPS: readonly NavGroupConfig[] = [
  {
    label: "Discover",
    items: [
      { label: "Home", href: "/", icon: "home", built: true },
      { label: "Explore", href: "/explore", icon: "compass", built: true },
      { label: "Accessibility", href: "/accessibility", icon: "accessibility", built: true },
      { label: "Local Picks", href: "/explore/local-picks", icon: "sparkles" },
      { label: "Crowd Levels", href: "/explore/crowds", icon: "users" },
    ],
  },
  {
    label: "Essentials",
    items: [
      { label: "Emergency SOS", href: "/emergency", icon: "phone", built: true, badge: "112" },
      { label: "Doctors & Clinics", href: "/doctors", icon: "stethoscope", built: true },
      { label: "Safety Guide", href: "/safety", icon: "shieldAlert", built: true },
      { label: "WiFi Spots", href: "/wifi", icon: "wifi", built: true },
      { label: "Charging Points", href: "/charging", icon: "zap", built: true },
    ],
  },
  {
    label: "My Trips",
    items: [
      { label: "My Trips", href: "/trips", icon: "briefcase", built: true },
      { label: "Calendar", href: "/trips/calendar", icon: "calendar", built: true },
      { label: "Documents", href: "/trips/documents", icon: "file", built: true },
      { label: "Insurance", href: "/trips/insurance", icon: "shield", built: true },
    ],
  },
  {
    label: "Move & Daily",
    items: [
      { label: "Transport", href: "/transport", icon: "bus", built: true },
      { label: "Flights & Baggage", href: "/transport/flights", icon: "plane", built: true },
      { label: "Menu Guide", href: "/food/menu", icon: "utensils", built: true },
      { label: "Phrases", href: "/language", icon: "languages", built: true },
      { label: "Trip Cost", href: "/money/trip-cost", icon: "wallet", built: true },
      { label: "Fair Prices", href: "/money/fair-prices", icon: "scale", built: true },
      { label: "Fees & Forex", href: "/money/fees", icon: "receipt", built: true },
    ],
  },
  {
    label: "Community & Help",
    items: [
      { label: "Reviews", href: "/reviews", icon: "messageSquare" },
      { label: "Companions", href: "/companions", icon: "handshake" },
      { label: "Feedback", href: "/feedback", icon: "heart" },
      { label: "Assistant", href: "/assistant", icon: "bot" },
      { label: "Report Issue", href: "/report", icon: "flag", built: true },
      { label: "Helplines", href: "/helplines", icon: "help", built: true },
      { label: "Admin Queue", href: "/admin", icon: "clipboardCheck", built: true },
    ],
  },
] as const;

export const MOBILE_PRIMARY_NAV: readonly NavItemConfig[] = [
  { label: "Home", href: "/", icon: "home", built: true },
  { label: "Explore", href: "/explore", icon: "compass", built: true },
  { label: "My Trips", href: "/trips", icon: "briefcase" },
  { label: "Emergency", href: "/emergency", icon: "phone", built: true },
] as const;
