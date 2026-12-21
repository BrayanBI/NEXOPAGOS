"use client";

import { useEffect, useState } from "react";
import { Check, Copy, KeyRound } from "lucide-react";
import { NU_KEY } from "@/lib/config";

export function QuickPaymentKey() {
  const [show, setShow] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    const el = document.getElementById("payment-key");
    if (!el) return;
    const observer = new IntersectionObserver(([entry]) =>
      setShow(!entry.isIntersecting && entry.boundingClientRect.top < 0),
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  async function copy() {
    try {
      await navigator.clipboard.writeText(NU_KEY);
      setMessage("Llave copiada");
    } catch {
      setMessage(`Llave Nu · ${NU_KEY}`);
    }
    setTimeout(() => setMessage(""), 3000);
  }

  if (!show) return null;

  return (
    <div className="quickKey">
      {message && <span role="status">{message}</span>}
      <button type="button" onClick={copy}>
        {message === "Llave copiada" ? <Check size={17} /> : <KeyRound size={17} />} Copiar llave <Copy size={14} />
      </button>
    </div>
  );
}
