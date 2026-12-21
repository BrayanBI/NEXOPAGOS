import { NextResponse } from "next/server";
import { isAdminAuthorized } from "@/lib/auth";
import { MAX_CONTRIBUTION, MIN_CONTRIBUTION, formatCOP, parseContribution } from "@/lib/config";
import { setMonthlyContribution } from "@/lib/settings";

export const runtime = "nodejs";

export async function PATCH(req: Request) {
  if (!(await isAdminAuthorized(req))) {
    return NextResponse.json({ error: "No autorizado." }, { status: 401 });
  }

  let body: { contribution?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Solicitud inválida." }, { status: 400 });
  }

  const parsed = parseContribution(body.contribution);
  if (parsed === null) {
    return NextResponse.json(
      {
        error: `Ingresa un monto entero entre ${formatCOP(MIN_CONTRIBUTION)} y ${formatCOP(MAX_CONTRIBUTION)} COP.`,
      },
      { status: 400 },
    );
  }

  try {
    const contribution = await setMonthlyContribution(parsed);
    return NextResponse.json({ ok: true, contribution }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "No se pudo guardar el nuevo aporte." }, { status: 503 });
  }
}
