import { NextResponse } from "next/server";
import { isAdminAuthorized } from "@/lib/auth";
import { initialize } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const DEFAULT_LIMIT_MB = 500;

export async function GET(req: Request) {
  if (!(await isAdminAuthorized(req))) {
    return NextResponse.json({ error: "No autorizado." }, { status: 401 });
  }

  try {
    const sql = await initialize();
    const [dbRow] = await sql`SELECT pg_database_size(current_database())::bigint AS bytes`;
    const [reportsTableRow] = await sql`
      SELECT COALESCE(pg_total_relation_size(to_regclass('public.payment_reports')), 0)::bigint AS bytes
    `;
    const [settingsTableRow] = await sql`
      SELECT COALESCE(pg_total_relation_size(to_regclass('public.app_settings')), 0)::bigint AS bytes
    `;
    const [statsRow] = await sql`
      SELECT
        COUNT(*)::int AS report_count,
        COALESCE(SUM(octet_length(receipt)), 0)::bigint AS receipt_bytes
      FROM public.payment_reports
    `;

    const parsedLimit = Number(process.env.SUPABASE_DB_LIMIT_MB);
    const limitMb = Number.isFinite(parsedLimit) && parsedLimit > 0 ? parsedLimit : DEFAULT_LIMIT_MB;
    const limitBytes = limitMb * 1024 * 1024;
    const dbBytes = Number(dbRow?.bytes || 0);
    const reportsTableBytes = Number(reportsTableRow?.bytes || 0);
    const settingsTableBytes = Number(settingsTableRow?.bytes || 0);
    const receiptBytes = Number(statsRow?.receipt_bytes || 0);
    const reportCount = Number(statsRow?.report_count || 0);

    return NextResponse.json(
      {
        dbBytes,
        limitBytes,
        limitMb,
        percent: Math.min(100, Number(((dbBytes / limitBytes) * 100).toFixed(2))),
        reportsTableBytes,
        settingsTableBytes,
        receiptBytes,
        reportCount,
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return NextResponse.json({ error: "No se pudo consultar el uso de la base de datos." }, { status: 503 });
  }
}
