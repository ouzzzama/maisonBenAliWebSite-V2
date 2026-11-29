"use client";

import * as React from "react";
import { Check, Loader2, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Announcement, AnnouncementItem } from "@/lib/announcement";

const EMPTY_ITEM: AnnouncementItem = { title: "", detail: "" };

/**
 * Bandeau du site — CRM → Bandeau du site.
 *
 * Le bandeau orange de l'accueil affiche un badge, un message qui défile et
 * un bouton. Tout se règle ici ; le site se met à jour à la prochaine visite.
 */
export function AnnouncementForm({ initial }: { initial: Announcement }) {
  const [active, setActive] = React.useState(initial.active);
  const [badge, setBadge] = React.useState(initial.badge);
  const [ctaLabel, setCtaLabel] = React.useState(initial.ctaLabel);
  const [ctaHref, setCtaHref] = React.useState(initial.ctaHref);
  const [items, setItems] = React.useState<AnnouncementItem[]>(
    initial.items.length ? initial.items : [{ ...EMPTY_ITEM }]
  );
  const [saving, setSaving] = React.useState(false);
  const [saved, setSaved] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const setItem = (index: number, field: keyof AnnouncementItem, value: string) => {
    setItems((current) => current.map((item, i) => (i === index ? { ...item, [field]: value } : item)));
    setSaved(false);
  };

  const addItem = () => {
    setItems((current) => [...current, { ...EMPTY_ITEM }]);
    setSaved(false);
  };

  const removeItem = (index: number) => {
    setItems((current) => (current.length > 1 ? current.filter((_, i) => i !== index) : current));
    setSaved(false);
  };

  async function save() {
    setSaving(true);
    setError(null);
    try {
      const response = await fetch("/api/announcements", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          active,
          badge,
          ctaLabel,
          ctaHref,
          items: items.filter((item) => item.title.trim() || item.detail.trim()),
        }),
      });
      if (!response.ok) throw new Error(await response.text());
      const updated = (await response.json()) as Announcement;
      setItems(updated.items.length ? updated.items : [{ ...EMPTY_ITEM }]);
      setSaved(true);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Enregistrement impossible");
    } finally {
      setSaving(false);
    }
  }

  const fieldClass =
    "h-10 w-full rounded-xl border border-black/10 bg-white px-3 text-[13px] text-ink outline-none focus:border-coral";
  const labelClass = "mb-1.5 block text-[10.5px] font-semibold uppercase tracking-[0.12em] text-muted";

  return (
    <section className="rounded-2xl border border-black/5 bg-white p-5 sm:p-6">
      <div className="mb-5 flex flex-col gap-1">
        <h2 className="text-[18px] font-semibold tracking-[-0.01em] text-ink">Bandeau d&apos;annonce</h2>
        <p className="max-w-3xl text-[12.5px] leading-relaxed text-muted">
          Le bandeau orange affiché sous la navigation de l&apos;accueil. Les messages défilent les uns après les
          autres ; le badge et le bouton restent fixes. Les modifications apparaissent sur le site au prochain
          chargement de page.
        </p>
      </div>

      {error ? (
        <p className="mb-4 rounded-xl bg-red-50 px-3 py-2 text-[12.5px] text-red-700">{error}</p>
      ) : null}

      <label className="mb-5 inline-flex items-center gap-2 text-[12.5px] text-ink">
        <input
          type="checkbox"
          checked={active}
          onChange={(event) => {
            setActive(event.target.checked);
            setSaved(false);
          }}
          className="size-4 accent-[#ef453b]"
        />
        Afficher le bandeau sur le site
      </label>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <label className="block">
          <span className={labelClass}>Badge</span>
          <input
            type="text"
            value={badge}
            onChange={(event) => {
              setBadge(event.target.value);
              setSaved(false);
            }}
            placeholder="Best seller"
            className={fieldClass}
          />
        </label>
        <label className="block">
          <span className={labelClass}>Bouton</span>
          <input
            type="text"
            value={ctaLabel}
            onChange={(event) => {
              setCtaLabel(event.target.value);
              setSaved(false);
            }}
            placeholder="Voir les lancements"
            className={fieldClass}
          />
        </label>
        <label className="block lg:col-span-2">
          <span className={labelClass}>Lien du bouton</span>
          <input
            type="text"
            value={ctaHref}
            onChange={(event) => {
              setCtaHref(event.target.value);
              setSaved(false);
            }}
            placeholder="proprietes-projets"
            className={fieldClass}
          />
        </label>
      </div>

      <div className="mt-6">
        <div className="mb-2 flex items-center justify-between">
          <span className={labelClass}>Messages qui défilent</span>
          <span className="text-[11px] text-muted">{items.length} message(s)</span>
        </div>

        <ul className="grid gap-2">
          {items.map((item, index) => (
            <li key={index} className="grid items-center gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)_auto]">
              <input
                type="text"
                value={item.title}
                onChange={(event) => setItem(index, "title", event.target.value)}
                placeholder="Titre du message"
                aria-label={`Titre du message ${index + 1}`}
                className={fieldClass}
              />
              <input
                type="text"
                value={item.detail}
                onChange={(event) => setItem(index, "detail", event.target.value)}
                placeholder="Détail affiché après le titre"
                aria-label={`Détail du message ${index + 1}`}
                className={fieldClass}
              />
              <button
                type="button"
                onClick={() => removeItem(index)}
                disabled={items.length <= 1}
                aria-label="Retirer ce message"
                className="focus-ring inline-flex size-10 items-center justify-center rounded-xl border border-black/10 text-muted transition hover:border-coral/40 hover:text-coral disabled:opacity-40"
              >
                <Trash2 className="size-4" />
              </button>
            </li>
          ))}
        </ul>

        <button
          type="button"
          onClick={addItem}
          className="focus-ring mt-3 inline-flex items-center gap-1.5 rounded-xl border border-dashed border-black/15 px-3 py-2 text-[12px] font-semibold text-muted transition hover:border-coral/40 hover:text-coral"
        >
          <Plus className="size-3.5" /> Ajouter un message
        </button>
      </div>

      <div className="crm-form-actions mt-6 flex items-center justify-end gap-3">
        {saved ? <span className="text-[12px] text-emerald-600">Bandeau mis à jour</span> : null}
        <Button type="button" onClick={save} disabled={saving}>
          {saving ? <Loader2 className="size-4 animate-spin" /> : saved ? <Check className="size-4" /> : null}
          {saved ? "Enregistré" : "Enregistrer"}
        </Button>
      </div>
    </section>
  );
}
