import { NextRequest,NextResponse } from "next/server";
import { db } from "@/lib/db";
export const runtime="nodejs";
export async function PUT(req:NextRequest){
 let body:unknown;try{body=await req.json()}catch{return NextResponse.json({error:"Invalid JSON."},{status:400})}
 const date=(body as {date?:unknown})?.date;
 if(typeof date!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(date))return NextResponse.json({error:"Provide a valid date."},{status:422});
 db.prepare("UPDATE settings SET value=? WHERE key='today'").run(date);
 return NextResponse.json({today:date});
}
