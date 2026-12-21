import { NextResponse } from "next/server";
import { isAdminAuthorized } from "@/lib/auth";
import { initialize } from "@/lib/db";

export const runtime = "nodejs";

const PERIOD_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/;

export async function POST(req: Request) {
  if (!(await isAdminAuthorized(req))) {
    return NextResponse.json({ error: "No autorizado." }, { status: 401 });
  }

  let body: { period?: unknown; mode?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Solicitud inválida." }, { status: 400 });
  }

  const period = typeof body.period === "string" ? body.period.trim() : "";
  const mode = body.mode === "records" ? "records" : body.mode === "images" ? "images" : null;

  if (!PERIOD_PATTERN.test(period) || !mode) {
    return NextResponse.json({ error: "Mes o tipo de limpieza inválido." }, { status: 400 });
  }

  try {
    const sql = await initialize();
    const result = await sql.begin(async (tx) => {
      await tx`SELECT pg_advisory_xact_lock(hashtext('nexo_storage_cleanup'))`;

      if (mode === "images") {
        const rows = await tx`
          SELECT id, octet_length(receipt)::bigint AS bytes
          FROM public.payment_reports
          WHERE period = ${period} AND octet_length(receipt) > 0
          FOR UPDATE
        `;
        if (!rows.length) {
          return { affectedCount: 0, freedBytes: 0 };
        }
        const freedBytes = rows.reduce((sum, r) => sum + Number(r.bytes || 0), 0);
        await tx`
          UPDATE public.payment_reports
          SET receipt = '', mime = ''
          WHERE period = ${period} AND octet_length(receipt) > 0
        `;
        return { affectedCount: rows.length, freedBytes };
      }

      const deleted = await tx`
        DELETE FROM public.payment_reports
        WHERE period = ${period}
        RETURNING octet_length(receipt)::bigint AS bytes
      `;
      const freedBytes = deleted.reduce((sum, r) => sum + Number(r.bytes || 0), 0);
      return { affectedCount: deleted.length, freedBytes };
    });

    return NextResponse.json(
      { ok: true, period, mode, ...result },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return NextResponse.json({ error: "No se pudo liberar el espacio de ese mes." }, { status: 503 });
  }
}
