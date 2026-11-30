import type { DragEvent } from "react";
import type { Task } from "../../types";
import { useStore } from "../../lib/store";
import { Badge, PriorityBadge, StatusBadge } from "../ui/Badge";
import { IconButton } from "../ui/Button";
import { isOverdue, projectColor, projectName, relativeDeadline } from "../../lib/utils";

interface TaskCardProps {
  task: Task;
  onView: (task: Task) => void;
  onEdit: (task: Task) => void;
  onDelete: (task: Task) => void;
  draggable?: boolean;
  onDragStart?: (task: Task) => void;
  showStatus?: boolean;
}

export function TaskCard({
  task,
  onView,
  onEdit,
  onDelete,
  draggable = false,
  onDragStart,
  showStatus = true,
}: TaskCardProps) {
  const { projects, setTaskStatus } = useStore();
  const overdue = isOverdue(task);
  const color = projectColor(task.projectId, projects);
  const project = projectName(task.projectId, projects);
  const done = task.status === "done";

  const handleDragStart = (event: DragEvent<HTMLElement>) => {
    event.dataTransfer.setData("text/plain", task.id);
    event.dataTransfer.effectAllowed = "move";
    onDragStart?.(task);
  };

  return (
    <article
      draggable={draggable}
      onDragStart={draggable ? handleDragStart : undefined}
      className={`group flex gap-3 rounded-xl border border-border bg-surface p-4 shadow-sm transition-shadow hover:shadow-md ${
        draggable ? "cursor-grab active:cursor-grabbing" : ""
      } ${overdue ? "border-danger/40" : ""}`}
    >
      <input
        type="checkbox"
        checked={done}
        onChange={() => setTaskStatus(task.id, done ? "todo" : "done")}
        aria-label={done ? `Mark "${task.title}" as not completed` : `Mark "${task.title}" as completed`}
        className="mt-1 h-4 w-4 shrink-0 cursor-pointer accent-[var(--primary)]"
      />

      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <button
            type="button"
            onClick={() => onView(task)}
            className={`min-w-0 break-words text-left font-medium ${
              done ? "text-muted line-through" : "text-text"
            }`}
          >
            {task.title}
          </button>
          <div className="flex shrink-0 items-center gap-0.5 opacity-70 transition-opacity group-hover:opacity-100">
            <IconButton label="View task details" onClick={() => onView(task)}>
              <span className="material-symbols-rounded text-base">visibility</span>
            </IconButton>
            <IconButton label="Edit task" onClick={() => onEdit(task)}>
              <span className="material-symbols-rounded text-base">edit</span>
            </IconButton>
            <IconButton
              label="Delete task"
              onClick={() => onDelete(task)}
              className="hover:text-danger"
            >
              <span className="material-symbols-rounded text-base">delete</span>
            </IconButton>
          </div>
        </div>

        {task.description && (
          <p className="mt-1 line-clamp-2 break-words text-sm text-muted">
            {task.description}
          </p>
        )}

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <PriorityBadge priority={task.priority} />
          {showStatus && <StatusBadge status={task.status} />}
          {project && (
            <Badge tone="neutral">
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: color ?? "var(--muted)" }}
                aria-hidden="true"
              />
              {project}
            </Badge>
          )}
          {task.dueDate && (
            <Badge tone={overdue ? "overdue" : "neutral"}>
              <span className="material-symbols-rounded text-xs" aria-hidden="true">
                {overdue ? "warning" : "event"}
              </span>
              {relativeDeadline(task.dueDate)}
            </Badge>
          )}
        </div>
      </div>
    </article>
  );
}
