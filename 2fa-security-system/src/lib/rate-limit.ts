import {
  clearAllRateLimitRecordsForTests,
  deleteRateLimitRecord,
  getRateLimitRecord,
  incrementRateLimitRecord,
} from "@/lib/db";

export function extractClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0]?.trim() || "127.0.0.1";
  }
  return request.headers.get("x-real-ip") || "127.0.0.1";
}

export async function checkRateLimit(
  key: string,
  maxAttempts: number
): Promise<{ allowed: boolean; remaining: number; retryAfterSeconds: number }> {
  const now = Date.now();
  const existing = await getRateLimitRecord(key);

  if (!existing || existing.resetAt <= now) {
    return {
      allowed: true,
      remaining: maxAttempts,
      retryAfterSeconds: 0,
    };
  }

  if (existing.count >= maxAttempts) {
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds: Math.max(
        1,
        Math.ceil((existing.resetAt - now) / 1000)
      ),
    };
  }

  return {
    allowed: true,
    remaining: maxAttempts - existing.count,
    retryAfterSeconds: 0,
  };
}

export async function recordFailedAttempt(
  key: string,
  windowMs: number
): Promise<number> {
  return incrementRateLimitRecord(key, windowMs);
}

export async function clearRateLimit(key: string): Promise<void> {
  await deleteRateLimitRecord(key);
}

export async function resetAllRateLimitsForTests(): Promise<void> {
  await clearAllRateLimitRecordsForTests();
}
