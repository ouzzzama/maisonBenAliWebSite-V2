"use client";

import * as React from "react";
import {
  CalendarClock,
  Check,
  CircleDot,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
  UserRound,
} from "lucide-react";
import { PageHeader } from "@/components/admin/page-header";
import { useCollection } from "@/components/admin/use-collection";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input, Label, Select, Textarea } from "@/components/ui/field";
import type { Task, TaskPole, TaskPriority, TaskStatus } from "@/lib/demo-data";
import { cn, formatDate } from "@/lib/utils";

const POLES: { value: TaskPole; label: string; blurb: string; chip: string; dot: string }[] = [
  {
    value: "COMMERCIAL",
    label: "Commercial",
    blurb: "Prospection, mandats, visites et relances.",
    chip: "bg-coral/10 text-coral ring-coral/20",
    dot: "bg-coral",
  },
  {
    value: "RECEPTION",
    label: "Réception",
    blurb: "Accueil, remises de clés et réservations.",
    chip: "bg-sky-500/10 text-sky-700 ring-sky-500/20",
    dot: "bg-sky-500",
  },
  {
    value: "STOCK",
    label: "Gestion de stock",
    blurb: "Inventaires, fiches biens et véhicules.",
    chip: "bg-amber-500/12 text-amber-700 ring-amber-500/25",
    dot: "bg-amber-500",
  },
];

const STATUS_LABEL: Record<TaskStatus, string> = {
  TODO: "À faire",
  IN_PROGRESS: "En cours",
  DONE: "Terminé",
};

const STATUS_STYLE: Record<TaskStatus, string> = {
  TODO: "bg-ink/6 text-ink/60 ring-ink/10",
  IN_PROGRESS: "bg-amber-100 text-amber-800 ring-amber-500/25",
  DONE: "bg-emerald-100 text-emerald-700 ring-emerald-500/25",
};

const NEXT_STATUS: Record<TaskStatus, TaskStatus> = {
  TODO: "IN_PROGRESS",
  IN_PROGRESS: "DONE",
  DONE: "TODO",
};

const PRIORITY_LABEL: Record<TaskPriority, string> = {
  LOW: "Basse",
  NORMAL: "Normale",
  HIGH: "Haute",
};

const PRIORITY_STYLE: Record<TaskPriority, string> = {
  LOW: "text-ink/45",
  NORMAL: "text-ink/65",
  HIGH: "text-coral",
};

/** Équipe de la maison : sert de suggestions pour l'assignation. */
const TEAM = [
  { name: "Fouad Benali", role: "Direction" },
  { name: "Salma Idrissi", role: "Commercial" },
  { name: "Yassine Amrani", role: "Réception" },
  { name: "Nadia Bennis", role: "Gestion de stock" },
];

type Draft = {
  title: string;
  description: string;
  pole: TaskPole;
  assignee: string;
  priority: TaskPriority;
  dueAt: string;
};

const emptyDraft: Draft = {
  title: "",
  description: "",
  pole: "COMMERCIAL",
  assignee: "",
  priority: "NORMAL",
  dueAt: "",
};

const toDateInput = (value: string | null) => (value ? value.slice(0, 10) : "");

function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return "—";
}

export function TasksView({ initial }: { initial: Task[] }) {
  const tasks = useCollection<Task>("/api/tasks", initial);
  const [open, setOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<Task | null>(null);
  const [draft, setDraft] = React.useState<Draft>(emptyDraft);
  const [assignee, setAssignee] = React.useState("");
  const [saving, setSaving] = React.useState(false);

  const set = <K extends keyof Draft>(key: K, value: Draft[K]) =>
    setDraft((current) => ({ ...current, [key]: value }));

  const openCreate = () => {
    setEditing(null);
    setDraft({ ...emptyDraft, pole: draft.pole });
    setOpen(true);
  };

  const openEdit = (task: Task) => {
    setEditing(task);
    setDraft({
      title: task.title,
      description: task.description ?? "",
      pole: task.pole,
      assignee: task.assignee ?? "",
      priority: task.priority,
      dueAt: toDateInput(task.dueAt),
    });
    setOpen(true);
  };

  const onSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!draft.title.trim()) return;
    setSaving(true);
    const payload = {
      title: draft.title.trim(),
      description: draft.description.trim() || null,
      pole: draft.pole,
      assignee: draft.assignee.trim(),
      priority: draft.priority,
      dueAt: draft.dueAt ? new Date(`${draft.dueAt}T12:00:00`).toISOString() : null,
    };
    const result = editing
      ? await tasks.update(editing.id, { ...payload, status: editing.status })
      : await tasks.create({ ...payload, status: "TODO" });
    setSaving(false);
    if (result) {
      setOpen(false);
      setEditing(null);
      setDraft(emptyDraft);
    }
  };

  const cycleStatus = (task: Task) =>
    tasks.update(task.id, { status: NEXT_STATUS[task.status] });

  const remove = (task: Task) => {
    if (!window.confirm(`Supprimer la tâche « ${task.title} » ?`)) return;
    tasks.remove(task.id);
  };

  const filtered = React.useMemo(
    () => tasks.items.filter((task) => !assignee || task.assignee === assignee),
    [tasks.items, assignee]
  );

  const counts = React.useMemo(
    () => ({
      TODO: filtered.filter((task) => task.status === "TODO").length,
      IN_PROGRESS: filtered.filter((task) => task.status === "IN_PROGRESS").length,
      DONE: filtered.filter((task) => task.status === "DONE").length,
    }),
    [filtered]
  );

  const members = React.useMemo(
    () => Array.from(new Set(tasks.items.map((task) => task.assignee).filter(Boolean))).sort(),
    [tasks.items]
  );

  return (
    <>
      <PageHeader
        eyebrow="Ressources humaines"
        title="Tâches & équipe"
        description="Répartissez les tâches par pôle — commercial, réception, gestion de stock — et suivez ce qui est fait."
        actions={
          <Button variant="coral" onClick={openCreate}>
            <Plus className="size-4" />
            Nouvelle tâche
          </Button>
        }
      />

      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
          {(["TODO", "IN_PROGRESS", "DONE"] as TaskStatus[]).map((status) => (
            <span
              key={status}
              className={cn(
                "inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-[11.5px] font-semibold ring-1 ring-inset",
                STATUS_STYLE[status]
              )}
            >
              {STATUS_LABEL[status]}
              <span className="tabular-nums opacity-70">{counts[status]}</span>
            </span>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-ink/45">
            Assigné à
          </span>
          <div className="w-52">
            <Select
              aria-label="Filtrer par membre de l'équipe"
              value={assignee}
              onChange={(event) => setAssignee(event.target.value)}
            >
              <option value="">Toute l&apos;équipe</option>
              {members.map((member) => (
                <option key={member} value={member}>
                  {member}
                </option>
              ))}
            </Select>
          </div>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        {POLES.map((pole) => {
          const rows = filtered.filter((task) => task.pole === pole.value);
          const openCount = rows.filter((task) => task.status !== "DONE").length;
          return (
            <section
              key={pole.value}
              className="flex flex-col gap-2.5 rounded-3xl border border-ink/8 bg-ink/[0.025] p-3"
            >
              <header className="flex items-start justify-between gap-2 px-1 pb-1">
                <div>
                  <span
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10.5px] font-semibold uppercase tracking-[0.09em] ring-1 ring-inset",
                      pole.chip
                    )}
                  >
                    <span className={cn("size-1.5 rounded-full", pole.dot)} aria-hidden />
                    {pole.label}
                  </span>
                  <p className="mt-1.5 text-[11px] leading-snug text-muted">{pole.blurb}</p>
                </div>
                <span className="shrink-0 rounded-full bg-white px-2.5 py-1 text-[11px] font-semibold text-ink/55 ring-1 ring-inset ring-ink/8">
                  {openCount} ouverte{openCount > 1 ? "s" : ""}
                </span>
              </header>

              {rows.length === 0 ? (
                <p className="rounded-2xl border border-dashed border-ink/12 bg-white/60 px-3 py-6 text-center text-[11.5px] text-muted">
                  Aucune tâche pour ce pôle.
                </p>
              ) : (
                rows.map((task) => {
                  const done = task.status === "DONE";
                  return (
                    <article
                      key={task.id}
                      className={cn(
                        "rounded-2xl border border-ink/8 bg-white p-3 shadow-[0_14px_30px_-26px_rgba(18,43,67,0.55)]",
                        done && "opacity-75"
                      )}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p
                          className={cn(
                            "text-[13px] font-semibold leading-snug text-ink",
                            done && "text-ink/45 line-through"
                          )}
                        >
                          {task.title}
                        </p>
                        <div className="flex shrink-0 items-center gap-0.5">
                          <button
                            type="button"
                            title="Modifier"
                            onClick={() => openEdit(task)}
                            className="grid size-7 place-items-center rounded-lg text-ink/45 transition hover:bg-ink/5 hover:text-ink"
                          >
                            <Pencil className="size-3.5" />
                          </button>
                          <button
                            type="button"
                            title="Supprimer"
                            onClick={() => remove(task)}
                            className="grid size-7 place-items-center rounded-lg text-rose-500/80 transition hover:bg-rose-50 hover:text-rose-600"
                          >
                            <Trash2 className="size-3.5" />
                          </button>
                        </div>
                      </div>

                      {task.description ? (
                        <p className="mt-1.5 text-[11.5px] leading-relaxed text-muted">
                          {task.description}
                        </p>
                      ) : null}

                      <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-[11px]">
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-ink/5 py-0.5 pl-0.5 pr-2 font-medium text-ink/70">
                          <span className="grid size-4 place-items-center rounded-full bg-ink text-[8px] font-bold text-white">
                            {initialsOf(task.assignee || "?")}
                          </span>
                          {task.assignee || "Non assignée"}
                        </span>
                        {task.dueAt ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-ink/5 px-2 py-0.5 font-medium text-ink/60">
                            <CalendarClock className="size-3" />
                            {formatDate(task.dueAt)}
                          </span>
                        ) : null}
                        <span
                          className={cn(
                            "inline-flex items-center gap-1 font-semibold",
                            PRIORITY_STYLE[task.priority]
                          )}
                        >
                          <CircleDot className="size-3" />
                          {PRIORITY_LABEL[task.priority]}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => cycleStatus(task)}
                        title="Changer le statut"
                        className={cn(
                          "mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-xl py-1.5 text-[11px] font-semibold ring-1 ring-inset transition hover:brightness-[0.97]",
                          STATUS_STYLE[task.status]
                        )}
                      >
                        {task.status === "DONE" ? (
                          <RotateCcw className="size-3" />
                        ) : task.status === "IN_PROGRESS" ? (
                          <Check className="size-3" />
                        ) : (
                          <UserRound className="size-3" />
                        )}
                        {STATUS_LABEL[task.status]}
                      </button>
                    </article>
                  );
                })
              )}
            </section>
          );
        })}
      </div>

      {tasks.error ? (
        <p className="mt-4 text-[12px] font-medium text-rose-600">{tasks.error}</p>
      ) : null}

      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title={editing ? "Modifier la tâche" : "Nouvelle tâche"}
        description="Choisissez le pôle et le membre de l'équipe qui s'en occupe."
      >
        <form onSubmit={onSubmit} className="flex h-full flex-col gap-4">
          <div>
            <Label htmlFor="task-title">Intitulé</Label>
            <Input
              id="task-title"
              value={draft.title}
              onChange={(event) => set("title", event.target.value)}
              placeholder="Ex. Relancer les leads VEFA"
              required
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="task-pole">Pôle</Label>
              <Select
                id="task-pole"
                value={draft.pole}
                onChange={(event) => set("pole", event.target.value as TaskPole)}
              >
                {POLES.map((pole) => (
                  <option key={pole.value} value={pole.value}>
                    {pole.label}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label htmlFor="task-priority">Priorité</Label>
              <Select
                id="task-priority"
                value={draft.priority}
                onChange={(event) => set("priority", event.target.value as TaskPriority)}
              >
                <option value="LOW">Basse</option>
                <option value="NORMAL">Normale</option>
                <option value="HIGH">Haute</option>
              </Select>
            </div>
          </div>

          <div>
            <Label htmlFor="task-assignee">Assigné à</Label>
            <Input
              id="task-assignee"
              list="crm-team"
              value={draft.assignee}
              onChange={(event) => set("assignee", event.target.value)}
              placeholder="Salma Idrissi"
            />
            <datalist id="crm-team">
              {TEAM.map((member) => (
                <option key={member.name} value={member.name}>
                  {member.role}
                </option>
              ))}
            </datalist>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {TEAM.map((member) => (
                <button
                  key={member.name}
                  type="button"
                  onClick={() => set("assignee", member.name)}
                  className={cn(
                    "rounded-full px-2.5 py-1 text-[10.5px] font-semibold ring-1 ring-inset transition",
                    draft.assignee === member.name
                      ? "bg-ink text-white ring-ink"
                      : "bg-white text-ink/60 ring-ink/12 hover:border-ink/25 hover:text-ink"
                  )}
                  title={member.role}
                >
                  {member.name}
                </button>
              ))}
            </div>
          </div>

          <div>
            <Label htmlFor="task-due">Échéance</Label>
            <Input
              id="task-due"
              type="date"
              value={draft.dueAt}
              onChange={(event) => set("dueAt", event.target.value)}
            />
          </div>

          <div>
            <Label htmlFor="task-description">Détail</Label>
            <Textarea
              id="task-description"
              value={draft.description}
              onChange={(event) => set("description", event.target.value)}
              placeholder="Ce qu'il faut faire, avec qui, où…"
            />
          </div>

          <div className="mt-auto flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
              Annuler
            </Button>
            <Button type="submit" variant="coral" disabled={saving || !draft.title.trim()}>
              {editing ? "Enregistrer" : "Créer la tâche"}
            </Button>
          </div>
        </form>
      </Dialog>
    </>
  );
}
