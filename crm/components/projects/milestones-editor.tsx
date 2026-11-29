"use client";

import * as React from "react";
import { Check, Plus, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";

export type MilestoneDraft = { title: string; dueAt: string; done: boolean };

/**
 * Éditeur de jalons du projet.
 *
 * Une liste de cases à cocher, une par étape : on voit tout de suite qu'il
 * s'agit d'une checklist éditable (cercle à cocher, titre, échéance, corbeille)
 * au lieu d'un bloc de texte « Titre | AAAA-MM-JJ ».
 */
export function MilestonesEditor({
  value,
  onChange,
}: {
  value: MilestoneDraft[];
  onChange: (next: MilestoneDraft[]) => void;
}) {
  const [focusIndex, setFocusIndex] = React.useState<number | null>(null);
  const focusRef = React.useRef<HTMLInputElement | null>(null);

  React.useEffect(() => {
    if (focusIndex === null) return;
    const node = focusRef.current;
    if (!node) return;
    node.focus();
    setFocusIndex(null);
  }, [focusIndex, value.length]);

  const update = (index: number, patch: Partial<MilestoneDraft>) =>
    onChange(value.map((milestone, position) => (position === index ? { ...milestone, ...patch } : milestone)));

  const add = () => {
    onChange([...value, { title: "", dueAt: "", done: false }]);
    setFocusIndex(value.length);
  };

  const remove = (index: number) => onChange(value.filter((_, position) => position !== index));

  const doneCount = value.filter((milestone) => milestone.done).length;

  return (
    <div className="rounded-2xl border border-ink/10 bg-ink/[0.025] p-2.5">
      <div className="mb-2 flex items-center justify-between gap-2 px-1">
        <span className="inline-flex items-center gap-1.5 text-[10.5px] font-semibold uppercase tracking-[0.1em] text-ink/45">
          <Check className="size-3 text-emerald-600" strokeWidth={3} /> Étapes cochables
        </span>
        {value.length ? (
          <span className="text-[11px] font-medium text-ink/45">
            {doneCount}/{value.length} terminé{doneCount > 1 ? "s" : ""}
          </span>
        ) : null}
      </div>

      <div className="space-y-1.5">
        {value.map((milestone, index) => (
          <div
            key={index}
            className={cn(
              "group flex items-center gap-2 rounded-xl border bg-white px-2 py-1.5 transition",
              milestone.done
                ? "border-emerald-200 bg-emerald-50/50"
                : "border-ink/10 hover:border-ink/25"
            )}
          >
            <button
              type="button"
              role="checkbox"
              aria-checked={milestone.done}
              aria-label={
                milestone.done
                  ? `Marquer « ${milestone.title || "ce jalon"} » comme à faire`
                  : `Marquer « ${milestone.title || "ce jalon"} » comme terminé`
              }
              onClick={() => update(index, { done: !milestone.done })}
              className={cn(
                "focus-ring grid size-5 shrink-0 place-items-center rounded-full border-2 transition",
                milestone.done
                  ? "border-emerald-500 bg-emerald-500 text-white"
                  : "border-ink/25 text-transparent hover:border-emerald-500"
              )}
            >
              <Check className="size-3" strokeWidth={3.5} />
            </button>

            <input
              ref={index === focusIndex ? focusRef : undefined}
              value={milestone.title}
              onChange={(event) => update(index, { title: event.target.value })}
              placeholder="Nom de l'étape (ex. Dépose cloisons)"
              aria-label="Nom du jalon"
              className={cn(
                "min-w-0 flex-1 rounded-lg bg-transparent px-1 py-0.5 text-[13.5px] font-medium text-ink outline-none transition placeholder:font-normal placeholder:text-ink/30 focus:bg-ink/[0.04]",
                milestone.done && "text-ink/40 line-through"
              )}
            />

            <input
              type="date"
              value={milestone.dueAt}
              onChange={(event) => update(index, { dueAt: event.target.value })}
              aria-label="Échéance du jalon"
              className="h-8 shrink-0 rounded-lg border border-ink/10 bg-white px-2 text-[12px] text-ink/70 outline-none transition hover:border-ink/25 focus:border-coral/60"
            />

            <button
              type="button"
              onClick={() => remove(index)}
              aria-label="Supprimer ce jalon"
              className="focus-ring grid size-7 shrink-0 place-items-center rounded-lg text-ink/30 transition hover:bg-rose-50 hover:text-rose-600"
            >
              <Trash2 className="size-3.5" />
            </button>
          </div>
        ))}

        {value.length === 0 ? (
          <p className="rounded-xl border border-dashed border-ink/20 bg-white/70 px-3 py-4 text-center text-[12.5px] text-ink/45">
            Aucun jalon pour l’instant — ajoutez la première étape du chantier.
          </p>
        ) : null}
      </div>

      <button
        type="button"
        onClick={add}
        className="focus-ring mt-2 flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-ink/20 bg-white/70 px-3 py-2 text-[12.5px] font-semibold text-ink/60 transition hover:border-coral/50 hover:bg-coral/[0.05] hover:text-coral"
      >
        <Plus className="size-3.5" /> Ajouter un jalon
      </button>
    </div>
  );
}
