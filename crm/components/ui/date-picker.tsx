"use client";

import * as React from "react";
import { CalendarDays, ChevronLeft, ChevronRight, ChevronDown, X } from "lucide-react";
import { cn } from "@/lib/utils";

const MONTHS = [
  "janvier",
  "février",
  "mars",
  "avril",
  "mai",
  "juin",
  "juillet",
  "août",
  "septembre",
  "octobre",
  "novembre",
  "décembre",
];

const MONTHS_SHORT = [
  "janv.",
  "févr.",
  "mars",
  "avr.",
  "mai",
  "juin",
  "juil.",
  "août",
  "sept.",
  "oct.",
  "nov.",
  "déc.",
];

const WEEKDAYS = ["L", "M", "M", "J", "V", "S", "D"];

function pad(value: number) {
  return String(value).padStart(2, "0");
}

/** Date -> "AAAA-MM-JJ" (format stocké dans le CRM). */
function toISO(date: Date | null) {
  if (!date) return "";
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** "AAAA-MM-JJ" -> Date locale (sans décalage de fuseau). */
function fromISO(value?: string | null) {
  if (!value) return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
  if (!match) return null;
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return Number.isNaN(date.getTime()) ? null : date;
}

function startOfDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function isSameDay(a: Date | null, b: Date | null) {
  return (
    !!a &&
    !!b &&
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function longLabel(date: Date) {
  return `${date.getDate()} ${MONTHS[date.getMonth()]} ${date.getFullYear()}`;
}

export type DatePickerProps = {
  value?: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
  id?: string;
  name?: string;
  placeholder?: string;
  ariaLabel?: string;
  className?: string;
  /** Variante compacte (listes denses, jalons). */
  small?: boolean;
  clearable?: boolean;
  disabled?: boolean;
};

/**
 * Champ de date du CRM : déclencheur compact (icône + date lisible) et
 * calendrier maison — plus de sélecteur natif aux couleurs du navigateur.
 */
export function DatePicker({
  value,
  onChange,
  onBlur,
  id,
  name,
  placeholder = "Choisir une date",
  ariaLabel,
  className,
  small = false,
  clearable = true,
  disabled = false,
}: DatePickerProps) {
  const selected = React.useMemo(() => fromISO(value), [value]);
  const today = React.useMemo(() => startOfDay(new Date()), []);
  const [open, setOpen] = React.useState(false);
  const [cursor, setCursor] = React.useState<Date>(() => {
    const base = selected ?? today;
    return new Date(base.getFullYear(), base.getMonth(), 1);
  });
  const wrapRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    if (!open) return;
    const base = selected ?? today;
    setCursor(new Date(base.getFullYear(), base.getMonth(), 1));
  }, [open, selected, today]);

  React.useEffect(() => {
    if (!open) return;
    function onPointerDown(event: MouseEvent) {
      if (wrapRef.current && !wrapRef.current.contains(event.target as Node)) {
        setOpen(false);
        onBlur?.();
      }
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        onBlur?.();
      }
    }
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onBlur]);

  const days = React.useMemo(() => {
    const first = new Date(cursor.getFullYear(), cursor.getMonth(), 1);
    const offset = (first.getDay() + 6) % 7; // semaine du lundi
    const start = new Date(first);
    start.setDate(first.getDate() - offset);
    return Array.from({ length: 42 }, (_, index) => {
      const date = new Date(start);
      date.setDate(start.getDate() + index);
      return date;
    });
  }, [cursor]);

  function pick(date: Date) {
    onChange(toISO(date));
    setOpen(false);
  }

  function shiftMonth(delta: number) {
    setCursor((current) => new Date(current.getFullYear(), current.getMonth() + delta, 1));
  }

  const triggerIcon = small ? "size-3.5" : "size-4";

  return (
    <div ref={wrapRef} className={cn("relative", className)}>
      <button
        type="button"
        id={id}
        name={name}
        disabled={disabled}
        aria-label={ariaLabel ?? (selected ? `Date : ${longLabel(selected)}` : "Choisir une date")}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
        className={cn(
          "focus-ring inline-flex w-full items-center gap-2 rounded-xl border border-ink/12 bg-white text-left text-ink shadow-[inset_0_1px_2px_rgba(18,43,67,0.04)] transition hover:border-ink/25 disabled:opacity-60",
          small ? "h-8 px-2 text-[12px]" : "h-11 px-3.5 text-[13.5px]",
          open && "border-coral/60",
          clearable && value && (small ? "pr-7" : "pr-9")
        )}
      >
        <CalendarDays className={cn(triggerIcon, "shrink-0 text-ink/35")} />
        <span className={cn("min-w-0 flex-1 truncate", !selected && "text-ink/35")}>
          {selected ? `${selected.getDate()} ${MONTHS_SHORT[selected.getMonth()]} ${selected.getFullYear()}` : placeholder}
        </span>
        <ChevronDown
          className={cn(
            "shrink-0 text-ink/30 transition",
            small ? "size-3.5" : "size-4",
            open && "rotate-180 text-coral"
          )}
        />
      </button>

      {clearable && value ? (
        <button
          type="button"
          onClick={() => {
            onChange("");
            onBlur?.();
          }}
          aria-label="Effacer la date"
          className={cn(
            "absolute top-1/2 grid -translate-y-1/2 place-items-center rounded-full text-ink/30 transition hover:bg-ink/5 hover:text-ink",
            small ? "right-6 size-5" : "right-8 size-6"
          )}
        >
          <X className={small ? "size-3" : "size-3.5"} />
        </button>
      ) : null}

      {open ? (
        <div
          role="dialog"
          aria-label="Calendrier"
          className="absolute left-0 top-full z-50 mt-2 w-[272px] max-w-[calc(100vw-2rem)] rounded-2xl border border-ink/10 bg-white p-3 shadow-[0_28px_64px_-28px_rgba(12,33,54,0.45)]"
        >
          <div className="mb-2 flex items-center justify-between px-1">
            <button
              type="button"
              onClick={() => shiftMonth(-1)}
              aria-label="Mois précédent"
              className="focus-ring grid size-7 place-items-center rounded-full text-ink/50 transition hover:bg-ink/5 hover:text-ink"
            >
              <ChevronLeft className="size-4" />
            </button>
            <span className="text-[12.5px] font-semibold capitalize tracking-tight text-ink">
              {MONTHS[cursor.getMonth()]} {cursor.getFullYear()}
            </span>
            <button
              type="button"
              onClick={() => shiftMonth(1)}
              aria-label="Mois suivant"
              className="focus-ring grid size-7 place-items-center rounded-full text-ink/50 transition hover:bg-ink/5 hover:text-ink"
            >
              <ChevronRight className="size-4" />
            </button>
          </div>

          <div className="mb-1 grid grid-cols-7 text-center text-[10px] font-semibold uppercase tracking-[0.08em] text-ink/35">
            {WEEKDAYS.map((day, index) => (
              <span key={`${day}-${index}`} className="py-1">
                {day}
              </span>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-y-0.5">
            {days.map((date) => {
              const outside = date.getMonth() !== cursor.getMonth();
              const isSelected = isSameDay(date, selected);
              const isToday = isSameDay(date, today);
              return (
                <button
                  key={toISO(date)}
                  type="button"
                  onClick={() => pick(date)}
                  aria-label={longLabel(date)}
                  aria-current={isSelected ? "date" : undefined}
                  className={cn(
                    "focus-ring mx-auto grid size-8 place-items-center rounded-full text-[12.5px] tabular-nums transition",
                    outside ? "text-ink/20 hover:bg-ink/[0.04] hover:text-ink/45" : "text-ink/75 hover:bg-ink/5",
                    isToday && !isSelected && "font-semibold text-coral ring-1 ring-inset ring-coral/35",
                    isSelected && "bg-ink font-semibold text-white shadow-sm ring-0 hover:bg-ink-deep"
                  )}
                >
                  {date.getDate()}
                </button>
              );
            })}
          </div>

          <div className="mt-2 flex items-center justify-between border-t border-ink/8 pt-2">
            <button
              type="button"
              onClick={() => pick(today)}
              className="focus-ring rounded-full px-2 py-1 text-[11.5px] font-semibold text-coral transition hover:bg-coral/8"
            >
              Aujourd&apos;hui
            </button>
            <button
              type="button"
              onClick={() => {
                onChange("");
                setOpen(false);
                onBlur?.();
              }}
              className="focus-ring rounded-full px-2 py-1 text-[11.5px] font-medium text-ink/45 transition hover:bg-ink/5 hover:text-ink"
            >
              Effacer
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
