import { useEffect, useRef } from "react";
import { StoreProvider, useStore } from "./lib/store";
import { UIProvider } from "./lib/uiContext";
import { useStorageWriteFailed } from "./lib/useStorageStatus";
import { ToastProvider, useToast } from "./components/ui/Toast";
import { TaskActionsProvider, useTaskActions } from "./components/tasks/TaskActionsProvider";
import { ProjectActionsProvider } from "./components/projects/ProjectActionsProvider";
import { ErrorBoundary } from "./components/ui/ErrorBoundary";
import { AppShell } from "./components/layout/AppShell";
import { useHashRoute, getHashParam } from "./lib/useHashRoute";
import { Dashboard } from "./pages/Dashboard";
import { Tasks } from "./pages/Tasks";
import { Kanban } from "./pages/Kanban";
import { Projects } from "./pages/Projects";
import { ProjectDetails } from "./pages/ProjectDetails";
import { Settings } from "./pages/Settings";

function AppRoutes() {
  const { route, navigate } = useHashRoute();
  const { openNewTask } = useTaskActions();
  const { recovered, projects, newerVersionFound } = useStore();
  const storageFailed = useStorageWriteFailed();
  const { toast } = useToast();
  const storageWarned = useRef(false);
  const newerVersionWarned = useRef(false);

  const projectId = route === "project" ? getHashParam("id") : null;
  const activeProject = projectId ? projects.find((project) => project.id === projectId) : undefined;
  const title = route === "project" && activeProject ? activeProject.name : undefined;
  const subtitle =
    route === "project" && activeProject
      ? activeProject.description || "Project details and tasks."
      : undefined;

  useEffect(() => {
    if (recovered) {
      toast(
        "Some saved data was unreadable and has been set aside. A backup copy was kept in this browser.",
        "error",
      );
    }
  }, [recovered, toast]);

  useEffect(() => {
    if (newerVersionFound !== null && !newerVersionWarned.current) {
      newerVersionWarned.current = true;
      toast(
        "Data from a newer version of TaskFlow was found in this browser. It has been left untouched; update TaskFlow to open it.",
        "error",
      );
    }
  }, [newerVersionFound, toast]);

  useEffect(() => {
    if (storageFailed && !storageWarned.current) {
      storageWarned.current = true;
      toast(
        "Changes could not be saved in this browser. Your work stays available for now, but it may be lost when you reload.",
        "error",
      );
    }
    if (!storageFailed) {
      storageWarned.current = false;
    }
  }, [storageFailed, toast]);

  return (
    <AppShell
      route={route}
      title={title}
      subtitle={subtitle}
      onNavigate={navigate}
      onNewTask={() => openNewTask()}
    >
      {route === "dashboard" && <Dashboard />}
      {route === "tasks" && <Tasks />}
      {route === "kanban" && <Kanban />}
      {route === "projects" && <Projects />}
      {route === "project" && <ProjectDetails />}
      {route === "settings" && <Settings />}
    </AppShell>
  );
}

function App() {
  return (
    <StoreProvider>
      <ToastProvider>
        <UIProvider>
          <ProjectActionsProvider>
            <TaskActionsProvider>
              <ErrorBoundary>
                <AppRoutes />
              </ErrorBoundary>
            </TaskActionsProvider>
          </ProjectActionsProvider>
        </UIProvider>
      </ToastProvider>
    </StoreProvider>
  );
}

export default App;
