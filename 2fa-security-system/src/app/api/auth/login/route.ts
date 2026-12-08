import { NextResponse } from "next/server";
import { verifyPassword } from "@/lib/auth-crypto";
import { findUserByUsername, logAuthEvent } from "@/lib/db";
import {
  checkRateLimit,
  clearRateLimit,
  extractClientIp,
  recordFailedAttempt,
} from "@/lib/rate-limit";
import {
  clearAllAuthCookies,
  issuePending2faCookie,
  issueSetup2faCookie,
} from "@/lib/session";
import { loginSchema } from "@/lib/validation";

const MAX_LOGIN_ATTEMPTS = 5;
const LOGIN_WINDOW_MS = 60 * 1000;

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    const parsed = loginSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Username and password are required." },
        { status: 400, headers: { "Cache-Control": "no-store" } }
      );
    }

    const { username, password } = parsed.data;
    const ip = extractClientIp(request);
    const rateKey = `login:${ip}:${username.toLowerCase()}`;
    const limit = await checkRateLimit(rateKey, MAX_LOGIN_ATTEMPTS);

    if (!limit.allowed) {
      return NextResponse.json(
        {
          error: `Too many failed login attempts. Please wait ${limit.retryAfterSeconds}s and try again.`,
        },
        {
          status: 429,
          headers: {
            "Cache-Control": "no-store",
            "Retry-After": String(limit.retryAfterSeconds),
          },
        }
      );
    }

    const user = await findUserByUsername(username);
    const passwordOk = await verifyPassword(password, user?.password_hash ?? null);

    if (!user || !passwordOk) {
      await recordFailedAttempt(rateKey, LOGIN_WINDOW_MS);
      if (user) {
        await logAuthEvent({
          userId: user.id,
          username: user.username,
          eventType: "LOGIN_STEP1_FAILED",
          details: "Factor 1 failed: incorrect password.",
        });
      }
      return NextResponse.json(
        { error: "Invalid username or password." },
        { status: 401, headers: { "Cache-Control": "no-store" } }
      );
    }

    await clearRateLimit(rateKey);
    await clearAllAuthCookies();

    if (user.totp_verified === 0) {
      await issueSetup2faCookie(user.id, user.username);
      await logAuthEvent({
        userId: user.id,
        username: user.username,
        eventType: "LOGIN_RESUME_SETUP",
        details: "Factor 1 passed; redirected to complete pending 2FA QR enrollment.",
      });
      return NextResponse.json(
        {
          message: "Password verified. Complete your 2FA setup to continue.",
          nextStep: "/setup-2fa",
        },
        { status: 200, headers: { "Cache-Control": "no-store" } }
      );
    }

    await issuePending2faCookie(user.id, user.username);
    await logAuthEvent({
      userId: user.id,
      username: user.username,
      eventType: "LOGIN_STEP1_SUCCESS",
      details: "Factor 1 (password) verified; awaiting Factor 2 (TOTP).",
    });

    return NextResponse.json(
      {
        message: "Password verified. Enter your 6-digit authenticator code.",
        nextStep: "/verify-2fa",
      },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    console.error("Login error:", error);
    return NextResponse.json(
      { error: "Unable to process login right now." },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}
