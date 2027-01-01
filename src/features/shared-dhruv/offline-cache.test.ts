import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  clearOfflineSnapshots,
  formatSnapshotDate,
  OFFLINE_CACHE_KEYS,
  readOfflineSnapshot,
  saveOfflineSnapshot,
} from "./offline-cache";

function createMemoryStorage() {
  const map = new Map<string, string>();
  return {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => {
      map.set(k, v);
    },
    removeItem: (k: string) => {
      map.delete(k);
    },
  };
}

describe("Dhruv shared offline snapshot cache", () => {
  it("saves, reads, formats dates, and clears snapshots cleanly", () => {
    const store = createMemoryStorage();
    const saved = saveOfflineSnapshot(
      OFFLINE_CACHE_KEYS.fx,
      { USD: 93.67 },
      store,
      "2026-12-30T10:00:00.000Z",
    );
    assert.ok(saved);

    const read = readOfflineSnapshot<{ USD: number }>(OFFLINE_CACHE_KEYS.fx, store);
    assert.ok(read);
    assert.equal(read.data.USD, 93.67);
    assert.equal(formatSnapshotDate(read.cachedAt), "2026-12-30");

    clearOfflineSnapshots(store);
    assert.equal(readOfflineSnapshot(OFFLINE_CACHE_KEYS.fx, store), null);
  });

  it("handles corrupt JSON and null storage without throwing", () => {
    const store = createMemoryStorage();
    store.setItem(`safargo_dhruv_cache_v1:${OFFLINE_CACHE_KEYS.visa}`, "{not-json");
    assert.equal(readOfflineSnapshot(OFFLINE_CACHE_KEYS.visa, store), null);
    assert.equal(saveOfflineSnapshot(OFFLINE_CACHE_KEYS.visa, { ok: true }, null), null);
    assert.equal(formatSnapshotDate("bad"), "Unknown date");
    assert.equal(formatSnapshotDate(null), "Not cached yet");
  });
});
