"use client";
import {useState} from "react";
import {LockKeyhole,Eye,EyeOff,ArrowRight,ShieldCheck,Sparkles,AlertCircle} from "lucide-react";
export function AdminLogin({code,setCode,onEnter,busy,error,clearError}:{code:string;setCode:(s:string)=>void;onEnter:()=>void;busy:boolean;error:string;clearError:()=>void}){
 const [visible,setVisible]=useState(false);
 return <div className="gateLayout"><section className="gateForm"><span className="gateEyebrow"><ShieldCheck size={16}/> ACCESO ADMIN</span>
 <h1>La caja de Nexo<span>.</span></h1><p className="gateLead">Bienvenido a la zona de administración. Aquí viven los aportes y sus comprobantes.</p>
 <form onSubmit={e=>{e.preventDefault();onEnter()}}><label htmlFor="admin-password">Contraseña de administración</label><div className={"passwordField"+(error?" invalid":"")}><LockKeyhole size={18}/><input id="admin-password" type={visible?"text":"password"} value={code} onChange={e=>{setCode(e.target.value);if(error)clearError()}} aria-invalid={!!error} aria-describedby={error?"admin-login-error":undefined} autoComplete="current-password" placeholder="Escribe tu contraseña" required/><button type="button" onClick={()=>setVisible(!visible)} aria-label={visible?"Ocultar contraseña":"Mostrar contraseña"}>{visible?<EyeOff size={18}/>:<Eye size={18}/>}</button></div>
 {error&&<div className="loginError" id="admin-login-error" role="alert"><span><AlertCircle size={18}/></span><div><strong>No pudimos entrar</strong><p>{error}</p></div></div>}<button className="primary gateSubmit" disabled={busy}>{busy?"Entrando…":"Entrar al panel"} <ArrowRight size={18}/></button></form>
 </section>
 <aside className="gateArt"><div className="gateIllustration" aria-hidden="true"><div className="gateHalo h1"/><div className="gateHalo h2"/><div className="gateHalo h3"/><div className="gateLock"><LockKeyhole size={55} strokeWidth={1.6}/></div><span className="gateSpark a">✦</span><span className="gateSpark b">✧</span><span className="gateChip"><ShieldCheck size={16}/> Área privada</span></div>
 <div className="gateJoke"><Sparkles size={18}/><div><strong>Sin código, no hay entrada.</strong><p>Ni con cara de «soy de la familia» 😄</p></div></div></aside></div>
}
