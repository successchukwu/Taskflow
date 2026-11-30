/* eslint-disable react-refresh/only-export-components */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { ReactNode } from "react";
import type {
  Project,
  ProjectDraft,
  Settings,
  Status,
  Task,
  TaskDraft,
  Theme,
} from "../types";
import {
  buildExportPayload,
  clearAllData,
  DEFAULT_SETTINGS,
  hasNewerStoredVersion,
  loadProjects,
  loadSettings,
  loadTasks,
  parseImport,
  saveProjects,
  saveSettings,
  saveTasks,
} from "./storage";
import type { ImportResult } from "./storage";
import { nowISO, reconcileTasks, transitionTaskStatus, uid } from "./utils";

interface StoreValue {
  tasks: Task[];
  projects: Project[];
  settings: Settings;
  recovered: boolean;
  newerVersionFound: number | null;
  addTask: (draft: TaskDraft) => Task;
  updateTask: (id: string, patch: Partial<TaskDraft>) => void;
  deleteTask: (id: string) => void;
  setTaskStatus: (id: string, status: Status) => void;
  addProject: (draft: ProjectDraft) => Project;
  updateProject: (id: string, patch: Partial<ProjectDraft>) => void;
  deleteProject: (id: string) => void;
  setTheme: (theme: Theme) => void;
  updateSettings: (patch: Partial<Settings>) => void;
  exportData: () => string;
  previewImport: (raw: string) => ImportResult;
  importData: (raw: string) => ImportResult;
  clearAll: () => void;
}

const StoreContext = createContext<StoreValue | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [initial] = useState(() => {
    const tasks = loadTasks();
    const projects = loadProjects();
    const settings = loadSettings();
    return {
      tasks: reconcileTasks(tasks.value, projects.value),
      projects: projects.value,
      settings: settings.value,
      recovered: tasks.recovered || projects.recovered || settings.recovered,
      newerVersionFound: hasNewerStoredVersion(),
    };
  });

  const [tasks, setTasks] = useState<Task[]>(initial.tasks);
  const [projects, setProjects] = useState<Project[]>(initial.projects);
  const [settings, setSettings] = useState<Settings>(initial.settings);

  useEffect(() => {
    saveTasks(tasks);
  }, [tasks]);

  useEffect(() => {
    saveProjects(projects);
  }, [projects]);

  useEffect(() => {
    saveSettings(settings);
    const root = document.documentElement;
    root.classList.remove("light", "dark", "green", "pink");
    root.classList.add(settings.theme);
    root.style.colorScheme = settings.theme === "dark" ? "dark" : "light";
  }, [settings]);

  const addTask = useCallback((draft: TaskDraft): Task => {
    const timestamp = nowISO();
    const task: Task = {
      id: uid(),
      title: draft.title.trim(),
      description: draft.description.trim(),
      status: draft.status,
      priority: draft.priority,
      dueDate: draft.dueDate,
      projectId: draft.projectId,
      createdAt: timestamp,
      updatedAt: timestamp,
      completedAt: draft.status === "done" ? timestamp : null,
    };
    setTasks((prev) => [task, ...prev]);
    return task;
  }, []);

  const updateTask = useCallback((id: string, patch: Partial<TaskDraft>) => {
    setTasks((prev) =>
      prev.map((task) => {
        if (task.id !== id) return task;
        const next: Task = {
          ...task,
          ...patch,
          title: patch.title !== undefined ? patch.title.trim() : task.title,
          description:
            patch.description !== undefined ? patch.description.trim() : task.description,
          updatedAt: nowISO(),
        };
        if (patch.status !== undefined && patch.status !== task.status) {
          next.completedAt = patch.status === "done" ? nowISO() : null;
        }
        return next;
      }),
    );
  }, []);

  const deleteTask = useCallback((id: string) => {
    setTasks((prev) => prev.filter((task) => task.id !== id));
  }, []);

  const setTaskStatus = useCallback((id: string, status: Status) => {
    setTasks((prev) =>
      prev.map((task) => (task.id === id ? transitionTaskStatus(task, status) : task)),
    );
  }, []);

  const addProject = useCallback((draft: ProjectDraft): Project => {
    const timestamp = nowISO();
    const project: Project = {
      id: uid(),
      name: draft.name.trim(),
      description: draft.description.trim(),
      color: draft.color,
      createdAt: timestamp,
      updatedAt: timestamp,
    };
    setProjects((prev) => [...prev, project]);
    return project;
  }, []);

  const updateProject = useCallback((id: string, patch: Partial<ProjectDraft>) => {
    setProjects((prev) =>
      prev.map((project) => {
        if (project.id !== id) return project;
        return {
          ...project,
          ...patch,
          name: patch.name !== undefined ? patch.name.trim() : project.name,
          description:
            patch.description !== undefined ? patch.description.trim() : project.description,
          updatedAt: nowISO(),
        };
      }),
    );
  }, []);

  const deleteProject = useCallback((id: string) => {
    setProjects((prev) => prev.filter((project) => project.id !== id));
    setTasks((prev) =>
      prev.map((task) =>
        task.projectId === id
          ? { ...task, projectId: null, updatedAt: nowISO() }
          : task,
      ),
    );
  }, []);

  const setTheme = useCallback((theme: Theme) => {
    setSettings((prev) => ({ ...prev, theme }));
  }, []);

  const updateSettings = useCallback((patch: Partial<Settings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const exportData = useCallback((): string => {
    return JSON.stringify(buildExportPayload(tasks, projects, settings), null, 2);
  }, [tasks, projects, settings]);

  const previewImport = useCallback((raw: string): ImportResult => {
    return parseImport(raw);
  }, []);

  const importData = useCallback((raw: string): ImportResult => {
    const result = parseImport(raw);
    if (!result.ok) return result;
    const nextProjects = result.projects ?? [];
    setTasks(reconcileTasks(result.tasks ?? [], nextProjects));
    setProjects(nextProjects);
    setSettings(result.settings ?? DEFAULT_SETTINGS);
    return result;
  }, []);

  const clearAll = useCallback(() => {
    setTasks([]);
    setProjects([]);
    clearAllData();
    saveSettings(settings);
  }, [settings]);

  const value = useMemo<StoreValue>(
    () => ({
      tasks,
      projects,
      settings,
      recovered: initial.recovered,
      newerVersionFound: initial.newerVersionFound,
      addTask,
      updateTask,
      deleteTask,
      setTaskStatus,
      addProject,
      updateProject,
      deleteProject,
      setTheme,
      updateSettings,
      exportData,
      previewImport,
      importData,
      clearAll,
    }),
    [
      tasks,
      projects,
      settings,
      initial.recovered,
      initial.newerVersionFound,
      addTask,
      updateTask,
      deleteTask,
      setTaskStatus,
      addProject,
      updateProject,
      deleteProject,
      setTheme,
      updateSettings,
      exportData,
      previewImport,
      importData,
      clearAll,
    ],
  );

  return <StoreContext value={value}>{children}</StoreContext>;
}

// React 19 allows <Context value> directly. This helper keeps consumers simple.
export function useStore(): StoreValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used within a StoreProvider");
  return ctx;
}
