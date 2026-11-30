import type { Task } from "../../types";
import { useStore } from "../../lib/store";
import { Modal } from "../ui/Modal";
import { Button } from "../ui/Button";
import { PriorityBadge, StatusBadge } from "../ui/Badge";
import {
  formatDate,
  formatDateTime,
  isOverdue,
  projectColor,
  projectName,
} from "../../lib/utils";

interface TaskDetailsDialogProps {
  task: Task | null;
  onClose: () => void;
  onEdit: (task: Task) => void;
  onDelete: (task: Task) => void;
}

export function TaskDetailsDialog({ task, onClose, onEdit, onDelete }: TaskDetailsDialogProps) {
  if (!task) return null;
  return (
    <TaskDetails
      key={task.id}
      task={task}
      onClose={onClose}
      onEdit={onEdit}
      onDelete={onDelete}
    />
  );
}

function TaskDetails({
  task,
  onClose,
  onEdit,
  onDelete,
}: {
  task: Task;
  onClose: () => void;
  onEdit: (task: Task) => void;
  onDelete: (task: Task) => void;
}) {
  const { projects, setTaskStatus } = useStore();
  const color = projectColor(task.projectId, projects);
  const project = projectName(task.projectId, projects);
  const overdue = isOverdue(task);
  const done = task.status === "done";

  return (
    <Modal
      open
      onClose={onClose}
      title="Task details"
      size="lg"
      footer={
        <>
          <Button variant="danger" onClick={() => onDelete(task)}>
            <span className="material-symbols-rounded text-lg" aria-hidden="true">
              delete
            </span>
            Delete
          </Button>
          {done ? (
            <>
              <Button variant="secondary" onClick={() => setTaskStatus(task.id, "todo")}>
                <span className="material-symbols-rounded text-lg" aria-hidden="true">
                  undo
                </span>
                Move to To Do
              </Button>
              <Button
                variant="secondary"
                onClick={() => setTaskStatus(task.id, "in-progress")}
              >
                <span className="material-symbols-rounded text-lg" aria-hidden="true">
                  pending
                </span>
                Move to In Progress
              </Button>
            </>
          ) : (
            <Button variant="secondary" onClick={() => setTaskStatus(task.id, "done")}>
              <span className="material-symbols-rounded text-lg" aria-hidden="true">
                check
              </span>
              Mark complete
            </Button>
          )}
          <Button variant="primary" onClick={() => onEdit(task)}>
            <span className="material-symbols-rounded text-lg" aria-hidden="true">
              edit
            </span>
            Edit
          </Button>
        </>
      }
    >
      <div>
        <h3 className={`break-words text-lg font-semibold ${done ? "text-muted line-through" : "text-text"}`}>
          {task.title}
        </h3>
        {task.description ? (
          <p className="mt-2 whitespace-pre-wrap break-words text-sm text-muted">
            {task.description}
          </p>
        ) : (
          <p className="mt-2 text-sm italic text-muted">No description.</p>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <StatusBadge status={task.status} />
        <PriorityBadge priority={task.priority} />
        {project && (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-elevated px-2 py-0.5 text-xs text-text">
            <span
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: color ?? "var(--muted)" }}
              aria-hidden="true"
            />
            {project}
          </span>
        )}
      </div>

      <dl className="grid grid-cols-1 gap-3 rounded-lg border border-border bg-background p-4 text-sm sm:grid-cols-2">
        <div>
          <dt className="text-muted">Due date</dt>
          <dd className={overdue ? "font-medium text-danger" : "text-text"}>
            {task.dueDate ? formatDate(task.dueDate) : "No due date"}
            {overdue && " · overdue"}
          </dd>
        </div>
        <div>
          <dt className="text-muted">Completed</dt>
          <dd className="text-text">
            {task.completedAt ? formatDateTime(task.completedAt) : "—"}
          </dd>
        </div>
        <div>
          <dt className="text-muted">Created</dt>
          <dd className="text-text">{formatDateTime(task.createdAt)}</dd>
        </div>
        <div>
          <dt className="text-muted">Last updated</dt>
          <dd className="text-text">{formatDateTime(task.updatedAt)}</dd>
        </div>
      </dl>
    </Modal>
  );
}
