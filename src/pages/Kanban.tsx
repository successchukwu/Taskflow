import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import type { DragEvent } from "react";
import type { Priority, Status, Task } from "../types";
import { DUE_FILTERS, PRIORITIES, STATUSES, STATUS_LABELS } from "../types";
import { useStore } from "../lib/store";
import { useUI } from "../lib/uiContext";
import { getHashParam } from "../lib/useHashRoute";
import { useTaskActions } from "../components/tasks/TaskActionsProvider";
import { TaskFiltersBar } from "../components/tasks/TaskFiltersBar";
import { PriorityBadge } from "../components/ui/Badge";
import { Button, IconButton } from "../components/ui/Button";
import { EmptyState } from "../components/ui/EmptyState";
import {
  filterTasks,
  groupTasksByStatus,
  isOverdue,
  projectColor,
  projectName,
  relativeDeadline,
  sortTasks,
} from "../lib/utils";
import type { SortKey, TaskFilters } from "../lib/utils";

const COLUMN_ACCENT: Record<Status, string> = {
  todo: "bg-status-todo",
  "in-progress": "bg-status-progress",
  done: "bg-status-done",
};

function initialBaseFilters(): Omit<TaskFilters, "query" | "status"> {
  const priorityParam = getHashParam("priority");
  const projectParam = getHashParam("project");
  const dueParam = getHashParam("due");
  return {
    priority: PRIORITIES.includes(priorityParam as Priority)
      ? (priorityParam as Priority)
      : "all",
    projectId: projectParam ?? "all",
    due: DUE_FILTERS.includes(dueParam as TaskFilters["due"])
      ? (dueParam as TaskFilters["due"])
      : "all",
  };
}

function initialSort(): SortKey {
  const sortParam = getHashParam("sort");
  const valid: SortKey[] = ["dueDate", "priority", "created", "updated", "title"];
  return valid.includes(sortParam as SortKey) ? (sortParam as SortKey) : "dueDate";
}

function useMediaQuery(query: string): boolean {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const mql = window.matchMedia(query);
      mql.addEventListener("change", onChange);
      return () => mql.removeEventListener("change", onChange);
    },
    [query],
  );
  const getSnapshot = useCallback(() => window.matchMedia(query).matches, [query]);
  return useSyncExternalStore(subscribe, getSnapshot, () => false);
}

export function Kanban() {
  const { tasks, projects, setTaskStatus } = useStore();
  const { searchQuery, setSearchQuery } = useUI();
  const { openNewTask, openEditTask, openTaskDetails, requestDeleteTask } = useTaskActions();
  const coarsePointer = useMediaQuery("(pointer: coarse)");

  const [baseFilters, setBaseFilters] = useState(initialBaseFilters);
  const [sort, setSort] = useState<SortKey>(initialSort);
  const [dragOver, setDragOver] = useState<Status | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);

  const filters: TaskFilters = useMemo(
    () => ({ ...baseFilters, status: "all", query: searchQuery }),
    [baseFilters, searchQuery],
  );

  const visible = useMemo(
    () => sortTasks(filterTasks(tasks, filters), sort),
    [tasks, filters, sort],
  );
  const groups = useMemo(() => groupTasksByStatus(visible), [visible]);

  useEffect(() => {
    const params = new URLSearchParams();
    if (searchQuery) params.set("q", searchQuery);
    if (baseFilters.priority !== "all") params.set("priority", baseFilters.priority);
    if (baseFilters.projectId !== "all") params.set("project", baseFilters.projectId);
    if (baseFilters.due !== "all") params.set("due", baseFilters.due);
    if (sort !== "dueDate") params.set("sort", sort);
    const query = params.toString();
    const next = `#/kanban${query ? `?${query}` : ""}`;
    if (window.location.hash !== next) {
      window.history.replaceState(null, "", next);
    }
  }, [searchQuery, baseFilters, sort]);

  const isFiltering =
    searchQuery.trim() !== "" ||
    baseFilters.priority !== "all" ||
    baseFilters.projectId !== "all" ||
    baseFilters.due !== "all";

  const clearFilters = useCallback(() => {
    setBaseFilters({ priority: "all", projectId: "all", due: "all" });
    setSearchQuery("");
  }, [setSearchQuery]);

  const handleDrop = (event: DragEvent<HTMLElement>, status: Status) => {
    event.preventDefault();
    const id = event.dataTransfer.getData("text/plain");
    setDragOver(null);
    setDraggingId(null);
    if (!id || id !== draggingId) return;
    if (!tasks.some((task) => task.id === id)) return;
    setTaskStatus(id, status);
  };

  if (tasks.length === 0) {
    return (
      <EmptyState
        icon="view_kanban"
        title="Your board is empty"
        description="Create a task to see it appear in the To Do column. Drag cards between columns, or use the status menu on each card, to change their status."
        action={
          <Button variant="primary" onClick={() => openNewTask()}>
            <span className="material-symbols-rounded text-lg" aria-hidden="true">
              add
            </span>
            New task
          </Button>
        }
      />
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <TaskFiltersBar
        filters={filters}
        onChange={(next) => {
          if (next.query !== searchQuery) setSearchQuery(next.query);
          setBaseFilters({
            priority: next.priority,
            projectId: next.projectId,
            due: next.due,
          });
        }}
        sort={sort}
        onSortChange={setSort}
        projects={projects}
        resultCount={visible.length}
        totalCount={tasks.length}
        showStatus={false}
        showView={false}
        canReset={isFiltering}
        onReset={clearFilters}
      />

      {visible.length === 0 ? (
        <EmptyState
          icon="search_off"
          title="No tasks match your filters"
          description="Try adjusting your search or filters to see more of your board."
          action={
            isFiltering ? (
              <Button variant="secondary" onClick={clearFilters}>
                Clear search & filters
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {STATUSES.map((status) => {
            const items = groups[status];
            const dropActive = draggingId !== null && dragOver === status;
            return (
              <section
                key={status}
                onDragOver={(event) => {
                  if (!draggingId) return;
                  event.preventDefault();
                  event.dataTransfer.dropEffect = "move";
                }}
                onDragEnter={() => {
                  if (draggingId) setDragOver(status);
                }}
                onDragLeave={(event) => {
                  if (!event.currentTarget.contains(event.relatedTarget as Node)) {
                    setDragOver((prev) => (prev === status ? null : prev));
                  }
                }}
                onDrop={(event) => handleDrop(event, status)}
                className={`flex min-h-[12rem] flex-col gap-3 rounded-xl border p-3 transition-colors ${
                  dropActive ? "border-primary bg-primary/5 ring-2 ring-primary/30" : "border-border bg-surface/60"
                }`}
                aria-label={`${STATUS_LABELS[status]} column`}
              >
                <header className="flex items-center gap-2">
                  <span
                    className={`h-2.5 w-2.5 rounded-full ${COLUMN_ACCENT[status]}`}
                    aria-hidden="true"
                  />
                  <h2 className="text-sm font-semibold text-text">{STATUS_LABELS[status]}</h2>
                  <span className="rounded-full bg-elevated px-2 text-xs text-muted">
                    {items.length}
                  </span>
                  <IconButton
                    label={`Add task to ${STATUS_LABELS[status]}`}
                    onClick={() => openNewTask({ status })}
                    className="ml-auto"
                  >
                    <span className="material-symbols-rounded text-base">add</span>
                  </IconButton>
                </header>

                {items.length === 0 ? (
                  <p
                    className={`flex flex-1 items-center justify-center rounded-lg border border-dashed p-4 text-center text-xs transition-colors ${
                      dropActive ? "border-primary text-primary" : "border-border/70 text-muted"
                    }`}
                  >
                    {dropActive ? "Drop here" : "No tasks yet — add one or drag a card here"}
                  </p>
                ) : (
                  <ul className="flex flex-col gap-2">
                    {items.map((task) => (
                      <li key={task.id}>
                        <KanbanCard
                          task={task}
                          projects={projects}
                          canDrag={!coarsePointer}
                          onView={openTaskDetails}
                          onEdit={openEditTask}
                          onDelete={requestDeleteTask}
                          onStatusChange={setTaskStatus}
                          onDragStart={setDraggingId}
                          onDragEnd={() => {
                            setDraggingId(null);
                            setDragOver(null);
                          }}
                        />
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}

interface KanbanCardProps {
  task: Task;
  projects: { id: string; name: string; color: string }[];
  canDrag: boolean;
  onView: (task: Task) => void;
  onEdit: (task: Task) => void;
  onDelete: (task: Task) => void;
  onStatusChange: (id: string, status: Status) => void;
  onDragStart: (id: string) => void;
  onDragEnd: () => void;
}

function KanbanCard({
  task,
  projects,
  canDrag,
  onView,
  onEdit,
  onDelete,
  onStatusChange,
  onDragStart,
  onDragEnd,
}: KanbanCardProps) {
  const overdue = isOverdue(task);
  const color = projectColor(task.projectId, projects);
  const project = projectName(task.projectId, projects);
  const done = task.status === "done";

  return (
    <article
      draggable={canDrag}
      onDragStart={(event) => {
        event.dataTransfer.setData("text/plain", task.id);
        event.dataTransfer.effectAllowed = "move";
        onDragStart(task.id);
      }}
      onDragEnd={onDragEnd}
      className={`group rounded-lg border border-border bg-surface p-3 shadow-sm transition-shadow hover:shadow-md ${
        canDrag ? "cursor-grab active:cursor-grabbing" : ""
      } ${overdue ? "border-danger/40" : ""}`}
    >
      <div className="flex items-start justify-between gap-2">
        <button
          type="button"
          onClick={() => onView(task)}
          className={`min-w-0 break-words text-left text-sm font-medium ${
            done ? "text-muted line-through" : "text-text"
          }`}
        >
          {task.title}
        </button>
        <div className="flex shrink-0 items-center opacity-100 transition-opacity md:opacity-0 md:focus-within:opacity-100 md:group-hover:opacity-100">
          <IconButton label="View task details" onClick={() => onView(task)}>
            <span className="material-symbols-rounded text-sm">visibility</span>
          </IconButton>
          <IconButton label="Edit task" onClick={() => onEdit(task)}>
            <span className="material-symbols-rounded text-sm">edit</span>
          </IconButton>
          <IconButton
            label="Delete task"
            onClick={() => onDelete(task)}
            className="hover:text-danger"
          >
            <span className="material-symbols-rounded text-sm">delete</span>
          </IconButton>
        </div>
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-1.5">
        <PriorityBadge priority={task.priority} />
        {project && (
          <span className="inline-flex items-center gap-1 text-xs text-muted">
            <span
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: color ?? "var(--muted)" }}
              aria-hidden="true"
            />
            {project}
          </span>
        )}
      </div>

      <div className="mt-2 flex items-center justify-between gap-2">
        <span className={`min-w-0 truncate text-xs ${overdue ? "text-danger" : "text-muted"}`}>
          {task.dueDate ? relativeDeadline(task.dueDate) : "No due date"}
        </span>
        <select
          value={task.status}
          onChange={(event) => onStatusChange(task.id, event.target.value as Status)}
          aria-label={`Move "${task.title}" to another column`}
          className="h-8 shrink-0 rounded-lg border border-border bg-background px-2 text-xs text-text focus:border-primary focus:outline-none"
        >
          {STATUSES.map((value) => (
            <option key={value} value={value}>
              {STATUS_LABELS[value]}
            </option>
          ))}
        </select>
      </div>
    </article>
  );
}
