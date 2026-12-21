"use client";
import {NuMark} from "./brand-icons";
import {useState} from "react";
import {Copy,Check,Wallet} from "lucide-react";
export const CONTRIBUTION=8000;
export const NU_KEY="@bbo194";
export function PaymentCard(){
 const [copied,setCopied]=useState(false),[fallback,setFallback]=useState(false);
 async function copy(){try{await navigator.clipboard.writeText(NU_KEY);setCopied(true);setTimeout(()=>setCopied(false),2500)}catch{setFallback(true)}}
 return <section className="paymentCard" id="payment-key"><div className="paymentHeading"><span className="paymentIcon"><NuMark size={44}/></span><div><span className="step">APORTE MENSUAL</span><strong>$8.000 <small>COP</small></strong></div></div><div className="nuKey"><div><span>Llave Nu para pagar</span><b>{NU_KEY}</b></div><button type="button" onClick={copy}>{copied?<Check size={17}/>:<Copy size={17}/>} {copied?"Copiada":"Copiar"}</button></div>{fallback&&<p className="copyHint">Selecciona la llave para copiarla manualmente.</p>}</section>
}
