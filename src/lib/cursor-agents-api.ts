import { AGENTS_PAGE_SIZE, collectPages } from "./collect-pages";

const API_BASE = "https://api.cursor.com/v1";

export type AgentListItem = {
  id: string;
  name: string;
  status: string;
  url?: string;
  createdAt?: string;
  updatedAt?: string;
  latestRunId?: string;
};

export type ListAgentsResponse = {
  items: AgentListItem[];
  nextCursor?: string;
};

export class CursorApiError extends Error {
  status: number;
  body: string;

  constructor(status: number, body: string) {
    super(`Cursor API ${status}: ${body}`);
    this.status = status;
    this.body = body;
  }
}

export function getApiKey(): string | null {
  const key = process.env.CLOUD_AGENTS_API_KEY?.trim();
  return key ? key : null;
}

function authHeaders(apiKey: string): HeadersInit {
  const basic = Buffer.from(`${apiKey}:`).toString("base64");
  return {
    Authorization: `Basic ${basic}`,
    "Content-Type": "application/json",
  };
}

async function cursorFetch(
  apiKey: string,
  path: string,
  init?: RequestInit,
): Promise<Response> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: { ...authHeaders(apiKey), ...init?.headers },
    cache: "no-store",
  });
  return res;
}

async function parseError(res: Response): Promise<never> {
  const text = await res.text();
  throw new CursorApiError(res.status, text.slice(0, 500));
}

export async function listAgentsPage(
  apiKey: string,
  options?: { limit?: number; cursor?: string; includeArchived?: boolean },
): Promise<ListAgentsResponse> {
  const params = new URLSearchParams();
  params.set("limit", String(options?.limit ?? 100));
  if (options?.cursor) params.set("cursor", options.cursor);
  if (options?.includeArchived === false) {
    params.set("includeArchived", "false");
  }

  const res = await cursorFetch(apiKey, `/agents?${params.toString()}`);
  if (!res.ok) await parseError(res);
  return res.json() as Promise<ListAgentsResponse>;
}

export async function listAllAgents(
  apiKey: string,
  includeArchived: boolean,
): Promise<{ agents: AgentListItem[]; truncated: boolean }> {
  const collected = await collectPages((cursor) =>
    listAgentsPage(apiKey, {
      limit: AGENTS_PAGE_SIZE,
      cursor,
      includeArchived,
    }),
  );
  return { agents: collected.items, truncated: collected.truncated };
}

export async function archiveAgent(apiKey: string, id: string): Promise<void> {
  const res = await cursorFetch(apiKey, `/agents/${encodeURIComponent(id)}/archive`, {
    method: "POST",
  });
  if (!res.ok) await parseError(res);
}

export async function unarchiveAgent(apiKey: string, id: string): Promise<void> {
  const res = await cursorFetch(apiKey, `/agents/${encodeURIComponent(id)}/unarchive`, {
    method: "POST",
  });
  if (!res.ok) await parseError(res);
}

export async function deleteAgent(apiKey: string, id: string): Promise<void> {
  const res = await cursorFetch(apiKey, `/agents/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
  if (!res.ok) await parseError(res);
}
