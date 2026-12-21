import {CheckCircle2,Clock3,UserRound} from "lucide-react";
import {coveredPeriods,labelPeriod} from "@/lib/period";
import type {HistoryItem} from "./home-extras";
export function ProfileStatus({name,period,history}:{name:string;period:string;history:HistoryItem[]}){
 if(!name||!period)return null;
 const report=history.find(r=>r.name===name&&r.status!=="rejected"&&coveredPeriods(r.period,r.months).includes(period));
 const verified=report?.status==="verified";
 return <div className="profileStatus"><span className="profileStatusIcon">{report?(verified?<CheckCircle2 size={18}/>:<Clock3 size={18}/>):<UserRound size={18}/>}</span><div><strong>Hola, {name} 👋</strong><small>{report?(verified?"Pago verificado en este dispositivo":"Comprobante pendiente de revisión"):"Ciclo "+labelPeriod(period)}</small></div></div>
}
