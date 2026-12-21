"use client";

import { useCallback, useEffect, useState } from "react";
import { Database, HardDrive, RefreshCw } from "lucide-react";

type StorageStats = {
  dbBytes: number;
  limitBytes: number;
  limitMb: number;
  percent: number;
  reportsTableBytes: number;
  settingsTableBytes: number;
  receiptBytes: number;
  reportCount: number;
};

function formatBytes(bytes: number) {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 KB";
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }
  const mb = bytes / (1024 * 1024);
  return `${mb >= 100 ? mb.toFixed(0) : mb >= 10 ? mb.toFixed(1) : mb.toFixed(2)} MB`;
}

export function AdminStorageCard({
  demo,
  adminCode,
  refreshKey,
}: {
  demo: boolean;
  adminCode: string;
  refreshKey: number;
}) {
  const [stats, setStats] = useState<StorageStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadStats = useCallback(async () => {
    setLoading(true);
    setError("");
    if (demo) {
      try {
        const raw = localStorage.getItem("circulo-reports") || "[]";
        const parsed = JSON.parse(raw);
        const list = Array.isArray(parsed) ? parsed : [];
        const byteSize = new Blob([raw]).size;
        const limitBytes = 5 * 1024 * 1024;
        setStats({
          dbBytes: byteSize,
          limitBytes,
          limitMb: 5,
          percent: Math.min(100, Number(((byteSize / limitBytes) * 100).toFixed(2))),
          reportsTableBytes: byteSize,
          settingsTableBytes: 0,
          receiptBytes: byteSize,
          reportCount: list.length,
        });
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
      if (!res.ok) throw new Error();
      setStats(await res.json());
    } catch {
      setError("No se pudo consultar el espacio de la base de datos.");
    } finally {
      setLoading(false);
    }
  }, [demo, adminCode]);

  useEffect(() => {
    void loadStats();
  }, [loadStats, refreshKey]);

  const tone = !stats ? "ok" : stats.percent >= 85 ? "danger" : stats.percent >= 60 ? "warn" : "ok";
  const statusLabel = tone === "danger" ? "Casi lleno" : tone === "warn" ? "Atención" : "Óptimo";
  const freeBytes = stats ? Math.max(0, stats.limitBytes - stats.dbBytes) : 0;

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
        <p className="muted storageNote">{error}</p>
      ) : !stats ? (
        <p className="muted storageNote">Calculando uso actual…</p>
      ) : (
        <>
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
              <HardDrive size={14} /> Comprobantes: <b>{stats.reportCount}</b>
            </span>
            <span>
              Tabla de pagos: <b>{formatBytes(stats.reportsTableBytes)}</b>
            </span>
            <span>
              Peso de archivos: <b>{formatBytes(stats.receiptBytes)}</b>
            </span>
            <span>
              Disponible: <b>{formatBytes(freeBytes)}</b>
            </span>
          </div>
        </>
      )}
    </section>
  );
}
