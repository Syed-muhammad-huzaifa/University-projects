import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { cookies } from "next/headers";
import { dbCountUsers, dbEnabled, dbFindUserByEmail, dbInsertUser } from "./dbSync";

export type UserRole = "customer" | "partner" | "ngo";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  area: string;
  organizationName: string;
  createdAt: string;
}

interface StoredUser extends AuthUser {
  passwordHash: string;
}

const SESSION_COOKIE = "foodloop_session";

function getAuthSecret(): string {
  const secret = process.env.AUTH_SECRET?.trim();
  if (secret) return secret;
  if (process.env.NODE_ENV === "production") {
    throw new Error("AUTH_SECRET must be set in production.");
  }
  return "foodloop-dev-session-secret-change-in-production-2026";
}

function getUsersFilePath(): string {
  const projectRoot = path.resolve(process.cwd(), "..");
  return path.join(projectRoot, "data", "users.json");
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, keyHex] = stored.split(":");
  if (!salt || !keyHex) return false;
  const expected = Buffer.from(keyHex, "hex");
  const actual = crypto.scryptSync(password, salt, 64);
  if (expected.length !== actual.length) return false;
  return crypto.timingSafeEqual(expected, actual);
}

function stripPassword(u: StoredUser): AuthUser {
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    role: u.role,
    area: u.area,
    organizationName: u.organizationName,
    createdAt: u.createdAt,
  };
}

function demoUsers(): StoredUser[] {
  const demoPass = hashPassword("Demo@123");
  return [
      {
        id: "usr-1",
        name: "Sara Ahmed",
        email: "sara@foodloop.pk",
        role: "customer",
        area: "Clifton",
        organizationName: "",
        passwordHash: demoPass,
        createdAt: new Date().toISOString(),
      },
      {
        id: "usr-2",
        name: "Kolachi Manager",
        email: "kolachi@foodloop.pk",
        role: "partner",
        area: "Clifton",
        organizationName: "Kolachi Restaurant",
        passwordHash: demoPass,
        createdAt: new Date().toISOString(),
      },
      {
        id: "usr-3",
        name: "Edhi Coordinator",
        email: "edhi@foodloop.pk",
        role: "ngo",
        area: "Saddar",
        organizationName: "Edhi Community Kitchen",
        passwordHash: demoPass,
        createdAt: new Date().toISOString(),
      },
  ];
}

function readUsers(): StoredUser[] {
  const filePath = getUsersFilePath();
  const dir = path.dirname(filePath);
  if (!fs.existsSync(/*turbopackIgnore: true*/ dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  if (!fs.existsSync(/*turbopackIgnore: true*/ filePath)) {
    const seeded = demoUsers();
    fs.writeFileSync(filePath, JSON.stringify(seeded, null, 2), "utf-8");
    return seeded;
  }

  try {
    const raw = fs
      .readFileSync(/*turbopackIgnore: true*/ filePath, "utf-8")
      .replace(/^\uFEFF/, "");
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed as StoredUser[];
    }
  } catch {
    // Recover cleanly if users.json was empty or corrupted
  }
  return [];
}

function writeUsers(users: StoredUser[]): void {
  const filePath = getUsersFilePath();
  fs.writeFileSync(filePath, JSON.stringify(users, null, 2), "utf-8");
}

export function createSessionToken(user: AuthUser): string {
  const payload = {
    sub: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    area: user.area,
    organizationName: user.organizationName,
    exp: Date.now() + 7 * 24 * 60 * 60 * 1000,
  };
  const data = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = crypto
    .createHmac("sha256", getAuthSecret())
    .update(data)
    .digest("base64url");
  return `${data}.${sig}`;
}

export function verifySessionToken(token: string): AuthUser | null {
  const [data, sig] = token.split(".");
  if (!data || !sig) return null;

  const expectedSig = crypto
    .createHmac("sha256", getAuthSecret())
    .update(data)
    .digest("base64url");

  const a = Buffer.from(sig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(data, "base64url").toString("utf-8")) as {
      sub: string;
      email: string;
      name: string;
      role: UserRole;
      area: string;
      organizationName: string;
      exp: number;
    };
    if (!parsed.exp || Date.now() > parsed.exp) return null;
    return {
      id: parsed.sub,
      email: parsed.email,
      name: parsed.name,
      role: parsed.role,
      area: parsed.area,
      organizationName: parsed.organizationName || "",
      createdAt: "",
    };
  } catch {
    return null;
  }
}

export async function getSessionUser(): Promise<AuthUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  return verifySessionToken(token);
}

export async function registerUser(input: {
  name: string;
  email: string;
  password: string;
  role: UserRole;
  area: string;
  organizationName?: string;
}): Promise<{ ok: true; user: AuthUser } | { ok: false; error: string }> {
  const name = input.name.trim();
  const email = input.email.trim().toLowerCase();
  const password = input.password;

  if (name.length < 2) {
    return { ok: false, error: "Full name must be at least 2 characters." };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 120) {
    return { ok: false, error: "Please enter a valid email address." };
  }
  if (password.length < 8 || password.length > 100) {
    return { ok: false, error: "Password must be 8-100 characters." };
  }
  if ((input.role === "partner" || input.role === "ngo") && !input.organizationName?.trim()) {
    return {
      ok: false,
      error:
        input.role === "partner"
          ? "Please enter your restaurant or bakery name."
          : "Please enter your welfare organization name.",
    };
  }

  if (await findUser(email)) {
    return { ok: false, error: "An account with this email already exists." };
  }

  const newUser: StoredUser = {
    id: `usr-${crypto.randomUUID()}`,
    name,
    email,
    role: input.role,
    area: input.area || "Clifton",
    organizationName: input.organizationName?.trim() || "",
    passwordHash: hashPassword(password),
    createdAt: new Date().toISOString(),
  };

  if (dbEnabled()) {
    await dbInsertUser(newUser);
  } else {
    writeUsers([...readUsers(), newUser]);
  }
  return { ok: true, user: stripPassword(newUser) };
}

/** Finds a user by email in the database (or users.json when no database is set). */
async function findUser(email: string): Promise<StoredUser | null> {
  if (!dbEnabled()) {
    return readUsers().find((u) => u.email.toLowerCase() === email) ?? null;
  }
  // First run: put the demo accounts into the empty users table
  if ((await dbCountUsers()) === 0) {
    for (const u of demoUsers()) await dbInsertUser(u);
  }
  return (await dbFindUserByEmail(email)) as StoredUser | null;
}

export async function authenticateUser(
  emailInput: string,
  password: string
): Promise<{ ok: true; user: AuthUser } | { ok: false; error: string }> {
  const email = emailInput.trim().toLowerCase();
  const found = await findUser(email);
  if (!found || !verifyPassword(password, found.passwordHash)) {
    return { ok: false, error: "Invalid email or password." };
  }
  return { ok: true, user: stripPassword(found) };
}

export const SESSION_COOKIE_NAME = SESSION_COOKIE;
