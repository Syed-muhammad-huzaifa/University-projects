import { NextResponse } from "next/server";
import { verifyTotpToken } from "@/lib/auth-crypto";
import { findUserById, logAuthEvent, recordTotpLogin } from "@/lib/db";
import { checkRateLimit, clearRateLimit, recordFailedAttempt } from "@/lib/rate-limit";
import {
  clearStageCookies,
  getPending2faSession,
  issueAuthSessionCookie,
} from "@/lib/session";
import { totpVerifySchema } from "@/lib/validation";

const MAX_TOTP_ATTEMPTS = 5;
const TOTP_WINDOW_MS = 5 * 60 * 1000;

export async function POST(request: Request) {
  const pending = await getPending2faSession();
  if (!pending) {
    return NextResponse.json(
      { error: "Two-factor session expired or missing. Please sign in again." },
      { status: 401, headers: { "Cache-Control": "no-store" } }
    );
  }

  const rateKey = `totp:${pending.jti}`;
  const limit = await checkRateLimit(rateKey, MAX_TOTP_ATTEMPTS);
  if (!limit.allowed) {
    await clearStageCookies();
    return NextResponse.json(
      { error: "Too many invalid codes. Please sign in again with your password." },
      { status: 429, headers: { "Cache-Control": "no-store" } }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = totpVerifySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Enter a valid 6-digit code." },
      { status: 400, headers: { "Cache-Control": "no-store" } }
    );
  }

  const user = await findUserById(pending.userId);
  if (!user || user.totp_verified !== 1) {
    await clearStageCookies();
    return NextResponse.json(
      { error: "Account state invalid. Please sign in again." },
      { status: 401, headers: { "Cache-Control": "no-store" } }
    );
  }

  const verification = verifyTotpToken(
    user.username,
    user.totp_secret,
    parsed.data.code
  );

  if (!verification.valid || verification.timeStep === null) {
    const attempts = await recordFailedAttempt(rateKey, TOTP_WINDOW_MS);
    await logAuthEvent({
      userId: user.id,
      username: user.username,
      eventType: "LOGIN_STEP2_FAILED",
      details: `Factor 2 failed: invalid or expired TOTP code (attempt ${attempts}/${MAX_TOTP_ATTEMPTS}).`,
    });

    if (attempts >= MAX_TOTP_ATTEMPTS) {
      await clearStageCookies();
      return NextResponse.json(
        { error: "Too many invalid codes. Please sign in again with your password." },
        { status: 429, headers: { "Cache-Control": "no-store" } }
      );
    }

    return NextResponse.json(
      {
        error: `Invalid or expired 6-digit code (${MAX_TOTP_ATTEMPTS - attempts} attempts remaining).`,
      },
      { status: 401, headers: { "Cache-Control": "no-store" } }
    );
  }

  // Prevent replay attacks within the same 30-second window.
  if (user.last_totp_step !== null && verification.timeStep <= user.last_totp_step) {
    await logAuthEvent({
      userId: user.id,
      username: user.username,
      eventType: "LOGIN_STEP2_REPLAY_BLOCKED",
      details: "Blocked reuse of a previously accepted TOTP code.",
    });
    return NextResponse.json(
      {
        error:
          "This code has already been used. Please wait for the next 30-second code.",
      },
      { status: 401, headers: { "Cache-Control": "no-store" } }
    );
  }

  await clearRateLimit(rateKey);
  await recordTotpLogin(user.id, verification.timeStep);
  await logAuthEvent({
    userId: user.id,
    username: user.username,
    eventType: "LOGIN_STEP2_SUCCESS",
    details: "Factor 2 (TOTP) verified. Full authenticated session granted.",
  });

  await clearStageCookies();
  await issueAuthSessionCookie(user.id, user.username);

  return NextResponse.json(
    {
      message: "Authentication complete.",
      nextStep: "/dashboard",
    },
    { status: 200, headers: { "Cache-Control": "no-store" } }
  );
}
