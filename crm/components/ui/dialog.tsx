"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Panneau latéral droit, dans le flux de la page.
 *
 * Tous les formulaires du CRM (leads, clients, réservations, biens, annonces,
 * blog, boutique, finances…) s'ouvrent ici : le panneau glisse depuis le bord
 * droit, à la même largeur que la barre latérale de gauche, et le contenu
 * principal se resserre d'autant au lieu d'être recouvert par un voile.
 */
export function Dialog({
  open,
  onClose,
  title,
  description,
  children,
  size = "md",
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  size?: "sm" | "md" | "lg";
}) {
  const [mounted, setMounted] = React.useState(false);
  /* visible garde le panneau monté le temps de l'animation de sortie */
  const [visible, setVisible] = React.useState(false);
  const [closing, setClosing] = React.useState(false);
  const timer = React.useRef<number | null>(null);

  React.useEffect(() => setMounted(true), []);

  React.useEffect(() => {
    if (!mounted) return;
    if (timer.current) {
      window.clearTimeout(timer.current);
      timer.current = null;
    }
    if (open) {
      setClosing(false);
      setVisible(true);
      return;
    }
    if (!visible) return;
    setClosing(true);
    timer.current = window.setTimeout(() => {
      setVisible(false);
      setClosing(false);
      timer.current = null;
    }, 240);
  }, [open, mounted, visible]);

  React.useEffect(
    () => () => {
      if (timer.current) window.clearTimeout(timer.current);
    },
    []
  );

  const active = open || visible;

  React.useEffect(() => {
    if (!active) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [active, onClose]);

  /* La classe posée sur <body> resserre la colonne principale (.crm-shell) de
     la largeur du panneau, pendant toute la durée de l'animation. */
  React.useEffect(() => {
    if (!visible) {
      document.body.classList.remove("crm-drawer-open");
      return;
    }
    document.body.classList.add("crm-drawer-open");
    return () => document.body.classList.remove("crm-drawer-open");
  }, [visible]);

  if (!mounted || !visible) return null;

  const state = closing ? "closed" : "open";

  // Portal sur document.body : le panneau se pose au bord droit de l'écran,
  // sans être rogné par le conteneur du back-office. Aucun voile : la page
  // reste visible, elle se resserre simplement (cf. .crm-shell).
  return createPortal(
    <div className="fixed inset-y-0 right-0 z-50 flex justify-end">
      <div
        role="dialog"
        aria-label={title}
        data-state={state}
        aria-description={description || undefined}
        className={cn(
          "crm-drawer relative z-10 flex h-full w-full flex-col border-l border-ink/10 bg-white",
          size === "sm" && "max-w-[420px]",
          size === "md" && "max-w-[560px]",
          size === "lg" && "max-w-[760px]",
          /* desktop : 445 px, soit 70 % de plus que la barre latérale de
             gauche (262 px) — les formulaires respirent sur deux colonnes. */
          "lg:w-[445px] lg:max-w-[445px]"
        )}
      >
        <div className="flex shrink-0 items-start justify-between gap-4 border-b border-ink/8 px-5 py-4 sm:px-6 sm:py-5">
          {/* Le panneau est étroit : le titre suffit, la description reste
              disponible pour les lecteurs d'écran (aria-description). */}
          <h2 className="min-w-0 flex-1 text-[17px] leading-snug font-semibold tracking-[-0.01em] text-ink">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="focus-ring grid size-9 shrink-0 place-items-center rounded-full text-ink/50 transition hover:bg-ink/5 hover:text-ink"
          >
            <X className="size-4" />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-6">{children}</div>
      </div>
    </div>,
    document.body
  );
}
