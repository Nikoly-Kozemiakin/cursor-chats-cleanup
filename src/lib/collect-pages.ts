export const MAX_AGENT_PAGES = 50;
export const AGENTS_PAGE_SIZE = 100;

export async function collectPages<T>(
  load: (cursor?: string) => Promise<{ items: T[]; nextCursor?: string }>,
  maxPages = MAX_AGENT_PAGES,
): Promise<{ items: T[]; truncated: boolean }> {
  const items: T[] = [];
  let cursor: string | undefined;
  for (let page = 0; page < maxPages; page++) {
    const batch = await load(cursor);
    items.push(...batch.items);
    if (!batch.nextCursor) return { items, truncated: false };
    cursor = batch.nextCursor;
  }
  return { items, truncated: true };
}
