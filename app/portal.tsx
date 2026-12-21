"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  CalendarDays,
  Check,
  CloudUpload,
  FileText,
  LayoutDashboard,
  LockKeyhole,
  Orbit,
  UserRound,
} from "lucide-react";
import { DEFAULT_CONTRIBUTION, parseContribution } from "@/lib/config";
import { members } from "@/lib/members";
import {
  coveredPeriods,
  isChristmasPayment,
  isHolidaySeason,
  labelPeriod,
  nextRenewal,
  overlaps,
  periodNow,
} from "@/lib/period";
import { formatSize, prepareReceipt } from "@/lib/prepare-receipt";
import { AdminArchive } from "./admin-archive";
import { AdminContributionCard } from "./admin-contribution-card";
import { AdminDashboard } from "./admin-dashboard";
import { AdminLogin } from "./admin-login";
import { AdminReceiptModal, type AdminReport } from "./admin-receipt-modal";
import { AdminStorageCard } from "./admin-storage-card";
import { AdminWelcome } from "./admin-welcome";
import { YouTubeMark } from "./brand-icons";
import { FestiveAtmosphere } from "./festive-atmosphere";
import { HolidayGreeting } from "./holiday-greeting";
import {
  FamilyProgress,
  MemberPicker,
  MonthlyCalendar,
  PersonalHistory,
  Reminder,
  ThemeShare,
  type HistoryItem,
} from "./home-extras";
import { MultiPayment } from "./multi-payment";
import { PaymentAvailability } from "./payment-availability";
import { PaymentCard } from "./payment-card";
import { PaymentCountdown } from "./payment-countdown";
import { PaymentSuccessModal } from "./payment-success-modal";
import { ProfileStatus } from "./profile-status";
import { QuickGuide } from "./quick-guide";
import { QuickPaymentKey } from "./quick-payment-key";
import { ReceiptPreview } from "./receipt-preview";
import { usePaymentAvailability } from "./use-payment-availability";
import { WinterOrnaments } from "./winter-ornaments";

type Report = AdminReport;

const DEMO_STORAGE_KEY = "circulo-reports";
const DEMO_ADMIN_KEY = "nexo-demo-admin-code";
const DEMO_CONTRIBUTION_KEY = "nexo-demo-contribution";

function readDemoReports(): Report[] {
  try {
    const raw = localStorage.getItem(DEMO_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeDemoReports(list: Report[]) {
  try {
    localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(list));
  } catch {}
}

function safeGetStorage(key: string) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeSetStorage(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {}
}

export default function Portal({
  demo,
  storagePending = false,
  initialContribution = DEFAULT_CONTRIBUTION,
}: {
  demo: boolean;
  storagePending?: boolean;
  initialContribution?: number;
}) {
  const [view, setView] = useState<"pay" | "admin">("pay");
  const [name, setName] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const [period, setPeriod] = useState("");
  const [code, setCode] = useState("");
  const [activeCode, setActiveCode] = useState("");
  const [reports, setReports] = useState<Report[]>([]);
  const [drag, setDrag] = useState(false);
  const [filter, setFilter] = useState("");
  const [welcome, setWelcome] = useState(false);
  const finishWelcome = useCallback(() => setWelcome(false), []);
  const [holiday, setHoliday] = useState(false);
  const [renewal, setRenewal] = useState<ReturnType<typeof nextRenewal> | null>(null);
  const [months, setMonths] = useState(1);
  const [thanksMonths, setThanksMonths] = useState(1);
  const [thanksUnitAmount, setThanksUnitAmount] = useState(initialContribution);
  const [thanksPeriod, setThanksPeriod] = useState("");
  const [thanksAt, setThanksAt] = useState<Date | null>(null);
  const [chosenPeriod, setChosenPeriod] = useState("");
  const [thanksName, setThanksName] = useState("");
  const [christmas, setChristmas] = useState(false);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [progress, setProgress] = useState({ verified: 0, reported: 0 });
  const [contribution, setContribution] = useState(initialContribution);
  const [storageFull, setStorageFull] = useState(false);
  const [preparing, setPreparing] = useState(false);
  const [fileNote, setFileNote] = useState("");
  const [previewReport, setPreviewReport] = useState<Report | null>(null);
  const [storageRefreshKey, setStorageRefreshKey] = useState(0);

  const device = useRef("");
  const selection = useRef(0);
  const input = useRef<HTMLInputElement>(null);

  const refreshHome = useCallback(async () => {
    if (demo) {
      const savedAmount = parseContribution(safeGetStorage(DEMO_CONTRIBUTION_KEY));
      if (savedAmount !== null) setContribution(savedAmount);
      const list = readDemoReports();
      let changed = false;
      for (const r of list) {
        if (r.name === "Laura") {
          r.name = "Lala";
          changed = true;
        }
        if (r.name === "Francy") {
          r.name = "Franchesco";
          changed = true;
        }
      }
      if (changed) writeDemoReports(list);
      setHistory(list);
      const current = list.filter(
        (r) => r.status !== "rejected" && coveredPeriods(r.period, r.months).includes(periodNow()),
      );
      setProgress({
        verified: new Set(current.filter((r) => r.status === "verified").map((r) => r.name)).size,
        reported: new Set(current.map((r) => r.name)).size,
      });
      return;
    }
    try {
      const [a, b, c] = await Promise.all([
        fetch("/api/summary", { cache: "no-store" }),
        fetch("/api/history", { headers: { "x-device-key": device.current }, cache: "no-store" }),
        fetch("/api/settings", { cache: "no-store" }),
      ]);
      if (a.ok) setProgress(await a.json());
      if (b.ok) setHistory(await b.json());
      if (c.ok) {
        const s = await c.json();
        const nextAmount = parseContribution(s?.contribution);
        if (nextAmount !== null) setContribution(nextAmount);
        setStorageFull(Boolean(s?.storageFull));
      }
    } catch {}
  }, [demo]);

  useEffect(() => {
    const last = safeGetStorage("nexo-last-profile");
    if (last && members.some((m) => m === last)) setName(last);
    let key = safeGetStorage("circulo-device");
    if (!key) {
      key = crypto.randomUUID();
      safeSetStorage("circulo-device", key);
    }
    device.current = key;
    void refreshHome();
    const timer = setInterval(() => void refreshHome(), 60000);
    return () => clearInterval(timer);
  }, [refreshHome]);

  useEffect(() => {
    const refresh = () => {
      setPeriod(periodNow());
      setRenewal(nextRenewal());
      setHoliday(isHolidaySeason());
    };
    refresh();
    const timer = setInterval(refresh, 60000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (holiday) document.documentElement.dataset.season = "christmas";
    else delete document.documentElement.dataset.season;
    return () => {
      delete document.documentElement.dataset.season;
    };
  }, [holiday]);

  function switchView(v: "pay" | "admin") {
    setView(v);
    setError("");
    setDone(false);
  }

  async function choose(f: File | undefined) {
    if (!f) return;
    const id = ++selection.current;
    setPreparing(true);
    setFile(null);
    setFileNote("");
    setError("");
    try {
      const result = await prepareReceipt(f);
      if (id !== selection.current) return;
      setFile(result.file);
      setFileNote(
        result.method === "original"
          ? formatSize(result.file.size)
          : `Archivo reducido: ${formatSize(result.originalSize)} → ${formatSize(result.file.size)}`,
      );
    } catch (e) {
      if (id === selection.current) {
        setError(e instanceof Error ? e.message : "No se pudo preparar el archivo.");
      }
    } finally {
      if (id === selection.current) setPreparing(false);
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (storagePending) {
      setError("La conexión de datos está pendiente.");
      return;
    }
    if (storageFull) {
      setError("La memoria de la base de datos está llena. Pide a administración que libere comprobantes antiguos.");
      return;
    }
    if (name && (availability.state !== "ready" || availability.conflicts.length)) {
      setError("Revisa el estado del ciclo antes de enviar.");
      return;
    }
    if (!file || name.trim().length < 2) {
      setError("Completa tu nombre y adjunta el comprobante.");
      return;
    }

    setBusy(true);
    setError("");
    try {
      const targetPeriod = chosenPeriod || periodNow();
      let submittedUnitAmount = contribution;
      if (demo) {
        const data = await new Promise<string>((resolve, reject) => {
          const r = new FileReader();
          r.onload = () => resolve(String(r.result));
          r.onerror = reject;
          r.readAsDataURL(file);
        });
        const list = readDemoReports();
        if (
          list.some(
            (r) =>
              r.status !== "rejected" &&
              r.name === name &&
              overlaps(coveredPeriods(r.period, r.months), coveredPeriods(targetPeriod, months)),
          )
        ) {
          throw Error("Ya existe un registro para uno de estos ciclos.");
        }
        list.unshift({
          id: crypto.randomUUID(),
          name: name.trim(),
          period: targetPeriod,
          months,
          unit_amount: contribution,
          filename: file.name,
          status: "pending",
          created_at: new Date().toISOString(),
          data,
        });
        writeDemoReports(list);
      } else {
        const fd = new FormData();
        fd.set("name", name);
        fd.set("device", device.current);
        fd.set("period", targetPeriod);
        fd.set("months", String(months));
        fd.set("receipt", file);
        const res = await fetch("/api/reports", { method: "POST", body: fd });
        const j = await res.json();
        if (!res.ok) throw Error(j.error);
        const returnedAmount = parseContribution(j?.unitAmount);
        if (returnedAmount !== null) {
          submittedUnitAmount = returnedAmount;
          setContribution(returnedAmount);
        }
      }

      setChristmas(isChristmasPayment(targetPeriod));
      safeSetStorage("nexo-last-profile", name);
      setThanksName(name);
      setThanksMonths(months);
      setThanksUnitAmount(submittedUnitAmount);
      setThanksPeriod(targetPeriod);
      setThanksAt(new Date());
      setMonths(1);
      setChosenPeriod("");
      setDone(true);
      setName("");
      setFile(null);
      setFileNote("");
      await refreshHome();
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo guardar.");
    } finally {
      setBusy(false);
    }
  }

  async function load(c: string) {
    setError("");
    setBusy(true);
    try {
      if (demo) {
        const expected = safeGetStorage(DEMO_ADMIN_KEY) || "1234";
        if (c !== expected) {
          throw Error("Contraseña incorrecta. Revisa tu contraseña e inténtalo de nuevo.");
        }
        setReports(readDemoReports());
      } else {
        const r = await fetch("/api/reports", { headers: { "x-admin-code": c }, cache: "no-store" });
        const j = await r.json();
        if (!r.ok) throw Error(j.error);
        setReports(j);
      }
      setActiveCode(c);
      setStorageRefreshKey((k) => k + 1);
      if (!activeCode) setWelcome(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error al consultar.");
    } finally {
      setBusy(false);
    }
  }

  async function saveContribution(amount: number) {
    if (demo) {
      safeSetStorage(DEMO_CONTRIBUTION_KEY, String(amount));
      setContribution(amount);
      return;
    }
    const res = await fetch("/api/admin/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json", "x-admin-code": activeCode },
      body: JSON.stringify({ contribution: amount }),
    });
    const j = await res.json().catch(() => null);
    if (!res.ok) {
      throw Error(j?.error || "No se pudo guardar el nuevo aporte.");
    }
    setContribution(j.contribution);
    setStorageRefreshKey((k) => k + 1);
  }

  async function resetPassword(pin: string, newPassword: string) {
    const res = await fetch("/api/admin/reset-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pin, newPassword }),
    });
    const j = await res.json().catch(() => null);
    if (!res.ok) {
      throw Error(j?.error || "No se pudo cambiar la contraseña.");
    }
    if (demo) {
      safeSetStorage(DEMO_ADMIN_KEY, newPassword);
    }
  }

  async function verify(r: Report, status: string = r.status === "pending" ? "verified" : "pending") {
    setError("");
    try {
      if (demo) {
        const list = readDemoReports();
        if (r.status === "rejected" && status === "pending") {
          const target = coveredPeriods(r.period, r.months);
          const hasOverlap = list.some(
            (x) => x.id !== r.id && x.name === r.name && x.status !== "rejected" && overlaps(target, coveredPeriods(x.period, x.months)),
          );
          if (hasOverlap) {
            throw Error("No se puede reabrir: ya existe otro registro activo para uno de estos ciclos.");
          }
        }
        for (const x of list) {
          if (x.id === r.id) x.status = status;
        }
        writeDemoReports(list);
        setReports(list);
        setStorageRefreshKey((k) => k + 1);
        await refreshHome();
      } else {
        const res = await fetch("/api/reports", {
          method: "PATCH",
          headers: { "Content-Type": "application/json", "x-admin-code": activeCode },
          body: JSON.stringify({ id: r.id, status }),
        });
        if (!res.ok) {
          const j = await res.json().catch(() => null);
          throw Error(j?.error || "No se pudo actualizar.");
        }
        await load(activeCode);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error al actualizar.");
    }
  }

  async function download(r: Report) {
    try {
      let url = r.data;
      if (!demo) {
        const res = await fetch(`/api/receipt/${r.id}`, { headers: { "x-admin-code": activeCode } });
        if (!res.ok) throw Error();
        url = URL.createObjectURL(await res.blob());
      }
      const a = document.createElement("a");
      a.href = url!;
      a.download = r.filename;
      a.click();
      if (!demo) URL.revokeObjectURL(url!);
    } catch {
      setError("No se pudo abrir el comprobante.");
    }
  }

  const { availability, retry } = usePaymentAvailability(name, chosenPeriod || period, months, demo, history);
  const duplicate = availability.conflicts.length > 0;
  const activePeriod = period || periodNow();

  return (
    <>
      <header>
        <div className="nav wrap">
          <a className="brand" href="#" onClick={() => switchView("pay")}>
            <span className="brandmark">
              <Orbit size={27} />
            </span>
            <span>
              Nexo<span className="dot">.</span>
            </span>
          </a>
          <div className="navright">
            <ThemeShare />
            <button className={view === "pay" ? "navactive" : "navlink"} onClick={() => switchView("pay")}>
              Registro de pago
            </button>
            <button className="adminbtn" onClick={() => switchView("admin")}>
              <LayoutDashboard size={17} /> <span>Administración</span>
            </button>
          </div>
        </div>
        {holiday && <FestiveAtmosphere />}
      </header>

      <main className="wrap">
        {view === "pay" ? (
          <>
            <section className="hero">
              <div className="heroText">
                <div className="eyebrow">
                  <YouTubeMark size={23} /> PLAN FAMILIAR
                </div>
                <h1>
                  YouTube Premium<span>.</span>
                </h1>
                <p>Un espacio sencillo para registrar tu aporte mensual de YouTube Premium.</p>
                <div className="heroTag">
                  <CalendarDays size={17} />{" "}
                  {renewal
                    ? renewal.days === 0
                      ? "Renovación hoy"
                      : renewal.days === 1
                        ? "Renovación mañana"
                        : `Renovación en ${renewal.days} días`
                    : "Renovación cada 21"}
                </div>
              </div>
              <div className="art cinema" aria-hidden="true">
                {holiday && <WinterOrnaments />}
                <div className="orbitLine orbitA" />
                <div className="orbitLine orbitB" />
                <div className="videoTile">
                  <div className="videoLogo">
                    <YouTubeMark size={75} />
                  </div>
                  <div className="videoControls">
                    <i />
                    <b />
                  </div>
                </div>
                <div className="floatingBadge">
                  <Check size={16} /> Familiar
                </div>
              </div>
            </section>

            {holiday && <HolidayGreeting />}
            {storagePending ? (
              <div className="reminder" role="status">
                El registro de pagos estará disponible cuando termine la conexión de datos. No transfieras todavía.
              </div>
            ) : (
              <PaymentCard contribution={contribution} />
            )}
            <Reminder days={renewal?.days ?? null} />
            {storageFull && (
              <div className="reminder storageFullBanner" role="alert">
                La memoria de la base de datos está llena temporalmente. Avisa a administración para liberar espacio
                antes de enviar nuevos comprobantes.
              </div>
            )}

            <div className="content">
              <section className="panel formpanel" id="registro">
                <div className="sectiontop">
                  <span className="iconbox">
                    <FileText size={22} />
                  </span>
                  <span className="step">REGISTRO MENSUAL</span>
                </div>

                <>
                  <h2>Registrar mi pago</h2>
                  <p className="muted">Completa estos datos después de realizar tu pago.</p>
                    <form onSubmit={submit}>
                      <div className="profileHeading">
                        <label>¿Quién está pagando?</label>
                        <span>Elige tu perfil</span>
                      </div>
                      <MemberPicker name={name} setName={setName} />
                      <details className="profileAlternative">
                        <summary>Elegir desde una lista</summary>
                        <label htmlFor="name">Tu nombre</label>
                        <div className="field">
                          <UserRound size={19} />
                          <select id="name" value={name} onChange={(e) => setName(e.target.value)}>
                            <option value="">Selecciona tu nombre</option>
                            {members.map((m) => (
                              <option key={m} value={m}>
                                {m}
                              </option>
                            ))}
                          </select>
                        </div>
                      </details>

                      <MultiPayment
                        months={months}
                        setMonths={setMonths}
                        current={period}
                        start={chosenPeriod || period}
                        setStart={setChosenPeriod}
                        contribution={contribution}
                      />
                      <ProfileStatus name={name} period={chosenPeriod || period} history={history} />
                      <PaymentAvailability availability={availability} onRetry={retry} />

                      <div className="uploadHeading">
                        <label id="comprobante">Comprobante de pago</label>
                        <span>Adjunto</span>
                      </div>
                      <div
                        className={drag ? "drop drag" : "drop"}
                        onDragOver={(e) => {
                          e.preventDefault();
                          setDrag(true);
                        }}
                        onDragLeave={() => setDrag(false)}
                        onDrop={(e) => {
                          e.preventDefault();
                          setDrag(false);
                          void choose(e.dataTransfer.files[0]);
                        }}
                      >
                        <input ref={input} type="file" hidden onChange={(e) => void choose(e.target.files?.[0])} />
                        {preparing ? (
                          <>
                            <CloudUpload size={26} />
                            <strong>Preparando y comprimiendo…</strong>
                          </>
                        ) : file ? (
                          <ReceiptPreview
                            file={file}
                            note={fileNote}
                            onRemove={() => {
                              setFile(null);
                              if (input.current) input.current.value = "";
                            }}
                          />
                        ) : (
                          <>
                            <span className="uploadicon">
                              <CloudUpload size={25} />
                            </span>
                            <button type="button" className="browse" onClick={() => input.current?.click()}>
                              Seleccionar archivo
                            </button>
                            <span className="droptext">o arrástralo aquí</span>
                            <small>Cualquier formato · Compresión automática si supera 2 MB</small>
                          </>
                        )}
                      </div>

                      {error && (
                        <p className="error" role="alert">
                          {error}
                        </p>
                      )}
                      <button
                        className="primary"
                        disabled={storagePending || storageFull || busy || preparing || duplicate || (!!name && availability.state !== "ready")}
                      >
                        {busy ? "Enviando…" : "Ya pagué · Enviar comprobante"} <ArrowRight size={19} />
                      </button>
                      <p className="privacy">
                        <LockKeyhole size={14} /> El comprobante está disponible para administración.
                      </p>
                    </form>
                </>
              </section>

              <aside>
                <FamilyProgress {...progress} />
                <section className="panel period">
                  <div className="sectiontop">
                    <span className="iconbox lavender">
                      <CalendarDays size={22} />
                    </span>
                    <span className="step">CICLO ACTUAL</span>
                  </div>
                  <h3 className="capitalize">{period ? labelPeriod(period) : "Cargando…"}</h3>
                  <p className="muted">El registro se asigna automáticamente al ciclo que comienza el día 21.</p>
                  <PaymentCountdown renewal={renewal} />
                  <div className="divider" />
                  <div className="dateRow">
                    <span className="dateIcon">
                      <CalendarDays size={18} />
                    </span>
                    <div>
                      <small>Próxima renovación</small>
                      <strong>{renewal ? renewal.date : "21 de cada mes"}</strong>
                    </div>
                  </div>
                </section>
              </aside>
            </div>

            {!storagePending && <QuickGuide contribution={contribution} />}
            <div className="lowerGrid">
              <MonthlyCalendar />
              <PersonalHistory items={history} />
            </div>
          </>
        ) : (
          <section className={`panel adminpanel${!activeCode ? " adminGate" : ""}`}>
            {!activeCode ? (
              <AdminLogin
                code={code}
                setCode={setCode}
                onEnter={() => void load(code)}
                onResetPassword={resetPassword}
                busy={busy}
                error={error}
                clearError={() => setError("")}
              />
            ) : (
              <>
                <div className="sectiontop">
                  <span className="iconbox lavender">
                    <LayoutDashboard size={22} />
                  </span>
                  <span className="step">ADMINISTRACIÓN</span>
                </div>
                <h2>Control de pagos</h2>
                <AdminDashboard
                  reports={reports
                    .filter((r) => r.status !== "rejected")
                    .flatMap((r) => coveredPeriods(r.period, r.months).map((p) => ({ ...r, period: p })))}
                  period={filter || activePeriod}
                  contribution={contribution}
                  onPreviewReport={(id) => {
                    const original = reports.find((r) => r.id === id);
                    if (original) setPreviewReport(original);
                  }}
                />
                <div className="adminSettingsGrid">
                  <AdminContributionCard contribution={contribution} onSave={saveContribution} />
                  <AdminStorageCard
                    demo={demo}
                    adminCode={activeCode}
                    refreshKey={storageRefreshKey}
                    onCleaned={() => {
                      void load(activeCode);
                      void refreshHome();
                    }}
                  />
                </div>
                <AdminArchive
                  reports={reports}
                  contribution={contribution}
                  activePeriod={activePeriod}
                  selectedPeriod={filter}
                  setSelectedPeriod={setFilter}
                  onRefresh={() => void load(activeCode)}
                  onLogout={() => {
                    setActiveCode("");
                    setCode("");
                    setReports([]);
                  }}
                  onPreview={(r) => setPreviewReport(r)}
                  onDownload={(r) => void download(r)}
                  onVerify={(r, status) => void verify(r, status)}
                />
              </>
            )}
            {activeCode && error && (
              <p className="error" role="alert">
                {error}
              </p>
            )}
          </section>
        )}
      </main>

      {done && (
        <PaymentSuccessModal
          name={thanksName}
          period={thanksPeriod || activePeriod}
          months={thanksMonths}
          unitAmount={thanksUnitAmount}
          submittedAt={thanksAt}
          christmas={christmas}
          onClose={() => {
            setDone(false);
            setError("");
          }}
        />
      )}
      {previewReport && (
        <AdminReceiptModal
          report={previewReport}
          contribution={contribution}
          demo={demo}
          adminCode={activeCode}
          onClose={() => setPreviewReport(null)}
          onVerify={verify}
        />
      )}
      {welcome && <AdminWelcome onFinish={finishWelcome} />}
      {view === "pay" && !storagePending && <QuickPaymentKey />}
      <footer className="wrap">
        <span>
          <Orbit size={16} /> Nexo
        </span>
        <span>Gestión de aportes familiares</span>
      </footer>
    </>
  );
}
