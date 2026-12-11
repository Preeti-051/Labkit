import { NextResponse } from "next/server";
import { db } from "@/lib/db";
export const runtime="nodejs";
export async function POST(_req:Request,{params}:{params:Promise<{id:string}>}) {
 const {id}=await params;
 const result=db.prepare("UPDATE requests SET status='Cancelled' WHERE id=? AND status='Pending'").run(id);
 if(!result.changes) return NextResponse.json({error:"Only pending requests can be cancelled, or the request does not exist."},{status:409});
 return NextResponse.json({ok:true});
}
