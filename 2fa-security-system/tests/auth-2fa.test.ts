import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, before, describe, it } from "node:test";
import { SignJWT } from "jose";
import {
  createTotpInstance,
  generateTotpSecret,
  generateTotpSetupAssets,
  hashPassword,
  verifyPassword,
  verifyTotpToken,
} from "../src/lib/auth-crypto";
import {
  createUser,
  findUserById,
  findUserByUsername,
  getRecentAuthLogs,
  logAuthEvent,
  markTotpVerified,
  recordTotpLogin,
  resetDbForTests,
} from "../src/lib/db";
import {
  checkRateLimit,
  clearRateLimit,
  recordFailedAttempt,
  resetAllRateLimitsForTests,
} from "../src/lib/rate-limit";
import { verifyStageToken } from "../src/lib/session";

const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "2fa-sec-test-"));
const testDbPath = path.join(tempDir, "test-auth.db");

before(async () => {
  delete process.env.DATABASE_URL;
  process.env.DATABASE_PATH = testDbPath;
  process.env.AUTH_SESSION_SECRET =
    "test-session-secret-with-at-least-thirty-two-characters-1234";
  resetDbForTests();
  await resetAllRateLimitsForTests();
});

after(() => {
  resetDbForTests();
  fs.rmSync(tempDir, { recursive: true, force: true });
});

describe("Two-Factor Authentication Security System", () => {
  it("Test Case 1 & 6: registers user with salted bcrypt hash (never plaintext)", async () => {
    const plain = "StrongLabPass!2026";
    const hashA = await hashPassword(plain);
    const hashB = await hashPassword(plain);

    assert.notEqual(hashA, plain);
    assert.notEqual(hashA, hashB, "Salted bcrypt hashes must be unique per hash");
    assert.match(hashA, /^\$2[aby]\$12\$/);

    const secret = generateTotpSecret();
    assert.ok(secret.length >= 26, "160-bit Base32 TOTP secret should be generated");

    const user = await createUser({
      username: "aseem_test",
      passwordHash: hashA,
      totpSecret: secret,
    });

    const loaded = await findUserByUsername("ASEEM_TEST");
    assert.ok(loaded, "Case-insensitive username lookup should find user");
    assert.equal(loaded.id, user.id);
    assert.equal(loaded.password_hash, hashA);
    assert.equal(loaded.totp_verified, 0);
  });

  it("Test Case 3: rejects wrong password and supports dummy-hash check for unknown user", async () => {
    const user = await findUserByUsername("aseem_test");
    assert.ok(user);

    const wrong = await verifyPassword("WrongPassword123", user.password_hash);
    assert.equal(wrong, false);

    const missing = await verifyPassword("StrongLabPass!2026", null);
    assert.equal(missing, false);

    const right = await verifyPassword("StrongLabPass!2026", user.password_hash);
    assert.equal(right, true);
  });

  it("generates QR data URL and validates RFC 6238 TOTP codes across setup & login", async () => {
    const user = await findUserByUsername("aseem_test");
    assert.ok(user);

    const assets = await generateTotpSetupAssets(user.username, user.totp_secret);
    assert.ok(assets.otpauthUri.startsWith("otpauth://totp/"));
    assert.ok(assets.qrDataUrl.startsWith("data:image/png;base64,"));

    // Test Case 4: wrong / malformed codes fail
    assert.equal(
      verifyTotpToken(user.username, user.totp_secret, "000000", 1_700_000_000_000).valid,
      false
    );
    assert.equal(
      verifyTotpToken(user.username, user.totp_secret, "abc123").valid,
      false
    );

    // Generate valid TOTP at fixed timestamp and verify
    const fixedNow = 1_700_000_000_000;
    const totp = createTotpInstance(user.username, user.totp_secret);
    const validCode = totp.generate({ timestamp: fixedNow });

    const verified = verifyTotpToken(
      user.username,
      user.totp_secret,
      validCode,
      fixedNow
    );
    assert.equal(verified.valid, true);
    assert.ok(verified.timeStep !== null);

    // Activate 2FA
    await markTotpVerified(user.id);
    const updated = await findUserById(user.id);
    assert.equal(updated?.totp_verified, 1);

    // First login in the next 30s window succeeds and records last_totp_step for replay protection
    const nextWindowNow = fixedNow + 30_000;
    const nextCode = totp.generate({ timestamp: nextWindowNow });
    const nextVerified = verifyTotpToken(
      user.username,
      user.totp_secret,
      nextCode,
      nextWindowNow
    );
    assert.equal(nextVerified.valid, true);
    assert.ok(nextVerified.timeStep !== null && nextVerified.timeStep > verified.timeStep);

    await recordTotpLogin(user.id, nextVerified.timeStep);
    const afterLogin = await findUserById(user.id);
    assert.ok(
      afterLogin &&
        afterLogin.last_totp_step !== null &&
        nextVerified.timeStep <= afterLogin.last_totp_step,
      "Reusing a login TOTP token in the same time step must be blocked"
    );
    await logAuthEvent({
      userId: user.id,
      username: user.username,
      eventType: "LOGIN_STEP2_SUCCESS",
      details: "Test login completed",
    });

    const logs = await getRecentAuthLogs(user.id, 5);
    assert.equal(logs.length, 1);
    assert.equal(logs[0]?.event_type, "LOGIN_STEP2_SUCCESS");

    // Expired code (> 120s old, outside window: 3) fails
    const expiredCheck = verifyTotpToken(
      user.username,
      user.totp_secret,
      validCode,
      fixedNow + 150_000
    );
    assert.equal(expiredCheck.valid, false);
  });

  it("Test Case 5: enforces strict stage isolation on signed JWT tokens", async () => {
    const secretKey = new TextEncoder().encode(process.env.AUTH_SESSION_SECRET);

    const pendingToken = await new SignJWT({
      stage: "pending_2fa",
      userId: 1,
      username: "aseem_test",
    })
      .setProtectedHeader({ alg: "HS256" })
      .setJti("jti-1")
      .setIssuedAt()
      .setExpirationTime("5m")
      .sign(secretKey);

    assert.ok(await verifyStageToken(pendingToken, "pending_2fa"));
    assert.equal(
      await verifyStageToken(pendingToken, "authenticated"),
      null,
      "Pending 2FA token must NEVER be accepted as a full authenticated session"
    );
    assert.equal(await verifyStageToken(pendingToken, "setup_2fa"), null);
  });

  it("enforces sliding-window rate limiting on repeated failed attempts", async () => {
    const key = "login:127.0.0.1:aseem_test";
    for (let i = 0; i < 5; i++) {
      assert.equal((await checkRateLimit(key, 5)).allowed, true);
      await recordFailedAttempt(key, 60_000);
    }
    const blocked = await checkRateLimit(key, 5);
    assert.equal(blocked.allowed, false);
    assert.ok(blocked.retryAfterSeconds > 0);

    await clearRateLimit(key);
    assert.equal((await checkRateLimit(key, 5)).allowed, true);
  });
});
