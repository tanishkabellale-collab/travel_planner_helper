/**
 * Safe official-source fetcher for Travelerly Stage 1.
 * - Checks robots.txt per origin before requesting a path.
 * - Sends an identifying User-Agent.
 * - Never bypasses logins, CAPTCHAs, or bot challenges.
 * - Saves raw responses in data/raw/<slug>.<ext> and records metadata in data/raw/_manifest.json.
 *
 * Usage:
 *   fnm exec --using=v22.24.0 node scripts/import/fetch-official.mjs <slug> <url>
 *   fnm exec --using=v22.24.0 node scripts/import/fetch-official.mjs --batch <json-file>
 */

import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

const RAW_DIR = path.resolve(process.cwd(), "data/raw");
const MANIFEST_PATH = path.join(RAW_DIR, "_manifest.json");
const USER_AGENT =
  "TravelerlyDataCollector/1.0 (+https://travelerly.local; academic-travel-info-project)";
const TIMEOUT_MS = 25000;

fs.mkdirSync(RAW_DIR, { recursive: true });

function loadManifest() {
  if (!fs.existsSync(MANIFEST_PATH)) return {};
  try {
    return JSON.parse(fs.readFileSync(MANIFEST_PATH, "utf8").replace(/^\uFEFF/, ""));
  } catch {
    return {};
  }
}

function saveManifest(manifest) {
  fs.writeFileSync(MANIFEST_PATH, JSON.stringify(manifest, null, 2) + "\n", "utf8");
}

function parseRobotsDisallow(robotsTxt) {
  const lines = robotsTxt.split(/\r?\n/);
  let inStar = false;
  const disallows = [];
  for (const raw of lines) {
    const line = raw.split("#")[0].trim();
    if (!line) continue;
    const colon = line.indexOf(":");
    if (colon === -1) continue;
    const key = line.slice(0, colon).trim().toLowerCase();
    const val = line.slice(colon + 1).trim();
    if (key === "user-agent") {
      inStar = val === "*";
    } else if (inStar && key === "disallow" && val) {
      disallows.push(val);
    }
  }
  return disallows;
}

const robotsCache = new Map();

async function checkRobots(urlStr) {
  const u = new URL(urlStr);
  const origin = u.origin;
  if (!robotsCache.has(origin)) {
    const robotsUrl = `${origin}/robots.txt`;
    try {
      const res = await fetch(robotsUrl, {
        headers: { "User-Agent": USER_AGENT },
        signal: AbortSignal.timeout(10000),
      });
      if (res.ok) {
        const text = await res.text();
        robotsCache.set(origin, { status: res.status, disallows: parseRobotsDisallow(text) });
      } else {
        robotsCache.set(origin, { status: res.status, disallows: [] });
      }
    } catch (err) {
      robotsCache.set(origin, { status: `error:${err.message}`, disallows: [] });
    }
  }
  const info = robotsCache.get(origin);
  const pathname = u.pathname + u.search;
  const blocked = info.disallows.find((rule) => {
    if (rule === "/") return true;
    const escaped = rule
      .replace(/[.+?^${}()|[\]\\]/g, "\\$&")
      .replace(/\*/g, ".*")
      .replace(/\\\$$/, "$");
    return new RegExp(`^${escaped}`).test(pathname);
  });
  return {
    robots_status: info.status,
    disallowed_by: blocked ?? null,
    allowed: !blocked,
  };
}

function guessExt(contentType, urlStr) {
  const ct = (contentType || "").toLowerCase();
  if (ct.includes("pdf") || urlStr.toLowerCase().endsWith(".pdf")) return "pdf";
  if (ct.includes("json")) return "json";
  if (ct.includes("csv")) return "csv";
  if (ct.includes("xml")) return "xml";
  if (ct.includes("text/plain")) return "txt";
  return "html";
}

function detectBlock(text, status) {
  if (status === 403 || status === 401 || status === 429 || status === 503) {
    return `HTTP ${status}`;
  }
  const sample = text.slice(0, 6000).toLowerCase();
  if (
    sample.includes("cf-browser-verification") ||
    sample.includes("just a moment...") ||
    sample.includes("checking your browser") ||
    sample.includes("g-recaptcha") ||
    sample.includes("hcaptcha") ||
    sample.includes("captcha")
  ) {
    return "Possible CAPTCHA / bot challenge detected";
  }
  return null;
}

async function fetchOne(slug, urlStr) {
  const fetchedAt = new Date().toISOString();
  const robots = await checkRobots(urlStr);
  const entry = {
    slug,
    requested_url: urlStr,
    fetched_at: fetchedAt,
    robots,
  };

  if (!robots.allowed) {
    entry.ok = false;
    entry.reason = `Disallowed by robots.txt rule: ${robots.disallowed_by}`;
    return entry;
  }

  try {
    const res = await fetch(urlStr, {
      headers: {
        "User-Agent": USER_AGENT,
        Accept: "text/html,application/pdf,application/json,text/plain,*/*",
      },
      redirect: "follow",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    entry.http_status = res.status;
    entry.final_url = res.url;
    entry.content_type = res.headers.get("content-type") || "";
    entry.last_modified = res.headers.get("last-modified") || null;

    const buf = Buffer.from(await res.arrayBuffer());
    entry.bytes = buf.length;
    entry.sha256 = crypto.createHash("sha256").update(buf).digest("hex");

    const ext = guessExt(entry.content_type, res.url);
    const outPath = path.join(RAW_DIR, `${slug}.${ext}`);
    fs.writeFileSync(outPath, buf);
    entry.file = `data/raw/${slug}.${ext}`;

    if (!res.ok) {
      entry.ok = false;
      entry.reason = `HTTP ${res.status} ${res.statusText}`;
      return entry;
    }

    if (ext === "html" || ext === "txt" || ext === "xml") {
      const preview = buf.toString("utf8", 0, Math.min(buf.length, 6000));
      const block = detectBlock(preview, res.status);
      if (block) {
        entry.ok = false;
        entry.reason = block;
        return entry;
      }
    }

    entry.ok = true;
    return entry;
  } catch (err) {
    entry.ok = false;
    entry.reason = err.name === "TimeoutError" ? "Request timed out" : String(err.message || err);
    return entry;
  }
}

async function main() {
  const args = process.argv.slice(2);
  let targets = [];
  if (args[0] === "--batch" && args[1]) {
    targets = JSON.parse(fs.readFileSync(args[1], "utf8").replace(/^\uFEFF/, ""));
  } else if (args.length >= 2) {
    targets = [{ slug: args[0], url: args[1] }];
  } else {
    console.error("Usage: fetch-official.mjs <slug> <url> | --batch <file.json>");
    process.exit(1);
  }

  const manifest = loadManifest();
  const results = [];
  for (const t of targets) {
    const entry = await fetchOne(t.slug, t.url);
    manifest[t.slug] = entry;
    results.push(entry);
    const statusLabel = entry.ok
      ? `OK ${entry.http_status} (${entry.bytes}B -> ${entry.file})`
      : `FAIL (${entry.reason || entry.http_status})`;
    console.log(`[${t.slug}] ${statusLabel}`);
  }
  saveManifest(manifest);
}

main();
