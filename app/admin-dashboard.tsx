"use client";

import { useMemo, useState } from "react";
import {
  BarChart3,
  Check,
  CheckCircle2,
  Clock3,
  Copy,
  Eye,
  Minus,
  TrendingUp,
  Users,
  Wallet,
} from "lucide-react";
import { CONTRIBUTION, NU_KEY, formatCOP, resolveReportUnitAmount } from "@/lib/config";
import { members } from "@/lib/members";
import { labelPeriod } from "@/lib/period";

export type DashboardReport = {
  id?: string;
  name: string;
  period: string;
  status: string;
  months?: number;
  unit_amount?: number | null;
  has_receipt?: boolean;
  created_at?: string;
  filename?: string;
  data?: string;
};

function sumVerified(rows: DashboardReport[], fallbackAmount: number) {
  const byMember = new Map<string, number>();
  for (const r of rows) {
    if (r.status === "verified" && members.some((m) => m === r.name) && !byMember.has(r.name)) {
      byMember.set(r.name, resolveReportUnitAmount(r, fallbackAmount));
    }
  }
  let total = 0;
  for (const v of byMember.values()) total += v;
  return { count: byMember.size, total };
}

function formatShortDate(iso?: string) {
  if (!iso) return "";
  try {
    return new Intl.DateTimeFormat("es-CO", {
      timeZone: "America/Bogota",
      day: "numeric",
      month: "short",
    }).format(new Date(iso));
  } catch {
    return "";
  }
}

export function AdminDashboard({
  reports,
  period,
  contribution = CONTRIBUTION,
  onPreviewReport,
}: {
  reports: DashboardReport[];
  period: string;
  contribution?: number;
  onPreviewReport?: (reportId: string) => void;
}) {
  const [copiedReminder, setCopiedReminder] = useState(false);

  const current = reports.filter((r) => r.period === period);
  const { count: verified, total: verifiedTotal } = sumVerified(current, contribution);
  const pending = new Set(
    current
      .filter(
        (r) =>
          members.some((m) => m === r.name) &&
          r.status === "pending" &&
          !current.some((v) => v.name === r.name && v.status === "verified"),
      )
      .map((r) => r.name),
  ).size;
  const missing = members.length - verified - pending;
  const percent = Math.round((verified / members.length) * 100);

  const months = useMemo(() => {
    const [y, m] = period.split("-").map(Number);
    return Array.from({ length: 6 }, (_, i) => {
      const d = new Date(Date.UTC(y, m - 1 - 5 + i, 1));
      return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
    });
  }, [period]);

  const monthTotals = months.map((p) => ({
    period: p,
    total: sumVerified(reports.filter((r) => r.period === p), contribution).total,
  }));

  const goal = members.length * contribution;
  const chartMax = Math.max(goal, ...monthTotals.map((m) => m.total), 1);
  const missingAmount = Math.max(0, goal - verifiedTotal);

  const memberEntries = members.map((m, i) => {
    const rows = current.filter((r) => r.name === m);
    const verifiedRow = rows.find((r) => r.status === "verified");
    const pendingRow = rows.find((r) => r.status === "pending");
    const mainRow = verifiedRow || pendingRow || null;
    const status: "verified" | "pending" | "missing" = verifiedRow
      ? "verified"
      : pendingRow
        ? "pending"
        : "missing";
    const unitAmount = mainRow ? resolveReportUnitAmount(mainRow, contribution) : contribution;
    const hasFile = mainRow ? mainRow.has_receipt !== false && (mainRow.data === undefined || mainRow.data.length > 0) : false;
    return {
      name: m,
      index: i,
      status,
      report: mainRow,
      unitAmount,
      hasFile,
      dateLabel: formatShortDate(mainRow?.created_at),
    };
  });

  const missingNames = memberEntries.filter((e) => e.status === "missing").map((e) => e.name);

  async function copyReminder() {
    if (!missingNames.length) return;
    const listText =
      missingNames.length === 1
        ? missingNames[0]
        : `${missingNames.slice(0, -1).join(", ")} y ${missingNames[missingNames.length - 1]}`;
    const msg = `Hola familia! Recordatorio del plan YouTube Premium (${labelPeriod(period)} · ${formatCOP(contribution)} COP). Aún falta el registro de: ${listText}. Llave Nu: ${NU_KEY}`;
    try {
      await navigator.clipboard.writeText(msg);
      setCopiedReminder(true);
      setTimeout(() => setCopiedReminder(false), 2600);
    } catch {
      setCopiedReminder(false);
    }
  }

  const cards = [
    { label: "Recibido verificado", value: formatCOP(verifiedTotal), note: "Aportes confirmados", icon: Wallet, color: "purple" },
    { label: "Meta del ciclo", value: formatCOP(goal), note: `${members.length} integrantes × ${formatCOP(contribution)}`, icon: Users, color: "blue" },
    { label: "Por revisar", value: String(pending), note: "Comprobantes pendientes", icon: Clock3, color: "amber" },
    { label: "Faltante por verificar", value: formatCOP(missingAmount), note: "Incluye pagos por revisar", icon: CheckCircle2, color: "green" },
  ];

  return (
    <div className="dash">
      <div className="dashIntro">
        <div>
          <span className="dashKicker">VISTA GENERAL</span>
          <h3 className="capitalize">{labelPeriod(period)}</h3>
        </div>
        <span className="cyclePill">
          <i /> Ciclo seleccionado
        </span>
      </div>

      <div className="dashCards">
        {cards.map((c) => (
          <div className={`metric ${c.color}`} key={c.label}>
            <span className="metricIcon">
              <c.icon size={20} />
            </span>
            <span className="metricLabel">{c.label}</span>
            <strong>{c.value}</strong>
            <small>{c.note}</small>
          </div>
        ))}
      </div>

      <div className="dashCharts">
        <section className="chartBox">
          <div className="chartTitle">
            <div>
              <span className="dashKicker">EVOLUCIÓN</span>
              <h3>Ingresos mensuales</h3>
            </div>
            <TrendingUp size={21} />
          </div>
          <p className="muted">Aportes verificados durante seis ciclos.</p>
          <div className="bars">
            {monthTotals.map(({ period: p, total }) => {
              const label = new Intl.DateTimeFormat("es-CO", { month: "short", timeZone: "UTC" }).format(
                new Date(`${p}-01T12:00:00Z`),
              );
              return (
                <div className="barCol" key={p}>
                  <small>{total ? formatCOP(total) : "—"}</small>
                  <div className="barSlot">
                    <div
                      className={p === period ? "barFill active" : "barFill"}
                      style={{ height: `${Math.min(100, (total / chartMax) * 100)}%` }}
                    />
                  </div>
                  <span>{label.replace(".", "")}</span>
                </div>
              );
            })}
          </div>
        </section>

        <section className="chartBox">
          <div className="chartTitle">
            <div>
              <span className="dashKicker">ESTADO</span>
              <h3>Progreso del ciclo</h3>
            </div>
            <BarChart3 size={20} />
          </div>
          <div
            className="donut"
            style={{
              background: `conic-gradient(#8050d0 0% ${percent}%, #efb54e ${percent}% ${((verified + pending) / members.length) * 100}%, #e6e0ed ${((verified + pending) / members.length) * 100}% 100%)`,
            }}
          >
            <div>
              <strong>{percent}%</strong>
              <small>verificado</small>
            </div>
          </div>
          <div className="legend">
            <span>
              <i className="lPurple" /> Verificados <b>{verified}</b>
            </span>
            <span>
              <i className="lAmber" /> Por revisar <b>{pending}</b>
            </span>
            <span>
              <i className="lGray" /> Sin registro <b>{missing}</b>
            </span>
          </div>
        </section>
      </div>

      <section className="chartBox teamSection">
        <div className="teamHeader">
          <div>
            <span className="dashKicker">EQUIPO</span>
            <h3>Estado por integrante</h3>
          </div>

          <div className="teamHeaderRight">
            <div className="teamSummaryPills" aria-label="Resumen del equipo">
              <span className="sumPill v">
                <i /> {verified} ok
              </span>
              {pending > 0 && (
                <span className="sumPill p">
                  <i /> {pending} por revisar
                </span>
              )}
              <span className="sumPill m">
                <i /> {missing} faltan
              </span>
            </div>

            {missingNames.length > 0 && (
              <button type="button" className="adminbtn teamReminderBtn" onClick={() => void copyReminder()}>
                {copiedReminder ? <Check size={14} /> : <Copy size={14} />}
                {copiedReminder ? "Recordatorio copiado" : "Copiar recordatorio"}
              </button>
            )}
          </div>
        </div>

        <div className="teamGrid">
          {memberEntries.map((entry) => {
            const canPreview = Boolean(entry.report?.id && entry.hasFile && onPreviewReport);
            const StatusIcon =
              entry.status === "verified" ? Check : entry.status === "pending" ? Clock3 : Minus;
            const statusText =
              entry.status === "verified"
                ? "Verificado"
                : entry.status === "pending"
                  ? "Por revisar"
                  : "Sin registro";

            return (
              <article className={`memberCard ${entry.status}`} key={entry.name}>
                <span className="memberCardAccent" aria-hidden="true" />

                <div className="memberCardTop">
                  <div className="memberAvatarWrap">
                    <span className={`memberAvatar color${entry.index}`}>{entry.name[0]}</span>
                    <span className={`memberStatusDot ${entry.status}`} aria-hidden="true">
                      <StatusIcon size={10} strokeWidth={3} />
                    </span>
                  </div>
                  <span className={`memberBadge ${entry.status}`}>{statusText}</span>
                </div>

                <div className="memberCardBody">
                  <strong>{entry.name}</strong>
                  <div className="memberAmountLine">
                    <span className="memberAmount">{formatCOP(entry.unitAmount)}</span>
                    {(entry.report?.months || 1) > 1 && (
                      <span className="memberMultiTag">{entry.report?.months}m</span>
                    )}
                  </div>
                  <small className="memberMeta">
                    {entry.status === "missing"
                      ? "Aporte pendiente"
                      : entry.dateLabel
                        ? `Registrado ${entry.dateLabel}`
                        : "Pago registrado"}
                  </small>
                </div>

                {entry.report && (
                  <div className="memberCardFoot">
                    {canPreview ? (
                      <button
                        type="button"
                        className="memberActionBtn"
                        onClick={() => onPreviewReport?.(entry.report!.id!)}
                      >
                        <Eye size={13} /> Ver comprobante
                      </button>
                    ) : (
                      <span className="memberNoFile">Imagen liberada</span>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
