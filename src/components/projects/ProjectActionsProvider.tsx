/* eslint-disable react-refresh/only-export-components */
import { createContext, useCallback, useContext, useMemo, useState } from "react";
import type { ReactNode } from "react";
import type { Project } from "../../types";
import { useStore } from "../../lib/store";
import { useToast } from "../ui/Toast";
import { ProjectFormModal } from "./ProjectFormModal";
import { ConfirmDialog } from "../ui/ConfirmDialog";

interface DeleteProjectOptions {
  onDeleted?: () => void;
}

interface ProjectActionsValue {
  openNewProject: () => void;
  openEditProject: (project: Project) => void;
  requestDeleteProject: (project: Project, options?: DeleteProjectOptions) => void;
}

const ProjectActionsContext = createContext<ProjectActionsValue | null>(null);

export function ProjectActionsProvider({ children }: { children: ReactNode }) {
  const { deleteProject, settings } = useStore();
  const { toast } = useToast();

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Project | null>(null);
  const [pendingDelete, setPendingDelete] = useState<Project | null>(null);
  const [pendingOnDeleted, setPendingOnDeleted] = useState<(() => void) | null>(null);

  const openNewProject = useCallback(() => {
    setEditing(null);
    setFormOpen(true);
  }, []);

  const openEditProject = useCallback((project: Project) => {
    setEditing(project);
    setFormOpen(true);
  }, []);

  const requestDeleteProject = useCallback(
    (project: Project, options?: DeleteProjectOptions) => {
      if (settings.confirmDelete) {
        setPendingDelete(project);
        setPendingOnDeleted(() => options?.onDeleted ?? null);
        return;
      }
      deleteProject(project.id);
      toast("Project deleted. Its tasks were kept and unassigned.", "success");
      options?.onDeleted?.();
    },
    [settings.confirmDelete, deleteProject, toast],
  );

  const confirmDelete = useCallback(() => {
    if (!pendingDelete) return;
    deleteProject(pendingDelete.id);
    toast("Project deleted. Its tasks were kept and unassigned.", "success");
    setPendingDelete(null);
    const after = pendingOnDeleted;
    setPendingOnDeleted(null);
    after?.();
  }, [pendingDelete, pendingOnDeleted, deleteProject, toast]);

  const value = useMemo<ProjectActionsValue>(
    () => ({ openNewProject, openEditProject, requestDeleteProject }),
    [openNewProject, openEditProject, requestDeleteProject],
  );

  return (
    <ProjectActionsContext value={value}>
      {children}
      <ProjectFormModal open={formOpen} onClose={() => setFormOpen(false)} project={editing} />
      <ConfirmDialog
        open={pendingDelete !== null}
        title="Delete project"
        message={`"${pendingDelete?.name ?? ""}" will be removed. Its tasks will be kept but unassigned.`}
        confirmLabel="Delete"
        danger
        onConfirm={confirmDelete}
        onCancel={() => {
          setPendingDelete(null);
          setPendingOnDeleted(null);
        }}
      />
    </ProjectActionsContext>
  );
}

export function useProjectActions(): ProjectActionsValue {
  const ctx = useContext(ProjectActionsContext);
  if (!ctx) throw new Error("useProjectActions must be used within a ProjectActionsProvider");
  return ctx;
}
