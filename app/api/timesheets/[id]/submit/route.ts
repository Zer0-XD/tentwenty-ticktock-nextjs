import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { db } from "@/lib/db";

export async function POST(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;

  const ts = await db.timesheets.findById(id);
  if (!ts || ts.user_id !== session.user.id) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  if (ts.status !== "incomplete") {
    return NextResponse.json({ error: "Already submitted" }, { status: 400 });
  }

  await db.timesheets.updateStatus(id, "incomplete");
  return NextResponse.json({ success: true });
}
