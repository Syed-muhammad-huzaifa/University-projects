import { NextResponse } from "next/server";
import { generateTotpSecret, hashPassword } from "@/lib/auth-crypto";
import {
  createUser,
  findUserByUsername,
  isUniqueConstraintError,
  logAuthEvent,
} from "@/lib/db";
import {
  checkRateLimit,
  extractClientIp,
  recordFailedAttempt,
} from "@/lib/rate-limit";
import { clearAllAuthCookies, issueSetup2faCookie } from "@/lib/session";
import { registerSchema } from "@/lib/validation";

const MAX_REGISTER_PER_WINDOW = 10;
const REGISTER_WINDOW_MS = 5 * 60 * 1000;

export async function POST(request: Request) {
  try {
    const ip = extractClientIp(request);
    const rateKey = `register:${ip}`;
    const limit = await checkRateLimit(rateKey, MAX_REGISTER_PER_WINDOW);
    if (!limit.allowed) {
      return NextResponse.json(
        {
          error: `Too many registration attempts. Please wait ${limit.retryAfterSeconds}s and try again.`,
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

    const body = await request.json().catch(() => null);
    const parsed = registerSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid input." },
        { status: 400, headers: { "Cache-Control": "no-store" } }
      );
    }

    const { username, password } = parsed.data;
    const existing = await findUserByUsername(username);
    if (existing) {
      return NextResponse.json(
        { error: "Username is already taken. Please choose another." },
        { status: 409, headers: { "Cache-Control": "no-store" } }
      );
    }

    await recordFailedAttempt(rateKey, REGISTER_WINDOW_MS);

    const passwordHash = await hashPassword(password);
    const totpSecret = generateTotpSecret();
    const user = await createUser({
      username,
      passwordHash,
      totpSecret,
    });

    await logAuthEvent({
      userId: user.id,
      username: user.username,
      eventType: "REGISTER",
      details: "Account created with salted bcrypt password hash; awaiting 2FA setup.",
    });

    await clearAllAuthCookies();
    await issueSetup2faCookie(user.id, user.username);

    return NextResponse.json(
      {
        message: "Account created. Scan the QR code to activate 2FA.",
        nextStep: "/setup-2fa",
        username: user.username,
      },
      { status: 201, headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      return NextResponse.json(
        { error: "Username is already taken. Please choose another." },
        { status: 409, headers: { "Cache-Control": "no-store" } }
      );
    }
    console.error("Register error:", error);
    return NextResponse.json(
      { error: "Unable to create account right now." },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}
