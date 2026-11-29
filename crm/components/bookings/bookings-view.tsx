"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import { useForm } from "react-hook-form";
import { zodForm } from "@/lib/form";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Columns3,
  GripVertical,
  LayoutList,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { PageHeader } from "@/components/admin/page-header";
import { DataTable, type Column } from "@/components/admin/data-table";
import { FilterBar } from "@/components/admin/filter-bar";
import { useCollection } from "@/components/admin/use-collection";
import { useSmoothReorder } from "@/components/admin/use-smooth-reorder";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { FieldError, Input, Label, Select, Textarea } from "@/components/ui/field";
import { bookingSchema, type BookingInput } from "@/lib/validators";
import type { Booking } from "@/lib/demo-data";
import {
  BOOKING_STATUS_LABEL,
  cn,
  formatDateTime,
  formatMAD,
  toInputDateTime,
  toneFor,
} from "@/lib/utils";

const STATUS_OPTIONS = Object.entries(BOOKING_STATUS_LABEL).map(([value, label]) => ({
  value,
  label,
}));

const emptyBooking: BookingInput = {
  clientName: "",
  clientEmail: "",
  clientPhone: "",
  serviceType: "",
  startsAt: toInputDateTime(),
  endsAt: "",
  status: "PENDING",
  price: undefined,
  notes: "",
};

/** Carte en cours de déplacement : ancrage au pointeur + inclinaison. */
type DragState = {
  id: string;
  from: string;
  width: number;
  height: number;
  left: number;
  top: number;
  startX: number;
  startY: number;
  offsetX: number;
  offsetY: number;
};

/** Colonne survolée et rang auquel la carte serait insérée. */
type DropTarget = { status: string; index: number };

const MONTH_NAMES = [
  "Janvier",
  "Février",
  "Mars",
  "Avril",
  "Mai",
  "Juin",
  "Juillet",
  "Août",
  "Septembre",
  "Octobre",
  "Novembre",
  "Décembre",
];

export function BookingsView({ initial }: { initial: Booking[] }) {
  const bookings = useCollection<Booking>("/api/bookings", initial);
  const [view, setView] = React.useState<"board" | "table" | "calendar">("board");
  const [query, setQuery] = React.useState("");
  const [filters, setFilters] = React.useState({ status: "" });
  const [open, setOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<Booking | null>(null);
  const [cursor, setCursor] = React.useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });

  /* glisser-déposer : la carte suit le pointeur et change de colonne (statut) */
  const [drag, setDrag] = React.useState<DragState | null>(null);
  const [dropTarget, setDropTarget] = React.useState<DropTarget | null>(null);
  const dragRef = React.useRef<DragState | null>(null);
  const dragNodeRef = React.useRef<HTMLElement | null>(null);
  const dragTiltRef = React.useRef(0);
  const dropRef = React.useRef<DropTarget | null>(null);
  const columnRefs = React.useRef<Record<string, HTMLElement | null>>({});
  const dragPointRef = React.useRef<{ x: number; y: number } | null>(null);
  const placeRef = React.useRef<(() => void) | null>(null);

  /* les cartes glissent à leur nouvelle place ; pendant le glisser, l'emplacement
     s'ouvre par les marges, donc pas d'animation FLIP concurrente */
  useSmoothReorder(drag === null);

  const form = useForm<BookingInput>({
    resolver: zodForm(bookingSchema),
    defaultValues: emptyBooking,
  });

  const openCreate = () => {
    setEditing(null);
    form.reset(emptyBooking);
    setOpen(true);
  };

  const openEdit = (booking: Booking) => {
    setEditing(booking);
    form.reset({
      clientName: booking.clientName,
      clientEmail: booking.clientEmail ?? "",
      clientPhone: booking.clientPhone ?? "",
      serviceType: booking.serviceType,
      startsAt: toInputDateTime(booking.startsAt),
      endsAt: booking.endsAt ? toInputDateTime(booking.endsAt) : "",
      status: booking.status,
      price: booking.price ?? undefined,
      notes: booking.notes ?? "",
    });
    setOpen(true);
  };

  const onSubmit = async (values: BookingInput) => {
    const payload = {
      ...values,
      startsAt: new Date(values.startsAt).toISOString(),
      endsAt: values.endsAt ? new Date(values.endsAt).toISOString() : null,
    };
    const result = editing
      ? await bookings.update(editing.id, payload)
      : await bookings.create(payload);
    if (result) {
      setOpen(false);
      form.reset(emptyBooking);
    }
  };

  const filtered = React.useMemo(() => {
    const term = query.trim().toLowerCase();
    return bookings.items.filter((booking) => {
      if (filters.status && booking.status !== filters.status) return false;
      if (!term) return true;
      return [booking.clientName, booking.serviceType, booking.reference, booking.clientEmail]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
        .includes(term);
    });
  }, [bookings.items, query, filters]);

  /* la carte lâchée dans une autre colonne change de statut, tout de suite */
  const moveBooking = React.useCallback(
    (bookingId: string, status: string) => {
      const booking = bookings.items.find((item) => item.id === bookingId);
      if (!booking || booking.status === status) return;
      bookings.setItems((current) =>
        current.map((item) =>
          item.id === bookingId ? { ...item, status: status as Booking["status"] } : item
        )
      );
      void bookings.update(bookingId, { status }).then((row) => {
        if (!row) bookings.refresh();
      });
    },
    [bookings]
  );

  /* garde le callback à jour sans relancer les écouteurs du glisser-déposer */
  const moveBookingRef = React.useRef(moveBooking);
  React.useEffect(() => {
    moveBookingRef.current = moveBooking;
  }, [moveBooking]);

  const startDrag = (event: React.PointerEvent<HTMLElement>, booking: Booking) => {
    if (event.pointerType !== "mouse" || event.button !== 0) return;
    if ((event.target as HTMLElement).closest("button, a")) return;
    const node = event.currentTarget as HTMLElement;
    const rect = node.getBoundingClientRect();
    const next: DragState = {
      id: booking.id,
      from: booking.status,
      width: rect.width,
      height: rect.height,
      left: rect.left,
      top: rect.top,
      startX: event.clientX,
      startY: event.clientY,
      offsetX: event.clientX - rect.left,
      offsetY: event.clientY - rect.top,
    };
    dragRef.current = next;
    dragNodeRef.current = node;
    dragTiltRef.current = 0;
    dragPointRef.current = { x: event.clientX, y: event.clientY };
    setDrag(next);
    event.preventDefault();
  };

  React.useLayoutEffect(() => {
    if (!drag) return;
    const node = dragNodeRef.current;
    if (!node) return;

    /* la carte suit le pointeur au pixel près, en dehors du cycle de rendu React */
    const place = () => {
      const state = dragRef.current;
      const point = dragPointRef.current;
      const target = dragNodeRef.current;
      if (!state || !point || !target) return;
      const { x, y } = point;
      const tiltTarget = Math.max(-10, Math.min(10, (x - state.startX) * 0.55));
      dragTiltRef.current += (tiltTarget - dragTiltRef.current) * 0.22;
      target.style.transform = `translate3d(${x - state.startX}px, ${
        y - state.startY
      }px, 0) rotate(${dragTiltRef.current.toFixed(2)}deg)`;
    };
    placeRef.current = place;
    place();

    const statusAt = (x: number, y: number) => {
      const hit = Object.entries(columnRefs.current).find(([, element]) => {
        if (!element) return false;
        const rect = element.getBoundingClientRect();
        return x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom;
      });
      return hit ? hit[0] : "";
    };

    /* rang d'atterrissage : nombre de cartes dont le milieu est au-dessus du pointeur */
    const indexAt = (element: HTMLElement, y: number) => {
      let index = 0;
      for (const card of Array.from(element.querySelectorAll<HTMLElement>("[data-card-id]"))) {
        const rect = card.getBoundingClientRect();
        if (y > rect.top + rect.height / 2) index += 1;
      }
      return index;
    };

    const handleMove = (event: PointerEvent) => {
      if (!dragRef.current) return;
      dragPointRef.current = { x: event.clientX, y: event.clientY };
      place();
      const over = statusAt(event.clientX, event.clientY);
      const element = over ? columnRefs.current[over] : null;
      const next: DropTarget | null =
        over && element ? { status: over, index: indexAt(element, event.clientY) } : null;
      const previous = dropRef.current;
      if (
        (next?.status ?? "") !== (previous?.status ?? "") ||
        (next?.index ?? -1) !== (previous?.index ?? -1)
      ) {
        dropRef.current = next;
        setDropTarget(next);
      }
    };

    const finish = () => {
      const current = dragRef.current;
      const target = dropRef.current;
      dragRef.current = null;
      dropRef.current = null;
      if (dragNodeRef.current) dragNodeRef.current.style.transform = "";
      dragNodeRef.current = null;
      dragPointRef.current = null;
      placeRef.current = null;
      document.body.style.userSelect = "";
      document.body.style.cursor = "";
      setDrag(null);
      setDropTarget(null);
      /* hors de toute colonne : la carte revient simplement à sa place */
      if (current && target) {
        moveBookingRef.current(current.id, target.status);
      }
    };

    document.body.style.userSelect = "none";
    document.body.style.cursor = "grabbing";
    window.addEventListener("pointermove", handleMove);
    window.addEventListener("pointerup", finish);
    window.addEventListener("pointercancel", finish);
    return () => {
      window.removeEventListener("pointermove", handleMove);
      window.removeEventListener("pointerup", finish);
      window.removeEventListener("pointercancel", finish);
      document.body.style.userSelect = "";
      document.body.style.cursor = "";
    };
  }, [drag !== null]);

  const calendarDays = React.useMemo(() => {
    const year = cursor.getFullYear();
    const month = cursor.getMonth();
    const first = new Date(year, month, 1);
    const startOffset = (first.getDay() + 6) % 7;
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells: { date: Date | null }[] = [];
    for (let i = 0; i < startOffset; i += 1) cells.push({ date: null });
    for (let day = 1; day <= daysInMonth; day += 1) cells.push({ date: new Date(year, month, day) });
    while (cells.length % 7 !== 0) cells.push({ date: null });
    return cells;
  }, [cursor]);

  const bookingsOn = (date: Date) =>
    filtered.filter((booking) => {
      const start = new Date(booking.startsAt);
      return (
        start.getDate() === date.getDate() &&
        start.getMonth() === date.getMonth() &&
        start.getFullYear() === date.getFullYear()
      );
    });

  const columns: Column<Booking>[] = [
    {
      key: "ref",
      header: "Référence",
      cell: (booking) => (
        <span className="font-mono text-[11.5px] font-semibold text-ink/60">{booking.reference}</span>
      ),
    },
    {
      key: "client",
      header: "Client",
      cell: (booking) => (
        <div>
          <p className="text-[13px] font-semibold text-ink">{booking.clientName}</p>
          <p className="text-[11px] text-muted">{booking.clientPhone ?? booking.clientEmail ?? "—"}</p>
        </div>
      ),
    },
    {
      key: "service",
      header: "Service",
      cell: (booking) => <span className="text-[12.5px] text-ink/75">{booking.serviceType}</span>,
      hideOnMobile: true,
    },
    {
      key: "when",
      header: "Date & heure",
      cell: (booking) => (
        <span className="text-[12px] text-ink/70">{formatDateTime(booking.startsAt)}</span>
      ),
    },
    {
      key: "price",
      header: "Montant",
      cell: (booking) => (
        <span className="font-medium text-ink">{booking.price ? formatMAD(booking.price) : "—"}</span>
      ),
      hideOnMobile: true,
    },
    {
      key: "status",
      header: "Statut",
      cell: (booking) => (
        <StatusBadge status={booking.status} label={BOOKING_STATUS_LABEL[booking.status]} />
      ),
    },
    {
      key: "actions",
      header: "",
      className: "text-right",
      cell: (booking) => (
        <div className="flex items-center justify-end gap-1">
          <button
            type="button"
            onClick={() => openEdit(booking)}
            title="Modifier"
            className="grid size-8 place-items-center rounded-lg text-ink/50 transition hover:bg-ink/5 hover:text-ink"
          >
            <Pencil className="size-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              if (window.confirm(`Supprimer la réservation ${booking.reference} ?`))
                bookings.remove(booking.id);
            }}
            title="Supprimer"
            className="grid size-8 place-items-center rounded-lg text-rose-500 transition hover:bg-rose-50"
          >
            <Trash2 className="size-4" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="animate-in">
      <PageHeader
        eyebrow="Opérations"
        title="Réservations & rendez-vous"
        description="Visites, estimations, conciergerie : planning et suivi des statuts."
        actions={
          <Button variant="coral" onClick={openCreate}>
            <Plus className="size-4" /> Nouvelle réservation
          </Button>
        }
      />

      <div className="mb-3 flex items-center gap-2">
        <div className="inline-flex rounded-full border border-ink/10 bg-white p-1">
          <button
            type="button"
            onClick={() => setView("board")}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[12px] font-semibold transition",
              view === "board" ? "bg-ink text-white" : "text-ink/55"
            )}
          >
            <Columns3 className="size-3.5" /> Colonnes
          </button>
          <button
            type="button"
            onClick={() => setView("table")}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[12px] font-semibold transition",
              view === "table" ? "bg-ink text-white" : "text-ink/55"
            )}
          >
            <LayoutList className="size-3.5" /> Tableau
          </button>
          <button
            type="button"
            onClick={() => setView("calendar")}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[12px] font-semibold transition",
              view === "calendar" ? "bg-ink text-white" : "text-ink/55"
            )}
          >
            <CalendarDays className="size-3.5" /> Calendrier
          </button>
        </div>
      </div>

      <FilterBar
        query={query}
        onQueryChange={setQuery}
        placeholder="Client, service, référence…"
        values={filters}
        onFilterChange={(key, value) => setFilters((current) => ({ ...current, [key]: value }))}
        onReset={() => {
          setQuery("");
          setFilters({ status: "" });
        }}
        filters={[{ key: "status", label: "Statut", options: STATUS_OPTIONS }]}
      />

      {view === "board" ? (
        <>
          {filters.status ? null : (
            <p className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-ink/5 px-2.5 py-1 text-[11px] font-medium text-ink/55">
              <GripVertical className="size-3.5" />
              Glissez une réservation d&apos;une colonne à l&apos;autre pour changer son statut.
            </p>
          )}

          {/* Une colonne par statut, ordonnée par date de rendez-vous. */}
          <div
            className={cn(
              "grid gap-3",
              filters.status ? "grid-cols-1" : "sm:grid-cols-2 xl:grid-cols-4"
            )}
          >
            {(filters.status
              ? STATUS_OPTIONS.filter((option) => option.value === filters.status)
              : STATUS_OPTIONS
            ).map((column) => {
              const rows = filtered
                .filter((booking) => booking.status === column.value)
                .sort((a, b) => String(a.startsAt).localeCompare(String(b.startsAt)));
              const hovering = drag !== null && dropTarget?.status === column.value;
              const sourceIndex = drag ? rows.findIndex((row) => row.id === drag.id) : -1;
              const flowCount = rows.length - (sourceIndex >= 0 ? 1 : 0);
              /* emplacement d'atterrissage : dans la colonne survolée, sinon à l'origine */
              const insertAt = drag
                ? hovering
                  ? Math.min(dropTarget?.index ?? 0, flowCount)
                  : drag.from === column.value && sourceIndex >= 0
                    ? sourceIndex
                    : null
                : null;
              const slotSize = drag && insertAt !== null ? drag.height + 8 : 0;
              let flowIndex = 0;
              return (
                <section
                  key={column.value}
                  ref={(element) => {
                    columnRefs.current[column.value] = element;
                  }}
                  className={cn(
                    "flex flex-col gap-2 rounded-3xl border border-dashed bg-white/55 p-2.5 transition",
                    hovering
                      ? "border-coral/60 border-solid bg-coral/[0.06] ring-2 ring-coral/25"
                      : "border-ink/15"
                  )}
                >
                  {/* Titre de colonne dans un grand label coloré : chaque statut a
                      sa teinte, le compteur reste dans la même pastille. */}
                  <div
                    className={cn(
                      "flex items-center justify-between gap-2 rounded-full px-3.5 py-2 ring-1 ring-inset",
                      toneFor(column.value)
                    )}
                  >
                    <span className="text-[11.5px] font-bold uppercase tracking-[0.1em]">
                      {column.label}
                    </span>
                    <span className="grid size-5 shrink-0 place-items-center rounded-full bg-white/75 text-[10.5px] font-bold">
                      {rows.length}
                    </span>
                  </div>

                  {rows.length === 0 ? (
                    <p className="rounded-2xl border border-dashed border-ink/12 bg-white/70 px-3 py-8 text-center text-[11px] leading-snug text-ink/40">
                      {query.trim()
                        ? "Aucune réservation pour cette recherche."
                        : "Aucune réservation à ce stade."}
                    </p>
                  ) : null}

                  {rows.map((booking) => {
                    const activeDrag = drag && drag.id === booking.id ? drag : null;
                    const cardIndex = activeDrag ? -1 : flowIndex;
                    if (!activeDrag) flowIndex += 1;
                    /* les cartes du dessous glissent pour laisser la place */
                    const slotBefore =
                      slotSize > 0 && insertAt !== null && cardIndex === insertAt
                        ? slotSize
                        : 0;
                    const slotAfter =
                      slotSize > 0 &&
                      insertAt !== null &&
                      cardIndex === flowCount - 1 &&
                      insertAt >= flowCount
                        ? slotSize
                        : 0;
                    const card = (
                      <article
                        key={booking.id}
                        data-card-id={booking.id}
                        data-flip-id={booking.id}
                        ref={(node) => {
                          if (!node || !activeDrag) return;
                          dragNodeRef.current = node;
                          placeRef.current?.();
                        }}
                        onPointerDown={(event) => startDrag(event, booking)}
                        style={
                          activeDrag
                            ? {
                                position: "fixed",
                                left: activeDrag.left,
                                top: activeDrag.top,
                                width: activeDrag.width,
                                transformOrigin: `${activeDrag.offsetX}px ${activeDrag.offsetY}px`,
                                margin: 0,
                                zIndex: 60,
                                opacity: 1,
                                pointerEvents: "none",
                                willChange: "transform",
                              }
                            : drag
                              ? {
                                  marginTop: slotBefore || undefined,
                                  marginBottom: slotAfter || undefined,
                                  transition:
                                    "margin-top 200ms cubic-bezier(0.22, 1, 0.36, 1), margin-bottom 200ms cubic-bezier(0.22, 1, 0.36, 1)",
                                }
                              : undefined
                        }
                        className={cn(
                          "flex select-none flex-col rounded-2xl border bg-white p-3.5",
                          activeDrag
                            ? "cursor-grabbing border-coral/50 shadow-2xl ring-2 ring-coral/40"
                            : "cursor-grab border-ink/8 shadow-[0_2px_10px_rgba(18,43,67,0.04)]"
                        )}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <StatusBadge
                            status={booking.status}
                            label={BOOKING_STATUS_LABEL[booking.status]}
                          />
                          <div className="flex shrink-0 items-center gap-0.5">
                            {/* poignée visible : la carte se glisse vers une autre colonne */}
                            <span
                              aria-hidden="true"
                              title="Glisser vers une autre colonne"
                              className="grid size-6 place-items-center rounded-md bg-ink/5 text-ink/45"
                            >
                              <GripVertical className="size-3.5" />
                            </span>
                            <button
                              type="button"
                              onClick={() => openEdit(booking)}
                              title="Modifier"
                              className="grid size-8 place-items-center rounded-lg text-ink/45 transition hover:bg-ink/5 hover:text-ink"
                            >
                              <Pencil className="size-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                if (
                                  window.confirm(`Supprimer la réservation ${booking.reference} ?`)
                                )
                                  bookings.remove(booking.id);
                              }}
                              title="Supprimer"
                              className="grid size-8 place-items-center rounded-lg text-rose-500 transition hover:bg-rose-50"
                            >
                              <Trash2 className="size-3.5" />
                            </button>
                          </div>
                        </div>

                        <h2 className="mt-2 text-[14px] font-semibold leading-snug text-ink">
                          {booking.clientName}
                        </h2>
                        <p className="mt-0.5 text-[12px] leading-relaxed text-muted">
                          {booking.serviceType}
                        </p>

                        <p className="mt-2 inline-flex items-center gap-1.5 text-[11.5px] text-ink/60">
                          <CalendarDays className="size-3.5" />
                          {formatDateTime(booking.startsAt)}
                        </p>

                        <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-ink/6 pt-2 text-[11.5px]">
                          <span className="font-mono font-semibold text-ink/55">
                            {booking.reference}
                          </span>
                          <span className="font-semibold text-ink">
                            {booking.price ? formatMAD(booking.price) : "—"}
                          </span>
                        </div>
                      </article>
                    );
                    return activeDrag && typeof document !== "undefined"
                      ? createPortal(card, document.body)
                      : card;
                  })}

                  {/* colonne vide : l'emplacement s'ouvre pour accueillir la carte */}
                  {drag && insertAt !== null && flowCount === 0 ? (
                    <div
                      aria-hidden="true"
                      className="rounded-2xl border border-dashed border-coral/50 bg-coral/[0.07]"
                      style={{ height: drag.height }}
                    />
                  ) : null}
                </section>
              );
            })}
          </div>
        </>
      ) : view === "table" ? (
        <DataTable
          rows={filtered}
          columns={columns}
          empty="Aucune réservation pour ces filtres."
          footer={
            <span>
              {filtered.length} réservation{filtered.length > 1 ? "s" : ""} ·{" "}
              {formatMAD(filtered.reduce((sum, booking) => sum + Number(booking.price ?? 0), 0))}{" "}
              de volume
            </span>
          }
        />
      ) : (
        <div className="rounded-3xl border border-ink/8 bg-white p-4 shadow-[0_2px_10px_rgba(18,43,67,0.04)]">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-[14px] font-semibold text-ink">
              {MONTH_NAMES[cursor.getMonth()]} {cursor.getFullYear()}
            </h2>
            <div className="flex items-center gap-1">
              <button
                type="button"
                aria-label="Mois précédent"
                onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() - 1, 1))}
                className="grid size-8 place-items-center rounded-lg border border-ink/10 text-ink/60"
              >
                <ChevronLeft className="size-4" />
              </button>
              <button
                type="button"
                aria-label="Mois suivant"
                onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1))}
                className="grid size-8 place-items-center rounded-lg border border-ink/10 text-ink/60"
              >
                <ChevronRight className="size-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1 text-[10px] font-semibold uppercase tracking-[0.08em] text-ink/40">
            {["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"].map((day) => (
              <div key={day} className="px-1 pb-1">
                {day}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1">
            {calendarDays.map((cell, index) => {
              const dayBookings = cell.date ? bookingsOn(cell.date) : [];
              const today = cell.date && new Date().toDateString() === cell.date.toDateString();
              return (
                <div
                  key={index}
                  className={cn(
                    "min-h-[86px] rounded-xl border p-1.5",
                    cell.date ? "border-ink/8 bg-white" : "border-transparent bg-cream/40",
                    today && "border-coral/40 bg-coral/4"
                  )}
                >
                  {cell.date ? (
                    <>
                      <span
                        className={cn(
                          "text-[11px] font-semibold",
                          today ? "text-coral" : "text-ink/50"
                        )}
                      >
                        {cell.date.getDate()}
                      </span>
                      <div className="mt-1 space-y-1">
                        {dayBookings.slice(0, 2).map((booking) => (
                          <button
                            key={booking.id}
                            type="button"
                            onClick={() => openEdit(booking)}
                            className="block w-full truncate rounded-md bg-ink/6 px-1.5 py-1 text-left text-[10px] font-medium text-ink/75 transition hover:bg-ink/12"
                          >
                            {booking.clientName.split(" ")[0]} ·{" "}
                            {new Date(booking.startsAt).toLocaleTimeString("fr-FR", {
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </button>
                        ))}
                        {dayBookings.length > 2 ? (
                          <span className="block px-1 text-[9.5px] text-ink/40">
                            +{dayBookings.length - 2}
                          </span>
                        ) : null}
                      </div>
                    </>
                  ) : null}
                </div>
              );
            })}
          </div>
        </div>
      )}

      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title={editing ? `Réservation ${editing.reference}` : "Nouvelle réservation"}
        description="La réservation peut générer une transaction dans le module Finances."
      >
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <Label>Client</Label>
              <Input {...form.register("clientName")} />
              <FieldError>{form.formState.errors.clientName?.message}</FieldError>
            </div>
            <div>
              <Label>Service</Label>
              <Input {...form.register("serviceType")} placeholder="Visite, estimation, conciergerie…" />
              <FieldError>{form.formState.errors.serviceType?.message}</FieldError>
            </div>
            <div>
              <Label>Email</Label>
              <Input type="email" {...form.register("clientEmail")} />
              <FieldError>{form.formState.errors.clientEmail?.message}</FieldError>
            </div>
            <div>
              <Label>Téléphone</Label>
              <Input {...form.register("clientPhone")} />
            </div>
            <div>
              <Label>Début</Label>
              <Input type="datetime-local" {...form.register("startsAt")} />
              <FieldError>{form.formState.errors.startsAt?.message}</FieldError>
            </div>
            <div>
              <Label>Fin (optionnel)</Label>
              <Input type="datetime-local" {...form.register("endsAt")} />
            </div>
            <div>
              <Label>Statut</Label>
              <Select {...form.register("status")}>
                {STATUS_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label>Montant (MAD)</Label>
              <Input type="number" step="100" {...form.register("price")} />
              <FieldError>{form.formState.errors.price?.message}</FieldError>
            </div>
          </div>
          <div>
            <Label>Notes</Label>
            <Textarea {...form.register("notes")} />
          </div>
          <div className="crm-form-actions flex items-center justify-end gap-2 pt-1">
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
              Annuler
            </Button>
            <Button type="submit" variant="coral" disabled={bookings.pending}>
              {editing ? "Enregistrer" : "Créer la réservation"}
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
