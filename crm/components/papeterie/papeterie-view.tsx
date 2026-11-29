"use client";

import * as React from "react";
import {
  Banknote,
  Check,
  Copy,
  Download,
  FileSignature,
  FileText,
  FolderOpen,
  Image as ImageIcon,
  Loader2,
  Pencil,
  Plus,
  Printer,
  Receipt,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { PageHeader } from "@/components/admin/page-header";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input, Label, Select, Textarea } from "@/components/ui/field";
import type { PaperDoc, PaperDocItem, PaperFile, PaperProfile } from "@/lib/demo-data";
import { cn } from "@/lib/utils";

const KINDS = [
  { value: "FACTURE", label: "Facture", prefix: "FA" },
  { value: "DEVIS", label: "Devis", prefix: "DV" },
  { value: "CONTRAT", label: "Contrat de réservation", prefix: "CT" },
  { value: "RECU", label: "Reçu de paiement", prefix: "RC" },
  { value: "ATTESTATION", label: "Attestation", prefix: "AT" },
  { value: "BON", label: "Bon de commande", prefix: "BC" },
];

const STATUSES = [
  { value: "DRAFT", label: "Brouillon" },
  { value: "SENT", label: "Envoyé" },
  { value: "PAID", label: "Payé" },
];

const FILE_CATEGORIES = [
  { value: "LOGO", label: "Logo" },
  { value: "TAMPON", label: "Tampon / signature" },
  { value: "FORMULAIRE", label: "Formulaire" },
  { value: "MODELE", label: "Modèle" },
  { value: "DOCUMENT", label: "Document" },
];

const kindLabel = (value: string) => KINDS.find((kind) => kind.value === value)?.label ?? value;
const statusLabel = (value: string) => STATUSES.find((status) => status.value === value)?.label ?? value;

const money = (value: number) =>
  new Intl.NumberFormat("fr-FR", { style: "currency", currency: "MAD", maximumFractionDigits: 2 }).format(
    Number.isFinite(value) ? value : 0
  );

const shortDate = (value?: string | null) =>
  value ? new Date(value).toLocaleDateString("fr-FR", { day: "2-digit", month: "2-digit", year: "numeric" }) : "—";

const toInputDate = (value?: string | null) => (value ? new Date(value).toISOString().slice(0, 10) : "");

const itemsTotal = (items: PaperDocItem[]) =>
  items.reduce((sum, item) => sum + (Number(item.qty) || 0) * (Number(item.price) || 0), 0);

const docTotals = (doc: { items: PaperDocItem[]; taxRate: number }) => {
  const ht = itemsTotal(doc.items ?? []);
  const tax = (ht * (Number(doc.taxRate) || 0)) / 100;
  return { ht, tax, ttc: ht + tax };
};

const emptyItem: PaperDocItem = { label: "", qty: 1, price: 0 };

type Draft = {
  kind: string;
  number: string;
  status: string;
  clientName: string;
  clientEmail: string;
  clientAddress: string;
  subject: string;
  items: PaperDocItem[];
  taxRate: number;
  notes: string;
  issueDate: string;
  dueDate: string;
};

const emptyDraft = (): Draft => ({
  kind: "FACTURE",
  number: "",
  status: "DRAFT",
  clientName: "",
  clientEmail: "",
  clientAddress: "",
  subject: "",
  items: [{ ...emptyItem }],
  taxRate: 20,
  notes: "",
  issueDate: new Date().toISOString().slice(0, 10),
  dueDate: "",
});

const inputDate = (value: string) => (value ? new Date(`${value}T12:00:00`).toISOString() : null);

export function PapeterieView({
  initialDocs,
  initialFiles,
  initialProfile,
}: {
  initialDocs: PaperDoc[];
  initialFiles: PaperFile[];
  initialProfile: PaperProfile;
}) {
  const [docs, setDocs] = React.useState<PaperDoc[]>(initialDocs);
  const [files, setFiles] = React.useState<PaperFile[]>(initialFiles);
  const [profile, setProfile] = React.useState<PaperProfile>(initialProfile);

  const [kindFilter, setKindFilter] = React.useState("ALL");
  const [editorOpen, setEditorOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<PaperDoc | null>(null);
  const [draft, setDraft] = React.useState<Draft>(emptyDraft);
  const [savingDoc, setSavingDoc] = React.useState(false);

  const [previewDoc, setPreviewDoc] = React.useState<PaperDoc | null>(null);

  const [uploadCategory, setUploadCategory] = React.useState("DOCUMENT");
  const [uploading, setUploading] = React.useState(false);
  const [uploadError, setUploadError] = React.useState<string | null>(null);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const [profileDraft, setProfileDraft] = React.useState<PaperProfile>(initialProfile);
  const [savingProfile, setSavingProfile] = React.useState(false);
  const [profileSaved, setProfileSaved] = React.useState(false);
  const [notice, setNotice] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  const flash = (message: string) => {
    setNotice(message);
    window.setTimeout(() => setNotice(null), 2400);
  };

  /* --- documents -------------------------------------------------------- */

  const filteredDocs = React.useMemo(
    () => (kindFilter === "ALL" ? docs : docs.filter((doc) => doc.kind === kindFilter)),
    [docs, kindFilter]
  );

  const stats = React.useMemo(() => {
    const invoices = docs.filter((doc) => doc.kind === "FACTURE");
    const quoted = docs.filter((doc) => doc.kind === "DEVIS");
    const billed = invoices.reduce((sum, doc) => sum + docTotals(doc).ttc, 0);
    return { invoices: invoices.length, quoted: quoted.length, billed, files: files.length };
  }, [docs, files]);

  function openCreate() {
    setEditing(null);
    setDraft(emptyDraft());
    setEditorOpen(true);
  }

  function openEdit(doc: PaperDoc) {
    setEditing(doc);
    setDraft({
      kind: doc.kind,
      number: doc.number,
      status: doc.status,
      clientName: doc.clientName,
      clientEmail: doc.clientEmail,
      clientAddress: doc.clientAddress,
      subject: doc.subject,
      items: doc.items?.length ? doc.items : [{ ...emptyItem }],
      taxRate: doc.taxRate,
      notes: doc.notes,
      issueDate: toInputDate(doc.issueDate),
      dueDate: toInputDate(doc.dueDate),
    });
    setEditorOpen(true);
  }

  function setDraftField<K extends keyof Draft>(key: K, value: Draft[K]) {
    setDraft((current) => ({ ...current, [key]: value }));
  }

  const setItem = (index: number, field: keyof PaperDocItem, value: string) => {
    setDraft((current) => ({
      ...current,
      items: current.items.map((item, i) =>
        i === index
          ? { ...item, [field]: field === "label" ? value : Number(value.replace(",", ".")) || 0 }
          : item
      ),
    }));
  };

  async function saveDoc() {
    setSavingDoc(true);
    setError(null);
    const payload = {
      kind: draft.kind,
      number: draft.number.trim(),
      status: draft.status,
      clientName: draft.clientName,
      clientEmail: draft.clientEmail,
      clientAddress: draft.clientAddress,
      subject: draft.subject,
      items: draft.items.filter((item) => item.label.trim() || Number(item.price) > 0),
      taxRate: Number(draft.taxRate) || 0,
      notes: draft.notes,
      issueDate: inputDate(draft.issueDate),
      dueDate: inputDate(draft.dueDate),
    };
    try {
      const response = await fetch(editing ? `/api/paper-docs/${editing.id}` : "/api/paper-docs", {
        method: editing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!response.ok) throw new Error(await response.text());
      const saved = (await response.json()) as PaperDoc;
      setDocs((current) =>
        editing ? current.map((doc) => (doc.id === saved.id ? saved : doc)) : [saved, ...current]
      );
      setEditorOpen(false);
      flash(editing ? "Document mis à jour" : "Document créé");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Enregistrement impossible");
    } finally {
      setSavingDoc(false);
    }
  }

  async function removeDoc(doc: PaperDoc) {
    if (!window.confirm(`Supprimer ${kindLabel(doc.kind).toLowerCase()} ${doc.number} ?`)) return;
    const response = await fetch(`/api/paper-docs/${doc.id}`, { method: "DELETE" });
    if (response.ok) {
      setDocs((current) => current.filter((entry) => entry.id !== doc.id));
      flash("Document supprimé");
    }
  }

  async function markPaid(doc: PaperDoc) {
    const response = await fetch(`/api/paper-docs/${doc.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: doc.status === "PAID" ? "SENT" : "PAID" }),
    });
    if (!response.ok) return;
    const saved = (await response.json()) as PaperDoc;
    setDocs((current) => current.map((entry) => (entry.id === saved.id ? saved : entry)));
  }

  /* --- fichiers --------------------------------------------------------- */

  async function uploadFile(file: File, category = uploadCategory) {
    setUploadError(null);
    setUploading(true);
    try {
      const form = new FormData();
      form.append("file", file);
      const uploaded = await fetch("/api/upload", { method: "POST", body: form });
      const payload = await uploaded.json();
      if (!uploaded.ok) throw new Error(payload.error ?? "Envoi impossible");

      const created = await fetch("/api/paper-files", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: file.name.replace(/\.[^.]+$/, ""),
          category,
          url: payload.url,
          mime: file.type,
          size: file.size,
          notes: "",
        }),
      });
      if (!created.ok) throw new Error(await created.text());
      const saved = (await created.json()) as PaperFile;
      setFiles((current) => [saved, ...current]);
      flash(`« ${saved.name} » ajouté à la papeterie`);
    } catch (cause) {
      setUploadError(cause instanceof Error ? cause.message : "Envoi impossible");
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  async function removeFile(file: PaperFile) {
    if (!window.confirm(`Retirer « ${file.name} » de la bibliothèque ?`)) return;
    const response = await fetch(`/api/paper-files/${file.id}`, { method: "DELETE" });
    if (response.ok) {
      setFiles((current) => current.filter((entry) => entry.id !== file.id));
      if (profile.logoUrl === file.url) void saveProfile({ logoUrl: "" });
      if (profile.stampUrl === file.url) void saveProfile({ stampUrl: "" });
      flash("Fichier retiré");
    }
  }

  async function copyUrl(url: string) {
    try {
      await navigator.clipboard.writeText(url);
      flash("Lien copié");
    } catch {
      window.prompt("Copiez le lien :", url);
    }
  }

  /* --- identité --------------------------------------------------------- */

  async function saveProfile(patch?: Partial<PaperProfile>) {
    const next = { ...profileDraft, ...patch };
    setProfileDraft(next);
    setSavingProfile(true);
    setProfileSaved(false);
    try {
      const response = await fetch("/api/paper-profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(next),
      });
      if (!response.ok) throw new Error(await response.text());
      const saved = (await response.json()) as PaperProfile;
      setProfile(saved);
      setProfileDraft(saved);
      setProfileSaved(true);
      window.setTimeout(() => setProfileSaved(false), 2400);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Enregistrement impossible");
    } finally {
      setSavingProfile(false);
    }
  }

  const setProfileField = (key: keyof PaperProfile, value: string) =>
    setProfileDraft((current) => ({ ...current, [key]: value }));

  const doc = previewDoc ? { ...previewDoc } : null;

  return (
    <>
      <PageHeader
        eyebrow="Papeterie"
        title="Papeterie & documents"
        description="Factures, devis, contrats et reçus prêts à imprimer, plus la bibliothèque des fichiers de la maison : logo, tampon, formulaires et modèles."
        actions={
          <div className="flex items-center gap-2">
            <Button variant="outline" onClick={() => fileInputRef.current?.click()} disabled={uploading}>
              {uploading ? <Loader2 className="size-4 animate-spin" /> : <Upload className="size-4" />}
              Importer un fichier
            </Button>
            <Button variant="coral" onClick={openCreate}>
              <Plus className="size-4" />
              Nouveau document
            </Button>
          </div>
        }
      />

      <input
        ref={fileInputRef}
        type="file"
        className="hidden"
        accept="image/png,image/jpeg,image/webp,image/svg+xml,image/gif,application/pdf"
        onChange={(event) => {
          const picked = event.target.files?.[0];
          if (picked) void uploadFile(picked);
        }}
      />

      {notice ? (
        <p className="mb-4 inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-[11.5px] font-semibold text-emerald-700">
          <Check className="size-3.5" /> {notice}
        </p>
      ) : null}
      {error ? (
        <p className="mb-4 rounded-xl bg-red-50 px-3 py-2 text-[12.5px] text-red-700">{error}</p>
      ) : null}
      {uploadError ? (
        <p className="mb-4 rounded-xl bg-red-50 px-3 py-2 text-[12.5px] text-red-700">{uploadError}</p>
      ) : null}

      <div className="mb-5 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "Factures", value: String(stats.invoices), icon: Receipt },
          { label: "Devis", value: String(stats.quoted), icon: FileSignature },
          { label: "Total facturé TTC", value: money(stats.billed), icon: Banknote },
          { label: "Fichiers", value: String(stats.files), icon: FolderOpen },
        ].map((stat) => (
          <div key={stat.label} className="flex items-center gap-3 rounded-2xl border border-ink/8 bg-white px-3.5 py-3">
            <span className="grid size-9 place-items-center rounded-full bg-coral/10 text-coral">
              <stat.icon className="size-4" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-[16px] font-semibold leading-tight text-ink">{stat.value}</p>
              <p className="text-[11px] text-muted">{stat.label}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        {/* --- documents -------------------------------------------------- */}
        <section className="rounded-2xl border border-ink/8 bg-white p-4 sm:p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-[16px] font-semibold tracking-[-0.01em] text-ink">Documents</h2>
              <p className="text-[11.5px] text-muted">
                {filteredDocs.length} document{filteredDocs.length > 1 ? "s" : ""}
              </p>
            </div>
            <div className="w-48">
              <Select
                aria-label="Filtrer par type de document"
                value={kindFilter}
                onChange={(event) => setKindFilter(event.target.value)}
              >
                <option value="ALL">Tous les types</option>
                {KINDS.map((kind) => (
                  <option key={kind.value} value={kind.value}>
                    {kind.label}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          {filteredDocs.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-ink/12 bg-cream/50 px-4 py-10 text-center text-[12px] text-muted">
              Aucun document. Créez une facture ou un devis : le numéro, les totaux et l&apos;en-tête
              sont générés automatiquement.
            </p>
          ) : (
            <ul className="divide-y divide-ink/6">
              {filteredDocs.map((entry) => {
                const totals = docTotals(entry);
                return (
                  <li key={entry.id} className="flex flex-wrap items-center gap-3 py-2.5">
                    <button
                      type="button"
                      onClick={() => setPreviewDoc(entry)}
                      className="min-w-0 flex-1 text-left"
                    >
                      <span className="flex items-center gap-2">
                        <span className="rounded-md bg-ink/[0.06] px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-ink/60">
                          {KINDS.find((kind) => kind.value === entry.kind)?.prefix ?? "DOC"}
                        </span>
                        <span className="truncate text-[13px] font-semibold text-ink">
                          {entry.clientName || "Client à renseigner"}
                        </span>
                        <span
                          className={cn(
                            "rounded-full px-2 py-0.5 text-[10px] font-semibold ring-1 ring-inset",
                            entry.status === "PAID"
                              ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
                              : entry.status === "SENT"
                                ? "bg-sky-50 text-sky-700 ring-sky-200"
                                : "bg-ink/5 text-ink/50 ring-ink/10"
                          )}
                        >
                          {statusLabel(entry.status)}
                        </span>
                      </span>
                      <span className="mt-0.5 block truncate text-[11px] text-muted">
                        {entry.number} · {shortDate(entry.issueDate)}
                        {entry.subject ? ` · ${entry.subject}` : ""}
                      </span>
                    </button>
                    <span className="text-[12.5px] font-semibold tabular-nums text-ink">
                      {money(totals.ttc)}
                    </span>
                    <div className="flex items-center gap-0.5">
                      <button
                        type="button"
                        onClick={() => setPreviewDoc(entry)}
                        aria-label={`Aperçu de ${entry.number}`}
                        className="grid size-7 place-items-center rounded-lg text-ink/45 transition hover:bg-ink/5 hover:text-ink"
                      >
                        <FileText className="size-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => openEdit(entry)}
                        aria-label={`Modifier ${entry.number}`}
                        className="grid size-7 place-items-center rounded-lg text-ink/45 transition hover:bg-ink/5 hover:text-ink"
                      >
                        <Pencil className="size-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeDoc(entry)}
                        aria-label={`Supprimer ${entry.number}`}
                        className="grid size-7 place-items-center rounded-lg text-rose-500/70 transition hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* --- bibliothèque ---------------------------------------------- */}
        <section className="rounded-2xl border border-ink/8 bg-white p-4 sm:p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-[16px] font-semibold tracking-[-0.01em] text-ink">Bibliothèque</h2>
              <p className="text-[11.5px] text-muted">Logo, tampon, formulaires, modèles, PDF signés.</p>
            </div>
            <Select
              aria-label="Catégorie du prochain fichier importé"
              value={uploadCategory}
              onChange={(event) => setUploadCategory(event.target.value)}
              className="w-44"
            >
              {FILE_CATEGORIES.map((category) => (
                <option key={category.value} value={category.value}>
                  {category.label}
                </option>
              ))}
            </Select>
          </div>

          {files.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-ink/12 bg-cream/50 px-4 py-10 text-center text-[12px] text-muted">
              Aucun fichier. Importez le logo, le tampon ou un modèle : ils restent disponibles pour
              les documents (en-tête, signature) et se téléchargent ici.
            </p>
          ) : (
            <ul className="grid grid-cols-2 gap-2">
              {files.map((file) => {
                const isImage = file.mime.startsWith("image/");
                return (
                  <li key={file.id} className="group rounded-xl border border-ink/8 bg-cream/40 p-2">
                    <div className="mb-1.5 grid h-16 place-items-center overflow-hidden rounded-lg bg-white ring-1 ring-inset ring-ink/5">
                      {isImage ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={file.url} alt={file.name} className="h-full w-full object-contain p-1" />
                      ) : (
                        <FileText className="size-6 text-ink/30" />
                      )}
                    </div>
                    <p className="truncate text-[11.5px] font-semibold text-ink" title={file.name}>
                      {file.name}
                    </p>
                    <p className="truncate text-[10px] text-muted">
                      {FILE_CATEGORIES.find((c) => c.value === file.category)?.label ?? file.category}
                    </p>
                    <div className="mt-1 flex items-center gap-0.5">
                      <a
                        href={file.url}
                        target="_blank"
                        rel="noreferrer"
                        aria-label={`Ouvrir ${file.name}`}
                        className="grid size-6 place-items-center rounded text-ink/40 transition hover:bg-ink/5 hover:text-ink"
                      >
                        <Download className="size-3" />
                      </a>
                      <button
                        type="button"
                        onClick={() => copyUrl(file.url)}
                        aria-label={`Copier le lien de ${file.name}`}
                        className="grid size-6 place-items-center rounded text-ink/40 transition hover:bg-ink/5 hover:text-ink"
                      >
                        <Copy className="size-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => saveProfile({ logoUrl: file.url })}
                        aria-label={`Utiliser ${file.name} comme logo`}
                        className="grid size-6 place-items-center rounded text-ink/40 transition hover:bg-ink/5 hover:text-ink"
                      >
                        <ImageIcon className="size-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeFile(file)}
                        aria-label={`Supprimer ${file.name}`}
                        className="ml-auto grid size-6 place-items-center rounded text-rose-500/60 transition hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="size-3" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>

      {/* --- identité de l'entreprise -------------------------------------- */}
      <section className="mt-5 rounded-2xl border border-ink/8 bg-white p-4 sm:p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-[16px] font-semibold tracking-[-0.01em] text-ink">
              Identité imprimée
            </h2>
            <p className="text-[11.5px] text-muted">
              Ces informations composent l&apos;en-tête et le pied de tous les documents.
            </p>
          </div>
          <div className="flex items-center gap-2">
            {profileSaved ? (
              <span className="inline-flex items-center gap-1 text-[11.5px] text-emerald-600">
                <Check className="size-3.5" /> Enregistré
              </span>
            ) : null}
            <Button variant="default" size="sm" onClick={() => saveProfile()} disabled={savingProfile}>
              {savingProfile ? <Loader2 className="size-3.5 animate-spin" /> : null}
              Enregistrer l&apos;identité
            </Button>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { key: "name", label: "Nom commercial", placeholder: "Maison Benali" },
            { key: "legalName", label: "Raison sociale", placeholder: "Maison Benali SARL" },
            { key: "phone", label: "Téléphone", placeholder: "+212 661 191 787" },
            { key: "email", label: "E-mail", placeholder: "contact@maisonbenali.com" },
            { key: "address", label: "Adresse", placeholder: "Boulevard Hassan II, Founty" },
            { key: "city", label: "Ville / code postal", placeholder: "Agadir 80000, Maroc" },
            { key: "website", label: "Site web", placeholder: "maisonbenali.com" },
            { key: "ice", label: "ICE", placeholder: "00…" },
            { key: "rc", label: "RC", placeholder: "Agadir …" },
            { key: "ifNumber", label: "IF", placeholder: "…" },
            { key: "patente", label: "Patente", placeholder: "…" },
            { key: "cnss", label: "CNSS", placeholder: "…" },
            { key: "bank", label: "Banque", placeholder: "Attijariwafa Bank" },
            { key: "iban", label: "IBAN", placeholder: "MA64 …" },
            { key: "footer", label: "Pied de page", placeholder: "Maison Benali · L'excellence immobilière" },
            { key: "logoUrl", label: "URL du logo", placeholder: "https://…" },
          ].map((field) => (
            <label key={field.key} className="block">
              <span className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.1em] text-muted">
                {field.label}
              </span>
              <Input
                value={String(profileDraft[field.key as keyof PaperProfile] ?? "")}
                onChange={(event) => setProfileField(field.key as keyof PaperProfile, event.target.value)}
                placeholder={field.placeholder}
                className="h-9 text-[12px]"
              />
            </label>
          ))}
        </div>
      </section>

      {/* --- éditeur ------------------------------------------------------- */}
      <Dialog
        open={editorOpen}
        onClose={() => setEditorOpen(false)}
        title={editing ? `Modifier ${editing.number}` : "Nouveau document"}
        description="Le document est enregistré dans la papeterie et prêt à imprimer."
      >
        <div className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-3">
            <label className="block">
              <Label>Type</Label>
              <Select value={draft.kind} onChange={(event) => setDraftField("kind", event.target.value)}>
                {KINDS.map((kind) => (
                  <option key={kind.value} value={kind.value}>
                    {kind.label}
                  </option>
                ))}
              </Select>
            </label>
            <label className="block">
              <Label>Numéro</Label>
              <Input
                value={draft.number}
                onChange={(event) => setDraftField("number", event.target.value)}
                placeholder="Auto si vide"
              />
            </label>
            <label className="block">
              <Label>Statut</Label>
              <Select value={draft.status} onChange={(event) => setDraftField("status", event.target.value)}>
                {STATUSES.map((status) => (
                  <option key={status.value} value={status.value}>
                    {status.label}
                  </option>
                ))}
              </Select>
            </label>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block">
              <Label>Client</Label>
              <Input
                value={draft.clientName}
                onChange={(event) => setDraftField("clientName", event.target.value)}
                placeholder="Nom du client"
              />
            </label>
            <label className="block">
              <Label>E-mail du client</Label>
              <Input
                value={draft.clientEmail}
                onChange={(event) => setDraftField("clientEmail", event.target.value)}
                placeholder="client@email.com"
              />
            </label>
          </div>

          <label className="block">
            <Label>Adresse du client</Label>
            <Input
              value={draft.clientAddress}
              onChange={(event) => setDraftField("clientAddress", event.target.value)}
              placeholder="Adresse, ville"
            />
          </label>

          <label className="block">
            <Label>Objet</Label>
            <Input
              value={draft.subject}
              onChange={(event) => setDraftField("subject", event.target.value)}
              placeholder="Réservation Villa Founty Beach — acompte"
            />
          </label>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block">
              <Label>Date d&apos;émission</Label>
              <Input
                type="date"
                value={draft.issueDate}
                onChange={(event) => setDraftField("issueDate", event.target.value)}
              />
            </label>
            <label className="block">
              <Label>Échéance</Label>
              <Input
                type="date"
                value={draft.dueDate}
                onChange={(event) => setDraftField("dueDate", event.target.value)}
              />
            </label>
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <Label>Lignes</Label>
              <button
                type="button"
                onClick={() => setDraftField("items", [...draft.items, { ...emptyItem }])}
                className="inline-flex items-center gap-1 rounded-full bg-ink/5 px-2 py-1 text-[11px] font-semibold text-ink/70 transition hover:bg-ink/10 hover:text-ink"
              >
                <Plus className="size-3" /> Ligne
              </button>
            </div>
            <ul className="space-y-1.5">
              {draft.items.map((item, index) => (
                <li key={index} className="grid grid-cols-[minmax(0,1fr)_58px_78px_28px] gap-1.5">
                  <Input
                    value={item.label}
                    onChange={(event) => setItem(index, "label", event.target.value)}
                    placeholder="Désignation"
                    aria-label={`Désignation ligne ${index + 1}`}
                    className="h-9 text-[12px]"
                  />
                  <Input
                    type="number"
                    min="0"
                    step="1"
                    value={String(item.qty)}
                    onChange={(event) => setItem(index, "qty", event.target.value)}
                    aria-label={`Quantité ligne ${index + 1}`}
                    className="h-9 text-[12px]"
                  />
                  <Input
                    type="number"
                    min="0"
                    step="0.01"
                    value={String(item.price)}
                    onChange={(event) => setItem(index, "price", event.target.value)}
                    aria-label={`Prix unitaire ligne ${index + 1}`}
                    className="h-9 text-[12px]"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setDraftField(
                        "items",
                        draft.items.length > 1 ? draft.items.filter((_, i) => i !== index) : [{ ...emptyItem }]
                      )
                    }
                    aria-label={`Retirer la ligne ${index + 1}`}
                    className="grid size-9 place-items-center rounded-lg text-ink/35 transition hover:bg-rose-50 hover:text-rose-600"
                  >
                    <X className="size-3.5" />
                  </button>
                </li>
              ))}
            </ul>
            <div className="mt-2 flex flex-wrap items-center justify-end gap-3 text-[12px] text-ink/70">
              <label className="inline-flex items-center gap-1.5">
                TVA
                <Input
                  type="number"
                  min="0"
                  step="0.1"
                  value={String(draft.taxRate)}
                  onChange={(event) => setDraftField("taxRate", Number(event.target.value))}
                  className="h-8 w-16 text-[12px]"
                  aria-label="Taux de TVA"
                />
                %
              </label>
              <span className="font-semibold text-ink">
                Total HT {money(itemsTotal(draft.items))} · TTC{" "}
                {money(docTotals({ items: draft.items, taxRate: draft.taxRate }).ttc)}
              </span>
            </div>
          </div>

          <label className="block">
            <Label>Notes / conditions</Label>
            <Textarea
              value={draft.notes}
              onChange={(event) => setDraftField("notes", event.target.value)}
              placeholder="Conditions de paiement, mentions légales…"
              className="min-h-20"
            />
          </label>

          <div className="flex justify-end gap-2 pt-1">
            <Button variant="ghost" type="button" onClick={() => setEditorOpen(false)}>
              Annuler
            </Button>
            <Button variant="coral" type="button" onClick={saveDoc} disabled={savingDoc}>
              {savingDoc ? <Loader2 className="size-4 animate-spin" /> : null}
              {editing ? "Enregistrer" : "Créer le document"}
            </Button>
          </div>
        </div>
      </Dialog>

      {/* --- aperçu imprimable --------------------------------------------- */}
      <Dialog
        open={!!doc}
        onClose={() => setPreviewDoc(null)}
        title="Aperçu du document"
        description="Ctrl+P (ou Imprimer) enregistre le document en PDF au format A4."
      >
        {doc ? (
          <div>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                {doc.status !== "PAID" ? (
                  <Button size="sm" variant="outline" type="button" onClick={() => markPaid(doc)}>
                    <Check className="size-3.5" /> Marquer payé
                  </Button>
                ) : null}
                <Button size="sm" variant="outline" type="button" onClick={() => openEdit(doc)}>
                  <Pencil className="size-3.5" /> Modifier
                </Button>
              </div>
              <Button size="sm" type="button" onClick={() => window.print()}>
                <Printer className="size-3.5" /> Imprimer / PDF
              </Button>
            </div>

            <div className="max-h-[62vh] overflow-auto rounded-xl bg-cream/60 p-3">
              <article className="paper-sheet mx-auto w-full max-w-[720px] bg-white p-8 text-[12px] text-ink shadow-sm">
                <header className="flex items-start justify-between gap-6 border-b border-ink/10 pb-4">
                  <div className="min-w-0">
                    {profile.logoUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={profile.logoUrl} alt={profile.name} className="mb-2 h-10 w-auto object-contain" />
                    ) : (
                      <p className="mb-1 text-[15px] font-bold uppercase tracking-[0.12em]">{profile.name}</p>
                    )}
                    <p className="text-[11px] leading-relaxed text-ink/60">
                      {profile.legalName ? <>{profile.legalName}<br /></> : null}
                      {profile.address}
                      {profile.address && profile.city ? <br /> : null}
                      {profile.city}
                      <br />
                      {profile.phone}
                      {profile.email ? <> · {profile.email}</> : null}
                      {profile.website ? (
                        <>
                          <br />
                          {profile.website}
                        </>
                      ) : null}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="text-[17px] font-bold uppercase tracking-[0.06em] text-ink">
                      {kindLabel(doc.kind)}
                    </p>
                    <p className="mt-0.5 text-[12px] font-semibold text-coral">{doc.number}</p>
                    <p className="mt-1 text-[11px] text-ink/55">
                      Émis le {shortDate(doc.issueDate)}
                      {doc.dueDate ? (
                        <>
                          <br />
                          Échéance {shortDate(doc.dueDate)}
                        </>
                      ) : null}
                    </p>
                  </div>
                </header>

                <div className="mt-4 flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <p className="text-[9.5px] font-bold uppercase tracking-[0.14em] text-ink/40">
                      {doc.kind === "FACTURE" ? "Facturé à" : "Destinataire"}
                    </p>
                    <p className="mt-1 text-[12.5px] font-semibold">{doc.clientName || "—"}</p>
                    <p className="whitespace-pre-line text-[11px] leading-relaxed text-ink/60">
                      {doc.clientAddress}
                      {doc.clientAddress && doc.clientEmail ? <br /> : null}
                      {doc.clientEmail}
                    </p>
                  </div>
                  {doc.subject ? (
                    <div className="max-w-[55%] text-right">
                      <p className="text-[9.5px] font-bold uppercase tracking-[0.14em] text-ink/40">Objet</p>
                      <p className="mt-1 text-[11.5px] font-medium">{doc.subject}</p>
                    </div>
                  ) : null}
                </div>

                <table className="mt-5 w-full border-collapse text-[11.5px]">
                  <thead>
                    <tr className="border-b border-ink/15 text-left text-[9.5px] uppercase tracking-[0.1em] text-ink/45">
                      <th className="py-1.5 font-bold">Désignation</th>
                      <th className="py-1.5 text-right font-bold">Qté</th>
                      <th className="py-1.5 text-right font-bold">P.U.</th>
                      <th className="py-1.5 text-right font-bold">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(doc.items ?? []).map((item, index) => (
                      <tr key={index} className="border-b border-ink/8">
                        <td className="py-1.5 pr-2">{item.label}</td>
                        <td className="py-1.5 text-right tabular-nums">{item.qty}</td>
                        <td className="py-1.5 text-right tabular-nums">{money(item.price)}</td>
                        <td className="py-1.5 text-right tabular-nums">{money(item.qty * item.price)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                <div className="mt-4 flex justify-end">
                  <dl className="w-56 space-y-0.5 text-[11.5px]">
                    <div className="flex justify-between">
                      <dt className="text-ink/55">Total HT</dt>
                      <dd className="tabular-nums">{money(docTotals(doc).ht)}</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-ink/55">TVA {doc.taxRate}%</dt>
                      <dd className="tabular-nums">{money(docTotals(doc).tax)}</dd>
                    </div>
                    <div className="mt-1 flex justify-between border-t border-ink/15 pt-1 text-[13px] font-bold">
                      <dt>Total TTC</dt>
                      <dd className="tabular-nums">{money(docTotals(doc).ttc)}</dd>
                    </div>
                  </dl>
                </div>

                {doc.notes ? (
                  <p className="mt-4 whitespace-pre-line rounded-lg bg-cream/70 p-2.5 text-[11px] leading-relaxed text-ink/70">
                    {doc.notes}
                  </p>
                ) : null}

                <footer className="mt-6 border-t border-ink/10 pt-3 text-[10px] leading-relaxed text-ink/45">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      {[
                        profile.ice ? `ICE ${profile.ice}` : "",
                        profile.rc ? `RC ${profile.rc}` : "",
                        profile.ifNumber ? `IF ${profile.ifNumber}` : "",
                        profile.patente ? `Patente ${profile.patente}` : "",
                        profile.cnss ? `CNSS ${profile.cnss}` : "",
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                      {profile.bank || profile.iban ? (
                        <p className="mt-0.5">
                          {profile.bank} {profile.iban}
                        </p>
                      ) : null}
                      <p className="mt-0.5">{profile.footer}</p>
                    </div>
                    {profile.stampUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={profile.stampUrl} alt="Tampon" className="h-16 w-auto object-contain" />
                    ) : null}
                  </div>
                </footer>
              </article>
            </div>
          </div>
        ) : null}
      </Dialog>
    </>
  );
}
