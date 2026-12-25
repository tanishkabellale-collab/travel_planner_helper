import type { DataProvenance, ProvenanceMetadata } from "@/types";

export type ChargingStatus = "working" | "occupied" | "unknown";

export type ChargingAccessType = "free" | "paid";

export type ChargingPortFilter = "all" | "usb-c" | "usb-a" | "ac-socket" | "fast-charge";

export type ChargingAccessFilter = "all" | ChargingAccessType;

export type ChargingStatusFilter = "all" | ChargingStatus;

export type PowerMapCategory =
  "Café" | "Airport" | "Transit Hub" | "Coworking" | "Mall" | "Library" | "Hotel" | "Public Lounge";

export type SpatialQueryEngine = "postgis" | "haversine-fallback" | "client-haversine" | "none";

export interface PowerMapLocationRow {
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
  socket_types: string[] | null;
  usb_a_available: boolean;
  usb_c_available: boolean;
  fast_charging_available: boolean;
  access_type: string;
  access_restrictions: string;
  operating_hours: string;
  reported_status: string;
  last_reported_at: string | null;
  verification_status: string;
  is_demo: boolean;
  distance_meters?: number | null;
  spatial_engine?: string | null;
}

export interface PowerMapReportRow {
  id: string;
  location_id: string;
  reporter_label: string;
  status: string;
  note: string;
  ports_working_count: number | null;
  verification_status: string;
  is_demo: boolean;
  reported_at: string;
}

export interface CountryPlugGuideRow {
  id: string;
  country_code: string;
  country_name: string;
  plug_types: string[] | null;
  voltage: string;
  frequency: string;
  adapter_needed_from_india: boolean;
  adapter_notes: string;
  is_demo: boolean;
}

export interface PowerMapLocation extends ProvenanceMetadata {
  id: string;
  slug: string;
  name: string;
  category: PowerMapCategory;
  description: string;
  address: string;
  area: string;
  city: string;
  coordinates: {
    lat: number;
    lng: number;
  };
  socketTypes: readonly string[];
  usbAAvailable: boolean;
  usbCAvailable: boolean;
  fastChargingAvailable: boolean;
  accessType: ChargingAccessType;
  accessRestrictions: string;
  operatingHours: string;
  reportedStatus: ChargingStatus;
  lastReportedAt: string;
  isDemo: boolean;
  distanceMeters?: number;
}

export interface PowerMapReport extends ProvenanceMetadata {
  id: string;
  locationId: string;
  reporterLabel: string;
  status: ChargingStatus;
  note: string;
  portsWorkingCount: number | null;
  reportedAt: string;
  isDemo: boolean;
}

export interface CountryPlugGuide {
  id: string;
  countryCode: string;
  countryName: string;
  plugTypes: readonly string[];
  voltage: string;
  frequency: string;
  adapterNeededFromIndia: boolean;
  adapterNotes: string;
  isDemo: boolean;
}

export interface PowerMapFilterCriteria {
  query: string;
  port: ChargingPortFilter;
  access: ChargingAccessFilter;
  status: ChargingStatusFilter;
}

export interface PowerMapNearbyCriteria {
  lat: number;
  lng: number;
  radiusMeters: number;
}

export interface PowerMapQueryResult {
  locations: readonly PowerMapLocation[];
  spatialEngine: SpatialQueryEngine;
}

export function mapPowerMapProvenance(status: string, isDemo: boolean): DataProvenance {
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

export type PowerOutletSpotStub = PowerMapLocation;
