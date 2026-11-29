import { NextRequest, NextResponse } from "next/server";
import { getPaperProfile, savePaperProfile } from "@/lib/paper";
import type { PaperProfile } from "@/lib/paper";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return NextResponse.json(await getPaperProfile());
  } catch (error) {
    console.error("GET paper-profile failed:", error);
    return NextResponse.json({ error: "Lecture impossible" }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const body = (await request.json()) as Partial<PaperProfile>;
    return NextResponse.json(await savePaperProfile(body));
  } catch (error) {
    console.error("PATCH paper-profile failed:", error);
    return NextResponse.json({ error: "Enregistrement impossible" }, { status: 500 });
  }
}
