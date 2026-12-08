import { NextResponse } from "next/server";
import { clearStageCookies } from "@/lib/session";

export async function POST() {
  await clearStageCookies();
  return NextResponse.json(
    { ok: true, nextStep: "/login" },
    { status: 200, headers: { "Cache-Control": "no-store" } }
  );
}
