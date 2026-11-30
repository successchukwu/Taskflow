export type Theme = "light" | "dark" | "green" | "pink";

export type Status = "todo" | "in-progress" | "done";

export type Priority = "low" | "medium" | "high" | "urgent";

export type TaskView = "list" | "card";

export type DueFilter = "all" | "overdue" | "today" | "week" | "none";

export const AVATAR_PRESET_IDS = [
  "aurora",
  "sunset",
  "forest",
  "ocean",
  "candy",
  "ember",
  "violet",
  "mint",
] as const;

export type AvatarPresetId = (typeof AVATAR_PRESET_IDS)[number];

export type AvatarRef =
  | { kind: "preset"; id: AvatarPresetId }
  | { kind: "upload"; dataUrl: string };

export interface Profile {
  name: string;
  avatar: AvatarRef | null;
}

export interface Task {
  id: string;
  title: string;
  description: string;
  status: Status;
  priority: Priority;
  dueDate: string | null;
  projectId: string | null;
  createdAt: string;
  updatedAt: string;
  completedAt: string | null;
}

export interface Project {
  id: string;
  name: string;
  description: string;
  color: string;
  createdAt: string;
  updatedAt: string;
}

export interface Settings {
  theme: Theme;
  profile: Profile;
  sidebarCollapsed: boolean;
  taskView: TaskView;
  confirmDelete: boolean;
}

export interface TaskDraft {
  title: string;
  description: string;
  status: Status;
  priority: Priority;
  dueDate: string | null;
  projectId: string | null;
}

export interface ProjectDraft {
  name: string;
  description: string;
  color: string;
}

export interface ExportPayload {
  app: "taskflow";
  version: 1;
  exportedAt: string;
  tasks: Task[];
  projects: Project[];
  settings: Settings;
}

export const STATUSES: Status[] = ["todo", "in-progress", "done"];

export const PRIORITIES: Priority[] = ["low", "medium", "high", "urgent"];

export const STATUS_LABELS: Record<Status, string> = {
  todo: "To Do",
  "in-progress": "In Progress",
  done: "Completed",
};

export const PRIORITY_LABELS: Record<Priority, string> = {
  low: "Low",
  medium: "Medium",
  high: "High",
  urgent: "Urgent",
};

export const THEMES: Theme[] = ["light", "dark", "green", "pink"];

export const THEME_LABELS: Record<Theme, string> = {
  light: "Light",
  dark: "Dark",
  green: "Green",
  pink: "Pink",
};

export const DUE_FILTERS: DueFilter[] = ["all", "overdue", "today", "week", "none"];

export const DUE_FILTER_LABELS: Record<DueFilter, string> = {
  all: "Any due date",
  overdue: "Overdue",
  today: "Due today",
  week: "Next 7 days",
  none: "No due date",
};

export const PROJECT_COLORS = [
  "#6366f1",
  "#0ea5e9",
  "#10b981",
  "#f59e0b",
  "#ef4444",
  "#ec4899",
  "#8b5cf6",
  "#14b8a6",
];
