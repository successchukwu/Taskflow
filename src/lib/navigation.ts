import type { Route } from "./useHashRoute";

export interface NavItem {
  route: Route;
  label: string;
  icon: string;
}

export const NAV_ITEMS: NavItem[] = [
  { route: "dashboard", label: "Dashboard", icon: "dashboard" },
  { route: "tasks", label: "My Tasks", icon: "checklist" },
  { route: "kanban", label: "Kanban Board", icon: "view_kanban" },
  { route: "projects", label: "Projects", icon: "folder" },
  { route: "settings", label: "Settings", icon: "settings" },
];

export const ROUTE_META: Record<Route, { title: string; subtitle: string }> = {
  dashboard: {
    title: "Dashboard",
    subtitle: "A snapshot of your productivity.",
  },
  tasks: {
    title: "My Tasks",
    subtitle: "Search, filter, and manage everything on your plate.",
  },
  kanban: {
    title: "Kanban Board",
    subtitle: "Drag tasks between columns to update their status.",
  },
  projects: {
    title: "Projects",
    subtitle: "Group related tasks under a shared colour and goal.",
  },
  project: {
    title: "Project",
    subtitle: "Project details and tasks.",
  },
  settings: {
    title: "Settings",
    subtitle: "Personalise TaskFlow and manage your local data.",
  },
};
