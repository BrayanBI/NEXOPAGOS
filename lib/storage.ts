import { initialize } from "./db";

export const DEFAULT_DB_LIMIT_MB = 500;
export const STORAGE_WARN_PERCENT = 70;
export const STORAGE_CRITICAL_PERCENT = 85;
export const STORAGE_BLOCK_PERCENT = 95;

export function getDbLimitMb() {
  const parsed = Number(process.env.SUPABASE_DB_LIMIT_MB);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : DEFAULT_DB_LIMIT_MB;
}

export function getDbLimitBytes() {
  return getDbLimitMb() * 1024 * 1024;
}

export function storageStatusFromPercent(percent: number): "ok" | "warn" | "critical" | "full" {
  if (percent >= STORAGE_BLOCK_PERCENT) return "full";
  if (percent >= STORAGE_CRITICAL_PERCENT) return "critical";
  if (percent >= STORAGE_WARN_PERCENT) return "warn";
  return "ok";
}

export async function getQuickStorageState() {
  if (!process.env.DATABASE_URL) {
    return { dbBytes: 0, limitBytes: getDbLimitBytes(), percent: 0, full: false };
  }
  try {
    const sql = await initialize();
    const [row] = await sql`SELECT pg_database_size(current_database())::bigint AS bytes`;
    const dbBytes = Number(row?.bytes || 0);
    const limitBytes = getDbLimitBytes();
    const percent = Math.min(100, Number(((dbBytes / limitBytes) * 100).toFixed(2)));
    return {
      dbBytes,
      limitBytes,
      percent,
      full: percent >= STORAGE_BLOCK_PERCENT,
    };
  } catch {
    return { dbBytes: 0, limitBytes: getDbLimitBytes(), percent: 0, full: false };
  }
}

export function isStorageFullError(err: unknown) {
  if (!err || typeof err !== "object") return false;
  const code = "code" in err ? String((err as { code?: unknown }).code || "") : "";
  const message = "message" in err ? String((err as { message?: unknown }).message || "").toLowerCase() : "";
  if (code === "53100" || code === "53200" || code === "54000" || code === "25006") return true;
  return (
    message.includes("disk full") ||
    message.includes("out of space") ||
    message.includes("no space left") ||
    message.includes("read-only") ||
    message.includes("quota") ||
    message.includes("storage limit")
  );
}
