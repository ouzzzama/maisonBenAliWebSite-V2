import { NextRequest, NextResponse } from "next/server";
import { markSeen } from "@/lib/imap";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

/** Marque le message comme lu dans la boîte Hostinger. */
export async function POST(request: NextRequest) {
  const payload = (await request.json().catch(() => ({}))) as { messageId?: string };
  const messageId = String(payload.messageId ?? "");
  if (!messageId) return NextResponse.json({ ok: false, error: "messageId requis" }, { status: 400 });
  const ok = await markSeen(messageId);
  return NextResponse.json({ ok });
}
