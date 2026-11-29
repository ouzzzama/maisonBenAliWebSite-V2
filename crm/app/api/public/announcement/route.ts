import { NextResponse } from "next/server";
import { getAnnouncement } from "@/lib/announcement";

export const dynamic = "force-dynamic";

/** The public website is the only allowed caller (set WEBSITE_ORIGIN in prod). */
const ALLOWED_ORIGIN = process.env.WEBSITE_ORIGIN ?? "*";

const cors = {
  "Access-Control-Allow-Origin": ALLOWED_ORIGIN,
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  Vary: "Origin",
};

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: cors });
}

/**
 * Bandeau d'annonce public de l'accueil.
 *
 *   GET /api/public/announcement → { active, badge, ctaLabel, ctaHref, items }
 *
 * `active: false` masque le bandeau sur le site.
 */
export async function GET() {
  try {
    const announcement = await getAnnouncement();
    return NextResponse.json(
      {
        active: announcement.active,
        badge: announcement.badge,
        ctaLabel: announcement.ctaLabel,
        ctaHref: announcement.ctaHref,
        items: announcement.items,
        updatedAt: announcement.updatedAt,
      },
      { headers: { ...cors, "Cache-Control": "public, max-age=60" } }
    );
  } catch (error) {
    console.error("GET public announcement failed:", error);
    return NextResponse.json({ error: "Lecture impossible" }, { status: 500, headers: cors });
  }
}
