"use client";
import {Wallet,UserRound,FileCheck2,ArrowUpRight,Copy,Check} from "lucide-react";
import {useState} from "react";
export function QuickGuide(){
 const [copied,setCopied]=useState(false),[fallback,setFallback]=useState(false);
 async function copy(){try{await navigator.clipboard.writeText("@bbo194");setCopied(true);setTimeout(()=>setCopied(false),2500)}catch{setFallback(true)}}
 function go(id:string){document.getElementById(id)?.scrollIntoView({behavior:"smooth",block:"start"})}
 return <section className="quickGuide"><div className="guideTitle"><div><span className="dashKicker">GUÍA RÁPIDA</span><h2>Tu pago en 3 pasos</h2><p>Un momento y quedas al día con el plan familiar.</p></div><span className="guideBadge">Fácil y rápido ✦</span></div>
 <div className="guideCards"><article><div className="guideCardTop"><span className="guideSymbol violet"><Wallet size={23}/></span><b>01</b></div><h3>Paga con mi llave Nu</h3><p>Envía tus $8.000 COP a <strong>@bbo194</strong> y guarda el comprobante.</p><button onClick={copy}>{copied?<Check size={15}/>:<Copy size={15}/>} {copied?"Llave copiada":"Copiar llave"}</button>{fallback&&<small>La llave es @bbo194.</small>}</article>
 <article><div className="guideCardTop"><span className="guideSymbol coral"><UserRound size={23}/></span><b>02</b></div><h3>Elige tu perfil</h3><p>Busca tu nombre en el portal para identificar tu aporte.</p><button onClick={()=>go("registro")}>Ir a mi perfil <ArrowUpRight size={15}/></button></article>
 <article><div className="guideCardTop"><span className="guideSymbol mint"><FileCheck2 size={23}/></span><b>03</b></div><h3>Comparte tu comprobante</h3><p>Sube la captura o PDF y pulsa «Ya pagué». ¡Listo para revisión!</p><button onClick={()=>go("comprobante")}>Ir al comprobante <ArrowUpRight size={15}/></button></article></div></section>
}
