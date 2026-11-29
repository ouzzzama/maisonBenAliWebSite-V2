import { createRow, listRows, updateRow } from "./repo";
import type { Row } from "./types";
import type { Announcement, AnnouncementItem, AnnouncementTheme } from "./demo-data";
import { demoAnnouncements } from "./demo-data";

/**
 * Bandeau d'annonce de l'accueil (une seule ligne).
 *
 * Le site lit cette ligne via /api/public/announcement ; le CRM l'édite sur
 * /admin/announcement. Une base vide reçoit automatiquement les valeurs
 * d'origine, pour que le bandeau reste identique au HTML livré.
 */

export type { Announcement, AnnouncementItem, AnnouncementTheme };

const FALLBACK = demoAnnouncements[0];

function text(value: unknown, fallback: string): string {
  const out = typeof value === "string" ? value.trim() : "";
  return out || fallback;
}

function normalizeItems(value: unknown): AnnouncementItem[] {
  if (!Array.isArray(value)) return FALLBACK.items;
  const items = value
    .map((entry) => {
      const row = (entry ?? {}) as Record<string, unknown>;
      return {
        title: typeof row.title === "string" ? row.title.trim() : "",
        detail: typeof row.detail === "string" ? row.detail.trim() : "",
      };
    })
    .filter((item) => item.title || item.detail);
  return items.length ? items : FALLBACK.items;
}

function normalizeThemes(value: unknown): AnnouncementTheme[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((entry) => {
      const row = (entry ?? {}) as Record<string, unknown>;
      const name = typeof row.name === "string" ? row.name.trim() : "";
      if (!name) return null;
      return {
        id: typeof row.id === "string" && row.id ? row.id : `theme_${Math.random().toString(36).slice(2, 9)}`,
        name,
        badge: text(row.badge, FALLBACK.badge),
        ctaLabel: text(row.ctaLabel, FALLBACK.ctaLabel),
        ctaHref: text(row.ctaHref, FALLBACK.ctaHref),
        items: normalizeItems(row.items),
        savedAt: typeof row.savedAt === "string" ? row.savedAt : new Date().toISOString(),
      };
    })
    .filter((theme): theme is AnnouncementTheme => theme !== null);
}

function normalize(row: Row): Announcement {
  return {
    id: row.id,
    active: row.active !== false,
    badge: text(row.badge, FALLBACK.badge),
    ctaLabel: text(row.ctaLabel, FALLBACK.ctaLabel),
    ctaHref: text(row.ctaHref, FALLBACK.ctaHref),
    items: normalizeItems(row.items),
    themes: normalizeThemes(row.themes),
    updatedAt: String(row.updatedAt ?? row.createdAt ?? new Date().toISOString()),
  };
}

/** Le bandeau courant ; créé à la volée la première fois. */
export async function getAnnouncement(): Promise<Announcement> {
  const rows = await listRows("announcements");
  if (rows.length) return normalize(rows[0]);
  const created = await createRow("announcements", {
    id: FALLBACK.id,
    active: FALLBACK.active,
    badge: FALLBACK.badge,
    ctaLabel: FALLBACK.ctaLabel,
    ctaHref: FALLBACK.ctaHref,
    items: FALLBACK.items,
    themes: [],
    createdAt: new Date().toISOString(),
  });
  return normalize(created);
}

export type AnnouncementInput = {
  active?: boolean;
  badge?: string;
  ctaLabel?: string;
  ctaHref?: string;
  items?: AnnouncementItem[];
  themes?: AnnouncementTheme[];
};

export async function saveAnnouncement(input: AnnouncementInput): Promise<Announcement> {
  const current = await getAnnouncement();
  const patch: Row = { id: current.id };
  if (typeof input.active === "boolean") patch.active = input.active;
  if (typeof input.badge === "string") patch.badge = input.badge.trim() || FALLBACK.badge;
  if (typeof input.ctaLabel === "string") patch.ctaLabel = input.ctaLabel.trim() || FALLBACK.ctaLabel;
  if (typeof input.ctaHref === "string") patch.ctaHref = input.ctaHref.trim() || FALLBACK.ctaHref;
  if (Array.isArray(input.items)) patch.items = normalizeItems(input.items);
  if (Array.isArray(input.themes)) patch.themes = normalizeThemes(input.themes);

  const updated = await updateRow("announcements", current.id, patch);
  return updated ? normalize(updated) : current;
}
