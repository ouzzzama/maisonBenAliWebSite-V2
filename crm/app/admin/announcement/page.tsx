import { AnnouncementForm } from "@/components/announcement/announcement-form";
import { getAnnouncement } from "@/lib/announcement";

export const dynamic = "force-dynamic";

export default async function AnnouncementPage() {
  const announcement = await getAnnouncement();

  return (
    <div className="grid gap-6">
      <div>
        <h1 className="text-[22px] font-semibold tracking-[-0.02em] text-ink">Bandeau du site</h1>
        <p className="mt-1 max-w-2xl text-[13px] leading-relaxed text-muted">
          Textes du bandeau orange de l&apos;accueil, sous la barre de navigation.
        </p>
      </div>
      <AnnouncementForm initial={announcement} />
    </div>
  );
}
