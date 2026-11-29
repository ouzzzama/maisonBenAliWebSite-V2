"use client";

import * as React from "react";
import Link from "next/link";
import {
  Blocks,
  Briefcase,
  Building2,
  CalendarDays,
  Car,
  FolderKanban,
  Home,
  House,
  KeyRound,
  LayoutGrid,
  Map as MapIcon,
  Store,
} from "lucide-react";
import { PageHeader } from "@/components/admin/page-header";
import { ExportButtons } from "@/components/admin/export-buttons";
import { ProductsView } from "@/components/products/products-view";
import { CarsView } from "@/components/cars/cars-view";
import { CATEGORY_LABEL, PRODUCT_CATEGORIES, normalizeCategory } from "@/lib/categories";
import { exportStamp, type ExportRows } from "@/lib/export";
import { RENTAL_STATUS_LABEL, cn, formatDate } from "@/lib/utils";
import type { CarRental, MarketplaceListing, Product } from "@/lib/demo-data";

/**
 * Un seul écran pour les catalogues du groupe. Les boutons de bascule
 * remplacent les entrées qu'occupaient auparavant le menu latéral, et un
 * panneau sombre « Explorer par catégorie » filtre les biens par type.
 */
const TABS = [
  { key: "vente", label: "Vente", icon: Home },
  { key: "location", label: "Location", icon: KeyRound },
  { key: "vefa", label: "Projets VEFA", icon: Building2 },
  { key: "cars", label: "Benali Cars", icon: Car },
] as const;

type StockTab = (typeof TABS)[number]["key"];

/** Icône de chaque catégorie de bien, reprise de la page publique. */
const CATEGORY_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  appartement: Building2,
  villa: Home,
  maison: House,
  riad: LayoutGrid,
  studio: KeyRound,
  terrain: MapIcon,
  bureau: Briefcase,
  commerce: Store,
  "projets-neufs": Blocks,
};

export function StockView({
  products,
  rentals,
  marketplaces = [],
}: {
  products: Product[];
  rentals: CarRental[];
  marketplaces?: MarketplaceListing[];
}) {
  const [active, setActive] = React.useState<StockTab>("vente");
  const [category, setCategory] = React.useState("");

  /* stock VEFA : les programmes neufs, vendus (catégorie « projets-neufs ») */
  const vefaProducts = products.filter(
    (product) =>
      product.deal !== "location" && normalizeCategory(product.category) === "projets-neufs"
  );

  const counts: Record<StockTab, number> = {
    vente: products.filter((product) => product.deal !== "location").length,
    location: products.filter((product) => product.deal === "location").length,
    vefa: vefaProducts.length,
    cars: rentals.length,
  };

  const dealProducts = products.filter((product) =>
    active === "location" ? product.deal === "location" : product.deal !== "location"
  );

  const categoryCount = (value: string) =>
    value
      ? dealProducts.filter((product) => normalizeCategory(product.category) === value).length
      : dealProducts.length;

  /* Lignes de l'export : le catalogue affiché, filtre de catégorie compris. */
  const exportRows = React.useMemo<ExportRows>(() => {
    if (active === "cars") {
      return [
        [
          "Référence",
          "Véhicule",
          "Immatriculation",
          "Client",
          "Téléphone",
          "Départ",
          "Retour",
          "Lieu",
          "Tarif / jour",
          "Total",
          "Statut",
        ],
        ...rentals.map((rental) => [
          rental.reference,
          rental.vehicle,
          rental.vehiclePlate,
          rental.clientName,
          rental.clientPhone,
          formatDate(rental.pickupAt),
          formatDate(rental.dropoffAt),
          rental.pickupLocation,
          rental.dailyRate,
          rental.totalPrice,
          RENTAL_STATUS_LABEL[rental.status] ?? rental.status,
        ]),
      ];
    }

    const catalogue =
      active === "vefa"
        ? products.filter(
            (product) =>
              product.deal !== "location" &&
              normalizeCategory(product.category) === "projets-neufs"
          )
        : products.filter((product) =>
            active === "location" ? product.deal === "location" : product.deal !== "location"
          );
    const list = catalogue.filter(
      (product) => !category || normalizeCategory(product.category) === category
    );

    return [
      [
        "Titre",
        "Catégorie",
        "Transaction",
        "Adresse",
        "Quartier",
        "Prix",
        "Surface",
        "Chambres",
        "Salles de bain",
        "Statut",
        "Créé le",
      ],
      ...list.map((product) => [
        product.title,
        CATEGORY_LABEL[normalizeCategory(product.category)] ?? product.category,
        product.deal === "location" ? "Location" : "Vente",
        product.address,
        product.location,
        product.price,
        product.surface,
        product.rooms,
        product.baths,
        product.published ? "Publié" : "Brouillon",
        formatDate(product.createdAt),
      ]),
    ];
  }, [active, category, products, rentals]);

  const exportName = `stock-${active === "cars" ? "benali-cars" : active}${
    category ? `-${category}` : ""
  }-${exportStamp()}`;

  return (
    <div className="animate-in">
      <PageHeader
        eyebrow="Catalogue"
        title="Gestion de stock"
        description="Biens à vendre, biens à louer, projets VEFA et Benali Cars sur une seule page : basculez de catalogue avec les boutons, puis affinez par catégorie de bien."
        actions={
          <>
            <Link
              href="/admin/projects"
              className="focus-ring inline-flex items-center gap-1.5 rounded-xl border border-ink/12 bg-white px-3 py-2 text-[12px] font-medium text-ink/65 transition hover:border-ink/25 hover:text-ink"
            >
              <FolderKanban className="size-3.5" /> Projets VEFA
            </Link>
            <Link
              href="/admin/bookings"
              className="focus-ring inline-flex items-center gap-1.5 rounded-xl border border-ink/12 bg-white px-3 py-2 text-[12px] font-medium text-ink/65 transition hover:border-ink/25 hover:text-ink"
            >
              <CalendarDays className="size-3.5" /> Réservations
            </Link>
          </>
        }
      />

      <div
        role="tablist"
        aria-label="Catalogues de stock"
        className="mb-3 grid w-full grid-cols-2 gap-1 rounded-2xl border border-ink/10 bg-white p-1 shadow-[0_2px_10px_rgba(18,43,67,0.04)] sm:inline-flex sm:w-auto sm:flex-wrap sm:items-center"
      >
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const selected = active === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => setActive(tab.key)}
              className={cn(
                "focus-ring inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-2.5 py-2 text-[12.5px] font-semibold transition sm:min-h-0 sm:flex-none sm:px-3",
                selected
                  ? "bg-coral text-white shadow-[0_10px_22px_-16px_rgba(239,69,59,0.95)]"
                  : "text-ink/55 hover:bg-ink/5 hover:text-ink"
              )}
            >
              <Icon className="size-4 shrink-0" />
              <span className="whitespace-nowrap">{tab.label}</span>
              <span
                className={cn(
                  "grid min-w-4 place-items-center rounded-full px-1 text-[9.5px] font-bold",
                  selected ? "bg-white/22 text-white" : "bg-ink/8 text-ink/55"
                )}
              >
                {counts[tab.key]}
              </span>
            </button>
          );
        })}
      </div>

      {active !== "cars" && active !== "vefa" ? (
        <section
          aria-label="Explorer par catégorie"
          className="mb-4 rounded-[26px] bg-ink p-4 shadow-[0_20px_45px_-34px_rgba(18,43,67,0.9)] sm:p-6"
        >
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 sm:mb-5">
            <h2 className="text-[18px] font-semibold tracking-tight text-white sm:text-[21px]">
              Explorer par catégorie
            </h2>
            <button
              type="button"
              aria-pressed={category === ""}
              onClick={() => setCategory("")}
              className={cn(
                "focus-ring inline-flex items-center gap-2 rounded-full px-4 py-2 text-[12px] font-semibold transition",
                category === ""
                  ? "bg-white text-coral shadow-[0_12px_26px_-18px_rgba(0,0,0,0.75)]"
                  : "bg-white/12 text-white hover:bg-white/20"
              )}
            >
              Tous les biens
              <span
                className={cn(
                  "text-[10.5px] font-bold",
                  category === "" ? "text-coral/60" : "text-white/45"
                )}
              >
                {categoryCount("")}
              </span>
            </button>
          </div>

          <div className="grid grid-cols-3 gap-2 sm:grid-cols-5 sm:gap-2.5 xl:grid-cols-9">
            {PRODUCT_CATEGORIES.map((option) => {
              const Icon = CATEGORY_ICONS[option.value] ?? Building2;
              const selected = category === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setCategory(option.value)}
                  className={cn(
                    "focus-ring flex flex-col items-center gap-2.5 rounded-2xl border px-1 py-4 text-center transition sm:gap-3 sm:py-5",
                    selected
                      ? "border-coral/75 bg-white/12"
                      : "border-white/12 bg-white/[0.04] hover:border-white/[0.28] hover:bg-white/[0.09]"
                  )}
                >
                  <Icon
                    className={cn(
                      "size-[22px] shrink-0",
                      selected ? "text-coral" : "text-white/75"
                    )}
                  />
                  <span className="text-[11.5px] font-medium leading-tight text-white sm:text-[12px]">
                    {option.label}
                  </span>
                  <span
                    className={cn(
                      "text-[10px] font-semibold tabular-nums",
                      selected ? "text-white/70" : "text-white/40"
                    )}
                  >
                    {categoryCount(option.value)}
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      ) : null}

      <div className="mb-3 flex flex-wrap items-center justify-end gap-2">
        <span className="text-[11px] font-medium text-muted">
          {exportRows.length - 1} ligne(s) à exporter — « Google Sheet » copie les lignes,
          collez-les avec Ctrl+V
        </span>
        <ExportButtons rows={exportRows} filename={exportName} />
      </div>

      <div role="tabpanel">
        {active === "vente" ? (
          <ProductsView
            key={`vente-${category}`}
            initial={products}
            initialDeal="vente"
            initialCategory={category}
            marketplaces={marketplaces}
            embedded
          />
        ) : null}
        {active === "location" ? (
          <ProductsView
            key={`location-${category}`}
            initial={products}
            initialDeal="location"
            initialCategory={category}
            marketplaces={marketplaces}
            embedded
          />
        ) : null}
        {active === "vefa" ? (
          <ProductsView
            key="vefa"
            initial={vefaProducts}
            initialDeal="vente"
            initialCategory="projets-neufs"
            marketplaces={marketplaces}
            embedded
          />
        ) : null}
        {active === "cars" ? <CarsView initial={rentals} embedded /> : null}
      </div>
    </div>
  );
}
