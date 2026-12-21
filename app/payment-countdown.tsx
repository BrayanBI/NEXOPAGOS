"use client";
import {CalendarDays,Clock3,PartyPopper,AlertCircle} from "lucide-react";
import {nextRenewal} from "@/lib/period";
export function PaymentCountdown({renewal}:{renewal:ReturnType<typeof nextRenewal>|null}){
 if(!renewal)return null;
 const {days,progress,date}=renewal;
 const tone=days===0?"today":days<=3?"soon":"normal";
 const Icon=days===0?PartyPopper:days<=3?AlertCircle:Clock3;
 return <div className={"countdown "+tone}><div className="countHead"><span className="countIcon"><Icon size={20}/></span><div><strong>{days===0?"¡Hoy es día de pago!":days===1?"¡Mañana es día de pago!":`Faltan ${days} días para pagar`}</strong><small>{days===0?"Ya puedes enviar tu comprobante.":`Renovación · ${date}`}</small></div></div>
 <div className="countTrack" role="progressbar" aria-label="Avance hacia el día de pago" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}><div style={{width:progress+"%"}}/></div>
 <div className="countFoot"><span>Inicio del ciclo</span><span><CalendarDays size={13}/> Día 21</span></div></div>
}
