import { NextRequest, NextResponse } from "next/server";
import { requireIdentity } from "../../../../../cursor/identity";
import {
  CursorApiError,
  archiveAgent,
  deleteAgent,
  getApiKey,
  unarchiveAgent,
} from "@/lib/cursor-agents-api";
import { readJsonObject } from "@/lib/request-json";

type RouteCtx = { params: Promise<{ id: string }> };

export async function DELETE(request: NextRequest, ctx: RouteCtx) {
  const identity = await requireIdentity(request);
  if (identity instanceof Response) return identity;
  const apiKey = getApiKey();
  if (!apiKey) {
    return NextResponse.json({ error: "missing_api_key" }, { status: 503 });
  }

  const { id } = await ctx.params;
  try {
    await deleteAgent(apiKey, id);
    return NextResponse.json({ id, deleted: true });
  } catch (e) {
    if (e instanceof CursorApiError) {
      return NextResponse.json(
        { error: "cursor_api", status: e.status, message: e.message },
        { status: e.status },
      );
    }
    throw e;
  }
}

export async function POST(request: NextRequest, ctx: RouteCtx) {
  const identity = await requireIdentity(request);
  if (identity instanceof Response) return identity;

  const apiKey = getApiKey();
  if (!apiKey) {
    return NextResponse.json({ error: "missing_api_key" }, { status: 503 });
  }

  const { id } = await ctx.params;
  const body = await readJsonObject(request);
  if (body instanceof Response) return body;

  if (body.action !== "archive" && body.action !== "unarchive") {
    return NextResponse.json({ error: "invalid_action" }, { status: 400 });
  }

  try {
    if (body.action === "archive") await archiveAgent(apiKey, id);
    else await unarchiveAgent(apiKey, id);
    return NextResponse.json({ id, action: body.action });
  } catch (e) {
    if (e instanceof CursorApiError) {
      return NextResponse.json(
        { error: "cursor_api", status: e.status, message: e.message },
        { status: e.status },
      );
    }
    throw e;
  }
}
