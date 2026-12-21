"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { CONTRIBUTION, NU_KEY } from "@/lib/config";
import { NuMark } from "./brand-icons";

export { CONTRIBUTION, NU_KEY };

const formattedAmount = new Intl.NumberFormat("es-CO", { maximumFractionDigits: 0 }).format(CONTRIBUTION);

export function PaymentCard() {
  const [copied, setCopied] = useState(false);
  const [fallback, setFallback] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(NU_KEY);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setFallback(true);
    }
  }

  return (
    <section className="paymentCard" id="payment-key">
      <div className="paymentHeading">
        <span className="paymentIcon">
          <NuMark size={44} />
        </span>
        <div>
          <span className="step">APORTE MENSUAL</span>
          <strong>
            ${formattedAmount} <small>COP</small>
          </strong>
        </div>
      </div>
      <div className="nuKey">
        <div>
          <span>Llave Nu para pagar</span>
          <b>{NU_KEY}</b>
        </div>
        <button type="button" onClick={copy}>
          {copied ? <Check size={17} /> : <Copy size={17} />} {copied ? "Copiada" : "Copiar"}
        </button>
      </div>
      {fallback && <p className="copyHint">Selecciona la llave para copiarla manualmente.</p>}
    </section>
  );
}
