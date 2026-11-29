import { NextRequest, NextResponse } from "next/server";
import { createRow, getRow } from "@/lib/repo";
import type { EmailMessage } from "@/lib/demo-data";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * Répond à un message depuis la boîte Hostinger (SMTP), avec les en-têtes de
 * fil (In-Reply-To / References) pour que la réponse s'affiche dans la
 * conversation côté destinataire.
 */
export async function POST(request: NextRequest) {
  const payload = (await request.json().catch(() => ({}))) as { id?: string; body?: string };
  const id = String(payload.id ?? "");
  const body = String(payload.body ?? "").trim();

  if (!id || !body) {
    return NextResponse.json({ error: "Message et contenu obligatoires" }, { status: 400 });
  }

  const email = (await getRow("emails", id)) as unknown as EmailMessage | null;
  if (!email) return NextResponse.json({ error: "Message introuvable" }, { status: 404 });

  if (!process.env.SMTP_HOST || !process.env.SMTP_PASSWORD) {
    return NextResponse.json({ error: "smtp-not-configured" }, { status: 503 });
  }

  const record = email as unknown as { messageId?: string | null; threadKey?: string | null };
  const recipient = email.isOutbound ? email.toEmail : email.fromEmail;
  const subject = /^re\s*:/i.test(email.subject) ? email.subject : `Re: ${email.subject}`;
  const from =
    process.env.MAIL_FROM ||
    (process.env.SMTP_USER ? `Maison Benali <${process.env.SMTP_USER}>` : "Maison Benali <direction@maisonbenali.com>");

  try {
    const nodemailer = await import("nodemailer");
    const port = Number(process.env.SMTP_PORT || 465);
    const transport = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port,
      secure: port === 465,
      auth:
        process.env.SMTP_USER && process.env.SMTP_PASSWORD
          ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD }
          : undefined,
      connectionTimeout: 10_000,
      greetingTimeout: 10_000,
      socketTimeout: 20_000,
    });

    const info = await transport.sendMail({
      from,
      to: recipient,
      replyTo: from,
      subject,
      text: body,
      inReplyTo: record.messageId || undefined,
      references: [record.threadKey, record.messageId].filter(Boolean) as string[],
    });

    const row = await createRow("emails", {
      fromName: "Maison Benali",
      fromEmail: process.env.SMTP_USER || "direction@maisonbenali.com",
      toEmail: recipient,
      subject,
      snippet: body.replace(/\s+/g, " ").slice(0, 120),
      body,
      status: "READ",
      provider: "hostinger",
      threadKey: record.threadKey || record.messageId || email.id,
      messageId: info.messageId || null,
      inReplyTo: record.messageId || null,
      isOutbound: true,
      receivedAt: new Date().toISOString(),
      leadId: email.leadId,
    });

    return NextResponse.json(row, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "envoi impossible";
    console.error("[inbox] réponse non envoyée :", message);
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
