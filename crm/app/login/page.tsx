import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth-server";
import { LoginForm } from "@/components/auth/login-form";

export const dynamic = "force-dynamic";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const session = await getSession();
  if (session) redirect("/admin");

  const { next } = await searchParams;
  const target = next && next.startsWith("/") ? next : "/admin";

  return (
    <main className="fixed inset-0 overflow-hidden overscroll-none bg-graphite">
      {/* Photo plein écran : zoom arrière à l'ouverture */}
      <div className="absolute inset-0 overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/login-hero.jpg"
          alt="Immeuble contemporain — Maison Benali"
          className="login-hero absolute inset-0 h-full w-full object-cover"
        />
        <span
          aria-hidden
          className="absolute inset-0 bg-gradient-to-b from-graphite/45 via-graphite/10 to-graphite/70 lg:bg-gradient-to-r lg:from-graphite/25 lg:via-transparent lg:to-graphite/45"
        />
      </div>

      {/* Volet blanc : monte du bas sur mobile, arrive de la gauche sur desktop */}
      <div className="login-panel absolute inset-x-0 bottom-0 top-[32dvh] bg-white lg:inset-y-0 lg:left-0 lg:right-auto lg:top-0 lg:w-[54%]">
        {/* Arche douce horizontale (mobile) */}
        <span
          aria-hidden
          className="pointer-events-none absolute -top-[68px] left-1/2 h-[136px] w-[150%] -translate-x-1/2 rounded-[50%] bg-white lg:hidden"
        />

        {/* Arche douce verticale (desktop) */}
        <span
          aria-hidden
          className="pointer-events-none absolute -right-[120px] top-1/2 hidden h-[150%] w-[240px] -translate-y-1/2 rounded-[50%] bg-white lg:block"
        />

        <div className="relative flex h-full w-full flex-col items-center justify-center px-6 pb-8 pt-12 sm:px-10 lg:px-14 lg:py-16">
          <div className="login-stagger w-full max-w-[440px]">
            <div className="mb-9 flex flex-col items-center text-center lg:mb-8">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/brand/maison-benali-logo.svg"
                alt="Maison Benali"
                width={220}
                height={54}
                className="h-auto w-[214px] lg:w-[220px]"
              />
              <span aria-hidden className="mt-4 block h-px w-16 bg-ink/10 lg:mt-6 lg:mx-0" />
            </div>

            <LoginForm next={target} framed={false} compact />
          </div>
        </div>
      </div>
    </main>
  );
}
