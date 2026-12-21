"use client";
import {useEffect,useState} from "react";
import {coveredPeriods,overlaps} from "@/lib/period";
import type {HistoryItem} from "./home-extras";
import type {Availability,Conflict} from "./payment-availability";
export function usePaymentAvailability(name:string,period:string,months:number,demo:boolean,history:HistoryItem[]){
 const [availability,setAvailability]=useState<Availability>({state:"idle",conflicts:[]});
 const [attempt,setAttempt]=useState(0);
 useEffect(()=>{
  if(!name||!period){setAvailability({state:"idle",conflicts:[]});return}
  let live=true;const controller=new AbortController();
  const check=async()=>{
   if(demo){
    const conflicts:Conflict[]=coveredPeriods(period,months).flatMap(p=>{
     const rows=history.filter(r=>r.name===name&&r.status!=="rejected"&&overlaps([p],coveredPeriods(r.period,r.months)));
     return rows.length?[{period:p,status:rows.some(r=>r.status==="verified")?"verified" as const:"pending" as const}]:[];
    });
    if(live)setAvailability({state:"ready",conflicts});return;
   }
   try{
    const query=new URLSearchParams({name,period,months:String(months)});
    const res=await fetch("/api/availability?"+query,{cache:"no-store",signal:controller.signal});
    if(!res.ok)throw Error();const data=await res.json();
    if(live)setAvailability({state:"ready",conflicts:data.conflicts});
   }catch{if(live)setAvailability({state:"error",conflicts:[]})}
  };
  setAvailability({state:"loading",conflicts:[]});void check();
  const timer=window.setInterval(()=>void check(),30000);
  const focus=()=>void check();window.addEventListener("focus",focus);
  return ()=>{live=false;controller.abort();clearInterval(timer);window.removeEventListener("focus",focus)};
 },[name,period,months,demo,history,attempt]);
 return {availability,retry:()=>setAttempt(n=>n+1)};
}
