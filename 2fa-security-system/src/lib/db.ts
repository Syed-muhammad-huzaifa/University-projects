import { neon, type NeonQueryFunction } from "@neondatabase/serverless";

export interface UserRecord {
  id: number;
  username: string;
  password_hash: string;
  totp_secret: string;
  totp_verified: number;
  last_totp_step: number | null;
  created_at: string;
  last_login_at: string | null;
}

export interface AuthLogRecord {
  id: number;
  user_id: number | null;
  username: string;
  event_type: string;
  details: string;
  created_at: string;
}

const globalForDb = globalThis as unknown as {
  __neonSql?: NeonQueryFunction<false, false>;
  __neonUrl?: string;
  __neonSchemaReady?: Promise<void>;
};

function getDatabaseUrl(): string {
  const url = process.env.DATABASE_URL?.trim();
  if (!url) {
    throw new Error(
      "DATABASE_URL is not configured. Set your Neon PostgreSQL connection string in .env."
    );
  }
  return url;
}

async function getNeonClient(): Promise<NeonQueryFunction<false, false>> {
  const url = getDatabaseUrl();

  if (!globalForDb.__neonSql || globalForDb.__neonUrl !== url) {
    globalForDb.__neonSql = neon(url);
    globalForDb.__neonUrl = url;
    globalForDb.__neonSchemaReady = undefined;
  }

  const sql = globalForDb.__neonSql;
  if (!globalForDb.__neonSchemaReady) {
    globalForDb.__neonSchemaReady = (async () => {
      await sql`
        CREATE TABLE IF NOT EXISTS users (
          id SERIAL PRIMARY KEY,
          username TEXT NOT NULL,
          password_hash TEXT NOT NULL,
          totp_secret TEXT NOT NULL,
          totp_verified INTEGER NOT NULL DEFAULT 0,
          last_totp_step INTEGER,
          created_at TEXT NOT NULL,
          last_login_at TEXT
        )
      `;
      await sql`
        CREATE UNIQUE INDEX IF NOT EXISTS idx_users_username_lower
        ON users (LOWER(username))
      `;
      await sql`
        CREATE TABLE IF NOT EXISTS auth_logs (
          id SERIAL PRIMARY KEY,
          user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
          username TEXT NOT NULL,
          event_type TEXT NOT NULL,
          details TEXT NOT NULL,
          created_at TEXT NOT NULL
        )
      `;
      await sql`
        CREATE INDEX IF NOT EXISTS idx_auth_logs_user_id
        ON auth_logs(user_id, id DESC)
      `;
      await sql`
        CREATE TABLE IF NOT EXISTS rate_limits (
          key TEXT PRIMARY KEY,
          count INTEGER NOT NULL,
          reset_at BIGINT NOT NULL
        )
      `;
    })().catch((err) => {
      globalForDb.__neonSchemaReady = undefined;
      throw err;
    });
  }

  await globalForDb.__neonSchemaReady;
  return sql;
}

function mapUserRow(
  row: Record<string, unknown> | undefined
): UserRecord | null {
  if (!row) return null;
  return {
    id: Number(row.id),
    username: String(row.username),
    password_hash: String(row.password_hash),
    totp_secret: String(row.totp_secret),
    totp_verified: Number(row.totp_verified),
    last_totp_step:
      row.last_totp_step === null || row.last_totp_step === undefined
        ? null
        : Number(row.last_totp_step),
    created_at: String(row.created_at),
    last_login_at: row.last_login_at ? String(row.last_login_at) : null,
  };
}

function mapLogRow(row: Record<string, unknown>): AuthLogRecord {
  return {
    id: Number(row.id),
    user_id: row.user_id === null ? null : Number(row.user_id),
    username: String(row.username),
    event_type: String(row.event_type),
    details: String(row.details),
    created_at: String(row.created_at),
  };
}

export async function createUser(input: {
  username: string;
  passwordHash: string;
  totpSecret: string;
}): Promise<UserRecord> {
  const sql = await getNeonClient();
  const now = new Date().toISOString();
  const rows = (await sql`
    INSERT INTO users (username, password_hash, totp_secret, totp_verified, created_at)
    VALUES (${input.username}, ${input.passwordHash}, ${input.totpSecret}, 0, ${now})
    RETURNING *
  `) as Record<string, unknown>[];
  const created = mapUserRow(rows[0]);
  if (!created) {
    throw new Error("Failed to load newly created user.");
  }
  return created;
}

export async function findUserByUsername(
  username: string
): Promise<UserRecord | null> {
  const sql = await getNeonClient();
  const rows = (await sql`
    SELECT * FROM users WHERE LOWER(username) = LOWER(${username}) LIMIT 1
  `) as Record<string, unknown>[];
  return mapUserRow(rows[0]);
}

export async function findUserById(id: number): Promise<UserRecord | null> {
  const sql = await getNeonClient();
  const rows = (await sql`
    SELECT * FROM users WHERE id = ${id} LIMIT 1
  `) as Record<string, unknown>[];
  return mapUserRow(rows[0]);
}

export async function markTotpVerified(userId: number): Promise<void> {
  const sql = await getNeonClient();
  await sql`UPDATE users SET totp_verified = 1 WHERE id = ${userId}`;
}

export async function recordTotpLogin(
  userId: number,
  timeStep: number
): Promise<void> {
  const sql = await getNeonClient();
  const now = new Date().toISOString();
  await sql`
    UPDATE users
    SET last_totp_step = ${timeStep}, last_login_at = ${now}
    WHERE id = ${userId}
  `;
}

export async function logAuthEvent(input: {
  userId?: number | null;
  username: string;
  eventType: string;
  details: string;
}): Promise<void> {
  const sql = await getNeonClient();
  const now = new Date().toISOString();
  await sql`
    INSERT INTO auth_logs (user_id, username, event_type, details, created_at)
    VALUES (${input.userId ?? null}, ${input.username}, ${input.eventType}, ${input.details}, ${now})
  `;
}

export async function getRecentAuthLogs(
  userId: number,
  limit = 12
): Promise<AuthLogRecord[]> {
  const sql = await getNeonClient();
  const rows = (await sql`
    SELECT id, user_id, username, event_type, details, created_at
    FROM auth_logs
    WHERE user_id = ${userId}
    ORDER BY id DESC
    LIMIT ${limit}
  `) as Record<string, unknown>[];
  return rows.map(mapLogRow);
}

export function isUniqueConstraintError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const err = error as { code?: string; message?: string };
  if (err.code === "23505") return true;
  const msg = (err.message ?? "").toLowerCase();
  return msg.includes("unique constraint") || msg.includes("duplicate key");
}

export async function getRateLimitRecord(
  key: string
): Promise<{ count: number; resetAt: number } | null> {
  const sql = await getNeonClient();
  const rows = (await sql`
    SELECT count, reset_at FROM rate_limits WHERE key = ${key} LIMIT 1
  `) as Record<string, unknown>[];
  if (!rows[0]) return null;
  return {
    count: Number(rows[0].count),
    resetAt: Number(rows[0].reset_at),
  };
}

export async function incrementRateLimitRecord(
  key: string,
  windowMs: number
): Promise<number> {
  const sql = await getNeonClient();
  const now = Date.now();
  const newResetAt = now + windowMs;
  const rows = (await sql`
    INSERT INTO rate_limits (key, count, reset_at)
    VALUES (${key}, 1, ${newResetAt})
    ON CONFLICT (key) DO UPDATE SET
      count = CASE
        WHEN rate_limits.reset_at <= ${now} THEN 1
        ELSE rate_limits.count + 1
      END,
      reset_at = CASE
        WHEN rate_limits.reset_at <= ${now} THEN ${newResetAt}
        ELSE rate_limits.reset_at
      END
    RETURNING count
  `) as Record<string, unknown>[];
  return Number(rows[0]?.count ?? 1);
}

export async function deleteRateLimitRecord(key: string): Promise<void> {
  const sql = await getNeonClient();
  await sql`DELETE FROM rate_limits WHERE key = ${key}`;
}

export async function deleteTestUserArtifacts(username: string): Promise<void> {
  const sql = await getNeonClient();
  await sql`DELETE FROM auth_logs WHERE LOWER(username) = LOWER(${username})`;
  await sql`DELETE FROM users WHERE LOWER(username) = LOWER(${username})`;
}
