import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/server/guard";
import { sameOrigin, fail } from "@/server/member-session";
import { getDB } from "@/server/db";
import {
  getAIConfig,
  listProviderModels,
  publicAIConfig,
  saveAIConfig,
  testProviderConnection,
} from "@/server/editorial-ai";
export const dynamic = "force-dynamic";
export async function GET() {
  const guard = await requireAuth();
  if (guard) return guard;
  return NextResponse.json(publicAIConfig(getAIConfig(getDB())), {
    headers: { "Cache-Control": "private, no-store" },
  });
}
export async function POST(req: NextRequest) {
  const guard = await requireAuth();
  if (guard) return guard;
  const origin = sameOrigin(req);
  if (origin) return origin;
  try {
    const body = (await req.json()) as Record<string, unknown>;
    const action = typeof body?.action === "string" ? body.action : "save";
    if (action === "models") {
      const saved = getAIConfig(getDB());
      const baseUrl = String(body.baseUrl || saved.baseUrl || "").trim();
      const inputKey = typeof body.apiKey === "string" ? body.apiKey.trim() : "";
      const apiKey =
        inputKey ||
        (baseUrl.replace(/\/$/, "") === saved.baseUrl.replace(/\/$/, "")
          ? saved.apiKey
          : "");
      const result = await listProviderModels({ baseUrl, apiKey });
      return NextResponse.json(result, {
        headers: { "Cache-Control": "private, no-store" },
      });
    }
    if (action === "test") {
      const saved = getAIConfig(getDB());
      const baseUrl = String(body.baseUrl || saved.baseUrl || "").trim();
      const model = String(body.model || saved.model || "").trim();
      const inputKey = typeof body.apiKey === "string" ? body.apiKey.trim() : "";
      const apiKey =
        inputKey ||
        (baseUrl.replace(/\/$/, "") === saved.baseUrl.replace(/\/$/, "")
          ? saved.apiKey
          : "");
      const result = await testProviderConnection({ baseUrl, apiKey, model });
      return NextResponse.json(result, {
        headers: { "Cache-Control": "private, no-store" },
      });
    }
    return NextResponse.json(saveAIConfig(getDB(), body), {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (e) {
    return fail(e);
  }
}
