import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

/**
 * Pure parser for OpenStreetMap Overpass API JSON (ODbL).
 * Built directly from the real saved sample in docs/samples/overpass-pune-sample.json.
 * Trust rules:
 *  - Every imported fact starts as 'needs_verification' (never auto-verified).
 *  - wheelchair=* does NOT prove ramp, lift, or door_width_cm — those stay 'unknown'.
 *  - Rejects vacant shops and elements without name or coordinates.
 *  - Never imports amenity=charging_station (those are EV vehicle chargers).
 */
export function mapOsmElement(el) {
  const tags = el.tags ?? {};
  const lat = el.lat ?? el.center?.lat;
  const lng = el.lon ?? el.center?.lon;
  const name = (tags["name:en"] || tags.name || "").trim();

  if (!name || typeof lat !== "number" || typeof lng !== "number") {
    return { rejected: "missing_name_or_coords" };
  }
  if (tags.shop === "vacant" || tags.disused === "yes") {
    return { rejected: "vacant_or_disused" };
  }

  let type = null;
  if (["hospital", "clinic", "doctors"].includes(tags.amenity)) {
    type = tags.amenity === "hospital" ? "hospital" : "doctor";
  } else if (tags.amenity === "device_charging_station") {
    type = "charging";
  } else if (tags.internet_access === "wlan" || tags.internet_access === "yes") {
    type = "wifi";
  } else if (tags.wheelchair || tags["toilets:wheelchair"]) {
    type = "access";
  } else if (
    ["attraction", "museum"].includes(tags.tourism) ||
    Boolean(tags.historic)
  ) {
    type = "access";
  }

  if (!type) {
    return { rejected: "unsupported_tags" };
  }

  const externalId = `${el.type}/${el.id}`;
  const addressParts = [
    tags["addr:housenumber"],
    tags["addr:street"],
    tags["addr:suburb"],
  ].filter(Boolean);

  const facts = [];
  if (tags.internet_access === "wlan" || tags.internet_access === "yes") {
    facts.push({ key: "download_mbps", value: null, unit: "Mbps", status: "unknown" });
    facts.push({
      key: "paid",
      value: tags["internet_access:fee"] === "no" ? false : tags["internet_access:fee"] === "yes" ? true : null,
      unit: null,
      status: tags["internet_access:fee"] ? "needs_verification" : "unknown",
    });
  }
  if (tags.amenity === "device_charging_station") {
    facts.push({ key: "working", value: null, unit: "ports", status: "unknown" });
  }
  if (tags.wheelchair) {
    facts.push({
      key: "step_free",
      value: tags.wheelchair === "yes" ? true : tags.wheelchair === "no" ? false : null,
      unit: null,
      status: tags.wheelchair === "yes" || tags.wheelchair === "no" ? "needs_verification" : "unknown",
    });
    // Explicitly keep unmeasured facts unknown!
    facts.push({ key: "ramp", value: null, unit: null, status: "unknown" });
    facts.push({ key: "lift", value: null, unit: null, status: "unknown" });
    facts.push({ key: "door_width_cm", value: null, unit: "cm", status: "unknown" });
  }
  if (tags["toilets:wheelchair"]) {
    facts.push({
      key: "accessible_toilet",
      value: tags["toilets:wheelchair"] === "yes" ? true : tags["toilets:wheelchair"] === "no" ? false : null,
      unit: null,
      status: "needs_verification",
    });
  }

  return {
    record: {
      externalId,
      type,
      name,
      address: addressParts.join(", ") || null,
      city: tags["addr:city"] || "Pune",
      state: tags["addr:state"] || "Maharashtra",
      lat,
      lng,
      source: "OpenStreetMap (Overpass API)",
      licence: "ODbL",
      is_demo: false,
      facts,
    },
  };
}

export function normalizeOsmDump(raw, existingIds = new Set()) {
  const seen = new Set(existingIds);
  const imported = [];
  let duplicates = 0;
  let rejected = 0;
  const rejectedReasons = {};

  for (const el of raw.elements ?? []) {
    const extId = `${el.type}/${el.id}`;
    if (seen.has(extId)) {
      duplicates += 1;
      continue;
    }
    const res = mapOsmElement(el);
    if (res.rejected) {
      rejected += 1;
      rejectedReasons[res.rejected] = (rejectedReasons[res.rejected] ?? 0) + 1;
      continue;
    }
    seen.add(extId);
    imported.push(res.record);
  }

  return {
    totalRaw: (raw.elements ?? []).length,
    added: imported.length,
    duplicates,
    rejected,
    rejectedReasons,
    records: imported,
  };
}

async function main() {
  const cacheDir = path.join(process.cwd(), "scripts", "import", "cache");
  const cacheFile = path.join(cacheDir, "osm-pune-raw.json");
  const outFile = path.join(cacheDir, "osm-pune-normalized.json");
  fs.mkdirSync(cacheDir, { recursive: true });

  const useLive = process.argv.includes("--live");
  let raw;
  if (useLive) {
    const query = `[out:json][timeout:25];area["name"="Pune"]["boundary"="administrative"]->.a;(node["amenity"~"hospital|clinic|doctors|device_charging_station"](area.a);node["internet_access"~"wlan|yes"](area.a);node["wheelchair"](area.a);node["toilets:wheelchair"](area.a);node["tourism"~"attraction|museum"](area.a);node["historic"](area.a););out tags center 200;`;
    const res = await fetch("https://overpass-api.de/api/interpreter", {
      method: "POST",
      headers: {
        "User-Agent": "TravelerlyStudentProject/0.3 (educational Pune travel facts app)",
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({ data: query }),
    });
    if (!res.ok) throw new Error(`Overpass returned HTTP ${res.status}`);
    raw = await res.json();
    fs.writeFileSync(cacheFile, JSON.stringify(raw, null, 2), "utf8");
  } else if (fs.existsSync(cacheFile)) {
    raw = JSON.parse(fs.readFileSync(cacheFile, "utf8").replace(/^\uFEFF/, ""));
  } else {
    raw = JSON.parse(
      fs
        .readFileSync(
          path.join(process.cwd(), "docs", "samples", "overpass-pune-sample.json"),
          "utf8"
        )
        .replace(/^\uFEFF/, "")
    );
  }

  const existing = fs.existsSync(outFile)
    ? new Set(JSON.parse(fs.readFileSync(outFile, "utf8")).records.map((r) => r.externalId))
    : new Set();

  const summary = normalizeOsmDump(raw, existing);
  if (!fs.existsSync(outFile) || summary.added > 0) {
    const prior = fs.existsSync(outFile)
      ? JSON.parse(fs.readFileSync(outFile, "utf8")).records
      : [];
    fs.writeFileSync(
      outFile,
      JSON.stringify({ updatedAt: new Date().toISOString(), records: [...prior, ...summary.records] }, null, 2),
      "utf8"
    );
  }

  console.log(
    JSON.stringify(
      {
        source: useLive ? "live_overpass" : "cached_sample",
        totalRaw: summary.totalRaw,
        added: summary.added,
        duplicates: summary.duplicates,
        rejected: summary.rejected,
        rejectedReasons: summary.rejectedReasons,
        attribution: "Data © OpenStreetMap contributors (ODbL)",
      },
      null,
      2
    )
  );
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
