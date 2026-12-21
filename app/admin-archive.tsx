"use client";

import { useMemo, useState } from "react";
import {
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  FolderArchive,
  RefreshCw,
  Search,
  X,
} from "lucide-react";
import { CONTRIBUTION, formatCOP, resolveReportUnitAmount } from "@/lib/config";
import { coveredPeriods, labelPeriod, rangeLabel } from "@/lib/period";
import type { AdminReport } from "./admin-receipt-modal";

const SHORT_MONTHS = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];

type StatusFilter = "all" | "pending" | "verified" | "rejected";

export function AdminArchive({
  reports,
  contribution = CONTRIBUTION,
  activePeriod,
  selectedPeriod,
  setSelectedPeriod,
  onRefresh,
  onLogout,
  onPreview,
  onDownload,
  onVerify,
}: {
  reports: AdminReport[];
  contribution?: number;
  activePeriod: string;
  selectedPeriod: string;
  setSelectedPeriod: (period: string) => void;
  onRefresh: () => void;
  onLogout: () => void;
  onPreview: (r: AdminReport) => void;
  onDownload: (r: AdminReport) => void;
  onVerify: (r: AdminReport, status?: string) => void;
}) {
  const currentYear = Number(activePeriod.slice(0, 4)) || new Date().getFullYear();
  const [selectedYear, setSelectedYear] = useState<number | "all">(currentYear);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");

  const periodIndex = useMemo(() => {
    const map = new Map<string, AdminReport[]>();
    for (const r of reports) {
      for (const p of coveredPeriods(r.period, r.months)) {
        const list = map.get(p);
        if (list) list.push(r);
        else map.set(p, [r]);
      }
    }
    return map;
  }, [reports]);

  const years = useMemo(() => {
    const set = new Set<number>([currentYear]);
    for (const p of periodIndex.keys()) {
      const y = Number(p.slice(0, 4));
      if (Number.isFinite(y)) set.add(y);
    }
    return [...set].sort((a, b) => b - a);
  }, [currentYear, periodIndex]);

  const scopeReports = useMemo(() => {
    if (selectedPeriod) {
      return reports.filter((r) => coveredPeriods(r.period, r.months).includes(selectedPeriod));
    }
    if (selectedYear !== "all") {
      const prefix = `${selectedYear}-`;
      return reports.filter((r) => coveredPeriods(r.period, r.months).some((p) => p.startsWith(prefix)));
    }
    return reports;
  }, [reports, selectedPeriod, selectedYear]);

  const counts = useMemo(
    () => ({
      all: scopeReports.length,
      pending: scopeReports.filter((r) => r.status === "pending").length,
      verified: scopeReports.filter((r) => r.status === "verified").length,
      rejected: scopeReports.filter((r) => r.status === "rejected").length,
    }),
    [scopeReports],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return scopeReports
      .filter((r) => statusFilter === "all" || r.status === statusFilter)
      .filter(
        (r) =>
          !q ||
          r.name.toLowerCase().includes(q) ||
          r.filename.toLowerCase().includes(q) ||
          rangeLabel(r.period, r.months).toLowerCase().includes(q),
      )
      .sort((a, b) => b.period.localeCompare(a.period) || b.created_at.localeCompare(a.created_at));
  }, [scopeReports, search, statusFilter]);

  const grouped = useMemo(() => {
    const groups = new Map<string, AdminReport[]>();
    for (const r of filtered) {
      const list = groups.get(r.period);
      if (list) list.push(r);
      else groups.set(r.period, [r]);
    }
    return [...groups.entries()].sort((a, b) => b[0].localeCompare(a[0]));
  }, [filtered]);

  function pickYear(y: number | "all") {
    setSelectedYear(y);
    setSelectedPeriod("");
  }

  function pickMonth(period: string) {
    setSelectedPeriod(selectedPeriod === period ? "" : period);
  }

  function goCurrent() {
    setSelectedYear(currentYear);
    setSelectedPeriod(activePeriod);
  }

  function viewAll() {
    setSelectedYear("all");
    setSelectedPeriod("");
    setStatusFilter("all");
    setSearch("");
  }

  const showGrouped = !selectedPeriod && grouped.length > 0;
  const scopeLabel = selectedPeriod
    ? labelPeriod(selectedPeriod)
    : selectedYear === "all"
      ? "Todos los meses y años"
      : `Todo ${selectedYear}`;

  return (
    <section className="archiveBox">
      <div className="archiveHead">
        <div>
          <span className="dashKicker">
            <FolderArchive size={12} /> HISTORIAL COMPLETO
          </span>
          <h3>Todos los meses y comprobantes</h3>
          <p className="muted">Explora cualquier mes y año guardado sin perder ningún registro.</p>
        </div>
        <div className="archiveQuickActions">
          <button type="button" className="adminbtn" onClick={goCurrent}>
            <CalendarDays size={15} /> Ciclo actual
          </button>
          <button type="button" className="adminbtn" onClick={viewAll}>
            Ver todos ({reports.length})
          </button>
          <button type="button" className="adminbtn" onClick={onRefresh}>
            <RefreshCw size={15} /> Actualizar
          </button>
          <button type="button" className="adminbtn" onClick={onLogout}>
            Salir
          </button>
        </div>
      </div>

      <div className="archiveYearBar">
        <div className="yearChips">
          <button
            type="button"
            className={`yearChip${selectedYear === "all" && !selectedPeriod ? " active" : ""}`}
            onClick={() => pickYear("all")}
          >
            Todos
          </button>
          {years.map((y) => (
            <button
              type="button"
              key={y}
              className={`yearChip${selectedYear === y ? " active" : ""}`}
              onClick={() => pickYear(y)}
            >
              {y}
            </button>
          ))}
        </div>

        {selectedYear !== "all" && (
          <div className="yearStepper">
            <button
              type="button"
              aria-label="Año anterior"
              onClick={() => pickYear(selectedYear - 1)}
            >
              <ChevronLeft size={16} />
            </button>
            <strong>{selectedYear}</strong>
            <button
              type="button"
              aria-label="Año siguiente"
              onClick={() => pickYear(selectedYear + 1)}
            >
              <ChevronRight size={16} />
            </button>
          </div>
        )}
      </div>

      {selectedYear !== "all" && (
        <div className="monthGrid" role="group" aria-label={`Meses de ${selectedYear}`}>
          {SHORT_MONTHS.map((label, idx) => {
            const p = `${selectedYear}-${String(idx + 1).padStart(2, "0")}`;
            const rows = periodIndex.get(p) || [];
            const verified = rows.filter((r) => r.status === "verified").length;
            const pending = rows.filter((r) => r.status === "pending").length;
            const rejected = rows.filter((r) => r.status === "rejected").length;
            const isSelected = selectedPeriod === p;
            const isCurrent = p === activePeriod;

            return (
              <button
                type="button"
                key={p}
                className={`monthCell${isSelected ? " selected" : ""}${rows.length ? " hasData" : ""}${isCurrent ? " isCurrent" : ""}`}
                aria-pressed={isSelected}
                onClick={() => pickMonth(p)}
              >
                <div className="monthCellTop">
                  <strong>{label}</strong>
                  {isCurrent && <span className="currentDot" title="Ciclo actual" />}
                </div>
                <span className="monthCount">{rows.length ? `${rows.length}` : "—"}</span>
                {rows.length > 0 && (
                  <div className="monthDots" aria-hidden="true">
                    {verified > 0 && <i className="v" title={`${verified} verificados`} />}
                    {pending > 0 && <i className="p" title={`${pending} por revisar`} />}
                    {rejected > 0 && <i className="r" title={`${rejected} rechazados`} />}
                  </div>
                )}
              </button>
            );
          })}
        </div>
      )}

      <div className="archiveToolbar">
        <label className="archiveSearch">
          <Search size={16} />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por integrante, archivo o mes…"
            aria-label="Buscar comprobantes"
          />
          {search && (
            <button type="button" onClick={() => setSearch("")} aria-label="Limpiar búsqueda">
              <X size={14} />
            </button>
          )}
        </label>

        <div className="statusPills" role="group" aria-label="Filtrar por estado">
          {(
            [
              ["all", "Todos", counts.all],
              ["pending", "Por revisar", counts.pending],
              ["verified", "Verificados", counts.verified],
              ["rejected", "Rechazados", counts.rejected],
            ] as const
          ).map(([key, label, count]) => (
            <button
              type="button"
              key={key}
              className={`statusPillBtn${statusFilter === key ? " active" : ""}`}
              aria-pressed={statusFilter === key}
              onClick={() => setStatusFilter(key)}
            >
              {label} <b>{count}</b>
            </button>
          ))}
        </div>
      </div>

      <div className="archiveScopeRow">
        <span className="capitalize">
          Mostrando: <strong>{scopeLabel}</strong>
        </span>
        <span className="muted">
          {filtered.length} {filtered.length === 1 ? "comprobante" : "comprobantes"}
        </span>
      </div>

      {filtered.length === 0 ? (
        <div className="archiveEmpty">
          <FolderArchive size={26} />
          <strong>Sin comprobantes aquí</strong>
          <p className="muted">
            {reports.length === 0
              ? "Aún no hay pagos registrados en la base de datos."
              : "No hay registros que coincidan con este filtro."}
          </p>
          {(selectedPeriod || search || statusFilter !== "all" || selectedYear !== "all") && reports.length > 0 && (
            <button type="button" className="adminbtn" onClick={viewAll}>
              Mostrar todos los registros
            </button>
          )}
        </div>
      ) : showGrouped ? (
        <div className="archiveGroups">
          {grouped.map(([periodKey, rows]) => (
            <div className="archiveGroup" key={periodKey}>
              <div className="archiveGroupHead">
                <strong className="capitalize">{labelPeriod(periodKey)}</strong>
                <span>
                  {rows.length} {rows.length === 1 ? "registro" : "registros"}
                </span>
              </div>
              {rows.map((r) => (
                <ReportRow
                  key={r.id}
                  report={r}
                  contribution={contribution}
                  onPreview={onPreview}
                  onDownload={onDownload}
                  onVerify={onVerify}
                />
              ))}
            </div>
          ))}
        </div>
      ) : (
        <div className="archiveGroup">
          {filtered.map((r) => (
            <ReportRow
              key={r.id}
              report={r}
              contribution={contribution}
              onPreview={onPreview}
              onDownload={onDownload}
              onVerify={onVerify}
            />
          ))}
        </div>
      )}
    </section>
  );
}

function ReportRow({
  report: r,
  contribution,
  onPreview,
  onDownload,
  onVerify,
}: {
  report: AdminReport;
  contribution: number;
  onPreview: (r: AdminReport) => void;
  onDownload: (r: AdminReport) => void;
  onVerify: (r: AdminReport, status?: string) => void;
}) {
  const createdLabel = new Intl.DateTimeFormat("es-CO", {
    timeZone: "America/Bogota",
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(r.created_at));
  const amount = (r.months || 1) * resolveReportUnitAmount(r, contribution);
  const hasFile = r.has_receipt !== false && (r.data === undefined || r.data.length > 0);

  return (
    <div className="report">
      <div>
        <div className="reportNameRow">
          <strong>{r.name}</strong>
          {(r.months || 1) > 1 && <span className="multiTag">{r.months} meses</span>}
          {!hasFile && <span className="freedTag">Imagen liberada</span>}
        </div>
        <small>
          <span className="capitalize">{rangeLabel(r.period, r.months)}</span> · {hasFile ? r.filename : "Archivo eliminado para liberar espacio"} ·{" "}
          {formatCOP(amount)} COP · {createdLabel}
        </small>
      </div>
      <span className={`badge ${r.status}`}>
        {r.status === "verified" ? "Verificado" : r.status === "rejected" ? "Rechazado" : "Por revisar"}
      </span>
      <button type="button" className="adminbtn" onClick={() => onPreview(r)} disabled={!hasFile} title={hasFile ? "Ver comprobante" : "Imagen eliminada"}>
        <Eye size={16} /> {hasFile ? "Ver comprobante" : "Sin imagen"}
      </button>
      <button
        type="button"
        className="adminbtn square"
        onClick={() => onDownload(r)}
        disabled={!hasFile}
        aria-label="Descargar comprobante"
        title={hasFile ? "Descargar" : "Imagen eliminada"}
      >
        <Download size={16} />
      </button>
      <button type="button" className="adminbtn" onClick={() => onVerify(r)}>
        <Check size={16} /> {r.status === "pending" ? "Verificar" : "Reabrir"}
      </button>
      {r.status === "pending" && (
        <button type="button" className="adminbtn" onClick={() => onVerify(r, "rejected")}>
          <X size={16} /> Rechazar
        </button>
      )}
    </div>
  );
}
