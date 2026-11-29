import { PapeterieView } from "@/components/papeterie/papeterie-view";
import { listRows } from "@/lib/repo";
import { getPaperProfile } from "@/lib/paper";
import type { PaperDoc, PaperFile } from "@/lib/demo-data";

export const dynamic = "force-dynamic";

export default async function PapeteriePage() {
  const [docs, files, profile] = await Promise.all([
    listRows("paperDocs"),
    listRows("paperFiles"),
    getPaperProfile(),
  ]);

  return (
    <PapeterieView
      initialDocs={(docs as unknown as PaperDoc[]).sort((a, b) =>
        String(b.createdAt).localeCompare(String(a.createdAt))
      )}
      initialFiles={files as unknown as PaperFile[]}
      initialProfile={profile}
    />
  );
}
