import { useEffect, useMemo, useState } from "react";
import type { Priority, Status, TaskView } from "../types";
import { DUE_FILTERS, PRIORITIES, STATUSES } from "../types";
import { useStore } from "../lib/store";
import { useUI } from "../lib/uiContext";
import { getHashParam } from "../lib/useHashRoute";
import { useTaskActions } from "../components/tasks/TaskActionsProvider";
import { TaskFiltersBar } from "../components/tasks/TaskFiltersBar";
import { TaskCard } from "../components/tasks/TaskCard";
import { Button } from "../components/ui/Button";
import { EmptyState } from "../components/ui/EmptyState";
import { filterTasks, sortTasks } from "../lib/utils";
import type { SortKey, TaskFilters } from "../lib/utils";

function initialFilters(): Omit<TaskFilters, "query"> {
  const statusParam = getHashParam("status");
  const priorityParam = getHashParam("priority");
  const projectParam = getHashParam("project");
  const dueParam = getHashParam("due");
  return {
    status: STATUSES.includes(statusParam as Status) ? (statusParam as Status) : "all",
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

export function Tasks() {
  const { tasks, projects, settings, updateSettings } = useStore();
  const { searchQuery, setSearchQuery } = useUI();
  const { openNewTask, openEditTask, openTaskDetails, requestDeleteTask } = useTaskActions();

  const [baseFilters, setBaseFilters] = useState(initialFilters);
  const [sort, setSort] = useState<SortKey>(initialSort);

  const view = settings.taskView;
  const filters: TaskFilters = useMemo(
    () => ({ ...baseFilters, query: searchQuery }),
    [baseFilters, searchQuery],
  );

  const visible = useMemo(() => {
    return sortTasks(filterTasks(tasks, filters), sort);
  }, [tasks, filters, sort]);

  useEffect(() => {
    const params = new URLSearchParams();
    if (searchQuery) params.set("q", searchQuery);
    if (baseFilters.status !== "all") params.set("status", baseFilters.status);
    if (baseFilters.priority !== "all") params.set("priority", baseFilters.priority);
    if (baseFilters.projectId !== "all") params.set("project", baseFilters.projectId);
    if (baseFilters.due !== "all") params.set("due", baseFilters.due);
    if (sort !== "dueDate") params.set("sort", sort);
    const query = params.toString();
    const next = `#/tasks${query ? `?${query}` : ""}`;
    if (window.location.hash !== next) {
      window.history.replaceState(null, "", next);
    }
  }, [searchQuery, baseFilters, sort]);

  const hasAnyTasks = tasks.length > 0;
  const isFiltering =
    searchQuery.trim() !== "" ||
    baseFilters.status !== "all" ||
    baseFilters.priority !== "all" ||
    baseFilters.projectId !== "all" ||
    baseFilters.due !== "all";

  const clearFilters = () => {
    setBaseFilters({ status: "all", priority: "all", projectId: "all", due: "all" });
    setSearchQuery("");
  };

  return (
    <div className="flex flex-col gap-4">
      {hasAnyTasks && (
        <TaskFiltersBar
          filters={filters}
          onChange={(next) => {
            if (next.query !== searchQuery) setSearchQuery(next.query);
            setBaseFilters({
              status: next.status,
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
          view={view}
          onViewChange={(next: TaskView) => updateSettings({ taskView: next })}
          canReset={isFiltering}
          onReset={clearFilters}
        />
      )}

      {!hasAnyTasks ? (
        <EmptyState
          icon="checklist"
          title="No tasks yet"
          description="Add your first task and it will show up here, ready to organise."
          action={
            <Button variant="primary" onClick={() => openNewTask()}>
              <span className="material-symbols-rounded text-lg" aria-hidden="true">
                add
              </span>
              New task
            </Button>
          }
        />
      ) : visible.length === 0 ? (
        <EmptyState
          icon="search_off"
          title="No tasks match your filters"
          description="Try adjusting your search or clearing the filters to see more results."
          action={
            isFiltering ? (
              <Button variant="secondary" onClick={clearFilters}>
                Clear search & filters
              </Button>
            ) : undefined
          }
        />
      ) : (
        <ul
          className={
            view === "card"
              ? "grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3"
              : "flex flex-col gap-3"
          }
        >
          {visible.map((task) => (
            <li key={task.id}>
              <TaskCard
                task={task}
                onView={openTaskDetails}
                onEdit={openEditTask}
                onDelete={requestDeleteTask}
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
