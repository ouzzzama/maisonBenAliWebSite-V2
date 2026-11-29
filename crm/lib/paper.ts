import { createRow, getRow, updateRow } from "./repo";
import type { PaperProfile } from "./demo-data";
import { demoPaperProfile } from "./demo-data";

/**
 * Identité imprimée sur la papeterie (en-tête des factures, devis, contrats).
 *
 * Une seule ligne « paper_profile » : elle est créée à la première lecture avec
 * les coordonnées de la maison, puis éditée depuis CRM → Papeterie.
 */

const ID = "paper_profile";

const FIELDS = [
  "name",
  "legalName",
  "address",
  "city",
  "phone",
  "email",
  "website",
  "ice",
  "rc",
  "ifNumber",
  "patente",
  "cnss",
  "iban",
  "bank",
  "footer",
  "logoUrl",
  "stampUrl",
] as const satisfies readonly (keyof PaperProfile)[];

export type { PaperProfile };

export async function getPaperProfile(): Promise<PaperProfile> {
  const row = await getRow("paperProfile", ID);
  if (row) return { ...demoPaperProfile, ...(row as unknown as Partial<PaperProfile>) };
  try {
    const created = await createRow("paperProfile", {
      ...demoPaperProfile,
      id: ID,
    } as unknown as Record<string, unknown> & { id: string });
    return { ...demoPaperProfile, ...(created as unknown as Partial<PaperProfile>) };
  } catch {
    return demoPaperProfile;
  }
}

export async function savePaperProfile(input: Partial<PaperProfile>): Promise<PaperProfile> {
  await getPaperProfile();
  const patch: Record<string, unknown> = {};
  for (const field of FIELDS) {
    const value = input[field];
    if (typeof value === "string") patch[field] = value.trim();
  }
  const updated = await updateRow("paperProfile", ID, patch);
  return { ...demoPaperProfile, ...((updated ?? {}) as unknown as Partial<PaperProfile>) };
}
