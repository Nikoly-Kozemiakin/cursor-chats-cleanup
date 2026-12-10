import { NextRequest, NextResponse } from "next/server";
import { requireIdentity } from "../../../../cursor/identity";
import {
  CursorApiError,
  getApiKey,
  listAllAgents,
} from "@/lib/cursor-agents-api";

export async function GET(request: NextRequest) {
  const identity = await requireIdentity(request);
  if (identity instanceof Response) return identity;
  const apiKey = getApiKey();
  if (!apiKey) {
    return NextResponse.json(
      {
        error: "missing_api_key",
        message:
          "Set CLOUD_AGENTS_API_KEY (Cursor Dashboard → API Keys, with Cloud Agents access).",
      },
      { status: 503 },
    );
  }

  const includeArchived =
    request.nextUrl.searchParams.get("includeArchived") !== "false";

  try {
    const { agents, truncated } = await listAllAgents(apiKey, includeArchived);
    agents.sort((a, b) => {
      const ta = a.updatedAt ?? a.createdAt ?? "";
      const tb = b.updatedAt ?? b.createdAt ?? "";
      return tb.localeCompare(ta);
    });
    return NextResponse.json({ agents, count: agents.length, truncated });
  } catch (e) {
    if (e instanceof CursorApiError) {
      return NextResponse.json(
        { error: "cursor_api", status: e.status, message: e.message },
        { status: e.status >= 400 && e.status < 600 ? e.status : 502 },
      );
    }
    throw e;
  }
}
