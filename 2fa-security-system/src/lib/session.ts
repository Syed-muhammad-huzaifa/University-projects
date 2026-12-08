import crypto from "node:crypto";
import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";
import { findUserById, type UserRecord } from "@/lib/db";

export const SETUP_2FA_COOKIE = "infosec_setup_2fa";
export const PENDING_2FA_COOKIE = "infosec_pending_2fa";
export const AUTH_SESSION_COOKIE = "infosec_session";

export type SessionStage = "setup_2fa" | "pending_2fa" | "authenticated";

export interface StageTokenPayload {
  stage: SessionStage;
  userId: number;
  username: string;
  jti: string;
}

const SETUP_TTL_SECONDS = 15 * 60; // 15 minutes
const PENDING_TTL_SECONDS = 5 * 60; // 5 minutes
const SESSION_TTL_SECONDS = 2 * 60 * 60; // 2 hours

function getSecretKey(): Uint8Array {
  const secret = process.env.AUTH_SESSION_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error(
      "AUTH_SESSION_SECRET must be configured with at least 32 characters."
    );
  }
  return new TextEncoder().encode(secret);
}

function cookieOptions(maxAgeSeconds: number) {
  const isSecure =
    process.env.COOKIE_SECURE === "true" ||
    (process.env.VERCEL === "1" && process.env.COOKIE_SECURE !== "false");

  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: isSecure,
    path: "/",
    maxAge: maxAgeSeconds,
  };
}

async function signStageToken(
  payload: Omit<StageTokenPayload, "jti">,
  ttlSeconds: number
): Promise<string> {
  const jti = crypto.randomUUID();
  return new SignJWT({
    stage: payload.stage,
    userId: payload.userId,
    username: payload.username,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setJti(jti)
    .setIssuedAt()
    .setExpirationTime(`${ttlSeconds}s`)
    .sign(getSecretKey());
}

export async function verifyStageToken(
  token: string | undefined,
  expectedStage: SessionStage
): Promise<StageTokenPayload | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, getSecretKey(), {
      algorithms: ["HS256"],
    });
    if (
      payload.stage !== expectedStage ||
      typeof payload.userId !== "number" ||
      typeof payload.username !== "string" ||
      typeof payload.jti !== "string"
    ) {
      return null;
    }
    return {
      stage: expectedStage,
      userId: payload.userId,
      username: payload.username,
      jti: payload.jti,
    };
  } catch {
    return null;
  }
}

export async function issueSetup2faCookie(userId: number, username: string): Promise<void> {
  const token = await signStageToken(
    { stage: "setup_2fa", userId, username },
    SETUP_TTL_SECONDS
  );
  const store = await cookies();
  store.set(SETUP_2FA_COOKIE, token, cookieOptions(SETUP_TTL_SECONDS));
}

export async function issuePending2faCookie(userId: number, username: string): Promise<void> {
  const token = await signStageToken(
    { stage: "pending_2fa", userId, username },
    PENDING_TTL_SECONDS
  );
  const store = await cookies();
  store.set(PENDING_2FA_COOKIE, token, cookieOptions(PENDING_TTL_SECONDS));
}

export async function issueAuthSessionCookie(userId: number, username: string): Promise<void> {
  const token = await signStageToken(
    { stage: "authenticated", userId, username },
    SESSION_TTL_SECONDS
  );
  const store = await cookies();
  store.set(AUTH_SESSION_COOKIE, token, cookieOptions(SESSION_TTL_SECONDS));
}

export async function getSetup2faSession(): Promise<StageTokenPayload | null> {
  const store = await cookies();
  return verifyStageToken(store.get(SETUP_2FA_COOKIE)?.value, "setup_2fa");
}

export async function getPending2faSession(): Promise<StageTokenPayload | null> {
  const store = await cookies();
  return verifyStageToken(store.get(PENDING_2FA_COOKIE)?.value, "pending_2fa");
}

export async function getAuthenticatedSession(): Promise<StageTokenPayload | null> {
  const store = await cookies();
  return verifyStageToken(store.get(AUTH_SESSION_COOKIE)?.value, "authenticated");
}

export async function getVerifiedSessionUser(): Promise<UserRecord | null> {
  const session = await getAuthenticatedSession();
  if (!session) return null;
  const user = await findUserById(session.userId);
  if (!user || user.totp_verified !== 1) {
    return null;
  }
  return user;
}

export async function clearAllAuthCookies(): Promise<void> {
  const store = await cookies();
  store.delete(SETUP_2FA_COOKIE);
  store.delete(PENDING_2FA_COOKIE);
  store.delete(AUTH_SESSION_COOKIE);
}

export async function clearStageCookies(): Promise<void> {
  const store = await cookies();
  store.delete(SETUP_2FA_COOKIE);
  store.delete(PENDING_2FA_COOKIE);
}
