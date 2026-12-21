import {NextResponse} from "next/server";
import {initialize} from "@/lib/db";
export const dynamic="force-dynamic";
export async function GET(req:Request){
 const key=req.headers.get("x-device-key")||"";
 if(!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(key))return NextResponse.json([],{status:400});
 try{const sql=await initialize();const rows=await sql`SELECT id,name,period,months,status,created_at FROM payment_reports WHERE device_key=${key} ORDER BY created_at DESC`;return NextResponse.json(rows)}
 catch{return NextResponse.json({error:"No disponible"},{status:503})}
}
