"use client";

import { CalendarDays, CalendarRange, Check } from "lucide-react";
import { CONTRIBUTION, formatCOP } from "@/lib/config";
import { coveredPeriods, labelPeriod } from "@/lib/period";

export function PaymentDuration({
  months,
  setMonths,
  start,
  contribution = CONTRIBUTION,
}: {
  months: number;
  setMonths: (n: number) => void;
  start: string;
  contribution?: number;
}) {
  return (
    <section className="durationBox">
      <div className="durationHead">
        <span className="guideSymbol violet">
          <CalendarRange size={21} />
        </span>
        <div>
          <strong>¿Quieres pagar más de un mes?</strong>
          <small>Adelanta tus aportes con un solo comprobante.</small>
        </div>
      </div>

      <div className="durationOptions">
        <button type="button" className={months === 1 ? "chosen" : ""} aria-pressed={months === 1} onClick={() => setMonths(1)}>
          1 mes
        </button>
        <button type="button" className={months > 1 ? "chosen" : ""} aria-pressed={months > 1} onClick={() => setMonths(2)}>
          Varios meses
        </button>
      </div>

      {months > 1 && (
        <>
          <label htmlFor="duration">¿Cuántos meses quieres cubrir?</label>
          <select id="duration" value={months} onChange={(e) => setMonths(Number(e.target.value))}>
            {[2, 3, 4, 5, 6].map((n) => (
              <option key={n} value={n}>
                {n} meses
              </option>
            ))}
          </select>
        </>
      )}

      {start && (
        <div className="durationSummary">
          <div>
            <small>Total a transferir</small>
            <strong>{formatCOP(months * contribution)} COP</strong>
          </div>
          <CalendarDays size={21} />
        </div>
      )}

      {months > 1 && start && (
        <div className="coveredList">
          <small>Ciclos incluidos</small>
          {coveredPeriods(start, months).map((p) => (
            <span key={p}>
              <Check size={13} /> {labelPeriod(p)}
            </span>
          ))}
        </div>
      )}
    </section>
  );
}
