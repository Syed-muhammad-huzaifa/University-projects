import { NextResponse } from "next/server";
import { logAuthEvent } from "@/lib/db";
import { clearAllAuthCookies, getAuthenticatedSession } from "@/lib/session";

export async function POST() {
  const session = await getAuthenticatedSession();
  if (session) {
    await logAuthEvent({
      userId: session.userId,
      username: session.username,
      eventType: "LOGOUT",
      details: "User signed out and cleared authenticated session cookie.",
    });
  }

  await clearAllAuthCookies();

  return NextResponse.json(
    { ok: true, nextStep: "/login" },
    { status: 200, headers: { "Cache-Control": "no-store" } }
  );
}
