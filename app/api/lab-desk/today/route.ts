import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

export const runtime = "nodejs";
function isRealDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export async function PUT(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }
  const date = (body as { date?: unknown })?.date;
  if (typeof date !== "string" || !isRealDate(date)) {
    return NextResponse.json({ error: "Provide a real calendar date." }, { status: 422 });
  }
  db.prepare("UPDATE settings SET value=? WHERE key='today'").run(date);
  return NextResponse.json({ today: date, message: "Demo date updated." });
}
