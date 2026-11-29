"use client";

import * as React from "react";
import {
  Archive,
  ArrowLeft,
  Inbox as InboxIcon,
  MailOpen,
  RefreshCw,
  Reply,
  Send,
  UserPlus,
} from "lucide-react";
import { PageHeader } from "@/components/admin/page-header";
import { useCollection } from "@/components/admin/use-collection";
import { StatusBadge, Pill } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/field";
import { EMAIL_STATUS_LABEL, cn, formatDateTime, initials } from "@/lib/utils";
import type { EmailMessage } from "@/lib/demo-data";

const TABS = [
  { key: "", label: "Tous" },
  { key: "UNREAD", label: "Non lus" },
  { key: "READ", label: "Lus" },
  { key: "ARCHIVED", label: "Archivés" },
  { key: "CONVERTED", label: "Convertis" },
];

/* Feuille de style minimale injectée autour du HTML du message : on garde la
   mise en forme d'origine de l'expéditeur, sans hériter du CRM (et sans les
   barres de défilement). */
const EMAIL_STYLE = `
  html, body { margin: 0; padding: 0; background: #fff; }
  body { font: 13px/1.55 -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; color: #122b43; overflow-wrap: anywhere; }
  img { max-width: 100% !important; height: auto !important; }
  table { max-width: 100% !important; }
  a { color: #ef453b; }
  * { scrollbar-width: none; }
  ::-webkit-scrollbar { width: 0; height: 0; }
`;

function wrapEmailHtml(html: string): string {
  return `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><base target="_blank"><style>${EMAIL_STYLE}</style></head><body>${html}</body></html>`;
}

/**
 * Corps du message tel qu'il apparaît dans la webmail Hostinger : le HTML
 * d'origine est rendu dans une iframe isolée (aucun script autorisé), dont la
 * hauteur suit le contenu. Les messages sans version HTML restent en texte.
 */
function EmailBody({ message }: { message: EmailMessage }) {
  const frame = React.useRef<HTMLIFrameElement>(null);
  const [height, setHeight] = React.useState(220);

  const srcDoc = React.useMemo(
    () => (message.html ? wrapEmailHtml(message.html) : null),
    [message.html]
  );

  const fit = React.useCallback(() => {
    const doc = frame.current?.contentDocument;
    if (!doc) return;
    setHeight(Math.min(Math.max(doc.documentElement.scrollHeight, 140), 1600));
  }, []);

  const handleLoad = React.useCallback(() => {
    fit();
    // Les images distantes arrivent après le premier rendu : on réajuste.
    window.setTimeout(fit, 400);
    window.setTimeout(fit, 1400);
  }, [fit]);

  if (!srcDoc) {
    return (
      <p className="whitespace-pre-line text-[13px] leading-relaxed text-ink/80">{message.body}</p>
    );
  }

  return (
    <iframe
      ref={frame}
      title={`Message de ${message.fromName ?? message.fromEmail}`}
      srcDoc={srcDoc}
      onLoad={handleLoad}
      sandbox="allow-same-origin allow-popups allow-popups-to-escape-sandbox"
      className="w-full rounded-xl border border-ink/8 bg-white"
      style={{ height }}
    />
  );
}

export function InboxView({ initial }: { initial: EmailMessage[] }) {
  const emails = useCollection<EmailMessage>("/api/emails", initial);
  const [tab, setTab] = React.useState("");
  const [query, setQuery] = React.useState("");
  const [selectedId, setSelectedId] = React.useState<string | null>(initial[0]?.id ?? null);
  const [reply, setReply] = React.useState("");
  const [sending, setSending] = React.useState(false);
  const [syncing, setSyncing] = React.useState(false);
  const [syncMessage, setSyncMessage] = React.useState<string | null>(null);

  const sorted = React.useMemo(
    () =>
      [...emails.items].sort((a, b) => String(b.receivedAt).localeCompare(String(a.receivedAt))),
    [emails.items]
  );

  const filtered = React.useMemo(() => {
    const term = query.trim().toLowerCase();
    return sorted.filter((email) => {
      if (tab && email.status !== tab) return false;
      if (!term) return true;
      return [email.subject, email.fromName, email.fromEmail, email.snippet]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
        .includes(term);
    });
  }, [sorted, tab, query]);

  const selected = emails.items.find((email) => email.id === selectedId) ?? null;

  const openMessage = async (email: EmailMessage) => {
    setSelectedId(email.id);
    if (email.status !== "UNREAD") return;
    await emails.update(email.id, { status: "READ", readAt: new Date().toISOString() });
    // Le message devient aussi « lu » dans la boîte Hostinger.
    if (email.messageId) {
      void fetch("/api/inbox/seen", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messageId: email.messageId }),
      }).catch(() => null);
    }
  };

  const sync = async () => {
    setSyncing(true);
    setSyncMessage(null);
    try {
      const response = await fetch("/api/inbox/sync", { method: "POST" });
      const data = (await response.json().catch(() => ({}))) as {
        ok?: boolean;
        created?: number;
        scanned?: number;
        error?: string;
      };
      if (!response.ok || !data.ok) {
        setSyncMessage(
          data.error === "imap-not-configured"
            ? "Boîte IMAP non configurée : renseignez IMAP_PASSWORD (ou SMTP_PASSWORD) dans crm/.env.local."
            : `Synchronisation impossible : ${data.error ?? response.status}`
        );
      } else {
        await emails.refresh();
        setSyncMessage(
          data.created
            ? `${data.created} nouveau(x) message(s) sur ${data.scanned ?? 0} relevés.`
            : `${data.scanned ?? 0} message(s) à jour.`
        );
      }
    } catch (cause) {
      setSyncMessage(String(cause));
    } finally {
      setSyncing(false);
    }
  };

  const setStatus = async (email: EmailMessage, status: string) => {
    await emails.update(email.id, { status });
  };

  const convert = async (email: EmailMessage) => {
    const response = await fetch(`/api/emails/${email.id}/convert`, { method: "POST" });
    if (response.ok) {
      await emails.update(email.id, { status: "CONVERTED" });
    }
  };

  const sendReply = async () => {
    if (!selected || !reply.trim()) return;
    setSending(true);
    setSyncMessage(null);
    try {
      const response = await fetch("/api/inbox/reply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: selected.id, body: reply }),
      });
      if (!response.ok) {
        const data = (await response.json().catch(() => ({}))) as { error?: string };
        setSyncMessage(`Envoi impossible : ${data.error ?? response.status}`);
        return;
      }
      const created = (await response.json()) as EmailMessage;
      setReply("");
      setSelectedId(created.id);
      await emails.refresh();
    } catch (cause) {
      setSyncMessage(String(cause));
    } finally {
      setSending(false);
    }
  };

  const thread = selected
    ? sorted.filter(
        (email) =>
          email.threadKey && selected.threadKey && email.threadKey === selected.threadKey
      )
    : [];

  return (
    <div className="animate-in">
      <PageHeader
        eyebrow="Communication"
        title="Boîte de réception"
        description="Boîte Hostinger (IMAP / SMTP) : messages relevés, répondus et convertibles en lead depuis le CRM."
        actions={
          <div className="flex items-center gap-2">
            <Pill className="bg-white px-3 py-1.5 text-[11px] text-ink/60 ring-1 ring-ink/10">
              {emails.items.filter((email) => email.status === "UNREAD").length} non lus
            </Pill>
            <Button variant="ghost" size="sm" onClick={sync} disabled={syncing}>
              <RefreshCw className={cn("size-3.5", syncing && "animate-spin")} />
              {syncing ? "Synchronisation…" : "Synchroniser"}
            </Button>
          </div>
        }
      />

      {syncMessage ? (
        <p className="mb-3 rounded-2xl bg-ink/5 px-3 py-2 text-[11.5px] text-ink/60">{syncMessage}</p>
      ) : null}

      {/* Une seule forme : sur grand écran la carte garde une hauteur fixe, la
          liste et le lecteur défilent chacun dans leur colonne. */}
      <div className="grid min-w-0 gap-4 lg:h-[calc(100dvh_-_230px)] lg:min-h-[520px] lg:grid-cols-[360px_minmax(0,1fr)]">
        <div className="flex min-h-0 min-w-0 flex-col overflow-hidden rounded-3xl border border-ink/8 bg-white shadow-[0_2px_10px_rgba(18,43,67,0.04)]">
          <div className="shrink-0 border-b border-ink/8 p-3">
            <div className="relative">
              <Input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Rechercher un email…"
                className="h-9 pl-3 text-[12.5px]"
                aria-label="Rechercher un email"
              />
            </div>
            <div className="mt-2 flex flex-wrap gap-1">
              {TABS.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setTab(item.key)}
                  className={cn(
                    "rounded-full px-2.5 py-1 text-[11px] font-medium transition",
                    tab === item.key
                      ? "bg-ink text-white"
                      : "bg-ink/4 text-ink/60 hover:bg-ink/8"
                  )}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <ul className="max-h-[620px] min-h-0 min-w-0 flex-1 divide-y divide-ink/5 overflow-y-auto overflow-x-hidden lg:max-h-none">
            {filtered.length === 0 ? (
              <li className="px-4 py-10 text-center text-[12.5px] text-muted">
                Aucun message dans cette vue.
              </li>
            ) : (
              filtered.map((email) => (
                <li key={email.id}>
                  <button
                    type="button"
                    onClick={() => openMessage(email)}
                    className={cn(
                      "w-full px-3.5 py-3 text-left transition hover:bg-cream/70",
                      selectedId === email.id && "bg-cream"
                    )}
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className={cn(
                          "grid size-8 shrink-0 place-items-center rounded-full text-[10.5px] font-semibold",
                          email.isOutbound
                            ? "bg-ink text-white"
                            : "bg-ink/8 text-ink/70"
                        )}
                      >
                        {initials(email.fromName ?? email.fromEmail)}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[12.5px] font-semibold text-ink">
                          {email.isOutbound ? `À : ${email.toEmail}` : email.fromName ?? email.fromEmail}
                        </span>
                        <span className="block truncate text-[11px] text-muted">
                          {email.subject}
                        </span>
                      </span>
                      {email.status === "UNREAD" ? (
                        <span className="size-2 shrink-0 rounded-full bg-coral" />
                      ) : null}
                    </div>
                    <div className="mt-1.5 flex items-center gap-2 pl-10">
                      <span className="truncate text-[11px] text-ink/45">{email.snippet}</span>
                    </div>
                    <div className="mt-1.5 flex items-center gap-2 pl-10">
                      <span className="text-[10px] text-ink/35">
                        {formatDateTime(email.receivedAt)}
                      </span>
                      <StatusBadge
                        status={email.status}
                        label={EMAIL_STATUS_LABEL[email.status]}
                        className="ml-auto"
                      />
                    </div>
                  </button>
                </li>
              ))
            )}
          </ul>
        </div>

        <div className="flex min-h-0 min-w-0 flex-col overflow-hidden rounded-3xl border border-ink/8 bg-white shadow-[0_2px_10px_rgba(18,43,67,0.04)]">
          {selected ? (
            <div className="flex h-full min-h-0 min-w-0 flex-col">
              <div className="shrink-0 border-b border-ink/8 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="truncate text-[15px] font-semibold text-ink">
                      {selected.subject}
                    </h2>
                    <p className="mt-1 text-[11.5px] text-muted">
                      {selected.isOutbound ? "Envoyé à" : "De"} {selected.fromName ?? selected.fromEmail}{" "}
                      &lt;{selected.isOutbound ? selected.toEmail : selected.fromEmail}&gt; ·{" "}
                      {formatDateTime(selected.receivedAt)}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      title="Marquer comme lu"
                      onClick={() => setStatus(selected, "READ")}
                      className="grid size-8 place-items-center rounded-lg text-ink/50 transition hover:bg-ink/5 hover:text-ink"
                    >
                      <MailOpen className="size-4" />
                    </button>
                    <button
                      type="button"
                      title="Archiver"
                      onClick={() => setStatus(selected, "ARCHIVED")}
                      className="grid size-8 place-items-center rounded-lg text-ink/50 transition hover:bg-ink/5 hover:text-ink"
                    >
                      <Archive className="size-4" />
                    </button>
                    <button
                      type="button"
                      title="Convertir en lead"
                      onClick={() => convert(selected)}
                      className="grid size-8 place-items-center rounded-lg text-emerald-600 transition hover:bg-emerald-50"
                    >
                      <UserPlus className="size-4" />
                    </button>
                  </div>
                </div>
                <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                  <StatusBadge
                    status={selected.status}
                    label={EMAIL_STATUS_LABEL[selected.status]}
                  />
                  <Pill className="bg-ink/5 text-ink/55">{selected.provider}</Pill>
                  {selected.leadId ? (
                    <Pill className="bg-coral/10 text-coral">Lead lié</Pill>
                  ) : null}
                </div>
              </div>

              <div className="min-h-0 min-w-0 flex-1 space-y-4 overflow-y-auto overflow-x-hidden p-4">
                {(thread.length > 1 ? thread : [selected]).map((message) => (
                  <article
                    key={message.id}
                    className={cn(
                      "rounded-2xl border p-4",
                      message.isOutbound
                        ? "border-ink/8 bg-cream/70"
                        : "border-ink/8 bg-white"
                    )}
                  >
                    <div className="mb-2 flex items-center gap-2 text-[11px] text-ink/45">
                      <span className="font-semibold text-ink/70">
                        {message.isOutbound ? "Maison Benali" : message.fromName ?? message.fromEmail}
                      </span>
                      <span>·</span>
                      <span>{formatDateTime(message.receivedAt)}</span>
                      {message.isOutbound ? <Pill>Réponse</Pill> : null}
                    </div>
                    <EmailBody message={message} />
                  </article>
                ))}
              </div>

              <div className="shrink-0 border-t border-ink/8 p-4">
                <div className="mb-2 flex items-center gap-2 text-[11.5px] text-ink/50">
                  <Reply className="size-3.5" />
                  Répondre à {selected.fromEmail}
                </div>
                <Textarea
                  value={reply}
                  onChange={(event) => setReply(event.target.value)}
                  placeholder="Votre réponse…"
                  className="min-h-[92px]"
                />
                <div className="mt-2 flex min-w-0 items-center justify-between gap-3">
                  <p className="min-w-0 text-[10.5px] text-ink/40">
                    Envoyé depuis direction@maisonbenali.com via Hostinger (SMTP) et enregistré dans le fil.
                  </p>
                  <Button
                    variant="coral"
                    size="sm"
                    onClick={sendReply}
                    disabled={!reply.trim() || sending}
                  >
                    <Send className="size-3.5" /> Envoyer
                  </Button>
                </div>
              </div>
            </div>
          ) : (
            <div className="grid h-full min-h-0 place-items-center overflow-y-auto p-8 text-center lg:min-h-[320px]">
              <div>
                <InboxIcon className="mx-auto mb-3 size-8 text-ink/20" />
                <p className="text-[13px] font-medium text-ink/60">Sélectionnez un message</p>
                <p className="mt-1 text-[11.5px] text-muted">
                  Le fil complet, les actions et la réponse s&apos;affichent ici.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      <p className="mt-3 flex items-center gap-1.5 text-[11px] text-ink/40 lg:hidden">
        <ArrowLeft className="size-3" /> Faites défiler pour changer de message.
      </p>
    </div>
  );
}
