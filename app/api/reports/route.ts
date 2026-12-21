import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { isAdminAuthorized } from "@/lib/auth";
import { initialize } from "@/lib/db";
import { members } from "@/lib/members";
import { availableStarts, coveredPeriods, overlaps, periodNow } from "@/lib/period";
import { getMonthlyContribution } from "@/lib/settings";
import { getQuickStorageState, isStorageFullError } from "@/lib/storage";

export const runtime = "nodejs";

const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const UUID_ANY = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX_BYTES = 2 * 1024 * 1024;
const UNAUTHORIZED_MSG = "Contraseña incorrecta. Revisa tu contraseña e inténtalo de nuevo.";

export async function POST(req: Request) {
  try {
    const form = await req.formData();
    const name = String(form.get("name") || "").trim();
    const file = form.get("receipt");
    const device = String(form.get("device") || "");
    const months = Number(form.get("months") || 1);
    const current = periodNow();
    const period = String(form.get("period") || current);

    if (!members.some((m) => m === name) || !(file instanceof File) || !file.size || file.size > MAX_BYTES) {
      return NextResponse.json({ error: "Selecciona tu perfil y un archivo de hasta 2 MB." }, { status: 400 });
    }
    if (!UUID_V4.test(device)) {
      return NextResponse.json({ error: "Recarga la página." }, { status: 400 });
    }
    if (!Number.isInteger(months) || months < 1 || months > 6 || !availableStarts(current).includes(period)) {
      return NextResponse.json({ error: "Selecciona un ciclo y una duración válidos." }, { status: 400 });
    }

    const target = coveredPeriods(period, months);
    const receipt = Buffer.from(await file.arrayBuffer()).toString("base64");
    const [storage, unitAmount] = await Promise.all([getQuickStorageState(), getMonthlyContribution()]);
    if (storage.full || storage.dbBytes + receipt.length >= storage.limitBytes) {
      return NextResponse.json(
        {
          error:
            "La memoria de la base de datos está llena. Pide a administración que libere comprobantes antiguos antes de subir uno nuevo.",
        },
        { status: 507 },
      );
    }
    const sql = await initialize();
    const id = randomUUID();

    const saved = await sql.begin(async (tx) => {
      await tx`SELECT pg_advisory_xact_lock(hashtext(${name}))`;
      const existing = await tx`
        SELECT period, months FROM payment_reports
        WHERE name = ${name} AND status <> 'rejected'
      `;
      if (existing.some((r) => overlaps(target, coveredPeriods(r.period, r.months)))) {
        return false;
      }
      await tx`
        INSERT INTO payment_reports (id, name, period, months, unit_amount, receipt, filename, mime, device_key)
        VALUES (${id}, ${name}, ${period}, ${months}, ${unitAmount}, ${receipt}, ${file.name.slice(0, 150)}, ${file.type}, ${device})
      `;
      return true;
    });

    if (!saved) {
      return NextResponse.json(
        { error: "Ya existe un registro para uno de estos ciclos. Consulta con administración antes de enviarlo de nuevo." },
        { status: 409 },
      );
    }

    return NextResponse.json({ ok: true, period, months, unitAmount });
  } catch (err) {
    if (isStorageFullError(err)) {
      return NextResponse.json(
        {
          error:
            "No queda espacio en la base de datos (o está en modo solo lectura por cuota llena). Avisa a administración para liberar comprobantes antiguos.",
        },
        { status: 507 },
      );
    }
    return NextResponse.json({ error: "No se pudo guardar el comprobante." }, { status: 503 });
  }
}

export async function GET(req: Request) {
  if (!(await isAdminAuthorized(req))) {
    return NextResponse.json({ error: UNAUTHORIZED_MSG }, { status: 401 });
  }
  try {
    const sql = await initialize();
    const rows = await sql`
      SELECT
        id,
        name,
        period,
        months,
        unit_amount,
        filename,
        mime,
        status,
        created_at,
        (octet_length(receipt) > 0) AS has_receipt,
        octet_length(receipt)::bigint AS receipt_bytes
      FROM payment_reports
      ORDER BY created_at DESC
    `;
    return NextResponse.json(rows, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "No se pudo consultar la base de datos." }, { status: 503 });
  }
}

export async function PATCH(req: Request) {
  if (!(await isAdminAuthorized(req))) {
    return NextResponse.json({ error: UNAUTHORIZED_MSG }, { status: 401 });
  }
  try {
    const { id, status } = await req.json();
    if (!UUID_ANY.test(String(id || "")) || !["pending", "verified", "rejected"].includes(status)) {
      return NextResponse.json({ error: "Datos inválidos." }, { status: 400 });
    }

    const sql = await initialize();
    const result = await sql.begin(async (tx) => {
      const [current] = await tx`
        SELECT id, name, period, months, status
        FROM payment_reports
        WHERE id = ${id}
        FOR UPDATE
      `;
      if (!current) return "missing" as const;

      const allowed =
        (current.status === "pending" && (status === "verified" || status === "rejected")) ||
        ((current.status === "verified" || current.status === "rejected") && status === "pending");

      if (!allowed) return "conflict" as const;

      if (current.status === "rejected" && status === "pending") {
        await tx`SELECT pg_advisory_xact_lock(hashtext(${current.name}))`;
        const target = coveredPeriods(current.period, current.months);
        const existing = await tx`
          SELECT period, months FROM payment_reports
          WHERE name = ${current.name} AND id <> ${id} AND status <> 'rejected'
        `;
        if (existing.some((r) => overlaps(target, coveredPeriods(r.period, r.months)))) {
          return "overlap" as const;
        }
      }

      await tx`UPDATE payment_reports SET status = ${status} WHERE id = ${id}`;
      return "ok" as const;
    });

    if (result === "overlap") {
      return NextResponse.json(
        { error: "No se puede reabrir: ya existe otro registro activo para uno de estos ciclos." },
        { status: 409 },
      );
    }
    if (result !== "ok") {
      return NextResponse.json({ error: "El registro ya cambió." }, { status: 409 });
    }
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "No se pudo actualizar." }, { status: 503 });
  }
}
