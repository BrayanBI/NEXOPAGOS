"use client";
import {CheckCircle2,Clock3,RefreshCw,ShieldCheck} from "lucide-react";
import {labelPeriod} from "@/lib/period";
export type Conflict={period:string;status:"verified"|"pending"};
export type Availability={state:"idle"|"loading"|"ready"|"error";conflicts:Conflict[]};
export function PaymentAvailability({availability,onRetry}:{availability:Availability;onRetry:()=>void}){
 const {state,conflicts}=availability;
 if(state==="idle")return null;
 if(state==="loading")return <div className="availabilityNote neutral" role="status"><RefreshCw size={17}/> Consultando el ciclo…</div>;
 if(state==="error")return <div className="availabilityNote warning" role="status"><span>No pudimos consultar los pagos. Reintenta antes de transferir.</span><button type="button" onClick={onRetry}>Reintentar</button></div>;
 if(!conflicts.length)return <div className="availabilityNote clear" role="status"><ShieldCheck size={17}/> No hay registros para estos ciclos.</div>;
 const verified=conflicts.every(c=>c.status==="verified");
 return <div className="availabilityNote blocked" role="status"><span className="availabilityIcon">{verified?<CheckCircle2 size={21}/>:<Clock3 size={21}/>}</span><div><strong>{verified?"Este pago ya está verificado":"Ya hay un comprobante registrado"}</strong><p>{verified?"No necesitas volver a pagar estos ciclos.":"Espera la revisión antes de volver a transferir."}</p><div className="conflictPeriods">{conflicts.map(c=><span key={c.period}>{labelPeriod(c.period)} · {c.status==="verified"?"Verificado":"Por revisar"}</span>)}</div></div></div>
}
