import { NextRequest, NextResponse } from "next/server";
import {
  authenticateUser,
  createSessionToken,
  SESSION_COOKIE_NAME,
} from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { email?: string; password?: string };
    const result = await authenticateUser(body.email || "", body.password || "");
    if (!result.ok) {
      return NextResponse.json(
        { ok: false, message: result.error },
        { status: 401 }
      );
    }

    const token = createSessionToken(result.user);
    const res = NextResponse.json({ ok: true, user: result.user });
    res.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 7 * 24 * 60 * 60,
      secure: req.nextUrl.protocol === "https:",
    });
    return res;
  } catch (err) {
    console.error("[login]", err);
    return NextResponse.json(
      { ok: false, message: "Login failed. Please try again." },
      { status: 500 }
    );
  }
}
