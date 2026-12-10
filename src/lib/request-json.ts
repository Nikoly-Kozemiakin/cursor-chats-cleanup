import { NextResponse } from "next/server";

export async function readJsonObject(
  request: Request,
): Promise<Record<string, unknown> | Response> {
  let value: unknown;
  try {
    value = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }
  return value as Record<string, unknown>;
}
