/**
 * Export de collections vers un fichier CSV ou vers un tableur.
 *
 * Le CSV utilise le point-virgule (séparateur attendu par Excel en français) et
 * un BOM UTF-8, sinon les accents s'affichent mal à l'ouverture. Le TSV sert au
 * collage direct dans un Google Sheet.
 */

export type ExportCell = string | number | null | undefined;
export type ExportRows = ExportCell[][];

function text(value: ExportCell): string {
  if (value === null || value === undefined) return "";
  return String(value);
}

function escapeCsv(value: string): string {
  return /[";\n\r]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
}

export function toCsv(rows: ExportRows): string {
  return rows.map((row) => row.map((cell) => escapeCsv(text(cell))).join(";")).join("\r\n");
}

export function toTsv(rows: ExportRows): string {
  return rows
    .map((row) => row.map((cell) => text(cell).replace(/\t|\r?\n/g, " ")).join("\t"))
    .join("\n");
}

/** Télécharge les lignes en `.csv` (nom sans extension : elle est ajoutée ici). */
export function downloadCsv(filename: string, rows: ExportRows): void {
  const csv = "\ufeff" + toCsv(rows);
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename.endsWith(".csv") ? filename : `${filename}.csv`;
  link.rel = "noopener";
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Date courte pour nommer les fichiers exportés. */
export function exportStamp(date = new Date()): string {
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}
