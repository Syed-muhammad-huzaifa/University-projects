import bcrypt from "bcryptjs";
import * as OTPAuth from "otpauth";
import QRCode from "qrcode";

export const BCRYPT_ROUNDS = 12;
export const TOTP_ISSUER = "InfoSecLab 2FA";
export const TOTP_PERIOD_SECONDS = 30;
export const TOTP_DIGITS = 6;

// Valid 60-character bcrypt hash ($2b$12$) used when a username does not exist so timing remains consistent.
const DUMMY_BCRYPT_HASH =
  "$2b$12$ZbL0Lz.E0ifKkVMC14CYq.1jEXGPfn7s0wUtsPJWbcfC1X6JnJIc6";

export async function hashPassword(plainPassword: string): Promise<string> {
  return bcrypt.hash(plainPassword, BCRYPT_ROUNDS);
}

export async function verifyPassword(
  plainPassword: string,
  storedHash: string | null
): Promise<boolean> {
  const hashToCheck = storedHash ?? DUMMY_BCRYPT_HASH;
  const matches = await bcrypt.compare(plainPassword, hashToCheck);
  return storedHash !== null && matches;
}

export function generateTotpSecret(): string {
  const secret = new OTPAuth.Secret({ size: 20 });
  return secret.base32;
}

export function createTotpInstance(username: string, secretBase32: string): OTPAuth.TOTP {
  return new OTPAuth.TOTP({
    issuer: TOTP_ISSUER,
    label: username,
    algorithm: "SHA1",
    digits: TOTP_DIGITS,
    period: TOTP_PERIOD_SECONDS,
    secret: OTPAuth.Secret.fromBase32(secretBase32),
  });
}

export async function generateTotpSetupAssets(
  username: string,
  secretBase32: string
): Promise<{ otpauthUri: string; qrDataUrl: string }> {
  const totp = createTotpInstance(username, secretBase32);
  const otpauthUri = totp.toString();
  const qrDataUrl = await QRCode.toDataURL(otpauthUri, {
    width: 240,
    margin: 2,
    color: {
      dark: "#0f172a",
      light: "#ffffff",
    },
  });
  return { otpauthUri, qrDataUrl };
}

export function verifyTotpToken(
  username: string,
  secretBase32: string,
  rawToken: string,
  nowMs = Date.now()
): { valid: boolean; timeStep: number | null } {
  const token = rawToken.replace(/\s+/g, "");
  if (!/^\d{6}$/.test(token)) {
    return { valid: false, timeStep: null };
  }

  const totp = createTotpInstance(username, secretBase32);
  // Allow ±3 steps (±90s) to tolerate minor PC-vs-phone clock drift while replay protection blocks reuse.
  const delta = totp.validate({
    token,
    window: 3,
    timestamp: nowMs,
  });

  if (delta === null) {
    return { valid: false, timeStep: null };
  }

  const currentStep = Math.floor(nowMs / 1000 / TOTP_PERIOD_SECONDS);
  return {
    valid: true,
    timeStep: currentStep + delta,
  };
}
