"use client";

import dynamic from "next/dynamic";

/**
 * Le graphique recharts (≈130 Ko de JS) n'est chargé qu'une fois la page
 * affichée : il ne retarde ni le HTML ni l'interactivité du CRM.
 */
export const LazyRevenueChart = dynamic(
  () => import("@/components/charts/revenue-chart").then((mod) => mod.RevenueChart),
  {
    ssr: false,
    loading: () => (
      <div
        className="h-[280px] w-full animate-pulse rounded-2xl bg-ink/[0.04]"
        role="status"
        aria-label="Chargement du graphique"
      />
    ),
  }
);
