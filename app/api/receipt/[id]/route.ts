import { NextResponse } from "next/server";
import { initialize } from "@/lib/db";
export async function GET(req:Request,{params}:{params:Promise<{id:string}>}){
 if(!process.env.ADMIN_CODE||req.headers.get("x-admin-code")!==process.env.ADMIN_CODE)return new Response(null,{status:401});
 const {id}=await params;if(!/^[0-9a-f-]{36}$/i.test(id))return new Response(null,{status:400});
 try{const sql=await initialize();const [row]=await sql`SELECT receipt,mime FROM payment_reports WHERE id=${id}`;if(!row)return new Response(null,{status:404});
 return new Response(Buffer.from(row.receipt,"base64"),{headers:{"Content-Type":"application/octet-stream","Content-Disposition":"attachment; filename=comprobante","Cache-Control":"no-store"}})
 }catch{return NextResponse.json({error:"No disponible"},{status:503})}
}
