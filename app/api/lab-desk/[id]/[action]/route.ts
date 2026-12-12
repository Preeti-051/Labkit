import { NextResponse } from "next/server";
import { db, availableUnits, today } from "@/lib/db";

export const runtime = "nodejs";
function daysLate(due: string, now: string) {
  return Math.max(0, Math.floor((Date.parse(`${now}T00:00:00Z`) - Date.parse(`${due}T00:00:00Z`)) / 86_400_000));
}

export async function POST(_req: Request, { params }: { params: Promise<{ id: string; action: string }> }) {
  const { id, action } = await params;
  const row = db.prepare("SELECT * FROM requests WHERE id=?").get(id) as
    { id: string; equipment_id: string; quantity: number; return_date: string; status: string } | undefined;
  if (!row) return NextResponse.json({ error: "Request not found." }, { status: 404 });

  if (action === "approve") {
    if (row.status !== "Pending") {
      return NextResponse.json({ error: "Only pending requests can be approved." }, { status: 409 });
    }
    const approveRequest = db.transaction(() => {
      const fresh = db.prepare("SELECT * FROM requests WHERE id=?").get(id) as typeof row;
      if (!fresh || fresh.status !== "Pending") throw new Error("Request status changed. Refresh and retry.");
      if (availableUnits(fresh.equipment_id) < fresh.quantity) {
        throw new Error("Insufficient stock. Request remains pending.");
      }
      db.prepare("UPDATE requests SET status='Approved' WHERE id=? AND status='Pending'").run(id);
    });
    try {
      approveRequest.immediate();
    } catch (error) {
      return NextResponse.json(
        { error: error instanceof Error ? error.message : "Approval failed." },
        { status: 409 },
      );
    }
    return NextResponse.json({ ok: true, status: "Approved", message: "Request approved. Stock has been reserved." });
  }

  if (action === "reject" && row.status === "Pending") {
    db.prepare("UPDATE requests SET status='Rejected' WHERE id=? AND status='Pending'").run(id);
    return NextResponse.json({ ok: true, status: "Rejected", message: "Request rejected." });
  }

  if (action === "return" && row.status === "Approved") {
    const now = today();
    const fine = daysLate(row.return_date, now) * 10;
    db.prepare("UPDATE requests SET status='Returned',returned_at=?,final_fine=? WHERE id=? AND status='Approved'").run(now, fine, id);
    return NextResponse.json({ ok: true, status: "Returned", fine, message: `Item returned. Final fine: ₹${fine}.` });
  }

  return NextResponse.json({ error: "This action is not allowed for the current request status." }, { status: 409 });
}
