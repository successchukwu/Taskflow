import type { Project, Priority, Status, TaskView } from "../../types";
import {
  DUE_FILTERS,
  DUE_FILTER_LABELS,
  PRIORITIES,
  PRIORITY_LABELS,
  STATUSES,
  STATUS_LABELS,
} from "../../types";
import type { SortKey, TaskFilters } from "../../lib/utils";
import { SORT_LABELS } from "../../lib/utils";

const SELECT_CLASS =
  "h-10 rounded-lg border border-border bg-background px-3 text-sm text-text focus:border-primary focus:outline-none";

interface TaskFiltersBarProps {
  filters: TaskFilters;
  onChange: (filters: TaskFilters) => void;
  sort: SortKey;
  onSortChange: (sort: SortKey) => void;
  projects: Project[];
  resultCount: number;
  totalCount: number;
  showStatus?: boolean;
  showView?: boolean;
  view?: TaskView;
  onViewChange?: (view: TaskView) => void;
  canReset: boolean;
  onReset: () => void;
}

export function TaskFiltersBar({
  filters,
  onChange,
  sort,
  onSortChange,
  projects,
  resultCount,
  totalCount,
  showStatus = true,
  showView = true,
  view,
  onViewChange,
  canReset,
  onReset,
}: TaskFiltersBarProps) {
  const update = (patch: Partial<TaskFilters>) => onChange({ ...filters, ...patch });

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-border bg-surface p-3">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <span
            className="material-symbols-rounded pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-lg text-muted"
            aria-hidden="true"
          >
            search
          </span>
          <input
            type="search"
            value={filters.query}
            onChange={(event) => update({ query: event.target.value })}
            placeholder="Search tasks…"
            aria-label="Search tasks"
            className="h-10 w-full rounded-lg border border-border bg-background pl-10 pr-3 text-sm text-text placeholder:text-muted/70 focus:border-primary focus:outline-none"
          />
        </div>

        <select
          value={sort}
          onChange={(event) => onSortChange(event.target.value as SortKey)}
          aria-label="Sort tasks"
          className={SELECT_CLASS}
        >
          {(Object.keys(SORT_LABELS) as SortKey[]).map((key) => (
            <option key={key} value={key}>
              Sort: {SORT_LABELS[key]}
            </option>
          ))}
        </select>

        {showView && view && onViewChange && (
          <div
            role="group"
            aria-label="Task view"
            className="flex h-10 shrink-0 items-center self-start rounded-lg border border-border bg-background p-0.5 sm:self-auto"
          >
            <button
              type="button"
              onClick={() => onViewChange("list")}
              aria-pressed={view === "list"}
              aria-label="List view"
              className={`flex h-9 w-10 items-center justify-center rounded-md transition-colors ${
                view === "list" ? "bg-primary/10 text-primary" : "text-muted hover:text-text"
              }`}
            >
              <span className="material-symbols-rounded text-lg" aria-hidden="true">
                view_list
              </span>
            </button>
            <button
              type="button"
              onClick={() => onViewChange("card")}
              aria-pressed={view === "card"}
              aria-label="Card view"
              className={`flex h-9 w-10 items-center justify-center rounded-md transition-colors ${
                view === "card" ? "bg-primary/10 text-primary" : "text-muted hover:text-text"
              }`}
            >
              <span className="material-symbols-rounded text-lg" aria-hidden="true">
                grid_view
              </span>
            </button>
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {showStatus && (
          <select
            value={filters.status}
            onChange={(event) => update({ status: event.target.value as Status | "all" })}
            aria-label="Filter by status"
            className={SELECT_CLASS}
          >
            <option value="all">All statuses</option>
            {STATUSES.map((value) => (
              <option key={value} value={value}>
                {STATUS_LABELS[value]}
              </option>
            ))}
          </select>
        )}

        <select
          value={filters.priority}
          onChange={(event) => update({ priority: event.target.value as Priority | "all" })}
          aria-label="Filter by priority"
          className={SELECT_CLASS}
        >
          <option value="all">All priorities</option>
          {PRIORITIES.map((value) => (
            <option key={value} value={value}>
              {PRIORITY_LABELS[value]}
            </option>
          ))}
        </select>

        <select
          value={filters.projectId}
          onChange={(event) => update({ projectId: event.target.value })}
          aria-label="Filter by project"
          className={SELECT_CLASS}
        >
          <option value="all">All projects</option>
          {projects.map((project) => (
            <option key={project.id} value={project.id}>
              {project.name}
            </option>
          ))}
        </select>

        <select
          value={filters.due}
          onChange={(event) => update({ due: event.target.value as TaskFilters["due"] })}
          aria-label="Filter by due date"
          className={SELECT_CLASS}
        >
          {DUE_FILTERS.map((value) => (
            <option key={value} value={value}>
              {DUE_FILTER_LABELS[value]}
            </option>
          ))}
        </select>

        <span className="ml-auto text-sm text-muted" aria-live="polite">
          {resultCount} of {totalCount} tasks
        </span>
        <button
          type="button"
          onClick={onReset}
          disabled={!canReset}
          className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-border bg-background px-3 text-sm font-medium text-text transition-colors hover:bg-elevated disabled:cursor-not-allowed disabled:opacity-40"
        >
          <span className="material-symbols-rounded text-lg" aria-hidden="true">
            filter_alt_off
          </span>
          Reset
        </button>
      </div>
    </div>
  );
}
