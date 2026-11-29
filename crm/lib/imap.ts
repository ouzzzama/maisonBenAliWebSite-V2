import { createRow, listRows, updateRow } from "./repo";
import type { EmailMessage } from "./demo-data";

/**
 * Boîte Hostinger : lecture IMAP (boîte de réception du CRM) + envoi SMTP.
 *
 * Les identifiants par défaut sont ceux de la boîte d'envoi déjà configurée
 * (SMTP_USER / SMTP_PASSWORD), car Hostinger utilise le même couple
 * adresse / mot de passe pour IMAP et SMTP. Les variables IMAP_* permettent de
 * pointer une autre boîte si besoin.
 */

const host = () => process.env.IMAP_HOST || "imap.hostinger.com";
const port = () => Number(process.env.IMAP_PORT || 993);
const user = () => process.env.IMAP_USER || process.env.SMTP_USER || "";
const password = () => process.env.IMAP_PASSWORD || process.env.SMTP_PASSWORD || "";
const inboxFolder = () => process.env.IMAP_INBOX || "INBOX";

export function isImapConfigured(): boolean {
  return Boolean(user() && password());
}

export function imapTarget(): string {
  return `${user()} @ ${host()}:${port()}`;
}

/* eslint-disable @typescript-eslint/no-explicit-any */
async function connect() {
  const { ImapFlow } = await import("imapflow");
  const client = new ImapFlow({
    host: host(),
    port: port(),
    secure: port() === 993,
    auth: { user: user(), pass: password() },
    logger: false,
    tls: { rejectUnauthorized: false },
  } as any);
  await client.connect();
  return client;
}

function plain(body: string): string {
  return body
    .replace(/\r\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function snippetOf(text: string): string {
  return text.replace(/\s+/g, " ").trim().slice(0, 120);
}

/* Les images jointes référencées en cid: sont converties en data URI, sinon
   elles s'affichent en carré vide dans le corps HTML du message. */
function inlineImages(html: string, attachments: any[]): string {
  let out = html;
  let budget = 4 * 1024 * 1024;
  for (const file of attachments || []) {
    const cid = String(file?.cid ?? file?.contentId ?? "").replace(/^<|>$/g, "");
    if (!cid || !file?.content) continue;
    const type = String(file.contentType ?? "");
    if (type && !type.startsWith("image/")) continue;
    const size = Number(file.size ?? file.content.length ?? 0);
    if (size > 900 * 1024 || size > budget) continue;
    budget -= size;
    const data = `data:${type || "image/png"};base64,${Buffer.from(file.content).toString("base64")}`;
    out = out.split(`cid:${cid}`).join(data).split(`cid:${encodeURIComponent(cid)}`).join(data);
  }
  return out;
}

function htmlOf(parsed: { html?: string | false; attachments?: unknown }): string | null {
  if (typeof parsed.html !== "string" || !parsed.html.trim()) return null;
  return inlineImages(parsed.html, (parsed.attachments as unknown[]) || []);
}

export type SyncResult = {
  ok: boolean;
  scanned: number;
  created: number;
  read: number;
  /** Messages déjà connus dont le corps HTML a été récupéré après coup. */
  backfilled?: number;
  error?: string;
  target?: string;
};

/**
 * Récupère les derniers messages de la boîte Hostinger et les enregistre dans
 * le CRM. Les messages déjà connus sont seulement resynchronisés (drapeau lu).
 */
export async function syncInbox(limit = 30): Promise<SyncResult> {
  if (!isImapConfigured()) {
    return { ok: false, scanned: 0, created: 0, read: 0, error: "imap-not-configured" };
  }

  const client = await connect();
  const result: SyncResult = {
    ok: true,
    scanned: 0,
    created: 0,
    read: 0,
    backfilled: 0,
    target: imapTarget(),
  };

  try {
    const lock = await client.getMailboxLock(inboxFolder());
    try {
      const exists = Number(client.mailbox && "exists" in client.mailbox ? client.mailbox.exists : 0);
      if (!exists) return result;

      const from = Math.max(1, exists - limit + 1);
      const known = new Map<string, EmailMessage>();
      for (const row of (await listRows("emails")) as unknown as EmailMessage[]) {
        const key = (row as unknown as { messageId?: string | null }).messageId;
        if (key) known.set(key, row);
      }

      const headers: { uid: number; seen: boolean; messageId?: string }[] = [];
      for await (const message of client.fetch(
        `${from}:*`,
        { uid: true, flags: true, envelope: true },
        { uid: false }
      )) {
        const envelope = (message as any).envelope ?? {};
        headers.push({
          uid: Number((message as any).uid),
          seen: Boolean((message as any).flags && [...(message as any).flags].includes("\\Seen")),
          messageId: String(envelope.messageId || "").trim() || undefined,
        });
      }
      result.scanned = headers.length;

      const { simpleParser } = await import("mailparser");

      for (const header of headers) {
        const already = header.messageId ? known.get(header.messageId) : undefined;

        if (already) {
          // Le statut reste piloté par le CRM (archivé / converti), mais un
          // message lu depuis un autre client devient lu ici aussi.
          if (header.seen && already.status === "UNREAD") {
            await updateRow("emails", already.id, { status: "READ" });
            result.read += 1;
          }
          // Messages synchronisés avant le rendu HTML : on récupère le corps
          // d'origine une fois, par petits lots pour ne pas ralentir la synchro.
          if (!already.html && (result.backfilled ?? 0) < 12) {
            const full = await client.fetchOne(String(header.uid), { source: true }, { uid: true });
            const source = (full as any)?.source as Buffer | undefined;
            if (source) {
              const parsed = await simpleParser(source);
              const html = htmlOf(parsed);
              if (html) {
                await updateRow("emails", already.id, { html });
                result.backfilled = (result.backfilled ?? 0) + 1;
              }
            }
          }
          continue;
        }

        const full = await client.fetchOne(String(header.uid), { source: true }, { uid: true });
        const source = (full as any)?.source as Buffer | undefined;
        if (!source) continue;

        const parsed = await simpleParser(source);
        const text = plain(
          parsed.text ||
            (typeof parsed.html === "string" ? parsed.html.replace(/<[^>]+>/g, " ") : "") ||
            ""
        );

        const fromValue = parsed.from?.value?.[0];
        const fromAddress = fromValue?.address || user();
        const fromName = fromValue?.name || null;
        const toValue = Array.isArray(parsed.to) ? parsed.to[0]?.value?.[0]?.address : parsed.to?.value?.[0]?.address;
        const references = Array.isArray(parsed.references)
          ? parsed.references
          : parsed.references
            ? [parsed.references]
            : [];

        await createRow("emails", {
          fromName,
          fromEmail: fromAddress,
          toEmail: toValue || user(),
          subject: parsed.subject || "(sans objet)",
          snippet: snippetOf(text),
          body: text || "(message vide)",
          html: htmlOf(parsed),
          status: header.seen ? "READ" : "UNREAD",
          provider: "imap",
          threadKey: references[0] || parsed.inReplyTo || header.messageId || null,
          messageId: header.messageId || parsed.messageId || null,
          inReplyTo: parsed.inReplyTo || null,
          isOutbound: false,
          receivedAt: (parsed.date || new Date()).toISOString(),
          readAt: header.seen ? new Date().toISOString() : null,
        });

        result.created += 1;
      }
    } finally {
      lock.release();
    }
  } catch (error) {
    result.ok = false;
    result.error = error instanceof Error ? error.message : "imap-error";
  } finally {
    try {
      await client.logout();
    } catch {
      /* déconnexion best effort */
    }
  }

  return result;
}

/** Marque le message comme lu dans la boîte Hostinger (\Seen). */
export async function markSeen(messageId: string): Promise<boolean> {
  if (!isImapConfigured() || !messageId) return false;
  const client = await connect();
  try {
    const lock = await client.getMailboxLock(inboxFolder());
    try {
      const uids = await client.search({ header: { "message-id": messageId } }, { uid: true });
      if (!Array.isArray(uids) || uids.length === 0) return false;
      await client.messageFlagsAdd(uids, ["\\Seen"], { uid: true });
      return true;
    } finally {
      lock.release();
    }
  } catch {
    return false;
  } finally {
    try {
      await client.logout();
    } catch {
      /* best effort */
    }
  }
}
/* eslint-enable @typescript-eslint/no-explicit-any */
