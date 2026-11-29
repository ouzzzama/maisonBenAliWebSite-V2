"use client";

import * as React from "react";
import { LayoutGrid, LayoutList } from "lucide-react";
import { cn } from "@/lib/utils";

export type CollectionView = "cards" | "list";

/**
 * Bascule « Blocs / Liste » posée en haut de chaque collection du CRM : la vue
 * Blocs garde les cartes, la vue Liste aligne toutes les données dans un
 * tableau pour relire, trier et vérifier rapidement les enregistrements.
 */
export function ViewSwitch({
  value,
  onChange,
  className,
}: {
  value: CollectionView;
  onChange: (value: CollectionView) => void;
  className?: string;
}) {
  const options: { value: CollectionView; label: string; icon: React.ReactNode }[] = [
    { value: "cards", label: "Blocs", icon: <LayoutGrid className="size-3.5" /> },
    { value: "list", label: "Liste", icon: <LayoutList className="size-3.5" /> },
  ];

  return (
    <div className={cn("inline-flex rounded-full border border-ink/10 bg-white p-1", className)}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          onClick={() => onChange(option.value)}
          aria-pressed={value === option.value}
          className={cn(
            "focus-ring inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[12px] font-semibold transition",
            value === option.value ? "bg-ink text-white" : "text-ink/55 hover:text-ink"
          )}
        >
          {option.icon}
          {option.label}
        </button>
      ))}
    </div>
  );
}
