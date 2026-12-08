import { NextResponse } from "next/server";
import {
  TOTP_ISSUER,
  generateTotpSetupAssets,
  verifyTotpToken,
} from "@/lib/auth-crypto";
import { findUserById, logAuthEvent, markTotpVerified } from "@/lib/db";
import {
  checkRateLimit,
  clearRateLimit,
  recordFailedAttempt,
} from "@/lib/rate-limit";
import { clearStageCookies, getSetup2faSession } from "@/lib/session";
import { totpVerifySchema } from "@/lib/validation";

const MAX_SETUP_ATTEMPTS = 5;
const SETUP_WINDOW_MS = 15 * 60 * 1000;

export async function GET() {
  const setupSession = await getSetup2faSession();
  if (!setupSession) {
    return NextResponse.json(
      { error: "2FA setup session is missing or expired. Please register or sign in." },
      { status: 401, headers: { "Cache-Control": "no-store" } }
    );
  }

  const user = await findUserById(setupSession.userId);
  if (!user) {
    return NextResponse.json(
      { error: "Account not found." },
      { status: 404, headers: { "Cache-Control": "no-store" } }
    );
  }

  if (user.totp_verified === 1) {
    return NextResponse.json(
      { error: "Two-factor authentication is already active on this account." },
      { status: 400, headers: { "Cache-Control": "no-store" } }
    );
  }

  const { otpauthUri, qrDataUrl } = await generateTotpSetupAssets(
    user.username,
    user.totp_secret
  );

  return NextResponse.json(
    {
      username: user.username,
      issuer: TOTP_ISSUER,
      qrDataUrl,
      manualKey: user.totp_secret,
      otpauthUri,
    },
    { status: 200, headers: { "Cache-Control": "no-store" } }
  );
}

export async function POST(request: Request) {
  const setupSession = await getSetup2faSession();
  if (!setupSession) {
    return NextResponse.json(
      { error: "2FA setup session is missing or expired. Please sign in again." },
      { status: 401, headers: { "Cache-Control": "no-store" } }
    );
  }

  const rateKey = `setup:${setupSession.jti}`;
  const limit = await checkRateLimit(rateKey, MAX_SETUP_ATTEMPTS);
  if (!limit.allowed) {
    await clearStageCookies();
    return NextResponse.json(
      { error: "Too many invalid codes. Please sign in again to restart 2FA setup." },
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

  const user = await findUserById(setupSession.userId);
  if (!user) {
    await clearStageCookies();
    return NextResponse.json(
      { error: "Account not found." },
      { status: 404, headers: { "Cache-Control": "no-store" } }
    );
  }

  const verification = verifyTotpToken(
    user.username,
    user.totp_secret,
    parsed.data.code
  );

  if (!verification.valid || verification.timeStep === null) {
    const attempts = await recordFailedAttempt(rateKey, SETUP_WINDOW_MS);
    await logAuthEvent({
      userId: user.id,
      username: user.username,
      eventType: "TOTP_SETUP_FAILED",
      details: `Initial 6-digit authenticator verification failed during 2FA enrollment (attempt ${attempts}/${MAX_SETUP_ATTEMPTS}).`,
    });

    if (attempts >= MAX_SETUP_ATTEMPTS) {
      await clearStageCookies();
      return NextResponse.json(
        { error: "Too many invalid codes. Please sign in again to restart 2FA setup." },
        { status: 429, headers: { "Cache-Control": "no-store" } }
      );
    }

    return NextResponse.json(
      {
        error: `Invalid or expired 6-digit code (${MAX_SETUP_ATTEMPTS - attempts} attempts remaining).`,
      },
      { status: 400, headers: { "Cache-Control": "no-store" } }
    );
  }

  await clearRateLimit(rateKey);
  await markTotpVerified(user.id);
  await logAuthEvent({
    userId: user.id,
    username: user.username,
    eventType: "TOTP_SETUP_SUCCESS",
    details: "TOTP authenticator app verified and 2FA activated.",
  });

  await clearStageCookies();

  return NextResponse.json(
    {
      message: "Two-factor authentication is now enabled. You can sign in.",
      nextStep: "/login?setup=complete",
    },
    { status: 200, headers: { "Cache-Control": "no-store" } }
  );
}
