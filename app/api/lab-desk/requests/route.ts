import { NextResponse } from "next/server";
import { db, availableUnits, today } from "@/lib/db";
export const runtime="nodejs";
export async function GET(){
 const rows=db.prepare("SELECT * FROM requests ORDER BY created_at DESC").all() as {id:string;student_name:string;roll_number:string;equipment_id:string;quantity:number;borrow_date:string;return_date:string;status:string;final_fine:number}[];
 const items=db.prepare("SELECT * FROM equipment ORDER BY category,name").all() as {id:string;name:string;category:string;total_units:number}[];
 return NextResponse.json({requests:rows.map(r=>({...r,fine:r.status==="Returned"?r.final_fine:r.status==="Approved"?Math.max(0,Math.floor((Date.parse(today()+"T00:00:00Z")-Date.parse(r.return_date+"T00:00:00Z"))/86400000))*10:0})),equipment:items.map(i=>({...i,available_units:availableUnits(i.id)})),today:today()},{headers:{"Cache-Control":"no-store"}});
}
