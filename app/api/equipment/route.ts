import { NextResponse } from "next/server";
import { db, availableUnits } from "@/lib/db";
export const runtime = "nodejs";
export async function GET() {
  const rows = db.prepare("SELECT id,name,category,total_units FROM equipment ORDER BY category,name").all() as {id:string;name:string;category:string;total_units:number}[];
  return NextResponse.json(rows.map(x=>({...x,available_units:availableUnits(x.id)})),{headers:{"Cache-Control":"no-store"}});
}
