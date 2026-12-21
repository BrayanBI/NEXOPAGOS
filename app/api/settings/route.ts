import { NextResponse } from "next/server";
import { getMonthlyContribution } from "@/lib/settings";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const contribution = await getMonthlyContribution();
  return NextResponse.json({ contribution }, { headers: { "Cache-Control": "no-store" } });
}
