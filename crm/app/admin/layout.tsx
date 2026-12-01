import { redirect } from "next/navigation";
import type { Viewport } from "next";
import { getSession } from "@/lib/auth-server";
import { Sidebar } from "@/components/admin/sidebar";
import { DockFormProvider } from "@/components/admin/dock-form";

export const dynamic = "force-dynamic";

/* viewport-fit=cover : l'application va sous les encoches des iPhone récents,
   et les marges de sécurité (safe-area) gèrent les barres système. */
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#0c0f13",
};

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session) redirect("/login");

  return (
    /* DockFormProvider : sur mobile, les formulaires se rendent dans le
       panneau du dock (voir components/admin/dock-form.tsx). */
    <DockFormProvider>
    <div className="min-h-dvh bg-cream lg:grid lg:h-dvh lg:grid-cols-[262px_minmax(0,1fr)] lg:overflow-hidden">
      <Sidebar user={{ email: session.email, name: session.name }} />
      {/* .crm-shell : la colonne se resserre quand un panneau latéral droit
          s'ouvre, au lieu d'être recouverte par un voile. */}
      <div className="crm-shell flex min-h-dvh flex-col bg-cream lg:min-h-0 lg:overflow-y-auto">
        <main className="crm-main mx-auto w-full max-w-[1480px] flex-1 px-4 py-5 sm:px-6 lg:px-9 lg:py-8">
          {children}
        </main>
        <footer className="hidden flex-wrap items-center gap-x-3 gap-y-2 border-t border-ink/8 px-6 py-4 text-[11px] text-ink/40 lg:flex">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/brand/maison-benali-logo.svg"
            alt="Maison Benali"
            width={147}
            height={36}
            className="h-5 w-auto opacity-60"
          />
          <span>
            CRM interne · données de démonstration tant que
            <code className="mx-1 rounded bg-ink/5 px-1 py-0.5">DATABASE_URL</code>
            n&apos;est pas branché.
          </span>
        </footer>
      </div>
      {/* Flou progressif du bas de fenêtre : trois nappes de flou croissant qui
          estompent le contenu au bord de l'écran (voir .crm-bottomblur). */}
      <div className="crm-bottomblur" aria-hidden="true">
        <span />
        <span />
        <span />
      </div>
    </div>
    </DockFormProvider>
  );
}
