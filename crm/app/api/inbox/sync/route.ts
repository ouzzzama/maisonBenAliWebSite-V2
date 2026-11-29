import { NextResponse } from "next/server";
import { imapTarget, isImapConfigured, syncInbox } from "@/lib/imap";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/** Relève la boîte Hostinger (IMAP) et enregistre les nouveaux messages. */
export async function POST() {
  if (!isImapConfigured()) {
    return NextResponse.json(
      { ok: false, error: "imap-not-configured", target: imapTarget() },
      { status: 503 }
    );
  }

  const result = await syncInbox(30);
  return NextResponse.json(result, { status: result.ok ? 200 : 502 });
}
