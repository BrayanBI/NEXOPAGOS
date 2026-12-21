"use client";

import { useEffect, useState } from "react";
import { AlertCircle, Check, CheckCircle2, DollarSign } from "lucide-react";
import { MAX_CONTRIBUTION, MIN_CONTRIBUTION, formatCOP, parseContribution } from "@/lib/config";
import { members } from "@/lib/members";

export function AdminContributionCard({
  contribution,
  onSave,
}: {
  contribution: number;
  onSave: (amount: number) => Promise<void>;
}) {
  const [draft, setDraft] = useState(String(contribution));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setDraft(String(contribution));
  }, [contribution]);

  const parsed = parseContribution(draft);
  const unchanged = parsed === contribution;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSaved(false);

    if (parsed === null) {
      setError(`Escribe un monto entero entre ${formatCOP(MIN_CONTRIBUTION)} y ${formatCOP(MAX_CONTRIBUTION)} COP.`);
      return;
    }

    setBusy(true);
    try {
      await onSave(parsed);
      setSaved(true);
      setTimeout(() => setSaved(false), 3500);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo guardar el nuevo aporte.");
    } finally {
      setBusy(false);
    }
  }

  function nudge(delta: number) {
    const base = parsed ?? contribution;
    const next = Math.max(MIN_CONTRIBUTION, Math.min(MAX_CONTRIBUTION, base + delta));
    setDraft(String(next));
    setError("");
    setSaved(false);
  }

  const previewAmount = parsed ?? contribution;

  return (
    <section className="chartBox contributionCard">
      <div className="contributionTop">
        <div className="contributionTitle">
          <span className="contributionIcon">
            <DollarSign size={19} />
          </span>
          <div>
            <span className="dashKicker">AJUSTE DEL PLAN</span>
            <h3>Valor mensual por integrante</h3>
          </div>
        </div>
        <div className="contributionCurrent">
          <small>Valor actual</small>
          <strong>
            {formatCOP(contribution)} <span>COP</span>
          </strong>
        </div>
      </div>

      <form className="contributionForm" onSubmit={(e) => void handleSubmit(e)}>
        <div className="contributionInputRow">
          <label className="contributionField">
            <span>COP $</span>
            <input
              type="number"
              inputMode="numeric"
              min={MIN_CONTRIBUTION}
              max={MAX_CONTRIBUTION}
              step={100}
              value={draft}
              onChange={(e) => {
                setDraft(e.target.value);
                setError("");
                setSaved(false);
              }}
              aria-label="Nuevo valor mensual por integrante"
              placeholder="Ej: 9100"
              required
            />
          </label>

          <div className="contributionNudges" role="group" aria-label="Ajustes rápidos">
            <button type="button" onClick={() => nudge(-500)}>
              −500
            </button>
            <button type="button" onClick={() => nudge(500)}>
              +500
            </button>
            <button type="button" onClick={() => nudge(1000)}>
              +1.000
            </button>
          </div>

          <button type="submit" className="primary contributionSaveBtn" disabled={busy || parsed === null || unchanged}>
            {busy ? "Guardando…" : saved ? "Guardado" : "Guardar valor"} <Check size={16} />
          </button>
        </div>

        <div className="contributionPreview">
          <span>
            Meta familiar con este valor: <b>{members.length} × {formatCOP(previewAmount)} = {formatCOP(members.length * previewAmount)} COP</b>
          </span>
          <small className="muted">
            Se actualiza al instante en todo el portal. Los comprobantes anteriores conservan su valor original.
          </small>
        </div>

        {error && (
          <p className="contributionFeedback error" role="alert">
            <AlertCircle size={15} /> {error}
          </p>
        )}
        {saved && !error && (
          <p className="contributionFeedback ok" role="status">
            <CheckCircle2 size={15} /> Aporte actualizado a {formatCOP(contribution)} COP en todo el sistema.
          </p>
        )}
      </form>
    </section>
  );
}
