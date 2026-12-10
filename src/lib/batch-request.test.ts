import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { parseBatchRequest, mapPool, BATCH_CONCURRENCY } from "./batch-request.ts";
import { collectPages } from "./collect-pages.ts";

describe("parseBatchRequest", () => {
  it("rejects an unknown action", () => {
    const result = parseBatchRequest({ ids: ["bc-1"], action: "explode" });
    assert.deepEqual(result, { ok: false, error: "invalid_action" });
  });

  it("rejects a blank id", () => {
    const result = parseBatchRequest({ ids: ["bc-1", "  "], action: "archive" });
    assert.deepEqual(result, { ok: false, error: "invalid_id" });
  });

  it("rejects a non-string id", () => {
    const result = parseBatchRequest({ ids: [12], action: "delete" });
    assert.deepEqual(result, { ok: false, error: "invalid_id" });
  });

  it("accepts a trimmed id and a known action", () => {
    const result = parseBatchRequest({ ids: [" bc-1 "], action: "unarchive" });
    assert.deepEqual(result, { ok: true, ids: ["bc-1"], action: "unarchive" });
  });
});

describe("mapPool", () => {
  it("keeps fewer than the limit in flight", async () => {
    let active = 0;
    let peak = 0;
    const results = await mapPool([1, 2, 3, 4, 5, 6, 7], BATCH_CONCURRENCY, async (n) => {
      active += 1;
      peak = Math.max(peak, active);
      await new Promise((resolve) => setTimeout(resolve, 5));
      active -= 1;
      return n;
    });
    assert.equal(peak <= BATCH_CONCURRENCY, true);
    assert.deepEqual(
      results.map((r) => (r.status === "fulfilled" ? r.value : null)),
      [1, 2, 3, 4, 5, 6, 7],
    );
  });
});

describe("collectPages", () => {
  it("reports truncation when a cursor remains after the page cap", async () => {
    const result = await collectPages(async (cursor) => {
      const page = cursor ? Number(cursor) : 0;
      return { items: [page], nextCursor: String(page + 1) };
    }, 3);
    assert.deepEqual(result, { items: [0, 1, 2], truncated: true });
  });

  it("does not report truncation when the last page has no cursor", async () => {
    const result = await collectPages(async () => ({ items: ["a"] }), 3);
    assert.deepEqual(result, { items: ["a"], truncated: false });
  });
});
