import { NextRequest, NextResponse } from "next/server";
import { getAnnouncement, saveAnnouncement } from "@/lib/announcement";
import type { AnnouncementItem, AnnouncementTheme } from "@/lib/announcement";

export const dynamic = "force-dynamic";

/**
 * Bandeau d'annonce du site (une seule ligne).
 *
 *   GET   /api/announcements   → contenu courant
 *   PATCH /api/announcements   → met à jour badge, CTA et messages
 */
export async function GET() {
  try {
    return NextResponse.json(await getAnnouncement());
  } catch (error) {
    console.error("GET announcements failed:", error);
    return NextResponse.json({ error: "Lecture impossible" }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      active?: boolean;
      badge?: string;
      ctaLabel?: string;
      ctaHref?: string;
      items?: AnnouncementItem[];
      themes?: AnnouncementTheme[];
    };
    const updated = await saveAnnouncement(body);
    return NextResponse.json(updated);
  } catch (error) {
    console.error("PATCH announcements failed:", error);
    return NextResponse.json({ error: "Enregistrement impossible" }, { status: 500 });
  }
}
