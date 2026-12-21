import {members} from "@/lib/members";
import {NextResponse} from "next/server";
import {initialize} from "@/lib/db";
import {periodNow,coveredPeriods} from "@/lib/period";
export const dynamic="force-dynamic";
export async function GET(){
 try{const sql=await initialize();const rows=await sql`SELECT name,period,months,status FROM payment_reports WHERE name IN ${sql([...members])}`;
 const current=rows.filter(r=>r.status!=="rejected"&&coveredPeriods(r.period,r.months).includes(periodNow()));
 return NextResponse.json({verified:new Set(current.filter(r=>r.status==="verified").map(r=>r.name)).size,reported:new Set(current.map(r=>r.name)).size})}
 catch{return NextResponse.json({error:"No disponible"},{status:503})}
}
