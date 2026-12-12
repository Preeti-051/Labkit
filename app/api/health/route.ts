import { NextResponse } from "next/server";
import { db, today } from "@/lib/db";

export const runtime = "nodejs";
export async function GET() {
  const result = db.prepare("SELECT COUNT(*) AS equipment FROM equipment").get() as { equipment: number };
  return NextResponse.json(
    {
      ok: true,
      app: "LabKit",
      database: "sqlite",
      persistence: process.env.VERCEL ? "ephemeral-preview" : "local-file",
      equipment: result.equipment,
      today: today(),
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
