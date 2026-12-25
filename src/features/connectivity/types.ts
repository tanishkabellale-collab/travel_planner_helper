import type { DataProvenance, ProvenanceMetadata } from "@/types";

export type ConnectivityType = "wifi" | "esim" | "local-sim" | "offline";

export type ConnectivityFilter = "all" | ConnectivityType;

export type LocationCategory =
  "Café" | "Hotel" | "Library" | "Airport" | "Coworking" | "Connectivity Hub";

export type SecurityLevel = "encrypted" | "portal" | "open";

export type SpatialQueryEngine = "postgis" | "haversine-fallback" | "client-haversine" | "none";

export interface ConnectivityLocationRow {
  id: string;
  slug: string;
  name: string;
  category: string;
  description: string;
  address: string;
  area: string;
  city: string;
  latitude: number;
  longitude: number;
  internet_speed_mbps: number | string | null;
  upload_speed_mbps: number | string | null;
  reliability_score: number | string | null;
  security_level: string;
  security_summary: string;
  security_recommendation: string;
  charging_available: boolean;
  charging_notes: string;
  seating_available: boolean;
  seating_notes: string;
  wifi_available: boolean;
  esim_available: boolean;
  local_sim_available: boolean;
  offline_friendly: boolean;
  hours: string;
  amenities: string[] | null;
  tags: string[] | null;
  last_tested_at: string | null;
  verification_status: string;
  is_demo: boolean;
  distance_meters?: number | null;
  spatial_engine?: string | null;
}

export interface ConnectivityPlanRow {
  id: string;
  slug: string;
  provider_name: string;
  plan_type: string;
  country: string;
  data_amount: string;
  validity_days: number;
  price: number | string;
  currency: string;
  purchase_url: string | null;
  description: string;
  is_demo: boolean;
}

export interface ConnectivityLocation extends ProvenanceMetadata {
  id: string;
  slug: string;
  name: string;
  category: LocationCategory;
  area: string;
  city: string;
  address: string;
  coordinates: {
    lat: number;
    lng: number;
  };
  connectivityTypes: readonly ConnectivityType[];
  speedMbps: {
    download: number;
    upload: number;
    label: string;
  };
  reliabilityScore: number;
  lastTestedDate: string;
  security: {
    level: SecurityLevel;
    summary: string;
    recommendation: string;
  };
  chargingAvailable: boolean;
  chargingAvailability: string;
  seatingAvailable: boolean;
  seatingAvailability: string;
  hours: string;
  description: string;
  amenities: readonly string[];
  tags: readonly string[];
  isDemo: boolean;
  distanceMeters?: number;
}

export interface DemoConnectivityPlan extends ProvenanceMetadata {
  id: string;
  slug: string;
  kind: "esim" | "local-sim";
  providerLabel: string;
  planName: string;
  country: string;
  dataAllowance: string;
  validityDays: number;
  validity: string;
  price: number;
  currency: string;
  samplePrice: string;
  purchaseUrl: string | null;
  notes: string;
  isDemo: boolean;
}

export interface OfflineConnectivityTip {
  id: string;
  title: string;
  summary: string;
  checklist: readonly string[];
}

export interface ConnectivitySearchCriteria {
  query: string;
  filter: ConnectivityFilter;
}

export interface NearbySearchCriteria {
  lat: number;
  lng: number;
  radiusMeters: number;
}

export interface ConnectivityQueryResult {
  locations: readonly ConnectivityLocation[];
  spatialEngine: SpatialQueryEngine;
}

export function mapVerificationStatusToProvenance(status: string, isDemo: boolean): DataProvenance {
  if (isDemo || status === "simulated") {
    return "simulated";
  }
  if (status === "verified") {
    return "verified";
  }
  if (status === "community_reported") {
    return "community-reported";
  }
  return "unknown";
}

export type ConnectivitySpotStub = ConnectivityLocation;
