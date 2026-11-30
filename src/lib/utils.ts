import type { DueFilter, Priority, Task, Status } from "../types";

export function uid(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `id-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export function nowISO(): string {
  return new Date().toISOString();
}

export function toDateInputValue(iso: string | null): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const offset = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 10);
}

export function dateInputToISO(value: string): string | null {
  if (!value) return null;
  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return null;
  return date.toISOString();
}

export function isOverdue(task: Task): boolean {
  if (!task.dueDate || task.status === "done") return false;
  const due = new Date(task.dueDate).getTime();
  if (Number.isNaN(due)) return false;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return due < today.getTime();
}

export function isDueToday(task: Task): boolean {
  if (!task.dueDate || task.status === "done") return false;
  const due = new Date(task.dueDate);
  if (Number.isNaN(due.getTime())) return false;
  const today = new Date();
  return (
    due.getFullYear() === today.getFullYear() &&
    due.getMonth() === today.getMonth() &&
    due.getDate() === today.getDate()
  );
}

export function formatDate(iso: string | null): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function formatDateTime(iso: string | null): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function relativeDeadline(iso: string | null): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(date);
  target.setHours(0, 0, 0, 0);
  const diffDays = Math.round((target.getTime() - today.getTime()) / 86400000);
  if (diffDays === 0) return "Due today";
  if (diffDays === 1) return "Due tomorrow";
  if (diffDays === -1) return "1 day overdue";
  if (diffDays < 0) return `${Math.abs(diffDays)} days overdue`;
  if (diffDays <= 7) return `Due in ${diffDays} days`;
  return `Due ${formatDate(iso)}`;
}

const PRIORITY_WEIGHT: Record<Priority, number> = {
  urgent: 0,
  high: 1,
  medium: 2,
  low: 3,
};

export type SortKey = "dueDate" | "priority" | "created" | "updated" | "title";

export const SORT_LABELS: Record<SortKey, string> = {
  dueDate: "Due date",
  priority: "Priority",
  created: "Newest",
  updated: "Recently updated",
  title: "Title (A–Z)",
};

export interface TaskFilters {
  query: string;
  status: Status | "all";
  priority: Priority | "all";
  projectId: string | "all";
  due: DueFilter;
}

export function matchesDueFilter(task: Task, filter: DueFilter): boolean {
  if (filter === "all") return true;
  if (filter === "none") return !task.dueDate;
  if (filter === "overdue") return isOverdue(task);
  if (filter === "today") return isDueToday(task);
  if (!task.dueDate || task.status === "done") return false;
  const due = new Date(task.dueDate).getTime();
  if (Number.isNaN(due)) return false;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const windowEnd = today.getTime() + 7 * 86400000;
  return due >= today.getTime() && due < windowEnd;
}

export function filterTasks(tasks: Task[], filters: TaskFilters): Task[] {
  const query = filters.query.trim().toLowerCase();
  return tasks.filter((task) => {
    if (filters.status !== "all" && task.status !== filters.status) return false;
    if (filters.priority !== "all" && task.priority !== filters.priority) return false;
    if (filters.projectId !== "all" && task.projectId !== filters.projectId) return false;
    if (!matchesDueFilter(task, filters.due)) return false;
    if (query) {
      const haystack = `${task.title} ${task.description}`.toLowerCase();
      if (!haystack.includes(query)) return false;
    }
    return true;
  });
}

export function sortTasks(tasks: Task[], key: SortKey): Task[] {
  const list = [...tasks];
  list.sort((a, b) => {
    switch (key) {
      case "priority":
        return PRIORITY_WEIGHT[a.priority] - PRIORITY_WEIGHT[b.priority];
      case "title":
        return a.title.localeCompare(b.title);
      case "created":
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      case "updated":
        return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
      case "dueDate":
      default: {
        if (!a.dueDate && !b.dueDate) return PRIORITY_WEIGHT[a.priority] - PRIORITY_WEIGHT[b.priority];
        if (!a.dueDate) return 1;
        if (!b.dueDate) return -1;
        return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
      }
    }
  });
  return list;
}

export function projectColor(projectId: string | null, projects: { id: string; color: string }[]): string | null {
  if (!projectId) return null;
  return projects.find((project) => project.id === projectId)?.color ?? null;
}

export function projectName(projectId: string | null, projects: { id: string; name: string }[]): string | null {
  if (!projectId) return null;
  return projects.find((project) => project.id === projectId)?.name ?? null;
}

export interface ProjectTaskStats {
  total: number;
  completed: number;
  pending: number;
  percent: number;
}

export function projectTaskStats(tasks: Task[], projectId: string): ProjectTaskStats {
  let total = 0;
  let completed = 0;
  for (const task of tasks) {
    if (task.projectId !== projectId) continue;
    total += 1;
    if (task.status === "done") completed += 1;
  }
  return {
    total,
    completed,
    pending: total - completed,
    percent: total === 0 ? 0 : Math.round((completed / total) * 100),
  };
}

export function truncate(value: string, max = 120): string {
  if (value.length <= max) return value;
  return `${value.slice(0, max - 1).trimEnd()}…`;
}

export function reconcileTasks(
  tasks: Task[],
  projects: { id: string }[],
): Task[] {
  const validIds = new Set(projects.map((project) => project.id));
  let changed = false;
  const next = tasks.map((task) => {
    if (task.projectId && !validIds.has(task.projectId)) {
      changed = true;
      return { ...task, projectId: null };
    }
    return task;
  });
  return changed ? next : tasks;
}

export function groupTasksByStatus(tasks: Task[]): Record<Status, Task[]> {
  const groups: Record<Status, Task[]> = { todo: [], "in-progress": [], done: [] };
  for (const task of tasks) {
    groups[task.status].push(task);
  }
  return groups;
}

export function transitionTaskStatus(task: Task, status: Status, timestamp = nowISO()): Task {
  if (task.status === status) return task;
  return {
    ...task,
    status,
    updatedAt: timestamp,
    completedAt: status === "done" ? timestamp : null,
  };
}

export function initialsFromName(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}
