import { NextRequest, NextResponse } from "next/server";
import { requireIdentity } from "../../../../../cursor/identity";
import { BATCH_CONCURRENCY, mapPool, parseBatchRequest } from "@/lib/batch-request";
import {
  archiveAgent,
  deleteAgent,
  getApiKey,
  unarchiveAgent,
} from "@/lib/cursor-agents-api";
import { readJsonObject } from "@/lib/request-json";

export async function POST(request: NextRequest) {
  const identity = await requireIdentity(request);
  if (identity instanceof Response) return identity;

  const apiKey = getApiKey();
  if (!apiKey) {
    return NextResponse.json({ error: "missing_api_key" }, { status: 503 });
  }

  const body = await readJsonObject(request);
  if (body instanceof Response) return body;
  const parsed = parseBatchRequest(body);
  if (!parsed.ok) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }

  const run = async (id: string) => {
    if (parsed.action === "delete") await deleteAgent(apiKey, id);
    else if (parsed.action === "archive") await archiveAgent(apiKey, id);
    else await unarchiveAgent(apiKey, id);
    return id;
  };

  const results = await mapPool(parsed.ids, BATCH_CONCURRENCY, run);
  const ok = results
    .filter((r) => r.status === "fulfilled")
    .map((r) => (r as PromiseFulfilledResult<string>).value);
  const failed = results
    .map((r, i) => ({ id: parsed.ids[i], r }))
    .filter(({ r }) => r.status === "rejected")
    .map(({ id, r }) => ({
      id,
      message:
        r.status === "rejected"
          ? r.reason instanceof Error
            ? r.reason.message
            : String(r.reason)
          : "",
    }));

  const status = failed.length === 0 ? 200 : ok.length === 0 ? 502 : 207;
  return NextResponse.json(
    { action: parsed.action, succeeded: ok, failed },
    { status },
  );
}
