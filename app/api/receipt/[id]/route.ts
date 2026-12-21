import { NextResponse } from "next/server";
import { isAdminAuthorized } from "@/lib/auth";
import { initialize } from "@/lib/db";

const UUID_ANY = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SAFE_MIMES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/heic",
  "image/heif",
  "application/pdf",
  "application/zip",
  "application/x-zip-compressed",
]);

function safeFilename(raw: string | null | undefined) {
  const cleaned = String(raw || "comprobante")
    .replace(/[\r\n\t\0"]/g, "")
    .replace(/[\\/]/g, "_")
    .trim()
    .slice(0, 150);
  return cleaned || "comprobante";
}

function asciiFallback(name: string) {
  return name.replace(/[^\x20-\x7E]/g, "_").replace(/[;"\\]/g, "_") || "comprobante";
}

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await isAdminAuthorized(req))) {
    return new Response(null, { status: 401 });
  }
  const { id } = await params;
  if (!UUID_ANY.test(id)) {
    return new Response(null, { status: 400 });
  }
  try {
    const sql = await initialize();
    const [row] = await sql`SELECT receipt, mime, filename FROM payment_reports WHERE id = ${id}`;
    if (!row) {
      return new Response(null, { status: 404 });
    }
    if (!row.receipt) {
      return NextResponse.json(
        { error: "La imagen de este comprobante fue eliminada para liberar espacio." },
        { status: 404 },
      );
    }

    const contentType = SAFE_MIMES.has(row.mime) ? row.mime : "application/octet-stream";
    const filename = safeFilename(row.filename);
    const encoded = encodeURIComponent(filename);

    return new Response(Buffer.from(row.receipt, "base64"), {
      headers: {
        "Content-Type": contentType,
        "Content-Disposition": `attachment; filename="${asciiFallback(filename)}"; filename*=UTF-8''${encoded}`,
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "no-store",
      },
    });
  } catch {
    return NextResponse.json({ error: "No disponible" }, { status: 503 });
  }
}
