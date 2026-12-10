export const BATCH_LIMIT = 100;
export const BATCH_CONCURRENCY = 5;

const ACTIONS = ["archive", "unarchive", "delete"] as const;
export type BatchAction = (typeof ACTIONS)[number];

export type BatchRequest =
  | { ok: true; ids: string[]; action: BatchAction }
  | { ok: false; error: "empty_ids" | "too_many_ids" | "invalid_action" | "invalid_id" };

export function parseBatchRequest(body: Record<string, unknown>): BatchRequest {
  const { ids, action } = body;
  if (!Array.isArray(ids) || ids.length === 0) {
    return { ok: false, error: "empty_ids" };
  }
  if (ids.length > BATCH_LIMIT) {
    return { ok: false, error: "too_many_ids" };
  }
  if (!ACTIONS.includes(action as BatchAction)) {
    return { ok: false, error: "invalid_action" };
  }
  const cleaned: string[] = [];
  for (const id of ids) {
    if (typeof id !== "string" || id.trim() === "") {
      return { ok: false, error: "invalid_id" };
    }
    cleaned.push(id.trim());
  }
  return { ok: true, ids: cleaned, action: action as BatchAction };
}

export async function mapPool<T, R>(
  items: T[],
  limit: number,
  fn: (item: T) => Promise<R>,
): Promise<PromiseSettledResult<R>[]> {
  const results: PromiseSettledResult<R>[] = new Array(items.length);
  let next = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (next < items.length) {
      const index = next++;
      try {
        results[index] = { status: "fulfilled", value: await fn(items[index]) };
      } catch (reason) {
        results[index] = { status: "rejected", reason };
      }
    }
  });
  await Promise.all(workers);
  return results;
}
