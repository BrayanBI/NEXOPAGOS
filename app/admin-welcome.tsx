"use client";
import {useEffect} from "react";
import {Check,LayoutDashboard} from "lucide-react";
export function AdminWelcome({onFinish}:{onFinish:()=>void}){
 useEffect(()=>{const reduced=window.matchMedia("(prefers-reduced-motion: reduce)").matches;const t=window.setTimeout(onFinish,reduced?700:1800);return ()=>clearTimeout(t)},[onFinish]);
 return <div className="welcomeOverlay"><div className="welcomeCard" role="status" aria-live="polite"><div className="welcomeVisual" aria-hidden="true"><span className="welcomeRing r1"/><span className="welcomeRing r2"/><span className="welcomeRing r3"/><div className="welcomeCheck"><Check size={35} strokeWidth={2.7}/></div></div>
 <span className="welcomeLabel"><LayoutDashboard size={14}/> NEXO ADMIN</span><h2>¡Bienvenido al panel!</h2><p>Tu sesión está iniciada. Ya puedes consultar tus pagos.</p><div className="welcomeProgress" aria-hidden="true"><i/></div><button type="button" onClick={onFinish}>Continuar ahora</button></div></div>
}
