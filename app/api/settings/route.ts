import { NextResponse } from "next/server";
import { getMonthlyContribution } from "@/lib/settings";
import { getQuickStorageState } from "@/lib/storage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const [contribution, storage] = await Promise.all([getMonthlyContribution(), getQuickStorageState()]);
  return NextResponse.json(
    { contribution, storageFull: storage.full },
    { headers: { "Cache-Control": "no-store" } },
  );
}
