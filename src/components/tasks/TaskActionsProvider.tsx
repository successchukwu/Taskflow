/* eslint-disable react-refresh/only-export-components */
import { createContext, useCallback, useContext, useMemo, useState } from "react";
import type { ReactNode } from "react";
import type { Status, Task } from "../../types";
import { useStore } from "../../lib/store";
import { useToast } from "../ui/Toast";
import { TaskFormModal } from "./TaskFormModal";
import { TaskDetailsDialog } from "./TaskDetailsDialog";
import { ConfirmDialog } from "../ui/ConfirmDialog";

interface NewTaskOptions {
  status?: Status;
  projectId?: string | null;
}

interface TaskActionsValue {
  openNewTask: (options?: NewTaskOptions) => void;
  openEditTask: (task: Task) => void;
  openTaskDetails: (task: Task) => void;
  requestDeleteTask: (task: Task) => void;
}

const TaskActionsContext = createContext<TaskActionsValue | null>(null);

export function TaskActionsProvider({ children }: { children: ReactNode }) {
  const { deleteTask, settings, tasks } = useStore();
  const { toast } = useToast();

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Task | null>(null);
  const [defaults, setDefaults] = useState<NewTaskOptions>({});
  const [detailsId, setDetailsId] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<Task | null>(null);

  const openNewTask = useCallback((options?: NewTaskOptions) => {
    setEditing(null);
    setDefaults(options ?? {});
    setFormOpen(true);
  }, []);

  const openEditTask = useCallback((task: Task) => {
    setDetailsId(null);
    setEditing(task);
    setDefaults({});
    setFormOpen(true);
  }, []);

  const openTaskDetails = useCallback((task: Task) => {
    setDetailsId(task.id);
  }, []);

  const requestDeleteTask = useCallback(
    (task: Task) => {
      setDetailsId(null);
      if (settings.confirmDelete) {
        setPendingDelete(task);
        return;
      }
      deleteTask(task.id);
      toast("Task deleted.", "success");
    },
    [settings.confirmDelete, deleteTask, toast],
  );

  const confirmDelete = useCallback(() => {
    if (!pendingDelete) return;
    deleteTask(pendingDelete.id);
    toast("Task deleted.", "success");
    setPendingDelete(null);
  }, [pendingDelete, deleteTask, toast]);

  const value = useMemo<TaskActionsValue>(
    () => ({ openNewTask, openEditTask, openTaskDetails, requestDeleteTask }),
    [openNewTask, openEditTask, openTaskDetails, requestDeleteTask],
  );

  const detailsTask = detailsId ? tasks.find((task) => task.id === detailsId) ?? null : null;

  return (
    <TaskActionsContext value={value}>
      {children}
      <TaskFormModal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        task={editing}
        defaultStatus={defaults.status ?? "todo"}
        defaultProjectId={defaults.projectId ?? null}
      />
      <TaskDetailsDialog
        task={detailsTask}
        onClose={() => setDetailsId(null)}
        onEdit={openEditTask}
        onDelete={requestDeleteTask}
      />
      <ConfirmDialog
        open={pendingDelete !== null}
        title="Delete task"
        message={`"${pendingDelete?.title ?? ""}" will be permanently removed. This cannot be undone.`}
        confirmLabel="Delete"
        danger
        onConfirm={confirmDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </TaskActionsContext>
  );
}

export function useTaskActions(): TaskActionsValue {
  const ctx = useContext(TaskActionsContext);
  if (!ctx) throw new Error("useTaskActions must be used within a TaskActionsProvider");
  return ctx;
}
