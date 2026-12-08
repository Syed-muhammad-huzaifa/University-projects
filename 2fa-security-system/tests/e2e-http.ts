import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import path from "node:path";
import { loadEnvConfig } from "@next/env";
import { SignJWT } from "jose";
import * as OTPAuth from "otpauth";
import { deleteTestUserArtifacts } from "../src/lib/db";
import { clearRateLimit } from "../src/lib/rate-limit";

loadEnvConfig(process.cwd());

class CookieJar {
  private cookies = new Map<string, string>();

  capture(res: Response): void {
    const setCookies =
      typeof res.headers.getSetCookie === "function"
        ? res.headers.getSetCookie()
        : [];
    for (const header of setCookies) {
      const [pair] = header.split(";");
      if (!pair) continue;
      const eqIdx = pair.indexOf("=");
      if (eqIdx === -1) continue;
      const name = pair.slice(0, eqIdx).trim();
      const val = pair.slice(eqIdx + 1).trim();
      if (!val) {
        this.cookies.delete(name);
      } else {
        this.cookies.set(name, val);
      }
    }
  }

  header(): string {
    return Array.from(this.cookies.entries())
      .map(([k, v]) => `${k}=${v}`)
      .join("; ");
  }

  has(name: string): boolean {
    return this.cookies.has(name);
  }
}

async function waitForServer(url: string, timeoutMs = 20_000): Promise<void> {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 300));
  }
  throw new Error("Timed out waiting for Next.js server to start.");
}

async function run() {
  const port = 3055;
  const baseUrl = `http://127.0.0.1:${port}`;
  const testUsername = `e2e_demo_${Date.now()}`;

  const nextBin = path.join(process.cwd(), "node_modules", "next", "dist", "bin", "next");
  const server = spawn(process.execPath, [nextBin, "start", "-p", String(port), "-H", "127.0.0.1"], {
    env: process.env,
    stdio: ["ignore", "pipe", "pipe"],
  });

  let stderr = "";
  server.stderr.on("data", (chunk) => {
    stderr += chunk.toString();
  });

  try {
    await waitForServer(`${baseUrl}/`);
    const jar = new CookieJar();

    // 1. Unauthenticated access to protected routes must be denied / redirected
    const dashUnauth = await fetch(`${baseUrl}/dashboard`, { redirect: "manual" });
    assert.ok(dashUnauth.status >= 300 && dashUnauth.status < 400);
    assert.ok(dashUnauth.headers.get("location")?.includes("/login"));

    const verifyUnauth = await fetch(`${baseUrl}/verify-2fa`, { redirect: "manual" });
    assert.ok(verifyUnauth.status >= 300 && verifyUnauth.status < 400);
    assert.ok(verifyUnauth.headers.get("location")?.includes("/login"));

    const apiUnauth = await fetch(`${baseUrl}/api/auth/session`);
    assert.equal(apiUnauth.status, 401);

    // 2. Register new user
    const regRes = await fetch(`${baseUrl}/api/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        username: testUsername,
        password: "MySecureLabPassword99",
      }),
    });
    assert.equal(regRes.status, 201);
    jar.capture(regRes);
    assert.equal(jar.has("infosec_setup_2fa"), true);

    // 3. Load QR setup assets
    const setupGet = await fetch(`${baseUrl}/api/auth/setup-2fa`, {
      headers: { Cookie: jar.header() },
    });
    assert.equal(setupGet.status, 200);
    const setupJson = (await setupGet.json()) as {
      qrDataUrl: string;
      manualKey: string;
    };
    assert.ok(setupJson.qrDataUrl.startsWith("data:image/png;base64,"));
    assert.ok(setupJson.manualKey.length >= 26);

    // 4. Reject invalid 6-digit code during setup
    const setupBad = await fetch(`${baseUrl}/api/auth/setup-2fa`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Cookie: jar.header(),
      },
      body: JSON.stringify({ code: "000000" }),
    });
    assert.equal(setupBad.status, 400);

    // 5. Confirm setup with live generated RFC 6238 code
    const totp = new OTPAuth.TOTP({
      issuer: "InfoSecLab 2FA",
      label: testUsername,
      algorithm: "SHA1",
      digits: 6,
      period: 30,
      secret: OTPAuth.Secret.fromBase32(setupJson.manualKey),
    });
    const setupOk = await fetch(`${baseUrl}/api/auth/setup-2fa`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Cookie: jar.header(),
      },
      body: JSON.stringify({ code: totp.generate() }),
    });
    assert.equal(setupOk.status, 200);
    jar.capture(setupOk);
    assert.equal(jar.has("infosec_setup_2fa"), false);

    // 6. Wrong password must fail
    const badLogin = await fetch(`${baseUrl}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        username: testUsername,
        password: "WrongPassword!",
      }),
    });
    assert.equal(badLogin.status, 401);

    // 7. Correct password issues pending_2fa ONLY (dashboard still blocked!)
    const goodLogin = await fetch(`${baseUrl}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        username: testUsername,
        password: "MySecureLabPassword99",
      }),
    });
    assert.equal(goodLogin.status, 200);
    jar.capture(goodLogin);
    assert.equal(jar.has("infosec_pending_2fa"), true);
    assert.equal(jar.has("infosec_session"), false);

    const dashPending = await fetch(`${baseUrl}/dashboard`, {
      headers: { Cookie: jar.header() },
      redirect: "manual",
    });
    assert.ok(dashPending.status >= 300 && dashPending.status < 400);
    assert.ok(dashPending.headers.get("location")?.includes("/login"));

    // 8. Wrong TOTP code rejected
    const badTotp = await fetch(`${baseUrl}/api/auth/verify-totp`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Cookie: jar.header(),
      },
      body: JSON.stringify({ code: "000000" }),
    });
    assert.equal(badTotp.status, 401);

    // 9. Valid TOTP code grants full session + dashboard access
    const currentCode = totp.generate();
    const goodTotp = await fetch(`${baseUrl}/api/auth/verify-totp`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Cookie: jar.header(),
      },
      body: JSON.stringify({ code: currentCode }),
    });
    assert.equal(goodTotp.status, 200);
    jar.capture(goodTotp);
    assert.equal(jar.has("infosec_session"), true);
    assert.equal(jar.has("infosec_pending_2fa"), false);

    const dashAuthed = await fetch(`${baseUrl}/dashboard`, {
      headers: { Cookie: jar.header() },
      redirect: "manual",
    });
    assert.equal(dashAuthed.status, 200);
    const dashHtml = await dashAuthed.text();
    assert.ok(dashHtml.includes(testUsername));
    assert.ok(dashHtml.includes("$2b$12$"));

    const sessionRes = await fetch(`${baseUrl}/api/auth/session`, {
      headers: { Cookie: jar.header() },
    });
    assert.equal(sessionRes.status, 200);
    const sessionData = (await sessionRes.json()) as {
      user: { username: string; passwordHash: string; totpVerified: boolean };
      logs: Array<{ event_type: string }>;
    };
    assert.equal(sessionData.user.username, testUsername);
    assert.ok(sessionData.user.passwordHash.startsWith("$2b$12$"));
    assert.equal(sessionData.user.totpVerified, true);
    assert.ok(sessionData.logs.some((l) => l.event_type === "LOGIN_STEP2_SUCCESS"));

    // 10. Replay of the exact same TOTP code in a fresh login must be blocked
    const relogin = await fetch(`${baseUrl}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        username: testUsername,
        password: "MySecureLabPassword99",
      }),
    });
    assert.equal(relogin.status, 200);
    jar.capture(relogin);

    const replayTotp = await fetch(`${baseUrl}/api/auth/verify-totp`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Cookie: jar.header(),
      },
      body: JSON.stringify({ code: currentCode }),
    });
    assert.equal(replayTotp.status, 401);
    const replayJson = (await replayTotp.json()) as { error: string };
    assert.ok(replayJson.error.toLowerCase().includes("already been used"));

    // 11. Logout clears session
    const logoutRes = await fetch(`${baseUrl}/api/auth/logout`, {
      method: "POST",
      headers: { Cookie: jar.header() },
    });
    assert.equal(logoutRes.status, 200);
    jar.capture(logoutRes);
    assert.equal(jar.has("infosec_session"), false);

    const afterLogout = await fetch(`${baseUrl}/api/auth/session`, {
      headers: { Cookie: jar.header() },
    });
    assert.equal(afterLogout.status, 401);

    // 12. Orphan session cookie (user missing from Neon DB) must NOT cause redirect loops
    const secret = process.env.AUTH_SESSION_SECRET;
    assert.ok(secret && secret.length >= 32);
    const orphanJwt = await new SignJWT({
      stage: "authenticated",
      userId: 999999,
      username: "ghost_user",
    })
      .setProtectedHeader({ alg: "HS256" })
      .setJti("orphan-jti")
      .setIssuedAt()
      .setExpirationTime("1h")
      .sign(new TextEncoder().encode(secret));

    const orphanLogin = await fetch(`${baseUrl}/login`, {
      headers: { Cookie: `infosec_session=${orphanJwt}` },
      redirect: "manual",
    });
    assert.equal(orphanLogin.status, 200);

    const orphanRegister = await fetch(`${baseUrl}/register`, {
      headers: { Cookie: `infosec_session=${orphanJwt}` },
      redirect: "manual",
    });
    assert.equal(orphanRegister.status, 200);

    const orphanDashboard = await fetch(`${baseUrl}/dashboard`, {
      headers: { Cookie: `infosec_session=${orphanJwt}` },
      redirect: "manual",
    });
    assert.ok(orphanDashboard.status >= 300 && orphanDashboard.status < 400);
    assert.ok(orphanDashboard.headers.get("location")?.includes("/login"));

    console.log("ALL 12 END-TO-END HTTP & COOKIE SECURITY CHECKS PASSED (NEON POSTGRES)!");
  } finally {
    server.kill();
    await new Promise((r) => setTimeout(r, 400));
    await deleteTestUserArtifacts(testUsername).catch(() => {});
    await clearRateLimit(`login:127.0.0.1:${testUsername}`).catch(() => {});
    await clearRateLimit("register:127.0.0.1").catch(() => {});
    if (stderr.trim()) {
      console.error("Server stderr:", stderr);
    }
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
