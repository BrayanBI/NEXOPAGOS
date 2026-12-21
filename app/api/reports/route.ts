import {members} from "@/lib/members";
import {NextResponse} from "next/server";
import {initialize} from "@/lib/db";
import {periodNow,nextPeriod,coveredPeriods,overlaps,availableStarts} from "@/lib/period";
import {randomUUID} from "node:crypto";
export const runtime="nodejs";
export async function POST(req:Request){
 try{
 const form=await req.formData();const name=String(form.get("name")||"").trim();const file=form.get("receipt");const device=String(form.get("device")||"");
 const months=Number(form.get("months")||1);const current=periodNow();const period=String(form.get("period")||current);
 if(!members.some(m=>m===name)||!(file instanceof File)||!file.size||file.size>2*1024*1024)
 return NextResponse.json({error:"Selecciona tu perfil y un archivo de hasta 2 MB."},{status:400});
 if(!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(device))return NextResponse.json({error:"Recarga la página."},{status:400});
 if(!Number.isInteger(months)||months<1||months>6||!availableStarts(current).includes(period))return NextResponse.json({error:"Selecciona un ciclo y una duración válidos."},{status:400});
 const target=coveredPeriods(period,months);const receipt=Buffer.from(await file.arrayBuffer()).toString("base64");
 const sql=await initialize();const id=randomUUID();
 const saved=await sql.begin(async tx=>{
  await tx`SELECT pg_advisory_xact_lock(hashtext(${name}))`;
  const existing=await tx`SELECT period,months FROM payment_reports WHERE name=${name} AND status<>${"rejected"}`;
  if(existing.some(r=>overlaps(target,coveredPeriods(r.period,r.months))))return false;
  await tx`INSERT INTO payment_reports (id,name,period,months,receipt,filename,mime,device_key) VALUES (${id},${name},${period},${months},${receipt},${file.name.slice(0,150)},${file.type},${device})`;
  return true;
 });
 if(!saved)return NextResponse.json({error:"Ya existe un registro para uno de estos ciclos. Consulta con administración antes de enviarlo de nuevo."},{status:409});
 return NextResponse.json({ok:true,period,months});
 }catch{return NextResponse.json({error:"No se pudo guardar el comprobante."},{status:503})}
}
export async function GET(req:Request){
 if(!process.env.ADMIN_CODE||req.headers.get("x-admin-code")!==process.env.ADMIN_CODE)return NextResponse.json({error:"Contraseña incorrecta. Revisa tu contraseña e inténtalo de nuevo."},{status:401});
 try{const sql=await initialize();const rows=await sql`SELECT id,name,period,months,filename,mime,status,created_at FROM payment_reports ORDER BY created_at DESC`;return NextResponse.json(rows)}catch{return NextResponse.json({error:"No se pudo consultar la base de datos."},{status:503})}
}
export async function PATCH(req:Request){
 if(!process.env.ADMIN_CODE||req.headers.get("x-admin-code")!==process.env.ADMIN_CODE)return NextResponse.json({error:"Contraseña incorrecta. Revisa tu contraseña e inténtalo de nuevo."},{status:401});
 try{const {id,status}=await req.json();if(!/^[0-9a-f-]{36}$/i.test(id)||!["pending","verified","rejected"].includes(status))return NextResponse.json({error:"Datos inválidos."},{status:400});
 const sql=await initialize();const rows=await sql`UPDATE payment_reports SET status=${status} WHERE id=${id} AND ((status='pending' AND ${status} IN ('verified','rejected')) OR (status='verified' AND ${status}='pending')) RETURNING id`;if(!rows.length)return NextResponse.json({error:"El registro ya cambió."},{status:409});return NextResponse.json({ok:true})}catch{return NextResponse.json({error:"No se pudo actualizar."},{status:503})}
}
