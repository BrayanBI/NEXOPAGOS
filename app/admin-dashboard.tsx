"use client";

import { useMemo } from "react";
import { BarChart3, CheckCircle2, Clock3, TrendingUp, Users, Wallet } from "lucide-react";
import { CONTRIBUTION, formatCOP } from "@/lib/config";
import { members } from "@/lib/members";
import { labelPeriod } from "@/lib/period";

type Report = { name: string; period: string; status: string };

function countVerified(rows: Report[]) {
  return new Set(
    rows.filter((r) => r.status === "verified" && members.some((m) => m === r.name)).map((r) => r.name),
  ).size;
}

export function AdminDashboard({ reports, period }: { reports: Report[]; period: string }) {
  const current = reports.filter((r) => r.period === period);
  const verified = countVerified(current);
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

  const goal = members.length * CONTRIBUTION;
  const cards = [
    { label: "Recibido verificado", value: formatCOP(verified * CONTRIBUTION), note: "Aportes confirmados", icon: Wallet, color: "purple" },
    { label: "Meta del ciclo", value: formatCOP(goal), note: `${members.length} integrantes × ${formatCOP(CONTRIBUTION)}`, icon: Users, color: "blue" },
    { label: "Por revisar", value: String(pending), note: "Comprobantes pendientes", icon: Clock3, color: "amber" },
    { label: "Faltante por verificar", value: formatCOP((members.length - verified) * CONTRIBUTION), note: "Incluye pagos por revisar", icon: CheckCircle2, color: "green" },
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
            {months.map((p) => {
              const total = countVerified(reports.filter((r) => r.period === p)) * CONTRIBUTION;
              const label = new Intl.DateTimeFormat("es-CO", { month: "short", timeZone: "UTC" }).format(
                new Date(`${p}-01T12:00:00Z`),
              );
              return (
                <div className="barCol" key={p}>
                  <small>{total ? formatCOP(total) : "—"}</small>
                  <div className="barSlot">
                    <div className={p === period ? "barFill active" : "barFill"} style={{ height: `${(total / goal) * 100}%` }} />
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

      <section className="chartBox">
        <div className="chartTitle">
          <div>
            <span className="dashKicker">EQUIPO</span>
            <h3>Estado por integrante</h3>
          </div>
          <Users size={20} />
        </div>
        <div className="memberStatus">
          {members.map((m, i) => {
            const rows = current.filter((r) => r.name === m);
            const status = rows.some((r) => r.status === "verified") ? "verified" : rows.length ? "pending" : "missing";
            return (
              <div key={m}>
                <span className={`chipAvatar color${i}`}>{m[0]}</span>
                <strong>{m}</strong>
                <span className={`statePill ${status}`}>
                  {status === "verified" ? "Verificado" : status === "pending" ? "Por revisar" : "Sin registro"}
                </span>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
