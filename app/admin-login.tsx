"use client";

import { useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  LockKeyhole,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

type AdminLoginProps = {
  code: string;
  setCode: (s: string) => void;
  onEnter: () => void;
  onResetPassword: (pin: string, newPassword: string) => Promise<void>;
  busy: boolean;
  error: string;
  clearError: () => void;
};

export function AdminLogin({
  code,
  setCode,
  onEnter,
  onResetPassword,
  busy,
  error,
  clearError,
}: AdminLoginProps) {
  const [visible, setVisible] = useState(false);
  const [mode, setMode] = useState<"login" | "reset">("login");
  const [pin, setPin] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPin, setShowPin] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [resetBusy, setResetBusy] = useState(false);
  const [resetError, setResetError] = useState("");
  const [resetDone, setResetDone] = useState(false);

  function openReset() {
    clearError();
    setResetError("");
    setResetDone(false);
    setPin("");
    setNewPassword("");
    setConfirmPassword("");
    setMode("reset");
  }

  function backToLogin() {
    setResetError("");
    setMode("login");
  }

  async function handleReset(e: React.FormEvent) {
    e.preventDefault();
    setResetError("");

    if (!pin.trim()) {
      setResetError("Ingresa el PIN de recuperación.");
      return;
    }
    if (newPassword.length < 6 || newPassword.length > 128) {
      setResetError("La nueva contraseña debe tener entre 6 y 128 caracteres.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setResetError("Las contraseñas no coinciden.");
      return;
    }

    setResetBusy(true);
    try {
      await onResetPassword(pin.trim(), newPassword);
      setCode("");
      setPin("");
      setNewPassword("");
      setConfirmPassword("");
      setResetDone(true);
      setMode("login");
    } catch (err) {
      setResetError(err instanceof Error ? err.message : "No se pudo cambiar la contraseña.");
    } finally {
      setResetBusy(false);
    }
  }

  return (
    <div className="gateLayout">
      <section className="gateForm">
        {mode === "login" ? (
          <>
            <span className="gateEyebrow">
              <ShieldCheck size={16} /> ACCESO ADMIN
            </span>
            <h1>
              La caja de Nexo<span>.</span>
            </h1>
            <p className="gateLead">
              Bienvenido a la zona de administración. Aquí viven los aportes y sus comprobantes.
            </p>
            {resetDone && (
              <div className="loginSuccess" role="status">
                <span>
                  <CheckCircle2 size={18} />
                </span>
                <div>
                  <strong>Contraseña actualizada</strong>
                  <p>Ya puedes entrar con tu nueva contraseña.</p>
                </div>
              </div>
            )}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setResetDone(false);
                onEnter();
              }}
            >
              <label htmlFor="admin-password">Contraseña de administración</label>
              <div className={`passwordField${error ? " invalid" : ""}`}>
                <LockKeyhole size={18} />
                <input
                  id="admin-password"
                  type={visible ? "text" : "password"}
                  value={code}
                  onChange={(e) => {
                    setCode(e.target.value);
                    if (error) clearError();
                    if (resetDone) setResetDone(false);
                  }}
                  aria-invalid={!!error}
                  aria-describedby={error ? "admin-login-error" : undefined}
                  autoComplete="current-password"
                  placeholder="Escribe tu contraseña"
                  required
                />
                <button
                  type="button"
                  onClick={() => setVisible(!visible)}
                  aria-label={visible ? "Ocultar contraseña" : "Mostrar contraseña"}
                >
                  {visible ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              {error && (
                <div className="loginError" id="admin-login-error" role="alert">
                  <span>
                    <AlertCircle size={18} />
                  </span>
                  <div>
                    <strong>No pudimos entrar</strong>
                    <p>{error}</p>
                  </div>
                </div>
              )}
              <button className="primary gateSubmit" disabled={busy}>
                {busy ? "Entrando…" : "Entrar al panel"} <ArrowRight size={18} />
              </button>
              <button type="button" className="forgotLink" onClick={openReset}>
                ¿Olvidaste tu contraseña?
              </button>
            </form>
          </>
        ) : (
          <>
            <span className="gateEyebrow">
              <KeyRound size={16} /> RECUPERACIÓN
            </span>
            <h1>
              Cambiar clave<span>.</span>
            </h1>
            <p className="gateLead">Ingresa tu PIN de seguridad para definir una nueva contraseña de administración.</p>
            <form onSubmit={handleReset}>
              <label htmlFor="admin-reset-pin">PIN de recuperación</label>
              <div className={`passwordField${resetError ? " invalid" : ""}`}>
                <KeyRound size={18} />
                <input
                  id="admin-reset-pin"
                  type={showPin ? "text" : "password"}
                  inputMode="numeric"
                  value={pin}
                  onChange={(e) => {
                    setPin(e.target.value);
                    if (resetError) setResetError("");
                  }}
                  autoComplete="one-time-code"
                  placeholder="Escribe tu PIN"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPin(!showPin)}
                  aria-label={showPin ? "Ocultar PIN" : "Mostrar PIN"}
                >
                  {showPin ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>

              <label htmlFor="admin-new-password" className="resetLabel">
                Nueva contraseña
              </label>
              <div className="passwordField">
                <LockKeyhole size={18} />
                <input
                  id="admin-new-password"
                  type={showNew ? "text" : "password"}
                  value={newPassword}
                  onChange={(e) => {
                    setNewPassword(e.target.value);
                    if (resetError) setResetError("");
                  }}
                  minLength={6}
                  maxLength={128}
                  autoComplete="new-password"
                  placeholder="Mínimo 6 caracteres"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowNew(!showNew)}
                  aria-label={showNew ? "Ocultar contraseña" : "Mostrar contraseña"}
                >
                  {showNew ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>

              <label htmlFor="admin-confirm-password" className="resetLabel">
                Confirmar nueva contraseña
              </label>
              <div className="passwordField">
                <LockKeyhole size={18} />
                <input
                  id="admin-confirm-password"
                  type={showNew ? "text" : "password"}
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    if (resetError) setResetError("");
                  }}
                  minLength={6}
                  maxLength={128}
                  autoComplete="new-password"
                  placeholder="Repite la nueva contraseña"
                  required
                />
              </div>

              {resetError && (
                <div className="loginError" role="alert">
                  <span>
                    <AlertCircle size={18} />
                  </span>
                  <div>
                    <strong>No se pudo actualizar</strong>
                    <p>{resetError}</p>
                  </div>
                </div>
              )}

              <button className="primary gateSubmit" disabled={resetBusy}>
                {resetBusy ? "Guardando…" : "Cambiar contraseña"} <ArrowRight size={18} />
              </button>
              <button type="button" className="forgotLink backLink" onClick={backToLogin}>
                <ArrowLeft size={15} /> Volver al inicio de sesión
              </button>
            </form>
          </>
        )}
      </section>

      <aside className="gateArt">
        <div className="gateIllustration" aria-hidden="true">
          <div className="gateHalo h1" />
          <div className="gateHalo h2" />
          <div className="gateHalo h3" />
          <div className="gateLock">
            {mode === "reset" ? <KeyRound size={55} strokeWidth={1.6} /> : <LockKeyhole size={55} strokeWidth={1.6} />}
          </div>
          <span className="gateSpark a">✦</span>
          <span className="gateSpark b">✧</span>
          <span className="gateChip">
            <ShieldCheck size={16} /> Área privada
          </span>
        </div>
        <div className="gateJoke">
          <Sparkles size={18} />
          <div>
            <strong>{mode === "reset" ? "PIN correcto, acceso recuperado." : "Sin código, no hay entrada."}</strong>
            <p>
              {mode === "reset"
                ? "Después de 5 intentos fallidos, el sistema se bloquea 15 min."
                : "Ni con cara de «soy de la familia» 😄"}
            </p>
          </div>
        </div>
      </aside>
    </div>
  );
}
