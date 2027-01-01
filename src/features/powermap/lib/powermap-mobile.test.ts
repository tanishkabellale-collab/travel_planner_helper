import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, it } from "node:test";
import {
  filterPowerMapInMemory,
  formatSocketSummary,
  formatUsbPortSummary,
} from "@/features/powermap/lib/powermap-service";
import {
  mapPowerMapLocationRowToDomain,
  parsePowerMapSearchParams,
} from "@/features/powermap/lib/powermap-validation";
import type { PowerMapLocation } from "@/features/powermap/types";

const SAMPLE_LOCATIONS: PowerMapLocation[] = [
  {
    id: "loc-1",
    slug: "pune-junction-mobile-bay",
    name: "Pune Junction Waiting Hall Charging Bay",
    category: "Railway Station",
    description: "Public mobile phone charging bay inside Platform 1 waiting hall.",
    address: "Pune Junction, Pune",
    area: "Camp",
    city: "Pune",
    state: "maharashtra",
    district: "Pune",
    coordinates: { lat: 18.5289, lng: 73.8744 },
    socketTypes: ["Type D"],
    usbAAvailable: true,
    usbCAvailable: true,
    fastChargingAvailable: false,
    accessType: "free",
    accessRestrictions: "Ticketed passengers only",
    operatingHours: "24 hours",
    reportedStatus: "unknown",
    lastReportedAt: "Not reported yet",
    isDemo: false,
    dataStatus: "verified",
    sourceName: "Sample Test Fixture",
    sourceUrl: null,
    verifiedAt: "2027-01-01T00:00:00Z",
    provenance: "verified",
  },
  {
    id: "loc-2",
    slug: "demo-cafe-pune",
    name: "Demo Roasters Café",
    category: "Café",
    description: "Simulated Pune café outlet.",
    address: "FC Road, Pune",
    area: "Shivajinagar",
    city: "Pune",
    state: "maharashtra",
    district: "Pune",
    coordinates: { lat: 18.5204, lng: 73.8567 },
    socketTypes: ["Type C", "Type D"],
    usbAAvailable: true,
    usbCAvailable: false,
    fastChargingAvailable: false,
    accessType: "paid",
    accessRestrictions: "With beverage purchase",
    operatingHours: "08:00 - 22:00",
    reportedStatus: "working",
    lastReportedAt: "2026-12-01",
    isDemo: true,
    dataStatus: "demo",
    sourceName: "Demo Dataset",
    sourceUrl: null,
    provenance: "simulated",
  },
  {
    id: "loc-3",
    slug: "jaipur-bus-stand-bay",
    name: "Sindhi Camp Bus Stand Phone Point",
    category: "Bus Stand",
    description: "Verified traveller phone charging point.",
    address: "Sindhi Camp, Jaipur",
    area: "Sindhi Camp",
    city: "Jaipur",
    state: "rajasthan",
    district: "Jaipur",
    coordinates: { lat: 26.9221, lng: 75.7995 },
    socketTypes: ["Type D"],
    usbAAvailable: true,
    usbCAvailable: false,
    fastChargingAvailable: false,
    accessType: "free",
    accessRestrictions: "Public waiting area",
    operatingHours: "06:00 - 23:00",
    reportedStatus: "unknown",
    lastReportedAt: "Not reported yet",
    isDemo: false,
    dataStatus: "verified",
    sourceName: "Sample Test Fixture",
    sourceUrl: null,
    verifiedAt: "2027-01-01T00:00:00Z",
    provenance: "verified",
  },
];

describe("PowerMap mobile phone charging (EV removed)", () => {
  it("defaults dataset to verified, supports all 6 states, and rejects invalid params", () => {
    const def = parsePowerMapSearchParams(new URLSearchParams());
    assert.equal(def.criteria.dataset, "verified");
    assert.equal(def.criteria.state, "all");

    for (const st of [
      "maharashtra",
      "kerala",
      "uttar-pradesh",
      "himachal-pradesh",
      "rajasthan",
      "assam",
    ]) {
      const parsed = parsePowerMapSearchParams(new URLSearchParams({ state: st, dataset: "demo" }));
      assert.equal(parsed.criteria.state, st);
      assert.equal(parsed.criteria.dataset, "demo");
    }

    assert.throws(() => parsePowerMapSearchParams(new URLSearchParams({ state: "goa" })));
    assert.throws(() => parsePowerMapSearchParams(new URLSearchParams({ dataset: "ev" })));
  });

  it("separates verified and demo phone-charging locations strictly by dataset and state", () => {
    const verifiedAll = filterPowerMapInMemory(SAMPLE_LOCATIONS, {
      query: "",
      port: "all",
      access: "all",
      status: "all",
      state: "all",
      dataset: "verified",
    });
    assert.equal(verifiedAll.length, 2);
    assert.ok(verifiedAll.every((loc) => !loc.isDemo && loc.dataStatus === "verified"));

    const verifiedRajasthan = filterPowerMapInMemory(SAMPLE_LOCATIONS, {
      query: "",
      port: "all",
      access: "all",
      status: "all",
      state: "rajasthan",
      dataset: "verified",
    });
    assert.equal(verifiedRajasthan.length, 1);
    assert.equal(verifiedRajasthan[0]?.category, "Bus Stand");

    const demoOnly = filterPowerMapInMemory(SAMPLE_LOCATIONS, {
      query: "",
      port: "all",
      access: "all",
      status: "all",
      state: "all",
      dataset: "demo",
    });
    assert.equal(demoOnly.length, 1);
    assert.equal(demoOnly[0]?.slug, "demo-cafe-pune");
  });

  it("maps tourist attraction, railway station, and bus stand categories without fabricating status", () => {
    const mapped = mapPowerMapLocationRowToDomain({
      id: "uuid-1",
      slug: "taj-mahal-entry-charging",
      name: "Tourist Facilitation Center Charging",
      category: "Tourist Attraction",
      description: "Test fixture",
      address: "Agra",
      area: "Tajganj",
      city: "Agra",
      state: "uttar-pradesh",
      district: "Agra",
      latitude: 27.1751,
      longitude: 78.0421,
      socket_types: ["Type D"],
      usb_a_available: true,
      usb_c_available: false,
      fast_charging_available: false,
      access_type: "free",
      access_restrictions: "",
      operating_hours: "",
      reported_status: "unknown",
      last_reported_at: null,
      verification_status: "verified",
      is_demo: false,
      data_status: "verified",
      source_name: null,
      source_url: null,
      verified_at: null,
    });

    assert.equal(mapped.category, "Tourist Attraction");
    assert.equal(mapped.state, "uttar-pradesh");
    assert.equal(mapped.reportedStatus, "unknown");
    assert.equal(mapped.lastReportedAt, "Not reported yet");
    assert.equal(mapped.sourceUrl, null);
    assert.equal(mapped.verifiedAt, undefined);
  });

  it("confirms all EV-specific PowerMap files have been removed and review migration drops EV table", () => {
    assert.equal(
      existsSync(resolve(process.cwd(), "src/app/api/powermap/official/route.ts")),
      false,
    );
    assert.equal(
      existsSync(
        resolve(process.cwd(), "src/features/powermap/components/PowerMapOfficialEvPanel.tsx"),
      ),
      false,
    );
    assert.equal(existsSync(resolve(process.cwd(), "supabase/seed_powermap_official.sql")), false);

    const migrationSql = readFileSync(
      resolve(
        process.cwd(),
        "supabase/migrations/202701010001_powermap_remove_ev_focus_device_charging.sql",
      ),
      "utf8",
    );
    assert.match(migrationSql, /drop table if exists public\.powermap_official_ev_networks/i);
    assert.match(migrationSql, /'Tourist Attraction'/);
    assert.match(migrationSql, /'Railway Station'/);
    assert.match(migrationSql, /'Bus Stand'/);
    assert.match(migrationSql, /check \(power_kind = 'device_outlet'\)/i);
    assert.match(migrationSql, /alter column usb_a_available drop not null/i);
    assert.match(migrationSql, /alter column usb_c_available drop not null/i);
    assert.match(migrationSql, /alter column fast_charging_available drop not null/i);
  });

  it("maps NULL charging capabilities as null and displays 'Port details not verified'", () => {
    const mapped = mapPowerMapLocationRowToDomain({
      id: "uuid-null-caps",
      slug: "null-caps-test",
      name: "Null Capabilities Facility",
      category: "Airport",
      description: "Facility-level test fixture",
      address: "Test City",
      area: "Terminal",
      city: "Test City",
      state: "maharashtra",
      district: "Mumbai",
      latitude: 19.0896,
      longitude: 72.8656,
      socket_types: [],
      usb_a_available: null,
      usb_c_available: null,
      fast_charging_available: null,
      access_type: "free",
      access_restrictions: "",
      operating_hours: "",
      reported_status: "unknown",
      last_reported_at: null,
      verification_status: "verified",
      is_demo: false,
      data_status: "verified",
      source_name: null,
      source_url: null,
      verified_at: null,
    });

    assert.equal(mapped.usbAAvailable, null);
    assert.equal(mapped.usbCAvailable, null);
    assert.equal(mapped.fastChargingAvailable, null);
    assert.equal(formatUsbPortSummary(mapped), "Port details not verified");
    assert.equal(formatSocketSummary(mapped), "Port details not verified");
    assert.equal(
      formatUsbPortSummary({
        usbAAvailable: false,
        usbCAvailable: false,
        fastChargingAvailable: false,
      }),
      "AC outlets only",
    );
  });

  it("seed_powermap_mobile_official.sql contains exactly 7 verified device_outlet rows with exact official URLs and no fabricated details", () => {
    const seedSql = readFileSync(
      resolve(process.cwd(), "supabase/seed_powermap_mobile_official.sql"),
      "utf8",
    );
    const verifiedRows = [...seedSql.matchAll(/^\s*'device_outlet',$/gm)].length;
    assert.equal(verifiedRows, 7);
    assert.doesNotMatch(seedSql, /'ev_charger'/i);
    assert.doesNotMatch(seedSql, /powermap_official_ev_networks/i);
    assert.doesNotMatch(seedSql, /varanasi-airport-vns/i);
    assert.doesNotMatch(seedSql, /jaipur-junction-railway/i);

    const expectedUrls = [
      "https://www.pib.gov.in/PressReleasePage.aspx?PRID=1535830",
      "https://www.adanione.com/csmia-mumbai-airport/services/charging-points",
      "https://www.cial.aero/Our-Facilities/Passenger-Facilities",
      "https://www.adanione.com/thiruvananthapuram-airport/faqs/charging-points",
      "https://www.adanione.com/ccsia-lucknow-airport/services/charging-points",
      "https://www.adanione.com/jaipur-airport/services/charging-points",
      "https://www.adanione.com/lgbia-guwahati-airport/faqs/charging-points",
    ];
    for (const url of expectedUrls) {
      assert.ok(seedSql.includes(url), `Missing official source URL: ${url}`);
    }

    assert.match(seedSql, /array\[\]::text\[\]/);
    assert.equal([...seedSql.matchAll(/^\s*null,$/gm)].length, 28); // 7 rows * (usb_a, usb_c, fast_charging, last_reported_at)
    assert.match(seedSql, /reported_status = 'unknown'/i);
    assert.match(seedSql, /last_reported_at = null/i);
    assert.match(seedSql, /is_demo = false/i);
    assert.match(seedSql, /not an individual indoor charging socket/i);
    assert.match(seedSql, /Himachal Pradesh: 0 verified rows/i);
  });
});
