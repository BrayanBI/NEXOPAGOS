"use client";
import {useEffect,useState} from "react";
import {Moon,Sun,Share2,MessageCircle,CalendarDays,Check,Users,History,Bell, X,Copy} from "lucide-react";
import {members} from "@/lib/members";
import {labelPeriod,rangeLabel} from "@/lib/period";
export function ThemeShare(){
 const [dark,setDark]=useState(false),[share,setShare]=useState(false),[copied,setCopied]=useState(false),[url,setUrl]=useState("");
 useEffect(()=>{const d=localStorage.getItem("circulo-theme")==="dark";setDark(d);document.documentElement.dataset.theme=d?"dark":"light";setUrl(location.origin)},[]);
 function toggle(){const d=!dark;setDark(d);document.documentElement.dataset.theme=d?"dark":"light";localStorage.setItem("circulo-theme",d?"dark":"light")}
 async function copy(){try{await navigator.clipboard.writeText(url);setCopied(true);setTimeout(()=>setCopied(false),2500)}catch{setCopied(false)}}
 return <><button className="adminbtn square" onClick={toggle} aria-label={dark?"Tema claro":"Tema oscuro"}>{dark?<Sun size={18}/>:<Moon size={18}/>}</button><button className="adminbtn square" onClick={()=>setShare(true)} aria-label="Compartir enlace"><Share2 size={18}/></button>
 {share&&<div className="overlay" onClick={()=>setShare(false)}><section role="dialog" aria-modal="true" aria-label="Compartir portal" className="panel dialog" onClick={e=>e.stopPropagation()}><button className="close" onClick={()=>setShare(false)} aria-label="Cerrar"><X size={19}/></button><h2>Compartir portal</h2><p className="muted">Envía el enlace a tus integrantes.</p><div className="shareurl">{url}</div><button className="primary" onClick={copy}><Copy size={17}/> {copied?"Copiado":"Copiar enlace"}</button><a className="adminbtn sharewa" href={"https://wa.me/?text="+encodeURIComponent("Nexo · Registra tu pago aquí: "+url)} target="_blank" rel="noreferrer"><MessageCircle size={17}/> Compartir por WhatsApp</a></section></div>}</>
}
export function FamilyProgress({verified,reported}:{verified:number;reported:number}){
 return <section className="panel progressPanel"><div className="sectiontop"><span className="iconbox lavender"><Users size={21}/></span><span className="step">PROGRESO FAMILIAR</span></div><div className="progressTitle"><h3>{verified} de {members.length}</h3><span>verificados</span></div><div className="track" role="progressbar" aria-label="Pagos verificados" aria-valuenow={verified} aria-valuemax={members.length}><div style={{width:Math.min(100,verified/members.length*100)+"%"}}/></div><p className="muted">{reported} de {members.length} integrantes han enviado su registro.</p></section>
}
export function MemberPicker({name,setName}:{name:string;setName:(n:string)=>void}){
 return <div className="memberGrid">{members.map((m,i)=><button type="button" key={m} className={"memberChip "+(name===m?"selected":"")} aria-pressed={name===m} onClick={()=>setName(m)}><span className={"chipAvatar color"+i}>{m[0]}</span>{m}{name===m&&<Check size={13}/>}</button>)}</div>
}
export function MonthlyCalendar(){
 const [offset,setOffset]=useState(0),[today,setToday]=useState<Date|null>(null);
 useEffect(()=>{const p=new Intl.DateTimeFormat("en-CA",{timeZone:"America/Bogota",year:"numeric",month:"numeric",day:"numeric"}).formatToParts(new Date());const n=(k:string)=>Number(p.find(x=>x.type===k)?.value);setToday(new Date(Date.UTC(n("year"),n("month")-1,n("day"))))},[]);
 if(!today)return null;
 const first=new Date(Date.UTC(today.getUTCFullYear(),today.getUTCMonth()+offset,1));const count=new Date(Date.UTC(first.getUTCFullYear(),first.getUTCMonth()+1,0)).getUTCDate();const start=(first.getUTCDay()+6)%7;
 return <section className="panel calendar"><div className="sectiontop"><span className="iconbox lavender"><CalendarDays size={20}/></span><span className="step">CALENDARIO</span></div><div className="calHead"><strong className="capitalize">{new Intl.DateTimeFormat("es-CO",{month:"long",year:"numeric",timeZone:"UTC"}).format(first)}</strong><div><button onClick={()=>setOffset(offset-1)} aria-label="Mes anterior">‹</button><button onClick={()=>setOffset(offset+1)} aria-label="Mes siguiente">›</button></div></div><div className="calGrid">{["L","M","X","J","V","S","D"].map((d,i)=><small key={i}>{d}</small>)}{Array.from({length:start},(_,i)=><span key={"b"+i}/>)}{Array.from({length:count},(_,i)=>{const d=i+1;const isToday=offset===0&&d===today.getUTCDate();return <span key={d} className={(d===21?"renewDay ":"")+(isToday?"today":"")} title={d===21?"Renovación":undefined}>{d}</span>})}</div><p className="calLegend"><i/> Día de renovación</p></section>
}
export type HistoryItem={months?:number;id:string;name:string;period:string;status:string;created_at:string};
export function PersonalHistory({items}:{items:HistoryItem[]}){
 return <section className="panel history"><div className="sectiontop"><span className="iconbox lavender"><History size={20}/></span><span className="step">EN ESTE DISPOSITIVO</span></div><h3>Mi historial</h3>{items.length?items.map(r=><div className="historyRow" key={r.id}><div><strong>{r.name}</strong><small className="capitalize">{rangeLabel(r.period,r.months)}</small></div><span className={"badge "+r.status}>{r.status==="verified"?"Verificado":r.status==="rejected"?"Rechazado":"Por revisar"}</span></div>):<p className="muted">Tus registros enviados desde este navegador aparecerán aquí.</p>}</section>
}
export function Reminder({days}:{days:number|null}){
 if(days===null||days>3)return null;
 return <div className="reminder"><Bell size={18}/> {days===0?"Hoy es día de renovación.":`Faltan ${days} días para la renovación.`}</div>
}

export function PaymentEstimate({verified}:{verified:number}){
 const value=8000;
 const format=(n:number)=>new Intl.NumberFormat("es-CO",{style:"currency",currency:"COP",maximumFractionDigits:0}).format(n);
 return <section className="estimate"><h3>Resumen del ciclo actual</h3><p className="muted">Aporte individual de $8.000 COP</p><div className="stats"><div><small>Esperado</small><strong>{format(value*members.length)}</strong></div><div><small>Verificado</small><strong>{format(value*verified)}</strong></div><div><small>Por completar</small><strong>{format(value*(members.length-verified))}</strong></div></div></section>
}
