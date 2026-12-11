import { NextRequest, NextResponse } from "next/server";
import { db, availableUnits, makeId, today } from "@/lib/db";
export const runtime = "nodejs";
export async function GET(req:NextRequest) {
  const roll = (req.nextUrl.searchParams.get("roll")||"").trim();
  if (!roll) return NextResponse.json({error:"Roll number is required."},{status:400});
  const rows=db.prepare("SELECT id,student_name,roll_number,equipment_id,quantity,borrow_date,return_date,status,created_at,returned_at,final_fine FROM requests WHERE lower(roll_number)=lower(?) ORDER BY created_at DESC").all(roll);
  return NextResponse.json(rows,{headers:{"Cache-Control":"no-store"}});
}
export async function POST(req:NextRequest) {
  let body:Record<string,unknown>;
  try { body=await req.json(); } catch { return NextResponse.json({error:"Invalid JSON body."},{status:400}); }
  const name=typeof body.studentName==="string"?body.studentName.trim():"";
  const roll=typeof body.rollNumber==="string"?body.rollNumber.trim():"";
  const item=typeof body.equipmentId==="string"?body.equipmentId:"";
  const qty=Number(body.quantity), borrow=String(body.borrowDate||""), due=String(body.returnDate||"");
  const iso=/^\d{4}-\d{2}-\d{2}$/;
  if(!name||name.length>100||!roll||roll.length>40||!item||!iso.test(borrow)||!iso.test(due)||!Number.isInteger(qty)||qty<1||qty>2)
    return NextResponse.json({error:"Check the required fields and quantity (1–2)."}, {status:422});
  if(borrow<today()) return NextResponse.json({error:"Borrow date cannot be in the past."},{status:422});
  const days=(Date.parse(due+"T00:00:00Z")-Date.parse(borrow+"T00:00:00Z"))/86400000;
  if(!Number.isInteger(days)||days<0||days>7) return NextResponse.json({error:"Return date must be within 7 days of borrowing."},{status:422});
  const equipment=db.prepare("SELECT id FROM equipment WHERE id=?").get(item);
  if(!equipment) return NextResponse.json({error:"Equipment not found."},{status:404});
  const active=db.prepare("SELECT COUNT(*) AS n FROM requests WHERE lower(roll_number)=lower(?) AND status IN ('Pending','Approved')").get(roll) as {n:number};
  if(active.n>=3) return NextResponse.json({error:"Maximum of 3 active requests reached."},{status:409});
  const duplicate=db.prepare("SELECT 1 FROM requests WHERE lower(roll_number)=lower(?) AND equipment_id=? AND status IN ('Pending','Approved')").get(roll,item);
  if(duplicate) return NextResponse.json({error:"An active request for this item already exists."},{status:409});
  if(availableUnits(item)<qty) return NextResponse.json({error:"Not enough units are currently available."},{status:409});
  const id=makeId();
  db.prepare("INSERT INTO requests(id,student_name,roll_number,equipment_id,quantity,borrow_date,return_date,status,created_at) VALUES(?,?,?,?,?,?,?,?,?)")
    .run(id,name,roll,item,qty,borrow,due,"Pending",new Date().toISOString());
  return NextResponse.json({id,status:"Pending",message:"Request submitted."},{status:201});
}
