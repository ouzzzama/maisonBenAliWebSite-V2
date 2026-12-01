"use client";

import * as React from "react";
import Link from "next/link";
import { useDockForm } from "@/components/admin/dock-form";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  BarChart3,
  CalendarDays,
  ClipboardList,
  ExternalLink,
  FileText,
  FolderKanban,
  Globe,
  Inbox,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Newspaper,
  Package,
  Users,
  UserSquare2,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3001";

type NavItem = { href: string; label: string; icon: LucideIcon };
type NavGroup = { label?: string; items: NavItem[] };

/**
 * Le CRM est découpé par secteur : chaque secteur gère son propre catalogue,
 * et les finances consolident les quatre.
 */
const NAV_GROUPS: NavGroup[] = [
  { items: [{ href: "/admin", label: "Tableau de bord", icon: LayoutDashboard }] },
  {
    /* vente, location, boutique et Benali Cars sont réunis sur une seule page
       avec leurs boutons de bascule */
    items: [{ href: "/admin/stock", label: "Gestion de stock", icon: Package }],
  },
  {
    label: "Suivi immobilier",
    items: [
      { href: "/admin/projects", label: "Projets VEFA", icon: FolderKanban },
      { href: "/admin/bookings", label: "Réservations & conciergerie", icon: CalendarDays },
    ],
  },
  {
    label: "Marketplaces",
    items: [{ href: "/admin/marketplaces", label: "Annonces & portails", icon: Globe }],
  },
  {
    label: "Finances",
    items: [
      { href: "/admin/finance", label: "Gestion financière", icon: BarChart3 },
      { href: "/admin/papeterie", label: "Papeterie & documents", icon: FileText },
    ],
  },
  {
    label: "Ressources humaines",
    items: [{ href: "/admin/rh", label: "Tâches & équipe", icon: ClipboardList }],
  },
  {
    label: "Relation client & contenu",
    items: [
      { href: "/admin/inbox", label: "Boîte de réception", icon: Inbox },
      { href: "/admin/leads", label: "Leads", icon: UserSquare2 },
      { href: "/admin/clients", label: "Clients", icon: Users },
      { href: "/admin/blog", label: "Blog", icon: Newspaper },
      { href: "/admin/announcement", label: "Bandeau du site", icon: Megaphone },
    ],
  },
];

/** Raccourcis en pastilles autour du cercle du dock, comme sur le site. */
const DOCK_SHORTCUTS: { href: string; label: string; icon: LucideIcon }[] = [
  /* deux pastilles de chaque côté du cercle : la liste est coupée en deux
     (slice(0, 2) à gauche, slice(2) à droite) */
  { href: "/admin", label: "Accueil", icon: LayoutDashboard },
  { href: "/admin/stock", label: "Stock", icon: Package },
  { href: "/admin/bookings", label: "Réservations", icon: CalendarDays },
  { href: "/admin/leads", label: "Leads", icon: UserSquare2 },
];

/**
 * Le menu du dock est une grille de tuiles carrées : une icône et un libellé
 * court par destination, dans l'ordre du menu latéral. Les libellés complets
 * restent dans l'aria-label de chaque tuile.
 */
const DOCK_SHORT_LABEL: Record<string, string> = {
  "/admin": "Tableau",
  "/admin/stock": "Stock",
  "/admin/projects": "Projets",
  "/admin/bookings": "Réservations",
  "/admin/marketplaces": "Annonces",
  "/admin/finance": "Finances",
  "/admin/papeterie": "Papeterie",
  "/admin/rh": "Équipe",
  "/admin/inbox": "Boîte",
  "/admin/leads": "Leads",
  "/admin/clients": "Clients",
  "/admin/blog": "Blog",
  "/admin/announcement": "Bandeau",
};

/* La tuile « Projets » est retirée du menu du dock (mobile). La page reste
   accessible depuis le menu latéral, sur desktop. */
const DOCK_HIDDEN = new Set(["/admin/projects"]);

const DOCK_TILES: NavItem[] = NAV_GROUPS.flatMap((group) => group.items)
  .filter((item) => !DOCK_HIDDEN.has(item.href))
  .map((item) => ({
    ...item,
    label: DOCK_SHORT_LABEL[item.href] ?? item.label,
  }));

const DOCK_FULL_LABEL: Record<string, string> = Object.fromEntries(
  NAV_GROUPS.flatMap((group) => group.items).map((item) => [item.href, item.label])
);

function isNavActive(pathname: string, deal: string, item: NavItem): boolean {
  const [path, query] = item.href.split("?");
  if (path === "/admin") return pathname === "/admin";
  if (!pathname.startsWith(path)) return false;
  if (!query) return !deal || path !== "/admin/products";
  const wanted = new URLSearchParams(query).get("deal");
  return (deal || "vente") === wanted;
}

function initials(name: string, email: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return email.slice(0, 2).toUpperCase();
}

function useSignOut() {
  const router = useRouter();
  const [pending, setPending] = React.useState(false);

  const signOut = React.useCallback(async () => {
    setPending(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      router.replace("/login");
      router.refresh();
    }
  }, [router]);

  return { signOut, pending };
}

function NavLink({
  item,
  active,
  onNavigate,
}: {
  item: NavItem;
  active: boolean;
  onNavigate?: () => void;
}) {
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      className={cn(
        "focus-ring group flex items-center gap-3 rounded-xl px-3 py-2 text-[13px] font-medium transition",
        active ? "bg-white/12 text-white" : "text-white/60 hover:bg-white/6 hover:text-white"
      )}
    >
      <Icon
        className={cn(
          "size-[17px] shrink-0 transition",
          active ? "text-coral" : "text-white/45 group-hover:text-white/80"
        )}
      />
      <span className="truncate">{item.label}</span>
      {active ? <span className="ml-auto size-1.5 rounded-full bg-coral" /> : null}
    </Link>
  );
}

function NavList({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const deal = searchParams.get("deal") ?? "";

  return (
    <nav className="flex flex-col gap-0.5">
      {NAV_GROUPS.map((group, index) => (
        <div key={group.label ?? `group-${index}`} className={cn(index > 0 && "mt-3")}>
          {group.label ? (
            <p className="mb-1 px-3 text-[10px] font-bold uppercase tracking-[0.14em] text-white/30">
              {group.label}
            </p>
          ) : null}
          <div className="flex flex-col gap-0.5">
            {group.items.map((item) => (
              <NavLink
                key={item.href}
                item={item}
                active={isNavActive(pathname, deal, item)}
                onNavigate={onNavigate}
              />
            ))}
          </div>
        </div>
      ))}
    </nav>
  );
}

function Brand() {
  return (
    <Link href="/admin" className="focus-ring group flex w-full items-center justify-center rounded-xl">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/brand/maison-benali-logo-white.svg"
        alt="Maison Benali — Espace CRM"
        width={184}
        height={45}
        className="h-11 w-auto transition group-hover:opacity-90"
      />
    </Link>
  );
}

function AccountCard({ user }: { user: { email: string; name: string } }) {
  const { signOut, pending } = useSignOut();

  return (
    <div className="relative mt-auto overflow-hidden rounded-2xl border border-white/8 bg-white/[0.04] p-3.5">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/brand/monogram-b-white.svg"
        alt=""
        aria-hidden
        width={76}
        height={81}
        className="pointer-events-none absolute -bottom-4 -right-3 w-[74px] opacity-[0.07]"
      />
      <p className="text-[11px] font-semibold text-white/70">Connecté en tant que</p>
      <div className="mt-2 flex items-center gap-2.5">
        <span className="grid size-8 place-items-center rounded-full bg-white/12 text-[11px] font-semibold text-white">
          {initials(user.name, user.email)}
        </span>
        <span className="min-w-0 leading-tight">
          <span className="block truncate text-[12px] font-medium text-white">{user.name}</span>
          <span className="block truncate text-[10px] text-white/45">{user.email}</span>
        </span>
      </div>
      <button
        type="button"
        onClick={signOut}
        disabled={pending}
        className="focus-ring mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-white/10 px-2 py-1.5 text-[11px] font-semibold text-white/60 transition hover:border-white/25 hover:text-white disabled:opacity-50"
      >
        <LogOut className="size-3.5" />
        Se déconnecter
      </button>
    </div>
  );
}

function DockShortcut({
  item,
  active,
}: {
  item: { href: string; label: string; icon: LucideIcon };
  active: boolean;
}) {
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      aria-label={item.label}
      title={item.label}
      aria-current={active ? "page" : undefined}
      className="crm-dock__quick-btn"
    >
      <Icon className="size-[19px]" />
    </Link>
  );
}

/**
 * Dock mobile du CRM : le cercle dégradé du site, posé en bas de l'écran, qui
 * se déploie en panneau arrondi. Les quatre raccourcis restent en pastilles
 * autour du cercle et s'effacent quand le panneau s'ouvre.
 */
function MobileDock({ user }: { user: { email: string; name: string } }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const deal = searchParams.get("deal") ?? "";
  const [open, setOpen] = React.useState(false);
  const { signOut, pending } = useSignOut();
  /* Quand un formulaire s'ouvre, le panneau se transforme en formulaire. */
  const { setHost, active: formActive } = useDockForm();

  const rootRef = React.useRef<HTMLDivElement>(null);
  const shapeRef = React.useRef<HTMLDivElement>(null);
  const panelRef = React.useRef<HTMLElement>(null);
  const listRef = React.useRef<HTMLDivElement>(null);

  /* Même géométrie que le dock du site : largeur plafonnée à 340 px, marge
     latérale de 18 px (16 px sur petit téléphone) et 96/102 px réservés en bas
     pour le cercle qui reste au centre. La liste défile si elle est plus
     haute que l'écran. */
  const applySize = React.useCallback(() => {
    const shape = shapeRef.current;
    const panel = panelRef.current;
    const list = listRef.current;
    if (!shape || !panel || !list) return;

    /* Formulaire ouvert : le panneau prend une grande feuille arrondie et
       laisse le formulaire occuper toute la surface. */
    if (formActive) {
      const width = Math.min(400, window.innerWidth - 16);
      const height = Math.min(window.innerHeight - 24, 780);
      shape.style.width = `${width}px`;
      shape.style.height = `${height}px`;
      shape.style.borderRadius = "26px";
      panel.style.top = "10px";
      panel.style.left = "10px";
      panel.style.right = "10px";
      panel.style.bottom = "10px";
      panel.style.width = `${width - 20}px`;
      list.style.maxHeight = "none";
      return;
    }

    panel.style.bottom = "";

    const narrow = window.innerWidth <= 480;
    const width = Math.min(340, window.innerWidth - 28);
    const insetX = narrow ? 16 : 18;
    const pad = narrow ? 96 : 102;

    shape.style.width = `${width}px`;
    panel.style.left = `${insetX}px`;
    panel.style.right = `${insetX}px`;
    panel.style.width = `${width - insetX * 2}px`;

    list.style.maxHeight = "none";
    const height = Math.min(list.scrollHeight + pad, window.innerHeight - 48);
    shape.style.height = `${height}px`;
    shape.style.borderRadius = `${narrow ? 24 : 26}px`;
    list.style.maxHeight = `${height - pad}px`;
  }, [formActive]);

  React.useLayoutEffect(() => {
    if (!open) {
      shapeRef.current?.removeAttribute("style");
      panelRef.current?.removeAttribute("style");
      listRef.current?.removeAttribute("style");
      return;
    }

    applySize();
    const frame = requestAnimationFrame(applySize);
    window.addEventListener("resize", applySize);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", applySize);
    };
  }, [open, formActive, applySize]);

  /* Formulaire ouvert : le panneau s'ouvre de lui-même. */
  React.useEffect(() => {
    if (formActive) setOpen(true);
  }, [formActive]);

  /* Un changement de page referme le dock (sauf pendant un formulaire). */
  React.useEffect(() => {
    if (formActive) return;
    setOpen(false);
  }, [pathname, formActive]);

  React.useEffect(() => {
    if (!open || formActive) return;

    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open, formActive]);

  const delay = (index: number) => (open ? `${0.16 + index * 0.02}s` : "0s");

  return (
    <div ref={rootRef} className={cn("crm-dock lg:hidden", open && "is-open")}>
      <div className="crm-dock__quick crm-dock__quick--left">
        {DOCK_SHORTCUTS.slice(0, 2).map((item) => (
          <DockShortcut
            key={item.href}
            item={item}
            active={isNavActive(pathname, deal, item)}
          />
        ))}
      </div>
      <div className="crm-dock__quick crm-dock__quick--right">
        {DOCK_SHORTCUTS.slice(2).map((item) => (
          <DockShortcut
            key={item.href}
            item={item}
            active={isNavActive(pathname, deal, item)}
          />
        ))}
      </div>

      <div ref={shapeRef} className={cn("crm-dock__shape", formActive && "is-form")}>
        {formActive ? null : (
        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          aria-expanded={open}
          aria-controls="crmDockPanel"
          aria-label={open ? "Fermer le menu" : "Ouvrir le menu"}
          className="crm-dock__btn"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/brand/monogram-b-white.svg"
            alt=""
            aria-hidden
            className="crm-dock__mark"
            width={27}
            height={29}
          />
          <span className="crm-dock__close" aria-hidden>
            <i />
            <i />
          </span>
        </button>
        )}

        <nav
          ref={panelRef}
          id="crmDockPanel"
          aria-label="Menu principal"
          aria-hidden={!open}
          className="crm-dock__panel"
        >
          <div ref={listRef} className="crm-dock__scroll">
            {formActive ? <div ref={setHost} className="crm-dock__form" /> : null}
            {formActive ? null : (
            <>
            <div className="crm-dock__grid">
              {DOCK_TILES.map((item, index) => {
                const Icon = item.icon;
                const active = isNavActive(pathname, deal, item);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setOpen(false)}
                    aria-current={active ? "page" : undefined}
                    aria-label={DOCK_FULL_LABEL[item.href] ?? item.label}
                    title={DOCK_FULL_LABEL[item.href] ?? item.label}
                    className={cn("crm-dock__tile", active && "is-current")}
                    style={{ transitionDelay: delay(index) }}
                  >
                    <Icon className="crm-dock__tile-icon" aria-hidden />
                    <span className="crm-dock__tile-label">{item.label}</span>
                  </Link>
                );
              })}
            </div>

            <div className="crm-dock__foot" style={{ transitionDelay: delay(DOCK_TILES.length) }}>
              <div className="crm-dock__account">
                <span className="crm-dock__avatar">{initials(user.name, user.email)}</span>
                <span className="crm-dock__who">
                  <strong>{user.name}</strong>
                  <em>{user.email}</em>
                </span>
              </div>
              <div className="crm-dock__actions">
                <a href={SITE_URL} target="_blank" rel="noopener" className="crm-dock__action">
                  <ExternalLink className="size-[14px]" aria-hidden />
                  Site public
                </a>
                <button
                  type="button"
                  onClick={signOut}
                  disabled={pending}
                  className="crm-dock__action disabled:opacity-50"
                >
                  <LogOut className="size-[14px]" aria-hidden />
                  Déconnexion
                </button>
              </div>
            </div>
            </>
            )}
          </div>
        </nav>
      </div>
    </div>
  );
}

export function Sidebar({ user }: { user: { email: string; name: string } }) {
  const pathname = usePathname();

  const isCurrent = (href: string) =>
    href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);

  return (
    <>
      {/* mobile top bar — le menu passe par le dock flottant */}
      <div className="crm-topbar sticky top-0 z-30 flex items-center justify-center border-b border-ink/8 bg-white px-4 lg:hidden">
        <Link href="/admin" className="flex items-center justify-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/brand/maison-benali-logo.svg"
            alt="Maison Benali — Espace CRM"
            width={184}
            height={45}
            className="h-10 w-auto"
          />
        </Link>
      </div>

      <MobileDock user={user} />

      {/* desktop rail — the column wrapper paints the graphite down to the very
          bottom of the page, so no cream band appears under a short sidebar */}
      <div className="hidden bg-graphite lg:block lg:h-dvh lg:overflow-hidden">
        <aside className="crm-sidebar sticky top-0 flex h-dvh flex-col overflow-hidden border-r border-white/5 bg-graphite p-4">
          <div className="mb-5 shrink-0 px-1">
            <Brand />
          </div>
          {/* Le menu défile si la fenêtre est courte : rien n'est rogné et le
              compte reste toujours visible en bas. */}
          <div className="sidebar-scroll -mx-1 min-h-0 flex-1 overflow-hidden px-1 pb-3">
            <NavList />
            <a
              href={SITE_URL}
              target="_blank"
              rel="noopener"
              className="focus-ring mt-3 flex items-center gap-2 rounded-xl border border-white/8 px-3 py-2 text-[12px] font-medium text-white/55 transition hover:border-white/20 hover:text-white"
            >
              <ExternalLink className="size-3.5 text-coral" />
              Voir le site public
            </a>
          </div>
          <div className="shrink-0 pt-3">
            <AccountCard user={user} />
          </div>
        </aside>
      </div>
    </>
  );
}
