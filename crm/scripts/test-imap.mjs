/**
 * Vérifie la boîte de réception Hostinger utilisée par le CRM.
 *
 *   cd crm
 *   set -a; . ./.env.local; set +a
 *   node scripts/test-imap.mjs [nombre]
 *
 * Affiche les derniers messages (expéditeur, objet, date) sans rien modifier.
 */
import { ImapFlow } from "imapflow";

const host = process.env.IMAP_HOST || "imap.hostinger.com";
const port = Number(process.env.IMAP_PORT || 993);
const user = process.env.IMAP_USER || process.env.SMTP_USER;
const pass = process.env.IMAP_PASSWORD || process.env.SMTP_PASSWORD;

if (!user || !pass) {
  console.error("Manquant : IMAP_USER / IMAP_PASSWORD (ou SMTP_USER / SMTP_PASSWORD).");
  process.exit(1);
}

const limit = Number(process.argv[2] || 5);
const client = new ImapFlow({
  host,
  port,
  secure: port === 993,
  auth: { user, pass },
  logger: false,
  tls: { rejectUnauthorized: false },
});

try {
  await client.connect();
  console.log(`Connexion IMAP OK → ${user} @ ${host}:${port}`);

  const lock = await client.getMailboxLock("INBOX");
  try {
    const total = client.mailbox.exists;
    console.log(`Boîte de réception : ${total} message(s)`);
    if (total > 0) {
      const from = Math.max(1, total - limit + 1);
      for await (const message of client.fetch(`${from}:*`, { envelope: true, flags: true })) {
        const env = message.envelope || {};
        const fromAddress = env.from?.[0]?.address || "?";
        const seen = message.flags && [...message.flags].includes("\\Seen") ? "lu" : "non lu";
        console.log(`- [${seen}] ${env.date?.toISOString?.() || ""} ${fromAddress} — ${env.subject || "(sans objet)"}`);
      }
    }
  } finally {
    lock.release();
  }
} catch (error) {
  console.error("ÉCHEC :", error.message);
  if (/AUTHENTICATIONFAILED|Invalid credentials|LOGIN failed/i.test(error.message)) {
    console.error("→ Vérifiez IMAP_USER et le mot de passe de la boîte (hPanel → E-mails).");
  }
  process.exit(1);
} finally {
  try {
    await client.logout();
  } catch {
    /* ignore */
  }
}
