"use client";

import * as React from "react";
import {
  ArrowRight,
  Check,
  Loader2,
  Megaphone,
  Plus,
  Rocket,
  Trash2,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Announcement, AnnouncementItem, AnnouncementTheme } from "@/lib/announcement";
import { cn } from "@/lib/utils";

const EMPTY_ITEM: AnnouncementItem = { title: "", detail: "" };

/** Texte éditable directement dans l'aperçu du bandeau. */
function Editable({
  value,
  onChange,
  className,
  placeholder,
}: {
  value: string;
  onChange: (value: string) => void;
  className?: string;
  placeholder?: string;
}) {
  const ref = React.useRef<HTMLSpanElement>(null);

  React.useEffect(() => {
    if (ref.current && ref.current.textContent !== value) ref.current.textContent = value;
  }, [value]);

  return (
    <span
      ref={ref}
      role="textbox"
      tabIndex={0}
      contentEditable
      suppressContentEditableWarning
      spellCheck={false}
      data-placeholder={placeholder}
      title="Cliquer pour modifier"
      className={cn(
        "-mx-0.5 rounded px-0.5 outline-none transition",
        "hover:bg-white/15 focus:bg-white/20 focus:ring-1 focus:ring-white/45",
        "empty:before:content-[attr(data-placeholder)] empty:before:opacity-55",
        className
      )}
      onBlur={(event) => onChange((event.currentTarget.textContent ?? "").trim())}
      onKeyDown={(event) => {
        if (event.key === "Enter") {
          event.preventDefault();
          event.currentTarget.blur();
        }
        if (event.key === "Escape") {
          event.currentTarget.textContent = value;
          event.currentTarget.blur();
        }
      }}
    />
  );
}

/**
 * Bandeau du site — CRM → Bandeau du site.
 *
 * Le bandeau se règle directement sur son aperçu (badge, messages, bouton) et
 * chaque réglage peut être figé en thème pour être relancé en un clic.
 */
export function AnnouncementForm({ initial }: { initial: Announcement }) {
  const [active, setActive] = React.useState(initial.active);
  const [badge, setBadge] = React.useState(initial.badge);
  const [ctaLabel, setCtaLabel] = React.useState(initial.ctaLabel);
  const [ctaHref, setCtaHref] = React.useState(initial.ctaHref);
  const [items, setItems] = React.useState<AnnouncementItem[]>(
    initial.items.length ? initial.items : [{ ...EMPTY_ITEM }]
  );
  const [themes, setThemes] = React.useState<AnnouncementTheme[]>(initial.themes ?? []);
  const [themeName, setThemeName] = React.useState("");
  const [saving, setSaving] = React.useState(false);
  const [saved, setSaved] = React.useState(false);
  const [launching, setLaunching] = React.useState<string | null>(null);
  const [notice, setNotice] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  const dirty = () => {
    setSaved(false);
    setNotice(null);
  };

  const setItem = (index: number, field: keyof AnnouncementItem, value: string) => {
    setItems((current) => current.map((item, i) => (i === index ? { ...item, [field]: value } : item)));
    dirty();
  };

  const addItem = () => {
    setItems((current) => [...current, { ...EMPTY_ITEM }]);
    dirty();
  };

  const removeItem = (index: number) => {
    setItems((current) => (current.length > 1 ? current.filter((_, i) => i !== index) : current));
    dirty();
  };

  async function persist(payload: Record<string, unknown>) {
    const response = await fetch("/api/announcements", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!response.ok) throw new Error(await response.text());
    return (await response.json()) as Announcement;
  }

  const snapshot = () => ({
    badge,
    ctaLabel,
    ctaHref,
    items: items.filter((item) => item.title.trim() || item.detail.trim()),
  });

  async function save() {
    setSaving(true);
    setError(null);
    try {
      const updated = await persist({
        active,
        ...snapshot(),
        themes,
      });
      setItems(updated.items.length ? updated.items : [{ ...EMPTY_ITEM }]);
      setThemes(updated.themes ?? []);
      setSaved(true);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Enregistrement impossible");
    } finally {
      setSaving(false);
    }
  }

  function saveTheme() {
    const name = themeName.trim();
    if (!name) return;
    const theme: AnnouncementTheme = {
      id: `theme_${Date.now().toString(36)}`,
      name,
      ...snapshot(),
      savedAt: new Date().toISOString(),
    };
    setThemes((current) => [theme, ...current.filter((entry) => entry.name !== name)]);
    setThemeName("");
    setNotice(`Thème « ${name} » enregistré`);
  }

  async function launchTheme(theme: AnnouncementTheme) {
    setLaunching(theme.id);
    setError(null);
    setActive(true);
    setBadge(theme.badge);
    setCtaLabel(theme.ctaLabel);
    setCtaHref(theme.ctaHref);
    setItems(theme.items.length ? theme.items : [{ ...EMPTY_ITEM }]);
    try {
      await persist({ active: true, badge: theme.badge, ctaLabel: theme.ctaLabel, ctaHref: theme.ctaHref, items: theme.items, themes });
      setNotice(`Thème « ${theme.name} » lancé sur le site`);
      setSaved(true);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Lancement impossible");
    } finally {
      setLaunching(null);
    }
  }

  async function deleteTheme(theme: AnnouncementTheme) {
    const next = themes.filter((entry) => entry.id !== theme.id);
    setThemes(next);
    setNotice(`Thème « ${theme.name} » supprimé`);
    try {
      await persist({ themes: next });
    } catch {
      setError("Suppression non enregistrée");
    }
  }

  const fieldClass =
    "h-9 w-full rounded-lg border border-black/10 bg-white px-2.5 text-[12.5px] text-ink outline-none transition focus:border-coral";
  const labelClass =
    "mb-1.5 block text-[10.5px] font-semibold uppercase tracking-[0.12em] text-muted";

  return (
    <div className="grid gap-5">
      {/* --- Aperçu éditable ------------------------------------------------ */}
      <section className="rounded-2xl border border-black/5 bg-white p-5 sm:p-6">
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-[18px] font-semibold tracking-[-0.01em] text-ink">
              Aperçu en direct
            </h2>
            <p className="mt-1 max-w-2xl text-[12.5px] leading-relaxed text-muted">
              Cliquez un texte du bandeau pour le modifier sur place : badge, messages, bouton.
              L&apos;aperçu suit l&apos;accueil du site au pixel près.
            </p>
          </div>
          <label className="inline-flex cursor-pointer items-center gap-2 text-[12px] font-semibold text-ink">
            <span className="relative inline-flex h-5 w-9 items-center rounded-full bg-ink/15 transition has-[:checked]:bg-emerald-500">
              <input
                type="checkbox"
                checked={active}
                onChange={(event) => {
                  setActive(event.target.checked);
                  dirty();
                }}
                className="peer sr-only"
              />
              <span className="ml-0.5 size-4 rounded-full bg-white shadow-sm transition peer-checked:translate-x-4" />
            </span>
            Afficher sur le site
          </label>
        </div>

        {error ? (
          <p className="mb-3 rounded-xl bg-red-50 px-3 py-2 text-[12.5px] text-red-700">{error}</p>
        ) : null}

        <div className="relative overflow-hidden rounded-2xl bg-cream/60 p-4 ring-1 ring-inset ring-ink/5">
          <div
            className={cn(
              "rounded-[22px] bg-[linear-gradient(90deg,#e83f2a_0%,#ff6b35_100%)] px-4 py-3.5 shadow-[0_12px_30px_rgba(232,63,42,0.22)] transition sm:px-5",
              !active && "opacity-45 saturate-50"
            )}
          >
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
              <span className="grid size-9 shrink-0 place-items-center rounded-full bg-white text-coral shadow-sm">
                <Megaphone className="size-4" />
              </span>

              <span className="shrink-0 rounded-lg bg-white px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-coral">
                <Editable
                  value={badge}
                  onChange={(value) => {
                    setBadge(value);
                    dirty();
                  }}
                  placeholder="Badge"
                />
              </span>

              <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2.5 gap-y-1 text-[13px] font-semibold text-white">
                {items.map((item, index) => (
                  <span
                    key={index}
                    className="group relative inline-flex items-center gap-1.5 rounded-lg py-0.5 pl-1 pr-5 text-white/95 transition hover:bg-white/12"
                  >
                    <Editable
                      value={item.title}
                      onChange={(value) => setItem(index, "title", value)}
                      placeholder="Titre du message"
                    />
                    <span className="opacity-50">·</span>
                    <span className="font-normal text-white/85">
                      <Editable
                        value={item.detail}
                        onChange={(value) => setItem(index, "detail", value)}
                        placeholder="détail"
                      />
                    </span>
                    <button
                      type="button"
                      onClick={() => removeItem(index)}
                      disabled={items.length <= 1}
                      aria-label={`Retirer le message ${index + 1}`}
                      className="absolute -right-0.5 top-1/2 grid size-4 -translate-y-1/2 place-items-center rounded-full bg-black/20 text-white/80 opacity-0 transition hover:bg-black/40 hover:text-white group-hover:opacity-100 focus-visible:opacity-100 disabled:hidden"
                    >
                      <X className="size-2.5" />
                    </button>
                  </span>
                ))}

                <button
                  type="button"
                  onClick={addItem}
                  className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2 py-1 text-[11px] font-semibold text-white/90 transition hover:bg-white/25"
                >
                  <Plus className="size-3" /> Message
                </button>
              </div>

              <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-white px-3.5 py-2 text-[12px] font-semibold text-ink shadow-sm">
                <Editable
                  value={ctaLabel}
                  onChange={(value) => {
                    setCtaLabel(value);
                    dirty();
                  }}
                  className="text-ink hover:bg-ink/5 focus:bg-ink/5 focus:ring-ink/20 empty:before:text-ink/45"
                  placeholder="Bouton"
                />
                <ArrowRight className="size-3.5" />
              </span>
            </div>
          </div>

          {!active ? (
            <p className="mt-2 text-center text-[11px] font-semibold text-ink/45">
              Bandeau masqué sur le site — activez l&apos;interrupteur pour le publier.
            </p>
          ) : null}
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
          <label className="block">
            <span className={labelClass}>Lien du bouton</span>
            <input
              type="text"
              value={ctaHref}
              onChange={(event) => {
                setCtaHref(event.target.value);
                dirty();
              }}
              placeholder="proprietes-projets"
              className={fieldClass}
            />
          </label>
          <div className="flex items-center justify-end gap-3">
            {saved ? (
              <span className="inline-flex items-center gap-1 text-[12px] text-emerald-600">
                <Check className="size-3.5" /> Enregistré
              </span>
            ) : null}
            <Button type="button" onClick={save} disabled={saving}>
              {saving ? <Loader2 className="size-4 animate-spin" /> : null}
              Enregistrer
            </Button>
          </div>
        </div>
      </section>

      {/* --- Thèmes ---------------------------------------------------------- */}
      <section className="rounded-2xl border border-black/5 bg-white p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-[18px] font-semibold tracking-[-0.01em] text-ink">
              Thèmes enregistrés
            </h2>
            <p className="mt-1 max-w-2xl text-[12.5px] leading-relaxed text-muted">
              Figez un bandeau complet (badge, messages, bouton) puis relancez-le en un clic,
              sans ressaisie.
            </p>
          </div>
          {notice ? (
            <span className="rounded-full bg-emerald-50 px-3 py-1 text-[11.5px] font-semibold text-emerald-700">
              {notice}
            </span>
          ) : null}
        </div>

        <div className="mt-4 flex flex-wrap items-end gap-2">
          <label className="min-w-[220px] flex-1">
            <span className={labelClass}>Nom du thème</span>
            <input
              type="text"
              value={themeName}
              onChange={(event) => setThemeName(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  saveTheme();
                }
              }}
              placeholder="Lancement Taghazout, Rentrée, Promo été…"
              className={fieldClass}
            />
          </label>
          <Button type="button" variant="outline" onClick={saveTheme} disabled={!themeName.trim()}>
            <Plus className="size-4" />
            Enregistrer ce thème
          </Button>
        </div>

        {themes.length === 0 ? (
          <p className="mt-4 rounded-2xl border border-dashed border-ink/12 bg-cream/50 px-4 py-6 text-center text-[12px] text-muted">
            Aucun thème pour l&apos;instant. Réglez le bandeau ci-dessus puis enregistrez-le sous un
            nom pour le relancer plus tard.
          </p>
        ) : (
          <ul className="mt-4 grid gap-2 sm:grid-cols-2">
            {themes.map((theme) => (
              <li
                key={theme.id}
                className="flex flex-col gap-2 rounded-2xl border border-ink/8 bg-cream/40 p-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-semibold text-ink">{theme.name}</p>
                    <p className="mt-0.5 text-[11px] text-muted">
                      <span className="mr-1.5 rounded bg-white px-1.5 py-0.5 text-[10px] font-bold uppercase text-coral ring-1 ring-inset ring-ink/5">
                        {theme.badge}
                      </span>
                      {theme.items.length} message{theme.items.length > 1 ? "s" : ""} ·{" "}
                      {new Date(theme.savedAt).toLocaleDateString("fr-FR")}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => deleteTheme(theme)}
                    aria-label={`Supprimer le thème ${theme.name}`}
                    className="focus-ring grid size-7 shrink-0 place-items-center rounded-lg text-ink/35 transition hover:bg-rose-50 hover:text-rose-600"
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                </div>
                <p className="line-clamp-2 text-[11.5px] leading-relaxed text-ink/55">
                  {theme.items.map((item) => item.title).join(" · ")}
                </p>
                <div className="mt-auto flex items-center justify-between gap-2">
                  <span className="truncate text-[10.5px] text-ink/35">
                    {theme.ctaLabel} → {theme.ctaHref}
                  </span>
                  <Button
                    type="button"
                    size="sm"
                    variant="coral"
                    onClick={() => launchTheme(theme)}
                    disabled={launching === theme.id}
                  >
                    {launching === theme.id ? (
                      <Loader2 className="size-3.5 animate-spin" />
                    ) : (
                      <Rocket className="size-3.5" />
                    )}
                    Lancer
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
