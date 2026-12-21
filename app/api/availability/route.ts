import {NextResponse} from "next/server";
import {members} from "@/lib/members";
import {initialize} from "@/lib/db";
import {periodNow,availableStarts,coveredPeriods,overlaps} from "@/lib/period";
export const dynamic="force-dynamic";
export async function GET(req:Request){
 const params=new URL(req.url).searchParams;
 const name=params.get("name")||"",period=params.get("period")||"",months=Number(params.get("months")||1);
 if(!members.some(m=>m===name)||!availableStarts(periodNow()).includes(period)||!Number.isInteger(months)||months<1||months>6)
 return NextResponse.json({error:"Perfil o ciclo inválido."},{status:400});
 try{
  const sql=await initialize();const rows=await sql`SELECT period,months,status FROM payment_reports WHERE name=${name} AND status IN ('pending','verified')`;
  const requested=coveredPeriods(period,months);
  const conflicts=requested.flatMap(p=>{const matching=rows.filter(r=>overlaps([p],coveredPeriods(r.period,r.months)));return matching.length?[{period:p,status:matching.some(r=>r.status==="verified")?"verified":"pending"}]:[]});
  return NextResponse.json({conflicts},{headers:{"Cache-Control":"no-store"}});
 }catch{return NextResponse.json({error:"No se pudo consultar el estado."},{status:503})}
}
