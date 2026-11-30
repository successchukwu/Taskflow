import { useMemo } from "react";
import { useStore } from "../lib/store";
import { useUI } from "../lib/uiContext";
import { useTaskActions } from "../components/tasks/TaskActionsProvider";
import { Card } from "../components/ui/Card";
import { Button } from "../components/ui/Button";
import { EmptyState } from "../components/ui/EmptyState";
import { PriorityBadge } from "../components/ui/Badge";
import { isOverdue, projectColor, projectTaskStats, relativeDeadline } from "../lib/utils";

interface StatCard {
  label: string;
  value: number;
  icon: string;
  tone: string;
}

function greeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

export function Dashboard() {
  const { tasks, projects, settings } = useStore();
  const { openProfile } = useUI();
  const { openNewTask, openTaskDetails } = useTaskActions();
  const name = settings.profile.name.trim();

  const stats = useMemo(() => {
    const total = tasks.length;
    const todo = tasks.filter((task) => task.status === "todo").length;
    const inProgress = tasks.filter((task) => task.status === "in-progress").length;
    const done = tasks.filter((task) => task.status === "done").length;
    const overdue = tasks.filter(isOverdue).length;
    const outstanding = total - done;
    const completion = total === 0 ? 0 : Math.round((done / total) * 100);
    return { total, todo, inProgress, done, overdue, outstanding, completion };
  }, [tasks]);

  const upcoming = useMemo(() => {
    return tasks
      .filter((task) => task.status !== "done" && task.dueDate)
      .sort(
        (a, b) =>
          new Date(a.dueDate as string).getTime() - new Date(b.dueDate as string).getTime(),
      )
      .slice(0, 5);
  }, [tasks]);

  const recent = useMemo(
    () =>
      [...tasks]
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        .slice(0, 5),
    [tasks],
  );

  const perProject = useMemo(() => {
    const rows = projects.map((project) => {
      const stat = projectTaskStats(tasks, project.id);
      return {
        id: project.id,
        name: project.name,
        color: project.color,
        total: stat.total,
        completed: stat.completed,
        percent: stat.percent,
      };
    });
    const unassigned = tasks.filter((task) => !task.projectId);
    if (unassigned.length > 0) {
      const completed = unassigned.filter((task) => task.status === "done").length;
      rows.push({
        id: "__none__",
        name: "No project",
        color: "var(--muted)",
        total: unassigned.length,
        completed,
        percent: unassigned.length === 0 ? 0 : Math.round((completed / unassigned.length) * 100),
      });
    }
    return rows.sort((a, b) => b.total - a.total);
  }, [projects, tasks]);

  const cards: StatCard[] = [
    { label: "Total tasks", value: stats.total, icon: "list_alt", tone: "text-text" },
    { label: "Outstanding", value: stats.outstanding, icon: "pending_actions", tone: "text-warning" },
    { label: "In progress", value: stats.inProgress, icon: "pending", tone: "text-status-progress" },
    { label: "Completed", value: stats.done, icon: "task_alt", tone: "text-success" },
    { label: "Overdue", value: stats.overdue, icon: "warning", tone: "text-danger" },
  ];

  return (
    <div className="flex flex-col gap-5">
      <Card className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h2 className="truncate text-xl font-semibold text-text">
              {greeting()}
              {name ? `, ${name}` : ""}
            </h2>
            <button
              type="button"
              onClick={openProfile}
              aria-label={name ? "Edit your name" : "Set your name"}
              className="rounded-lg p-1 text-muted transition-colors hover:bg-elevated hover:text-text"
            >
              <span className="material-symbols-rounded text-base" aria-hidden="true">
                edit
              </span>
            </button>
          </div>
          <p className="mt-1 text-sm text-muted">
            {stats.total === 0
              ? "Add your first task to start tracking your day."
              : stats.overdue > 0
                ? `You have ${stats.overdue} overdue ${stats.overdue === 1 ? "task" : "tasks"} to review.`
                : "You're on top of things — nothing overdue."}
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          <Button variant="primary" onClick={() => openNewTask()}>
            <span className="material-symbols-rounded text-lg" aria-hidden="true">
              add
            </span>
            New task
          </Button>
          <Button variant="secondary" onClick={() => (window.location.hash = "#/kanban")}>
            <span className="material-symbols-rounded text-lg" aria-hidden="true">
              view_kanban
            </span>
            Open board
          </Button>
        </div>
      </Card>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-5">
        {cards.map((card) => (
          <Card key={card.label} className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted">{card.label}</span>
              <span className={`material-symbols-rounded ${card.tone}`} aria-hidden="true">
                {card.icon}
              </span>
            </div>
            <p className="mt-2 text-3xl font-semibold text-text">{card.value}</p>
          </Card>
        ))}
      </div>

      <Card className="p-4">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium text-text">Completion rate</span>
          <span className="text-sm font-semibold text-primary">{stats.completion}%</span>
        </div>
        <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-elevated">
          <div
            className="h-full rounded-full bg-primary transition-all"
            style={{ width: `${stats.completion}%` }}
            role="progressbar"
            aria-valuenow={stats.completion}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Task completion rate"
          />
        </div>
        <p className="mt-2 text-xs text-muted">
          {stats.done} of {stats.total} tasks completed.
        </p>
      </Card>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card className="p-4">
          <h2 className="mb-3 text-sm font-semibold text-text">Upcoming deadlines</h2>
          {upcoming.length === 0 ? (
            <div className="py-6 text-center">
              <span className="material-symbols-rounded text-3xl text-muted" aria-hidden="true">
                event_available
              </span>
              <p className="mt-2 text-sm text-muted">
                Nothing scheduled. Add a due date to a task to see it here.
              </p>
            </div>
          ) : (
            <ul className="flex flex-col divide-y divide-border">
              {upcoming.map((task) => (
                <li key={task.id}>
                  <button
                    type="button"
                    onClick={() => openTaskDetails(task)}
                    className="flex w-full items-center gap-3 py-2 text-left"
                  >
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{
                        backgroundColor:
                          projectColor(task.projectId, projects) ?? "var(--muted)",
                      }}
                      aria-hidden="true"
                    />
                    <span className="min-w-0 flex-1 truncate text-sm text-text">
                      {task.title}
                    </span>
                    <span
                      className={`shrink-0 text-xs ${
                        isOverdue(task) ? "text-danger" : "text-muted"
                      }`}
                    >
                      {relativeDeadline(task.dueDate)}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="p-4">
          <h2 className="mb-3 text-sm font-semibold text-text">Tasks by project</h2>
          {perProject.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted">
              Create a project to group your tasks.
            </p>
          ) : (
            <ul className="flex flex-col gap-1">
              {perProject.map((row) => {
                const inner = (
                  <>
                    <div className="flex items-center justify-between text-sm">
                      <span className="flex items-center gap-2 truncate text-text">
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-full"
                          style={{ backgroundColor: row.color }}
                          aria-hidden="true"
                        />
                        {row.name}
                      </span>
                      <span className="shrink-0 text-muted">
                        {row.completed}/{row.total}
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-elevated">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{ width: `${row.percent}%`, backgroundColor: row.color }}
                      />
                    </div>
                  </>
                );
                return (
                  <li key={row.id}>
                    {row.id === "__none__" ? (
                      <div className="flex flex-col gap-1.5 py-1">{inner}</div>
                    ) : (
                      <button
                        type="button"
                        onClick={() =>
                          (window.location.hash = `#/project?id=${encodeURIComponent(row.id)}`)
                        }
                        className="flex w-full flex-col gap-1.5 rounded-lg px-1 py-1.5 text-left transition-colors hover:bg-elevated"
                      >
                        {inner}
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      </div>

      <Card className="p-4">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-text">Recently added</h2>
          {tasks.length > 0 && (
            <button
              type="button"
              onClick={() => (window.location.hash = "#/tasks")}
              className="text-xs font-medium text-primary hover:underline"
            >
              View all
            </button>
          )}
        </div>
        {recent.length === 0 ? (
          <EmptyState
            icon="checklist"
            title="No tasks yet"
            description="Your most recently added tasks will appear here."
            action={
              <Button variant="primary" onClick={() => openNewTask()}>
                <span className="material-symbols-rounded text-lg" aria-hidden="true">
                  add
                </span>
                Create a task
              </Button>
            }
          />
        ) : (
          <ul className="flex flex-col divide-y divide-border">
            {recent.map((task) => (
              <li key={task.id}>
                <button
                  type="button"
                  onClick={() => openTaskDetails(task)}
                  className="flex w-full items-center gap-3 py-2 text-left"
                >
                  <span
                    className={`min-w-0 flex-1 truncate text-sm ${
                      task.status === "done" ? "text-muted line-through" : "text-text"
                    }`}
                  >
                    {task.title}
                  </span>
                  <PriorityBadge priority={task.priority} />
                </button>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
