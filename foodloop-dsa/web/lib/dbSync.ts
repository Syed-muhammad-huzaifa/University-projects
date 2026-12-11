import fs from "node:fs";
import path from "node:path";
import { Pool } from "pg";
import type { DbStatus } from "./types";

/**
 * PostgreSQL (Neon) storage. When DATABASE_URL is set, the database is the
 * source of truth: every request loads the tables into the C++ engine's working
 * folder, the engine runs, and any change is written back to the tables.
 * Without DATABASE_URL the engine keeps using the CSV files in data/.
 */

let pool: Pool | null = null;
let schemaReady = false;

export function dbEnabled(): boolean {
  return !!process.env.DATABASE_URL?.trim();
}

export function getPool(): Pool | null {
  const connStr = process.env.DATABASE_URL?.trim();
  if (!connStr) return null;
  if (!pool) {
    // SSL is configured below, so drop sslmode from the URL (avoids a pg warning).
    const url = connStr.replace(/([?&])sslmode=[^&]*&?/, "$1").replace(/[?&]$/, "");
    const needsSsl = connStr.includes("sslmode=") || connStr.includes("neon.tech") || connStr.includes("supabase.co");
    pool = new Pool({
      connectionString: url,
      ssl: needsSsl ? { rejectUnauthorized: process.env.DATABASE_SSL_INSECURE !== "true" } : undefined,
      max: 5,
      connectionTimeoutMillis: 20000, // Neon can take a few seconds to wake up
      idleTimeoutMillis: 30000,
    });
  }
  return pool;
}

// ---- Tables. Each column: [name, type]  (s = text, i = integer, n = number)
type Col = [string, "s" | "i" | "n"];
interface TableSpec {
  table: string;
  file: string;
  cols: Col[];
  key: string; // primary key (SQL)
}

const TABLES: TableSpec[] = [
  {
    table: "organizations", file: "organizations.csv", key: "id",
    cols: [["id", "i"], ["name", "s"], ["demand_level", "n"], ["distance_km", "n"], ["area", "s"]],
  },
  {
    table: "foods", file: "foods.csv", key: "id",
    cols: [
      ["id", "i"], ["name", "s"], ["category", "s"], ["quantity", "n"], ["expiry_hours_left", "n"],
      ["donor", "s"], ["area", "s"], ["status", "s"], ["priority_score", "n"], ["assigned_org_id", "n"],
      ["attempt_count", "n"], ["created_at_hour", "n"], ["original_price", "n"], ["discounted_price", "n"],
      ["buyer_name", "s"], ["pickup_code", "s"], ["initial_quantity", "n"], ["expired_quantity", "n"],
    ],
  },
  {
    table: "orders", file: "orders.csv", key: "id",
    cols: [
      ["id", "i"], ["food_id", "n"], ["org_id", "n"], ["customer_name", "s"], ["portions", "n"],
      ["total_original_price", "n"], ["total_paid_price", "n"], ["pickup_code", "s"], ["status", "s"],
      ["created_at_hour", "n"], ["notes", "s"], ["owner_id", "s"],
    ],
  },
  {
    table: "requests", file: "requests.csv", key: "queue_type, request_id",
    cols: [
      ["queue_type", "s"], ["request_id", "i"], ["org_id", "n"], ["category_needed", "s"],
      ["quantity_needed", "n"], ["created_at_hour", "n"], ["failed_food_id", "n"],
    ],
  },
  {
    table: "history", file: "history.csv", key: "id",
    cols: [["id", "i"], ["food_id", "n"], ["org_id", "n"], ["status", "s"], ["timestamp_hour", "n"], ["notes", "s"]],
  },
  {
    table: "meta", file: "meta.txt", key: "id",
    cols: [
      ["id", "i"], ["simulation_hour", "n"], ["next_food_id", "n"], ["next_org_id", "n"],
      ["next_request_id", "n"], ["next_history_id", "n"], ["next_order_id", "n"],
    ],
  },
];

const SQL_TYPE = { s: "TEXT NOT NULL DEFAULT ''", i: "INTEGER NOT NULL", n: "DOUBLE PRECISION NOT NULL DEFAULT 0" };

async function ensureSchema(p: Pool) {
  if (schemaReady) return;
  // Old copy-only tables from the first version of this project
  await p.query(
    "DROP TABLE IF EXISTS foodloop_orders, foodloop_history, foodloop_requests, foodloop_foods, foodloop_organizations, foodloop_snapshots"
  );
  for (const t of TABLES) {
    const cols = t.cols.map(([n, ty]) => `${n} ${SQL_TYPE[ty]}`).join(", ");
    // pos keeps the engine's list order (queues must stay first-in-first-out)
    await p.query(`CREATE TABLE IF NOT EXISTS ${t.table} (${cols}, pos INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (${t.key}))`);
  }
  await p.query(`CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY, name TEXT NOT NULL, email TEXT NOT NULL UNIQUE, password_hash TEXT NOT NULL,
    role TEXT NOT NULL, area TEXT NOT NULL, organization_name TEXT NOT NULL DEFAULT '', created_at TEXT NOT NULL)`);
  schemaReady = true;
}

/** Writes the tables out as the engine's files. Returns false when the DB has no data yet. */
export async function loadEngineDataFromDb(dir: string): Promise<boolean> {
  const p = getPool();
  if (!p) return false;
  await ensureSchema(p);
  // All tables are read at the same time (one round trip instead of seven)
  const results = await Promise.all(TABLES.map((t) => p.query(`SELECT * FROM ${t.table} ORDER BY pos`)));
  const metaIndex = TABLES.findIndex((t) => t.table === "meta");
  if (results[metaIndex].rowCount === 0) return false;

  TABLES.forEach((t, i) => {
    const lines = results[i].rows.map((r) =>
      t.cols.map(([n]) => (r[n] === null || r[n] === undefined ? "" : String(r[n]))).join("|")
    );
    fs.writeFileSync(path.join(dir, t.file), lines.length ? lines.join("\n") + "\n" : "", "utf-8");
  });
  return true;
}

/**
 * Replaces the tables whose file changed. Everything goes to the database as ONE
 * transaction in a single round trip (slow networks make many small queries painful).
 */
export async function saveEngineDataToDb(dir: string, changedFiles?: string[]): Promise<void> {
  const p = getPool();
  if (!p) return;
  await ensureSchema(p);
  const client = await p.connect();
  try {
    const sql: string[] = ["BEGIN"];
    for (const t of TABLES) {
      if (changedFiles && !changedFiles.includes(t.file)) continue;
      const file = path.join(dir, t.file);
      const text = fs.existsSync(/*turbopackIgnore: true*/ file) ? fs.readFileSync(/*turbopackIgnore: true*/ file, "utf-8") : "";
      const lines = text.split("\n").filter((l) => l.trim() !== "");
      sql.push(`DELETE FROM ${t.table}`);
      if (lines.length === 0) continue;
      const names = [...t.cols.map(([n]) => n), "pos"].join(", ");
      const rows = lines.map((line, pos) => {
        const parts = t.table === "meta" ? ["1", ...line.split("|")] : line.split("|");
        const values = t.cols.map(([, ty], i) => {
          const v = parts[i] ?? "";
          return ty === "s" ? client.escapeLiteral(v) : String(Number.isFinite(Number(v)) ? Number(v) : 0);
        });
        return `(${[...values, pos].join(", ")})`;
      });
      sql.push(`INSERT INTO ${t.table} (${names}) VALUES ${rows.join(", ")}`);
    }
    sql.push("COMMIT");
    try {
      await client.query(sql.join(";\n"));
    } catch (err) {
      await client.query("ROLLBACK").catch(() => {});
      throw err;
    }
  } finally {
    client.release();
  }
}

// ---- Users
export interface DbUser {
  id: string; name: string; email: string; passwordHash: string;
  role: string; area: string; organizationName: string; createdAt: string;
}

function toUser(r: Record<string, string>): DbUser {
  return {
    id: r.id, name: r.name, email: r.email, passwordHash: r.password_hash, role: r.role,
    area: r.area, organizationName: r.organization_name, createdAt: r.created_at,
  };
}

export async function dbCountUsers(): Promise<number> {
  const p = getPool()!;
  await ensureSchema(p);
  return (await p.query("SELECT COUNT(*)::int AS n FROM users")).rows[0].n;
}

export async function dbFindUserByEmail(email: string): Promise<DbUser | null> {
  const p = getPool()!;
  await ensureSchema(p);
  const { rows } = await p.query("SELECT * FROM users WHERE lower(email) = $1", [email.toLowerCase()]);
  return rows[0] ? toUser(rows[0]) : null;
}

export async function dbInsertUser(u: DbUser): Promise<void> {
  const p = getPool()!;
  await ensureSchema(p);
  await p.query(
    `INSERT INTO users (id, name, email, password_hash, role, area, organization_name, created_at)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
    [u.id, u.name, u.email, u.passwordHash, u.role, u.area, u.organizationName, u.createdAt]
  );
}

export async function getDbStatus(): Promise<DbStatus> {
  const p = getPool();
  if (!p) {
    return { enabled: false, connected: false, mode: "Local CSV files (set DATABASE_URL to use PostgreSQL)" };
  }
  try {
    await p.query("SELECT 1");
    return { enabled: true, connected: true, mode: "PostgreSQL (Neon) is the database" };
  } catch (err) {
    return {
      enabled: true,
      connected: false,
      mode: "Database connection error",
      error: err instanceof Error ? err.message : "Unknown DB error",
    };
  }
}
