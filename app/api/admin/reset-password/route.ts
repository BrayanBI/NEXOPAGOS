import { NextResponse } from "next/server";
import { ADMIN_PASSWORD_KEY, ADMIN_RESET_LOCK_KEY, hashSecret, safeEqualText } from "@/lib/auth";
import { initialize } from "@/lib/db";

export const runtime = "nodejs";

const MAX_ATTEMPTS = 5;
const LOCK_DURATION_MS = 15 * 60 * 1000;
const MIN_PASSWORD_LENGTH = 6;
const MAX_PASSWORD_LENGTH = 128;

type LockState = { failed: number; lockedUntil: number };

const demoLock: LockState = { failed: 0, lockedUntil: 0 };

function parseLock(raw: string | undefined): LockState {
  if (!raw) return { failed: 0, lockedUntil: 0 };
  try {
    const parsed = JSON.parse(raw);
    return {
      failed: Number.isFinite(parsed?.failed) ? Number(parsed.failed) : 0,
      lockedUntil: Number.isFinite(parsed?.lockedUntil) ? Number(parsed.lockedUntil) : 0,
    };
  } catch {
    return { failed: 0, lockedUntil: 0 };
  }
}

export async function POST(req: Request) {
  let body: { pin?: unknown; newPassword?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Solicitud inválida." }, { status: 400 });
  }

  const pin = typeof body.pin === "string" ? body.pin.trim() : "";
  const newPassword = typeof body.newPassword === "string" ? body.newPassword : "";

  if (!pin) {
    return NextResponse.json({ error: "Ingresa el PIN de recuperación." }, { status: 400 });
  }
  if (newPassword.length < MIN_PASSWORD_LENGTH || newPassword.length > MAX_PASSWORD_LENGTH) {
    return NextResponse.json(
      { error: `La nueva contraseña debe tener entre ${MIN_PASSWORD_LENGTH} y ${MAX_PASSWORD_LENGTH} caracteres.` },
      { status: 400 },
    );
  }

  const isLocalDemo = !process.env.DATABASE_URL && process.env.NODE_ENV !== "production";
  if (isLocalDemo) {
    // En demo local sin base de datos ni ADMIN_RESET_PIN se usa el código demo público (1234).
    const expectedDemoPin = process.env.ADMIN_RESET_PIN || "1234";
    const now = Date.now();
    if (now < demoLock.lockedUntil) {
      const minutes = Math.max(1, Math.ceil((demoLock.lockedUntil - now) / 60000));
      return NextResponse.json(
        { error: `Demasiados intentos fallidos. Espera ${minutes} min antes de volver a intentarlo.` },
        { status: 429 },
      );
    }
    if (!safeEqualText(expectedDemoPin, pin)) {
      demoLock.failed += 1;
      if (demoLock.failed >= MAX_ATTEMPTS) {
        demoLock.failed = 0;
        demoLock.lockedUntil = now + LOCK_DURATION_MS;
        return NextResponse.json(
          { error: `Demasiados intentos fallidos. Espera ${Math.ceil(LOCK_DURATION_MS / 60000)} min antes de volver a intentarlo.` },
          { status: 429 },
        );
      }
      const remaining = MAX_ATTEMPTS - demoLock.failed;
      return NextResponse.json(
        { error: `PIN incorrecto. Te ${remaining === 1 ? "queda 1 intento" : `quedan ${remaining} intentos`}.` },
        { status: 401 },
      );
    }
    demoLock.failed = 0;
    demoLock.lockedUntil = 0;
    return NextResponse.json({ ok: true, demo: true }, { headers: { "Cache-Control": "no-store" } });
  }

  const configuredPin = process.env.ADMIN_RESET_PIN;
  if (!configuredPin) {
    return NextResponse.json(
      { error: "La recuperación con PIN no está configurada en el servidor (falta ADMIN_RESET_PIN)." },
      { status: 503 },
    );
  }

  try {
    const sql = await initialize();
    const outcome = await sql.begin(async (tx) => {
      await tx`SELECT pg_advisory_xact_lock(hashtext('nexo_admin_reset_pin'))`;

      const now = Date.now();
      const [lockRow] = await tx`SELECT value FROM app_settings WHERE key = ${ADMIN_RESET_LOCK_KEY}`;
      const lock = parseLock(lockRow?.value);

      if (now < lock.lockedUntil) {
        const minutes = Math.max(1, Math.ceil((lock.lockedUntil - now) / 60000));
        return { kind: "locked" as const, minutes };
      }

      if (!safeEqualText(configuredPin, pin)) {
        const failed = lock.failed + 1;
        if (failed >= MAX_ATTEMPTS) {
          const nextLock: LockState = { failed: 0, lockedUntil: now + LOCK_DURATION_MS };
          await tx`
            INSERT INTO app_settings (key, value, updated_at)
            VALUES (${ADMIN_RESET_LOCK_KEY}, ${JSON.stringify(nextLock)}, now())
            ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now()
          `;
          return { kind: "locked" as const, minutes: Math.ceil(LOCK_DURATION_MS / 60000) };
        }

        const nextLock: LockState = { failed, lockedUntil: 0 };
        await tx`
          INSERT INTO app_settings (key, value, updated_at)
          VALUES (${ADMIN_RESET_LOCK_KEY}, ${JSON.stringify(nextLock)}, now())
          ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now()
        `;
        return { kind: "invalid" as const, remaining: MAX_ATTEMPTS - failed };
      }

      const hashed = hashSecret(newPassword);
      await tx`
        INSERT INTO app_settings (key, value, updated_at)
        VALUES (${ADMIN_PASSWORD_KEY}, ${hashed}, now())
        ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now()
      `;
      await tx`DELETE FROM app_settings WHERE key = ${ADMIN_RESET_LOCK_KEY}`;
      return { kind: "ok" as const };
    });

    if (outcome.kind === "locked") {
      return NextResponse.json(
        { error: `Demasiados intentos fallidos. Espera ${outcome.minutes} min antes de volver a intentarlo.` },
        { status: 429 },
      );
    }
    if (outcome.kind === "invalid") {
      return NextResponse.json(
        { error: `PIN incorrecto. Te ${outcome.remaining === 1 ? "queda 1 intento" : `quedan ${outcome.remaining} intentos`}.` },
        { status: 401 },
      );
    }

    return NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "No se pudo actualizar la contraseña." }, { status: 503 });
  }
}
