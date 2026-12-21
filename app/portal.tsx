"use client";
import {useEffect,useState,useRef,useCallback} from "react";
import {Orbit, ArrowUpRight, ArrowRight, CalendarDays, Check, CheckCircle2, CloudUpload, FileText, LayoutDashboard, LockKeyhole, Play, ShieldCheck, Sparkles, Upload, X, Download, RefreshCw, UserRound} from "lucide-react";
import {prepareReceipt,formatSize} from "@/lib/prepare-receipt";
import {YouTubeMark} from "./brand-icons";
import {PaymentAvailability} from "./payment-availability";
import {usePaymentAvailability} from "./use-payment-availability";
import {ReceiptPreview} from "./receipt-preview";
import {ProfileStatus} from "./profile-status";
import {QuickPaymentKey} from "./quick-payment-key";
import {FestiveAtmosphere} from "./festive-atmosphere";
import {HolidayGreeting} from "./holiday-greeting";
import {WinterOrnaments} from "./winter-ornaments";
import {ChristmasScene} from "./christmas-scene";
import {AdminWelcome} from "./admin-welcome";
import {AdminLogin} from "./admin-login";
import {AdminDashboard} from "./admin-dashboard";
import {MultiPayment} from "./multi-payment";
import {QuickGuide} from "./quick-guide";
import {PaymentCountdown} from "./payment-countdown";
import {PaymentCard} from "./payment-card";
import {ThemeShare,PaymentEstimate,FamilyProgress,MemberPicker,MonthlyCalendar,PersonalHistory,Reminder,type HistoryItem} from "./home-extras";
import {members} from "@/lib/members";
import {labelPeriod,periodNow,nextRenewal,nextPeriod,coveredPeriods,overlaps,rangeLabel,availableStarts,isChristmasPayment,isHolidaySeason} from "@/lib/period";
type Report={months?:number;id:string;name:string;period:string;filename:string;status:string;created_at:string;data?:string};
export default function Portal({demo,storagePending=false}:{demo:boolean;storagePending?:boolean}){
 const [view,setView]=useState<"pay"|"admin">("pay"),[name,setName]=useState(""),[file,setFile]=useState<File|null>(null),[error,setError]=useState(""),[done,setDone]=useState(false),[busy,setBusy]=useState(false),[period,setPeriod]=useState(""),[code,setCode]=useState(""),[activeCode,setActiveCode]=useState(""),[reports,setReports]=useState<Report[]>([]),[drag,setDrag]=useState(false),[filter,setFilter]=useState("");
 const [welcome,setWelcome]=useState(false);
 const finishWelcome=useCallback(()=>setWelcome(false),[]);
 const [holiday,setHoliday]=useState(false);
 const [renewal,setRenewal]=useState<ReturnType<typeof nextRenewal>|null>(null);
 const [months,setMonths]=useState(1),[thanksMonths,setThanksMonths]=useState(1);
 const [chosenPeriod,setChosenPeriod]=useState("");
 const [thanksName,setThanksName]=useState(""),[christmas,setChristmas]=useState(false);
 const [history,setHistory]=useState<HistoryItem[]>([]),[progress,setProgress]=useState({verified:0,reported:0});
 const device=useRef("");
 async function refreshHome(){
  if(demo){const list:HistoryItem[]=JSON.parse(localStorage.getItem("circulo-reports")||"[]");let changed=false;for(const r of list){if(r.name==="Laura"){r.name="Lala";changed=true}if(r.name==="Francy"){r.name="Franchesco";changed=true}}if(changed)localStorage.setItem("circulo-reports",JSON.stringify(list));setHistory(list);const current=list.filter(r=>r.status!=="rejected"&&coveredPeriods(r.period,r.months).includes(periodNow()));setProgress({verified:new Set(current.filter(r=>r.status==="verified").map(r=>r.name)).size,reported:new Set(current.map(r=>r.name)).size});return}
  try{const [a,b]=await Promise.all([fetch("/api/summary",{cache:"no-store"}),fetch("/api/history",{headers:{"x-device-key":device.current},cache:"no-store"})]);if(a.ok)setProgress(await a.json());if(b.ok)setHistory(await b.json())}catch{}
 }
 useEffect(()=>{const last=localStorage.getItem("nexo-last-profile");if(last&&members.some(m=>m===last))setName(last);let key=localStorage.getItem("circulo-device");if(!key){key=crypto.randomUUID();localStorage.setItem("circulo-device",key)}device.current=key;void refreshHome();const timer=setInterval(()=>void refreshHome(),60000);return ()=>clearInterval(timer)},[demo]);
 const [preparing,setPreparing]=useState(false),[fileNote,setFileNote]=useState("");
 const selection=useRef(0);
 const input=useRef<HTMLInputElement>(null);
 useEffect(()=>{const refresh=()=>{setPeriod(periodNow());setRenewal(nextRenewal());setHoliday(isHolidaySeason())};refresh();const timer=setInterval(refresh,60000);return ()=>clearInterval(timer)},[]);
 useEffect(()=>{if(holiday)document.documentElement.dataset.season="christmas";else delete document.documentElement.dataset.season;return ()=>{delete document.documentElement.dataset.season}},[holiday]);
 function switchView(v:"pay"|"admin"){setView(v);setError("");setDone(false)}
 async function choose(f:File|undefined){
  if(!f)return;
  const id=++selection.current;setPreparing(true);setFile(null);setFileNote("");setError("");
  try{const result=await prepareReceipt(f);if(id!==selection.current)return;setFile(result.file);setFileNote(result.method==="original"?formatSize(result.file.size):"Archivo reducido: "+formatSize(result.originalSize)+" → "+formatSize(result.file.size))}
  catch(e){if(id===selection.current)setError(e instanceof Error?e.message:"No se pudo preparar el archivo.")}
  finally{if(id===selection.current)setPreparing(false)}
 }
 async function submit(e:React.FormEvent){e.preventDefault();if(storagePending){setError("La conexión de datos está pendiente.");return}if(name&&(availability.state!=="ready"||availability.conflicts.length)){setError("Revisa el estado del ciclo antes de enviar.");return}if(!file||name.trim().length<2){setError("Completa tu nombre y adjunta el comprobante.");return}setBusy(true);setError("");
 try{if(demo){const data=await new Promise<string>((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(String(r.result));r.onerror=reject;r.readAsDataURL(file)});const list:Report[]=JSON.parse(localStorage.getItem("circulo-reports")||"[]");if(list.some(r=>r.status!=="rejected"&&r.name===name&&overlaps(coveredPeriods(r.period,r.months),coveredPeriods(chosenPeriod||periodNow(),months))))throw Error("Ya existe un registro para uno de estos ciclos.");list.unshift({id:crypto.randomUUID(),name:name.trim(),period:chosenPeriod||periodNow(),months,filename:file.name,status:"pending",created_at:new Date().toISOString(),data});localStorage.setItem("circulo-reports",JSON.stringify(list))}
 else{const fd=new FormData();fd.set("name",name);fd.set("device",device.current);fd.set("period",chosenPeriod||periodNow());fd.set("months",String(months));fd.set("receipt",file);const res=await fetch("/api/reports",{method:"POST",body:fd});const j=await res.json();if(!res.ok)throw Error(j.error)}setChristmas(isChristmasPayment(chosenPeriod||periodNow()));localStorage.setItem("nexo-last-profile",name);setThanksName(name);setThanksMonths(months);setMonths(1);setChosenPeriod("");setDone(true);setName("");setFile(null);setFileNote("");await refreshHome()
 }catch(err){setError(err instanceof Error?err.message:"No se pudo guardar.")}finally{setBusy(false)}}
 async function load(c:string){setError("");setBusy(true);try{if(demo){if(c!=="1234")throw Error("Contraseña incorrecta. Revisa tu contraseña e inténtalo de nuevo.");setReports(JSON.parse(localStorage.getItem("circulo-reports")||"[]"))}
 else{const r=await fetch("/api/reports",{headers:{"x-admin-code":c}});const j=await r.json();if(!r.ok)throw Error(j.error);setReports(j)}setActiveCode(c);if(!activeCode)setWelcome(true)}catch(e){setError(e instanceof Error?e.message:"Error al consultar.")}finally{setBusy(false)}}
 async function verify(r:Report,status:string=r.status==="verified"?"pending":"verified"){try{if(demo){const list:Report[]=JSON.parse(localStorage.getItem("circulo-reports")||"[]");list.forEach(x=>{if(x.id===r.id)x.status=status});localStorage.setItem("circulo-reports",JSON.stringify(list));setReports(list);await refreshHome()}else{const res=await fetch("/api/reports",{method:"PATCH",headers:{"Content-Type":"application/json","x-admin-code":activeCode},body:JSON.stringify({id:r.id,status})});if(!res.ok)throw Error("No se pudo actualizar.");await load(activeCode)}}catch(e){setError(e instanceof Error?e.message:"Error al actualizar.")}}
 async function download(r:Report){try{let url=r.data;if(!demo){const res=await fetch("/api/receipt/"+r.id,{headers:{"x-admin-code":activeCode}});if(!res.ok)throw Error();url=URL.createObjectURL(await res.blob())}const a=document.createElement("a");a.href=url!;a.download=r.filename;a.click();if(!demo)URL.revokeObjectURL(url!)}catch{setError("No se pudo abrir el comprobante.")}}
 const {availability,retry}=usePaymentAvailability(name,chosenPeriod||period,months,demo,history);
 const duplicate=availability.conflicts.length>0;
 const shown=reports.filter(r=>!filter||r.period===filter);const periods=[...new Set(reports.map(r=>r.period))].sort().reverse();
 return <><header><div className="nav wrap"><a className="brand" href="#" onClick={()=>switchView("pay")}><span className="brandmark"><Orbit size={27}/></span><span>Nexo<span className="dot">.</span></span></a><div className="navright"><ThemeShare/><button className={view==="pay"?"navactive":"navlink"} onClick={()=>switchView("pay")}>Registro de pago</button><button className="adminbtn" onClick={()=>switchView("admin")}><LayoutDashboard size={17}/> <span>Administración</span></button></div></div>{holiday&&<FestiveAtmosphere/>}</header>
 <main className="wrap">
 {view==="pay"?<><section className="hero"><div className="heroText"><div className="eyebrow"><YouTubeMark size={23}/> PLAN FAMILIAR</div><h1>YouTube Premium<span>.</span></h1><p>Un espacio sencillo para registrar tu aporte mensual de YouTube Premium.</p><div className="heroTag"><CalendarDays size={17}/> {renewal? (renewal.days===0?"Renovación hoy":renewal.days===1?"Renovación mañana":`Renovación en ${renewal.days} días`):"Renovación cada 21"}</div></div>
 <div className="art cinema" aria-hidden="true">{holiday&&<WinterOrnaments/>}<div className="orbitLine orbitA"/><div className="orbitLine orbitB"/><div className="videoTile"><div className="videoLogo"><YouTubeMark size={75}/></div><div className="videoControls"><i/><b/></div></div><div className="floatingBadge"><Check size={16}/> Familiar</div></div></section>
 {holiday&&<HolidayGreeting/>}{storagePending?<div className="reminder" role="status">El registro de pagos estará disponible cuando termine la conexión de datos. No transfieras todavía.</div>:<PaymentCard/>}<Reminder days={renewal?.days??null}/><div className="content"><section className="panel formpanel" id="registro"><div className="sectiontop"><span className="iconbox"><FileText size={22}/></span><span className="step">REGISTRO MENSUAL</span></div>
 {done?<div className="overlay"><div className={"panel dialog success celebrate"+(christmas?" holidaySuccess":"")} role="alertdialog" aria-modal="true" aria-label="Comprobante recibido">{christmas?<><ChristmasScene/><div className="holidayMessage"><span className="holidayGreeting">¡Feliz Navidad y próspero Año Nuevo! ✨</span><h2>¡Gracias por tu pago, {thanksName}!</h2><p>Recibimos tu comprobante. Administración lo revisará en breve.</p><button className="primary" onClick={()=>{setDone(false);setError("")}}>¡Felices fiestas! <Check size={18}/></button></div></>:<><CheckCircle2 size={56}/><h2>¡Gracias por tu pago, {thanksName}!</h2><p>Recibimos tu comprobante por {new Intl.NumberFormat("es-CO",{style:"currency",currency:"COP",maximumFractionDigits:0}).format(thanksMonths*8000)} COP para {thanksMonths} {thanksMonths===1?"ciclo":"ciclos"}. Tu registro está pendiente de revisión.</p><button className="primary" onClick={()=>{setDone(false);setError("")}}>Entendido <Check size={18}/></button></>}</div></div>:<>
 <h2>Registrar mi pago</h2><p className="muted">Completa estos datos después de realizar tu pago.</p>
 <form onSubmit={submit}>
 <div className="profileHeading"><label>¿Quién está pagando?</label><span>Elige tu perfil</span></div>
 <MemberPicker name={name} setName={setName}/>
 <details className="profileAlternative"><summary>Elegir desde una lista</summary><label htmlFor="name">Tu nombre</label><div className="field"><UserRound size={19}/><select id="name" value={name} onChange={e=>setName(e.target.value)}><option value="">Selecciona tu nombre</option>{members.map(m=><option key={m} value={m}>{m}</option>)}</select></div></details>
 <MultiPayment months={months} setMonths={setMonths} current={period} start={chosenPeriod||period} setStart={setChosenPeriod}/><ProfileStatus name={name} period={chosenPeriod||period} history={history}/><PaymentAvailability availability={availability} onRetry={retry}/>
 <div className="uploadHeading"><label id="comprobante">Comprobante de pago</label><span>Adjunto</span></div><div className={drag ? "drop drag" : "drop"} onDragOver={e=>{e.preventDefault();setDrag(true)}} onDragLeave={()=>setDrag(false)} onDrop={e=>{e.preventDefault();setDrag(false);choose(e.dataTransfer.files[0])}}>
 <input ref={input} type="file" hidden onChange={e=>choose(e.target.files?.[0])}/>
 {preparing?<><CloudUpload size={26}/><strong>Preparando y comprimiendo…</strong></>:file?<ReceiptPreview file={file} note={fileNote} onRemove={()=>{setFile(null);if(input.current)input.current.value=""}}/>:<><span className="uploadicon"><CloudUpload size={25}/></span><button type="button" className="browse" onClick={()=>input.current?.click()}>Seleccionar archivo</button><span className="droptext">o arrástralo aquí</span><small>Cualquier formato · Compresión automática si supera 2 MB</small></>}
 </div>{error&&<p className="error" role="alert">{error}</p>}<button className="primary" disabled={storagePending||busy||preparing||duplicate||!!name&&availability.state!=="ready"}>{busy?"Enviando…":"Ya pagué · Enviar comprobante"} <ArrowRight size={19}/></button><p className="privacy"><LockKeyhole size={14}/> El comprobante está disponible para administración.</p></form></>}
 </section><aside><FamilyProgress {...progress}/><section className="panel period"><div className="sectiontop"><span className="iconbox lavender"><CalendarDays size={22}/></span><span className="step">CICLO ACTUAL</span></div><h3 className="capitalize">{period?labelPeriod(period):"Cargando…"}</h3><p className="muted">El registro se asigna automáticamente al ciclo que comienza el día 21.</p><PaymentCountdown renewal={renewal}/><div className="divider"/><div className="dateRow"><span className="dateIcon"><CalendarDays size={18}/></span><div><small>Próxima renovación</small><strong>{renewal?renewal.date:"21 de cada mes"}</strong></div></div></section>
 </aside></div>{!storagePending&&<QuickGuide/>}<div className="lowerGrid"><MonthlyCalendar/><PersonalHistory items={history}/></div></>:<section className={"panel adminpanel"+(!activeCode?" adminGate":"")}>
 {!activeCode?<AdminLogin code={code} setCode={setCode} onEnter={()=>load(code)} busy={busy} error={error} clearError={()=>setError("")}/>:<>
 <div className="sectiontop"><span className="iconbox lavender"><LayoutDashboard size={22}/></span><span className="step">ADMINISTRACIÓN</span></div><h2>Control de pagos</h2>
 <AdminDashboard reports={reports.filter(r=>r.status!=="rejected").flatMap(r=>coveredPeriods(r.period,r.months).map(p=>({...r,period:p})))} period={filter||period||periodNow()}/>
 <div className="toolbar"><select value={filter} onChange={e=>setFilter(e.target.value)}><option value="">Ciclo actual · todos los registros</option>{periods.map(p=><option key={p} value={p}>{labelPeriod(p)}</option>)}</select><button className="adminbtn" onClick={()=>load(activeCode)}><RefreshCw size={16}/> Actualizar</button><button className="adminbtn" onClick={()=>{setActiveCode("");setCode("");setReports([])}}>Salir</button></div>
 {shown.length===0?<p className="empty">Aún no hay pagos registrados.</p>:shown.map(r=><div className="report" key={r.id}><div><strong>{r.name}</strong><small>{rangeLabel(r.period,r.months)} · {r.months||1} {(r.months||1)===1?"mes":"meses"} · {r.filename} · {new Intl.NumberFormat("es-CO").format((r.months||1)*8000)} COP</small></div><span className={"badge "+r.status}>{r.status==="verified"?"Verificado":r.status==="rejected"?"Rechazado":"Por revisar"}</span><button className="adminbtn" onClick={()=>download(r)}><Download size={16}/> Comprobante</button>{r.status!=="rejected"&&<button className="adminbtn" onClick={()=>verify(r)}><Check size={16}/> {r.status==="verified"?"Reabrir":"Verificar"}</button>}{r.status==="pending"&&<button className="adminbtn" onClick={()=>verify(r,"rejected")}><X size={16}/> Rechazar</button>}</div>)}</>}
 {activeCode&&error&&<p className="error" role="alert">{error}</p>}</section>}
 </main>{welcome&&<AdminWelcome onFinish={finishWelcome}/>}{view==="pay"&&!storagePending&&<QuickPaymentKey/>}<footer className="wrap"><span><Orbit size={16}/> Nexo</span><span>Gestión de aportes familiares</span></footer></>
}



