"use client";

import { useEffect, useState } from "react";
import { AlertCircle, Check, Download, ExternalLink, FileText, Loader2, X } from "lucide-react";
import { CONTRIBUTION, formatCOP, resolveReportUnitAmount } from "@/lib/config";
import { rangeLabel } from "@/lib/period";

export type AdminReport = {
  months?: number;
  unit_amount?: number | null;
  has_receipt?: boolean;
  receipt_bytes?: number;
  id: string;
  name: string;
  period: string;
  filename: string;
  mime?: string;
  status: string;
  created_at: string;
  data?: string;
};

function detectMime(report: AdminReport, blobType?: string) {
  const candidate = (blobType && blobType !== "application/octet-stream" ? blobType : report.mime || "").toLowerCase();
  if (candidate.startsWith("image/") || candidate === "application/pdf") return candidate;

  const lower = report.filename.toLowerCase();
  if (lower.endsWith(".png")) return "image/png";
  if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
  if (lower.endsWith(".webp")) return "image/webp";
  if (lower.endsWith(".gif")) return "image/gif";
  if (lower.endsWith(".pdf")) return "application/pdf";
  return candidate || "application/octet-stream";
}

export function AdminReceiptModal({
  report,
  contribution = CONTRIBUTION,
  demo,
  adminCode,
  onClose,
  onVerify,
}: {
  report: AdminReport;
  contribution?: number;
  demo: boolean;
  adminCode: string;
  onClose: () => void;
  onVerify: (r: AdminReport, status?: string) => Promise<void>;
}) {
  const [url, setUrl] = useState("");
  const [mime, setMime] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionBusy, setActionBusy] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  useEffect(() => {
    let active = true;
    let objectUrl = "";
    const controller = new AbortController();

    async function loadReceipt() {
      setLoading(true);
      setError("");
      setUrl("");

      if (report.has_receipt === false) {
        if (active) {
          setError("La imagen de este comprobante fue eliminada para liberar espacio. El registro del pago se conserva.");
          setLoading(false);
        }
        return;
      }

      if (demo) {
        if (!report.data) {
          if (active) {
            setError("La imagen de este comprobante no está disponible o fue liberada.");
            setLoading(false);
          }
          return;
        }
        if (active) {
          setUrl(report.data);
          setMime(detectMime(report));
          setLoading(false);
        }
        return;
      }

      try {
        const res = await fetch(`/api/receipt/${report.id}`, {
          headers: { "x-admin-code": adminCode },
          cache: "no-store",
          signal: controller.signal,
        });
        if (!res.ok) {
          const j = await res.json().catch(() => null);
          throw new Error(j?.error || "No se pudo cargar el comprobante.");
        }
        const blob = await res.blob();
        const resolvedMime = detectMime(report, blob.type);
        const typedBlob = blob.type === resolvedMime ? blob : new Blob([blob], { type: resolvedMime });
        objectUrl = URL.createObjectURL(typedBlob);
        if (active) {
          setUrl(objectUrl);
          setMime(resolvedMime);
        } else {
          URL.revokeObjectURL(objectUrl);
        }
      } catch (e) {
        if (active && !(e instanceof DOMException && e.name === "AbortError")) {
          setError(e instanceof Error ? e.message : "No se pudo cargar el comprobante. Intenta de nuevo.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadReceipt();

    return () => {
      active = false;
      controller.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [report, demo, adminCode]);

  function handleDownload() {
    if (!url) return;
    const a = document.createElement("a");
    a.href = url;
    a.download = report.filename;
    a.click();
  }

  async function handleStatus(nextStatus?: string) {
    setActionBusy(true);
    try {
      await onVerify(report, nextStatus);
      onClose();
    } finally {
      setActionBusy(false);
    }
  }

  const isImage = mime.startsWith("image/");
  const isPdf = mime === "application/pdf";

  return (
    <div className="overlay receiptModalOverlay" onClick={onClose}>
      <section
        className="panel receiptModal"
        role="dialog"
        aria-modal="true"
        aria-label={`Comprobante de ${report.name}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="receiptModalHead">
          <div>
            <div className="receiptModalTitleRow">
              <h3>{report.name}</h3>
              <span className={`badge ${report.status}`}>
                {report.status === "verified" ? "Verificado" : report.status === "rejected" ? "Rechazado" : "Por revisar"}
              </span>
            </div>
            <small className="muted">
              {rangeLabel(report.period, report.months)} · {report.months || 1}{" "}
              {(report.months || 1) === 1 ? "mes" : "meses"} ·{" "}
              {formatCOP((report.months || 1) * resolveReportUnitAmount(report, contribution))} COP ·{" "}
              {report.filename}
            </small>
          </div>
          <button type="button" className="close" onClick={onClose} aria-label="Cerrar vista previa">
            <X size={19} />
          </button>
        </div>

        <div className="receiptModalBody">
          {loading ? (
            <div className="receiptModalState">
              <Loader2 size={28} className="spinIcon" />
              <span>Cargando comprobante…</span>
            </div>
          ) : error ? (
            <div className="receiptModalState errorState" role="alert">
              <AlertCircle size={28} />
              <span>{error}</span>
            </div>
          ) : isImage && url ? (
            <a href={url} target="_blank" rel="noreferrer" className="receiptImageWrap" title="Abrir imagen en tamaño completo">
              <img src={url} alt={`Comprobante de ${report.name}`} />
            </a>
          ) : isPdf && url ? (
            <iframe src={url} title={`Comprobante PDF de ${report.name}`} className="receiptPdfFrame" />
          ) : (
            <div className="receiptModalState">
              <FileText size={34} />
              <strong>Vista previa no disponible para este formato</strong>
              <small className="muted">Puedes descargarlo para revisarlo en tu dispositivo.</small>
            </div>
          )}
        </div>

        <div className="receiptModalActions">
          <div className="receiptModalSecondary">
            <button type="button" className="adminbtn" onClick={handleDownload} disabled={!url}>
              <Download size={16} /> Descargar
            </button>
            {url && (isImage || isPdf) && (
              <a className="adminbtn" href={url} target="_blank" rel="noreferrer">
                <ExternalLink size={16} /> Abrir aparte
              </a>
            )}
          </div>
          <div className="receiptModalPrimary">
            {report.status === "pending" && (
              <button
                type="button"
                className="adminbtn"
                disabled={actionBusy}
                onClick={() => void handleStatus("rejected")}
              >
                <X size={16} /> Rechazar
              </button>
            )}
            <button type="button" className="primary receiptVerifyBtn" disabled={actionBusy} onClick={() => void handleStatus()}>
              <Check size={16} /> {report.status === "pending" ? "Verificar pago" : "Reabrir"}
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
