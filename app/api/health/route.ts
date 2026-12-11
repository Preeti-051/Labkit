import { NextResponse } from "next/server";
import { db } from "@/lib/db";
export const runtime="nodejs";
export async function GET(){
 const result=db.prepare("SELECT COUNT(*) AS equipment FROM equipment").get() as {equipment:number};
 return NextResponse.json({ok:true,app:"LabKit",database:"sqlite",equipment:result.equipment},{headers:{"Cache-Control":"no-store"}});
}
