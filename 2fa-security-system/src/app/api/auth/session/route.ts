import { NextResponse } from "next/server";
import { findUserById, getRecentAuthLogs } from "@/lib/db";
import { getAuthenticatedSession } from "@/lib/session";

export async function GET() {
  const session = await getAuthenticatedSession();
  if (!session) {
    return NextResponse.json(
      { error: "Unauthorized. Complete both password and TOTP verification." },
      { status: 401, headers: { "Cache-Control": "no-store" } }
    );
  }

  const user = await findUserById(session.userId);
  if (!user) {
    return NextResponse.json(
      { error: "Account not found." },
      { status: 401, headers: { "Cache-Control": "no-store" } }
    );
  }

  const logs = await getRecentAuthLogs(user.id, 15);

  return NextResponse.json(
    {
      user: {
        id: user.id,
        username: user.username,
        passwordHash: user.password_hash,
        totpVerified: user.totp_verified === 1,
        createdAt: user.created_at,
        lastLoginAt: user.last_login_at,
      },
      logs,
    },
    { status: 200, headers: { "Cache-Control": "no-store" } }
  );
}
