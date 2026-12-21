"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Database,
  HardDrive,
  RefreshCw,
  Trash2,
  X,
} from "lucide-react";
import { labelPeriod } from "@/lib/period";

type MonthStorage = {
  period: string;
  reportCount: number;
  fileCount: number;
  receiptBytes: number;
};

type StorageStats = {
  dbBytes: number;
  limitBytes: number;
  limitMb: number;
  percent: number;
  status: "ok" | "warn" | "critical" | "full";
  thresholds: { warn: number; critical: number; block: number };
  reportsTableBytes: number;
  settingsTableBytes: number;
  receiptBytes: number;
  reportCount: number;
  fileCount: number;
  months: MonthStorage[];
};

function formatBytes(bytes: number) {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 KB";
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }
  const mb = bytes / (1024 * 1024);
  return `${mb >= 100 ? mb.toFixed(0) : mb >= 10 ? mb.toFixed(1) : mb.toFixed(2)} MB`;
}

function buildDemoStats(): StorageStats {
  const raw = localStorage.getItem("circulo-reports") || "[]";
  const parsed = JSON.parse(raw);
  const list: Array<{ period?: string; data?: string }> = Array.isArray(parsed) ? parsed : [];
  const monthMap = new Map<string, MonthStorage>();
  let fileCount = 0;
  let receiptBytes = 0;

  for (const r of list) {
    const period = String(r.period || "");
    if (!period) continue;
    const size = typeof r.data === "string" ? new Blob([r.data]).size : 0;
    const hasFile = size > 0;
    if (hasFile) {
      fileCount += 1;
      receiptBytes += size;
    }
    const existing = monthMap.get(period) || { period, reportCount: 0, fileCount: 0, receiptBytes: 0 };
    existing.reportCount += 1;
    if (hasFile) existing.fileCount += 1;
    existing.receiptBytes += size;
    monthMap.set(period, existing);
  }

  const byteSize = new Blob([raw]).size;
  const limitBytes = 5 * 1024 * 1024;
  const percent = Math.min(100, Number(((byteSize / limitBytes) * 100).toFixed(2)));
  const status = percent >= 95 ? "full" : percent >= 85 ? "critical" : percent >= 70 ? "warn" : "ok";

  return {
    dbBytes: byteSize,
    limitBytes,
    limitMb: 5,
    percent,
    status,
    thresholds: { warn: 70, critical: 85, block: 95 },
    reportsTableBytes: byteSize,
    settingsTableBytes: 0,
    receiptBytes,
    reportCount: list.length,
    fileCount,
    months: [...monthMap.values()].sort((a, b) => a.period.localeCompare(b.period)),
  };
}

export function AdminStorageCard({
  demo,
  adminCode,
  refreshKey,
  onCleaned,
}: {
  demo: boolean;
  adminCode: string;
  refreshKey: number;
  onCleaned?: () => void;
}) {
  const [stats, setStats] = useState<StorageStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [openCleanup, setOpenCleanup] = useState(false);
  const [targetMonth, setTargetMonth] = useState<MonthStorage | null>(null);
  const [deleteMode, setDeleteMode] = useState<"images" | "records">("images");
  const [cleaning, setCleaning] = useState(false);
  const [cleanupFeedback, setCleanupFeedback] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

  const loadStats = useCallback(async () => {
    setLoading(true);
    setError("");
    if (demo) {
      try {
        const next = buildDemoStats();
        setStats(next);
        if (next.status !== "ok") setOpenCleanup(true);
      } catch {
        setError("No se pudo estimar el almacenamiento local.");
      } finally {
        setLoading(false);
      }
      return;
    }

    try {
      const res = await fetch("/api/admin/storage", {
        headers: { "x-admin-code": adminCode },
        cache: "no-store",
      });
      if (!res.ok) {
        const j = await res.json().catch(() => null);
        throw new Error(j?.error || "No se pudo consultar el espacio de la base de datos.");
      }
      const next: StorageStats = await res.json();
      setStats(next);
      if (next.status !== "ok") setOpenCleanup(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo consultar el espacio de la base de datos.");
    } finally {
      setLoading(false);
    }
  }, [demo, adminCode]);

  useEffect(() => {
    void loadStats();
  }, [loadStats, refreshKey]);

  async function confirmCleanup() {
    if (!targetMonth) return;
    setCleaning(true);
    setCleanupFeedback(null);

    try {
      if (demo) {
        const raw = localStorage.getItem("circulo-reports") || "[]";
        const parsed = JSON.parse(raw);
        const list: Array<{ period?: string; data?: string }> = Array.isArray(parsed) ? parsed : [];
        let affectedCount = 0;
        let freedBytes = 0;

        if (deleteMode === "images") {
          for (const r of list) {
            if (r.period === targetMonth.period && r.data) {
              freedBytes += new Blob([r.data]).size;
              r.data = "";
              affectedCount += 1;
            }
          }
          localStorage.setItem("circulo-reports", JSON.stringify(list));
        } else {
          const kept = list.filter((r) => {
            if (r.period === targetMonth.period) {
              affectedCount += 1;
              if (r.data) freedBytes += new Blob([r.data]).size;
              return false;
            }
            return true;
          });
          localStorage.setItem("circulo-reports", JSON.stringify(kept));
        }

        const label = labelPeriod(targetMonth.period);
        setCleanupFeedback({
          kind: "ok",
          text:
            deleteMode === "images"
              ? `Se eliminaron ${affectedCount} ${affectedCount === 1 ? "imagen" : "imágenes"} de ${label} (${formatBytes(freedBytes)} liberados). El historial sigue intacto.`
              : `Se eliminaron ${affectedCount} ${affectedCount === 1 ? "registro" : "registros"} de ${label} (${formatBytes(freedBytes)} liberados).`,
        });
      } else {
        const res = await fetch("/api/admin/storage/cleanup", {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-admin-code": adminCode },
          body: JSON.stringify({ period: targetMonth.period, mode: deleteMode }),
        });
        const j = await res.json().catch(() => null);
        if (!res.ok) {
          throw new Error(j?.error || "No se pudo liberar el espacio de ese mes.");
        }
        const label = labelPeriod(targetMonth.period);
        setCleanupFeedback({
          kind: "ok",
          text:
            deleteMode === "images"
              ? `Se eliminaron ${j.affectedCount} ${j.affectedCount === 1 ? "imagen" : "imágenes"} de ${label} (${formatBytes(j.freedBytes)} de archivos liberados). El historial de pagos se conservó.`
              : `Se eliminaron ${j.affectedCount} ${j.affectedCount === 1 ? "registro" : "registros"} de ${label} (${formatBytes(j.freedBytes)} liberados).`,
        });
      }

      setTargetMonth(null);
      setDeleteMode("images");
      await loadStats();
      onCleaned?.();
    } catch (e) {
      setCleanupFeedback({
        kind: "error",
        text: e instanceof Error ? e.message : "Ocurrió un error al intentar liberar espacio.",
      });
      setTargetMonth(null);
    } finally {
      setCleaning(false);
    }
  }

  const tone = !stats ? "ok" : stats.status === "full" || stats.status === "critical" ? "danger" : stats.status === "warn" ? "warn" : "ok";
  const statusLabel =
    !stats
      ? ""
      : stats.status === "full"
        ? "Memoria llena"
        : stats.status === "critical"
          ? "Casi lleno"
          : stats.status === "warn"
            ? "Atención"
            : "Óptimo";
  const freeBytes = stats ? Math.max(0, stats.limitBytes - stats.dbBytes) : 0;
  const oldestWithFiles = stats?.months.find((m) => m.fileCount > 0) || null;

  return (
    <section className={`chartBox storageCard ${tone}`}>
      <div className="storageTop">
        <div className="storageTitle">
          <span className="storageIcon">
            <Database size={19} />
          </span>
          <div>
            <span className="dashKicker">{demo ? "ALMACENAMIENTO LOCAL (DEMO)" : "MEMORIA DE SUPABASE"}</span>
            <h3>Espacio de la base de datos</h3>
          </div>
        </div>

        <div className="storageControls">
          {stats && (
            <span className={`storageBadge ${tone}`}>
              <i /> {statusLabel}
            </span>
          )}
          <button
            type="button"
            className="adminbtn square storageRefresh"
            onClick={() => void loadStats()}
            disabled={loading}
            aria-label="Actualizar uso de base de datos"
            title="Actualizar"
          >
            <RefreshCw size={15} className={loading ? "spinIcon" : ""} />
          </button>
        </div>
      </div>

      {error ? (
        <div className="storageAlert error" role="alert">
          <AlertCircle size={17} />
          <div>
            <strong>Error al consultar la memoria</strong>
            <p>{error}</p>
          </div>
          <button type="button" className="adminbtn" onClick={() => void loadStats()}>
            Reintentar
          </button>
        </div>
      ) : !stats ? (
        <p className="muted storageNote">Calculando uso actual…</p>
      ) : (
        <>
          {stats.status === "full" && (
            <div className="storageAlert error" role="alert">
              <AlertTriangle size={18} />
              <div>
                <strong>¡Memoria llena! Nuevos envíos pausados.</strong>
                <p>
                  Se superó el {stats.thresholds.block}% del límite ({stats.limitMb} MB). Elimina las imágenes de los
                  meses más antiguos para reactivar la subida de comprobantes.
                </p>
              </div>
            </div>
          )}
          {stats.status === "critical" && (
            <div className="storageAlert error" role="alert">
              <AlertTriangle size={18} />
              <div>
                <strong>Espacio casi lleno ({stats.percent.toFixed(1)}%)</strong>
                <p>
                  Al llegar al {stats.thresholds.block}% se bloquearán nuevos comprobantes. Libera los meses más
                  antiguos cuanto antes.
                </p>
              </div>
            </div>
          )}
          {stats.status === "warn" && (
            <div className="storageAlert warn" role="status">
              <AlertTriangle size={18} />
              <div>
                <strong>Espacio en atención ({stats.percent.toFixed(1)}%)</strong>
                <p>Te recomendamos empezar a borrar imágenes de los meses más viejos para mantener espacio libre.</p>
              </div>
            </div>
          )}

          <div className="storageNumbers">
            <strong>
              {formatBytes(stats.dbBytes)} <span>de {stats.limitMb} MB</span>
            </strong>
            <b>{stats.percent.toFixed(stats.percent < 1 ? 2 : 1)}% usado</b>
          </div>

          <div
            className="storageTrack"
            role="progressbar"
            aria-label="Uso de la base de datos"
            aria-valuenow={Math.round(stats.percent)}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div style={{ width: `${Math.max(stats.dbBytes > 0 ? 1.5 : 0, stats.percent)}%` }} />
          </div>

          <div className="storageMeta">
            <span>
              <HardDrive size={14} /> Registros: <b>{stats.reportCount}</b>
            </span>
            <span>
              Imágenes guardadas: <b>{stats.fileCount}</b>
            </span>
            <span>
              Peso archivos: <b>{formatBytes(stats.receiptBytes)}</b>
            </span>
            <span>
              Disponible: <b>{formatBytes(freeBytes)}</b>
            </span>
          </div>

          <div className="storageActionsBar">
            <button
              type="button"
              className="adminbtn storageToggleBtn"
              onClick={() => setOpenCleanup((v) => !v)}
              disabled={stats.months.length === 0}
            >
              <Trash2 size={15} /> Liberar espacio por mes ({stats.months.length})
              {openCleanup ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
            </button>
            {oldestWithFiles && (
              <button
                type="button"
                className="adminbtn dangerOutlineBtn"
                onClick={() => {
                  setDeleteMode("images");
                  setTargetMonth(oldestWithFiles);
                }}
              >
                <Trash2 size={15} /> Liberar más antiguo ({labelPeriod(oldestWithFiles.period)})
              </button>
            )}
          </div>

          {cleanupFeedback && (
            <div
              className={`storageAlert ${cleanupFeedback.kind === "ok" ? "ok" : "error"}`}
              role={cleanupFeedback.kind === "ok" ? "status" : "alert"}
            >
              {cleanupFeedback.kind === "ok" ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
              <p>{cleanupFeedback.text}</p>
            </div>
          )}

          {openCleanup && stats.months.length > 0 && (
            <div className="cleanupList">
              <div className="cleanupHead">
                <small className="muted">Ordenado del mes más antiguo al más reciente</small>
              </div>
              {stats.months.map((m, idx) => (
                <div className="cleanupRow" key={m.period}>
                  <div>
                    <div className="cleanupNameRow">
                      <strong className="capitalize">{labelPeriod(m.period)}</strong>
                      {idx === 0 && stats.months.length > 1 && <span className="oldestTag">Más antiguo</span>}
                    </div>
                    <small className="muted">
                      {m.reportCount} {m.reportCount === 1 ? "registro" : "registros"} · {m.fileCount}{" "}
                      {m.fileCount === 1 ? "imagen" : "imágenes"} · {formatBytes(m.receiptBytes)}
                    </small>
                  </div>
                  <button
                    type="button"
                    className="adminbtn dangerOutlineBtn"
                    onClick={() => {
                      setDeleteMode(m.fileCount > 0 ? "images" : "records");
                      setTargetMonth(m);
                    }}
                  >
                    <Trash2 size={14} /> {m.fileCount > 0 ? "Borrar mes" : "Eliminar registros"}
                  </button>
                </div>
              ))}
              {!demo && (
                <small className="muted cleanupFootnote">
                  Al borrar imágenes, el peso de archivos baja al instante y PostgreSQL reutiliza ese espacio en
                  nuevos envíos automáticamente.
                </small>
              )}
            </div>
          )}
        </>
      )}

      {targetMonth && (
        <div className="overlay cleanupModalOverlay" onClick={() => !cleaning && setTargetMonth(null)}>
          <div
            className="panel cleanupModal"
            role="alertdialog"
            aria-modal="true"
            aria-label="Confirmar limpieza de mes"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="close"
              disabled={cleaning}
              onClick={() => setTargetMonth(null)}
              aria-label="Cerrar"
            >
              <X size={18} />
            </button>
            <span className="cleanupModalIcon">
              <Trash2 size={24} />
            </span>
            <h3 className="capitalize">Liberar {labelPeriod(targetMonth.period)}</h3>
            <p className="muted">
              Este mes tiene <b>{targetMonth.reportCount}</b>{" "}
              {targetMonth.reportCount === 1 ? "registro" : "registros"} y <b>{targetMonth.fileCount}</b>{" "}
              {targetMonth.fileCount === 1 ? "imagen" : "imágenes"} ({formatBytes(targetMonth.receiptBytes)}).
            </p>

            <div className="cleanupChoices" role="radiogroup" aria-label="Tipo de limpieza">
              <label className={`cleanupChoice${deleteMode === "images" ? " active" : ""}`}>
                <input
                  type="radio"
                  name="cleanupMode"
                  checked={deleteMode === "images"}
                  disabled={targetMonth.fileCount === 0}
                  onChange={() => setDeleteMode("images")}
                />
                <div>
                  <strong>Solo borrar imágenes (Recomendado)</strong>
                  <small>Libera el espacio de los archivos pero conserva el historial de pagos y estados.</small>
                </div>
              </label>

              <label className={`cleanupChoice danger${deleteMode === "records" ? " active" : ""}`}>
                <input
                  type="radio"
                  name="cleanupMode"
                  checked={deleteMode === "records"}
                  onChange={() => setDeleteMode("records")}
                />
                <div>
                  <strong>Borrar imágenes y registros del mes</strong>
                  <small>Elimina por completo los datos de {labelPeriod(targetMonth.period)}. No se puede deshacer.</small>
                </div>
              </label>
            </div>

            <div className="cleanupModalActions">
              <button type="button" className="adminbtn" disabled={cleaning} onClick={() => setTargetMonth(null)}>
                Cancelar
              </button>
              <button
                type="button"
                className="dangerSolidBtn"
                disabled={cleaning || (deleteMode === "images" && targetMonth.fileCount === 0)}
                onClick={() => void confirmCleanup()}
              >
                {cleaning
                  ? "Borrando…"
                  : deleteMode === "images"
                    ? "Sí, borrar imágenes"
                    : "Sí, borrar todo el mes"}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
