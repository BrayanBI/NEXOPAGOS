"use client";

import { useEffect } from "react";
import { CalendarDays, Check, Clock3, Sparkles, X } from "lucide-react";
import { CONTRIBUTION, formatCOP } from "@/lib/config";
import { rangeLabel } from "@/lib/period";

const CONFETTI = [
  { left: "10%", top: "24%", color: "#f6c453", delay: "0.05s", dx: "-26px", dy: "-38px", rot: "-24deg" },
  { left: "22%", top: "18%", color: "#c49bff", delay: "0.1s", dx: "-18px", dy: "-44px", rot: "35deg" },
  { left: "34%", top: "22%", color: "#6ee7b7", delay: "0.02s", dx: "-10px", dy: "-36px", rot: "-45deg" },
  { left: "66%", top: "20%", color: "#ff8fab", delay: "0.08s", dx: "16px", dy: "-42px", rot: "40deg" },
  { left: "78%", top: "24%", color: "#f6c453", delay: "0.04s", dx: "24px", dy: "-34px", rot: "-30deg" },
  { left: "88%", top: "30%", color: "#93c5fd", delay: "0.12s", dx: "28px", dy: "-28px", rot: "25deg" },
  { left: "16%", top: "54%", color: "#ff8fab", delay: "0.14s", dx: "-34px", dy: "-12px", rot: "55deg" },
  { left: "84%", top: "52%", color: "#6ee7b7", delay: "0.11s", dx: "32px", dy: "-14px", rot: "-50deg" },
  { left: "28%", top: "68%", color: "#fde68a", delay: "0.09s", dx: "-24px", dy: "14px", rot: "20deg" },
  { left: "72%", top: "66%", color: "#d8b4fe", delay: "0.13s", dx: "22px", dy: "12px", rot: "-22deg" },
];

const SNOWFLAKES = Array.from({ length: 22 }, (_, i) => ({
  left: `${(i * 37 + 5) % 98}%`,
  size: 2.5 + (i % 4),
  delay: `${-((i % 7) * 0.65)}s`,
  duration: `${3.6 + (i % 5) * 0.55}s`,
  opacity: 0.35 + (i % 4) * 0.14,
}));

export function PaymentSuccessModal({
  name,
  period,
  months,
  unitAmount = CONTRIBUTION,
  submittedAt,
  christmas,
  onClose,
}: {
  name: string;
  period: string;
  months: number;
  unitAmount?: number;
  submittedAt: Date | null;
  christmas: boolean;
  onClose: () => void;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const timestamp = submittedAt
    ? new Intl.DateTimeFormat("es-CO", {
        timeZone: "America/Bogota",
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit",
      }).format(submittedAt)
    : "";

  const total = formatCOP(months * unitAmount);
  const covered = period ? rangeLabel(period, months) : "";

  return (
    <div className="overlay paySuccessOverlay" onClick={onClose}>
      <div
        className={`paySuccessCard${christmas ? " isHoliday" : ""}`}
        role="alertdialog"
        aria-modal="true"
        aria-label="Comprobante recibido"
        onClick={(e) => e.stopPropagation()}
      >
        <button type="button" className="paySuccessClose" onClick={onClose} aria-label="Cerrar">
          <X size={17} />
        </button>

        <div className="paySuccessHero" aria-hidden="true">
          {christmas ? (
            <>
              <div className="paySnow">
                {SNOWFLAKES.map((f, i) => (
                  <i
                    key={i}
                    style={{
                      left: f.left,
                      width: f.size,
                      height: f.size,
                      opacity: f.opacity,
                      animationDelay: f.delay,
                      animationDuration: f.duration,
                    }}
                  />
                ))}
              </div>
              <div className="payHolidayGlow" />
              <svg className="payTree" viewBox="0 0 180 156" fill="none">
                <defs>
                  <linearGradient id="nexoPineTop" x1="90" y1="18" x2="90" y2="128" gradientUnits="userSpaceOnUse">
                    <stop stopColor="#93e2b2" />
                    <stop offset="0.55" stopColor="#48a376" />
                    <stop offset="1" stopColor="#26644a" />
                  </linearGradient>
                  <linearGradient id="nexoGoldStar" x1="90" y1="2" x2="90" y2="28" gradientUnits="userSpaceOnUse">
                    <stop stopColor="#fff7d1" />
                    <stop offset="1" stopColor="#eab654" />
                  </linearGradient>
                  <linearGradient id="nexoTrunk" x1="80" y1="126" x2="100" y2="146" gradientUnits="userSpaceOnUse">
                    <stop stopColor="#c99567" />
                    <stop offset="1" stopColor="#8f623d" />
                  </linearGradient>
                </defs>
                <ellipse cx="90" cy="144" rx="54" ry="7" fill="#0d261d" fillOpacity="0.42" />
                <rect x="81" y="124" width="18" height="20" rx="3" fill="url(#nexoTrunk)" />
                <path
                  d="M90 19 56 60h17L45 94h20L35 128h110l-30-34h20l-28-34h17L90 19Z"
                  fill="url(#nexoPineTop)"
                  stroke="#c2f4d5"
                  strokeOpacity="0.5"
                  strokeWidth="1.6"
                  strokeLinejoin="round"
                />
                <path
                  d="M61 73q29 14 58 0M51 106q39 15 78-1"
                  stroke="#ffe6a8"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                  strokeDasharray="1 6"
                />
                <circle cx="72" cy="59" r="3.8" fill="#ff84a0" />
                <circle cx="101" cy="63" r="3.6" fill="#fff0a8" />
                <circle cx="67" cy="95" r="4.1" fill="#fff0a8" />
                <circle cx="108" cy="94" r="4.2" fill="#ff84a0" />
                <circle cx="58" cy="117" r="3.8" fill="#b4ecff" />
                <circle cx="91" cy="116" r="4.2" fill="#ffe08a" />
                <circle cx="121" cy="118" r="3.6" fill="#ff84a0" />
                <path
                  d="m90 2 3.9 8.2 9 1.2-6.6 6.2 1.7 9-8-4.5-8 4.5 1.7-9-6.6-6.2 9-1.2L90 2Z"
                  fill="url(#nexoGoldStar)"
                  className="payTreeStar"
                />
              </svg>
              <span className="paySparkle s1">✦</span>
              <span className="paySparkle s2">✧</span>
              <div className="payCheckBadge holiday">
                <Check size={20} strokeWidth={3} />
              </div>
            </>
          ) : (
            <>
              <div className="payRegularGlow" />
              <div className="payConfetti">
                {CONFETTI.map((c, i) => (
                  <i
                    key={i}
                    style={
                      {
                        left: c.left,
                        top: c.top,
                        background: c.color,
                        animationDelay: c.delay,
                        "--dx": c.dx,
                        "--dy": c.dy,
                        "--rot": c.rot,
                      } as React.CSSProperties
                    }
                  />
                ))}
              </div>
              <div className="payRings">
                <span className="ring r1" />
                <span className="ring r2" />
                <span className="ring r3" />
              </div>
              <svg className="payCheckSvg" viewBox="0 0 88 88" fill="none">
                <circle cx="44" cy="44" r="38" className="payCheckCircle" strokeWidth="4" />
                <path
                  d="M28 45.5 39 56.5 61 33.5"
                  className="payCheckPath"
                  strokeWidth="5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </>
          )}
        </div>

        <div className="paySuccessContent">
          <span className="paySuccessPill">
            <Sparkles size={13} />
            {christmas ? "Edición navideña · Diciembre 2026" : "Comprobante recibido"}
          </span>

          <h2>{christmas ? `¡Gracias, ${name}!` : `¡Gracias por tu pago, ${name}!`}</h2>
          <p className="paySuccessLead">
            {christmas
              ? "¡Feliz Navidad y próspero Año Nuevo! Recibimos tu comprobante y administración lo revisará muy pronto."
              : "Tu comprobante quedó guardado correctamente. Administración lo verificará en breve."}
          </p>

          <div className="payReceiptTicket">
            <div className="payTicketTop">
              <div className="payTicketMember">
                <span className="payTicketAvatar">{name[0] || "N"}</span>
                <div>
                  <small>Integrante</small>
                  <strong>{name}</strong>
                </div>
              </div>
              <span className="payTicketStatus">
                <Clock3 size={12} /> Por revisar
              </span>
            </div>

            <div className="payTicketDivider" aria-hidden="true">
              <i className="notch left" />
              <span />
              <i className="notch right" />
            </div>

            <div className="payTicketGrid">
              <div>
                <small>Monto reportado</small>
                <strong className="payTicketAmount">
                  {total} <span>COP</span>
                </strong>
              </div>
              <div className="alignRight">
                <small>Duración</small>
                <strong>
                  {months} {months === 1 ? "ciclo" : "ciclos"}
                </strong>
              </div>
            </div>

            {covered && (
              <div className="payTicketMeta">
                <CalendarDays size={14} />
                <span className="capitalize">{covered}</span>
              </div>
            )}
            {timestamp && <small className="payTicketTime">Registrado el {timestamp} (hora Colombia)</small>}
          </div>

          <button type="button" className="primary paySuccessBtn" onClick={onClose}>
            {christmas ? "¡Felices fiestas!" : "Entendido"} <Check size={18} />
          </button>
        </div>
      </div>
    </div>
  );
}
