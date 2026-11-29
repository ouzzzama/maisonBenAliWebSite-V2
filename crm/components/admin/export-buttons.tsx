"use client";

import { Download, Sheet } from "lucide-react";
import { cn } from "@/lib/utils";
import { downloadCsv, toTsv, type ExportRows } from "@/lib/export";

/**
 * Copie synchrone (textarea + execCommand) : pas de demande de permission du
 * presse-papiers, donc le clic reste instantané dans tous les navigateurs.
 */
function copyThroughTextarea(value: string): boolean {
  const area = document.createElement("textarea");
  area.value = value;
  area.setAttribute("readonly", "");
  area.style.position = "fixed";
  area.style.top = "-1000px";
  area.style.opacity = "0";
  document.body.appendChild(area);
  area.select();
  let copied = false;
  try {
    copied = document.execCommand("copy");
  } catch {
    copied = false;
  }
  area.remove();
  return copied;
}

/**
 * Deux sorties pour une collection : un fichier CSV, ou un Google Sheet neuf
 * dans lequel on colle les lignes (TSV) — aucun compte Google à connecter.
 */
export function ExportButtons({
  rows,
  filename,
  className,
}: {
  rows: ExportRows;
  filename: string;
  className?: string;
}) {
  const disabled = rows.length <= 1;

  const handleSheet = () => {
    /* tout se fait pendant le clic : copie synchrone, puis nouvel onglet */
    if (!copyThroughTextarea(toTsv(rows))) {
      void navigator.clipboard?.writeText(toTsv(rows)).catch(() => undefined);
    }
    window.open("https://sheets.new", "_blank", "noopener,noreferrer");
  };

  const base =
    "focus-ring inline-flex items-center gap-1.5 rounded-xl border border-ink/12 bg-white px-3 py-2 text-[12px] font-medium text-ink/65 transition hover:border-ink/25 hover:text-ink disabled:cursor-not-allowed disabled:opacity-45";

  return (
    <div className={cn("flex flex-wrap items-center gap-2", className)}>
      <button
        type="button"
        onClick={() => downloadCsv(filename, rows)}
        disabled={disabled}
        title="Télécharge la vue courante en fichier CSV"
        className={base}
      >
        <Download className="size-3.5" /> CSV
      </button>
      <button
        type="button"
        onClick={handleSheet}
        disabled={disabled}
        title="Copie les lignes et ouvre un nouveau Google Sheet : collez avec Ctrl+V"
        className={base}
      >
        <Sheet className="size-3.5" /> Google Sheet
      </button>
    </div>
  );
}
