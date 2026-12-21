import { createHash, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { initialize } from "./db";

export const ADMIN_PASSWORD_KEY = "admin_password_hash";
export const ADMIN_RESET_LOCK_KEY = "admin_reset_lock";

export function safeEqualText(expected: string, provided: string) {
  const a = createHash("sha256").update(expected, "utf8").digest();
  const b = createHash("sha256").update(provided, "utf8").digest();
  return timingSafeEqual(a, b);
}

export function hashSecret(secret: string) {
  const salt = randomBytes(16).toString("hex");
  const derived = scryptSync(secret, salt, 64).toString("hex");
  return `scrypt:${salt}:${derived}`;
}

export function verifyHashedSecret(secret: string, stored: string) {
  const parts = stored.split(":");
  if (parts.length !== 3 || parts[0] !== "scrypt") return false;
  const [, salt, hashHex] = parts;
  if (!salt || !hashHex) return false;
  try {
    const expected = Buffer.from(hashHex, "hex");
    const derived = scryptSync(secret, salt, expected.length);
    if (expected.length !== derived.length) return false;
    return timingSafeEqual(expected, derived);
  } catch {
    return false;
  }
}

export async function isAdminAuthorized(req: Request) {
  const provided = req.headers.get("x-admin-code");
  if (!provided) return false;

  if (process.env.DATABASE_URL) {
    try {
      const sql = await initialize();
      const [row] = await sql`SELECT value FROM app_settings WHERE key = ${ADMIN_PASSWORD_KEY}`;
      if (row?.value) {
        return verifyHashedSecret(provided, row.value);
      }
    } catch {
      return false;
    }
  }

  const expected = process.env.ADMIN_CODE;
  if (!expected) return false;
  return safeEqualText(expected, provided);
}
