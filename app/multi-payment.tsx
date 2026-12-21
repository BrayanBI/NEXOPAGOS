"use client";
import {useRef,useState} from "react";
import {CalendarRange,ChevronRight,X} from "lucide-react";
import {availableStarts,labelPeriod} from "@/lib/period";
import {PaymentDuration} from "./payment-duration";
export function MultiPayment({
  months,
  setMonths,
  start,
  current,
  setStart,
  contribution,
}: {
  months: number;
  setMonths: (n: number) => void;
  start: string;
  current: string;
  setStart: (p: string) => void;
  contribution: number;
}) {
 const dialog=useRef<HTMLDialogElement>(null);
 const [draft,setDraft]=useState(2),[draftStart,setDraftStart]=useState("");
 function open(){setDraft(months>1?months:2);setDraftStart(start||current);dialog.current?.showModal()}
 function apply(){setMonths(draft);setStart(draft===1?"":draftStart);dialog.current?.close()}
 return <div className="multiEntry"><button type="button" className="multiLink" onClick={open}><CalendarRange size={16}/><span>{months>1?`${months} meses seleccionados · Cambiar`:"¿Quieres pagar más de un mes?"}</span><ChevronRight size={15}/></button>
 {months>1&&<button type="button" className="resetMulti" onClick={()=>{setMonths(1);setStart("")}}>Volver a 1 mes</button>}
 <dialog ref={dialog} className="multiDialog" onClick={e=>{if(e.target===e.currentTarget)dialog.current?.close()}} aria-labelledby="multiTitle"><div className="multiDialogInner"><button type="button" className="close" onClick={()=>dialog.current?.close()} aria-label="Cerrar"><X size={18}/></button><h2 id="multiTitle">Pago anticipado</h2><p className="muted">Elige cuántos ciclos quieres cubrir con tu comprobante.</p>{current&&draft>1&&<><label htmlFor="startCycle">Primer ciclo que deseas cubrir</label><select id="startCycle" value={draftStart} onChange={e=>setDraftStart(e.target.value)}>{availableStarts(current).map(p=><option key={p} value={p}>{labelPeriod(p)}{p===current?" · Actual":""}</option>)}</select></>}<PaymentDuration months={draft} setMonths={setDraft} start={draftStart} contribution={contribution}/><button type="button" className="primary" onClick={apply}>Aplicar selección</button></div></dialog></div>
}
