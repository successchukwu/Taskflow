import { useMemo } from "react";
import { useStore } from "../lib/store";
import { getHashParam } from "../lib/useHashRoute";
import { useTaskActions } from "../components/tasks/TaskActionsProvider";
import { useProjectActions } from "../components/projects/ProjectActionsProvider";
import { Card } from "../components/ui/Card";
import { Button } from "../components/ui/Button";
import { EmptyState } from "../components/ui/EmptyState";
import { TaskCard } from "../components/tasks/TaskCard";
import { formatDate, projectTaskStats, sortTasks } from "../lib/utils";

interface StatCard {
  label: string;
  value: string;
  icon: string;
  tone: string;
}

export function ProjectDetails() {
  const { projects, tasks } = useStore();
  const { openNewTask, openEditTask, openTaskDetails, requestDeleteTask } = useTaskActions();
  const { openEditProject, requestDeleteProject } = useProjectActions();

  const projectId = getHashParam("id");
  const project = projectId ? projects.find((item) => item.id === projectId) ?? null : null;

  const projectTasks = useMemo(
    () => (project ? sortTasks(tasks.filter((task) => task.projectId === project.id), "dueDate") : []),
    [tasks, project],
  );

  if (!project) {
    return (
      <EmptyState
        icon="folder_off"
        title="Project not found"
        description="This project may have been deleted, or the link is out of date."
        action={
          <Button variant="primary" onClick={() => (window.location.hash = "#/projects")}>
            <span className="material-symbols-rounded text-lg" aria-hidden="true">
              arrow_back
            </span>
            Back to projects
          </Button>
        }
      />
    );
  }

  const stats = projectTaskStats(tasks, project.id);

  const cards: StatCard[] = [
    { label: "Total tasks", value: String(stats.total), icon: "list_alt", tone: "text-text" },
    { label: "Completed", value: String(stats.completed), icon: "task_alt", tone: "text-success" },
    { label: "Pending", value: String(stats.pending), icon: "pending_actions", tone: "text-warning" },
    { label: "Completion", value: `${stats.percent}%`, icon: "donut_large", tone: "text-primary" },
  ];

  return (
    <div className="flex flex-col gap-5">
      <div>
        <button
          type="button"
          onClick={() => (window.location.hash = "#/projects")}
          className="mb-3 inline-flex items-center gap-1 text-sm font-medium text-muted transition-colors hover:text-text"
        >
          <span className="material-symbols-rounded text-lg" aria-hidden="true">
            arrow_back
          </span>
          All projects
        </button>

        <Card className="overflow-hidden">
          <div className="h-1.5 w-full" style={{ backgroundColor: project.color }} />
          <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span
                  className="h-3 w-3 shrink-0 rounded-full"
                  style={{ backgroundColor: project.color }}
                  aria-hidden="true"
                />
                <h2 className="break-words text-xl font-semibold text-text">{project.name}</h2>
              </div>
              {project.description ? (
                <p className="mt-2 max-w-2xl break-words text-sm text-muted">
                  {project.description}
                </p>
              ) : (
                <p className="mt-2 text-sm italic text-muted">No description yet.</p>
              )}
              <p className="mt-3 text-xs text-muted">
                Created {formatDate(project.createdAt)} · Updated {formatDate(project.updatedAt)}
              </p>
            </div>

            <div className="flex shrink-0 flex-wrap gap-2">
              <Button variant="primary" onClick={() => openNewTask({ projectId: project.id })}>
                <span className="material-symbols-rounded text-lg" aria-hidden="true">
                  add
                </span>
                New task
              </Button>
              <Button variant="secondary" onClick={() => openEditProject(project)}>
                <span className="material-symbols-rounded text-lg" aria-hidden="true">
                  edit
                </span>
                Edit
              </Button>
              <Button
                variant="secondary"
                onClick={() => requestDeleteProject(project, { onDeleted: () => (window.location.hash = "#/projects") })}
                className="hover:text-danger"
              >
                <span className="material-symbols-rounded text-lg" aria-hidden="true">
                  delete
                </span>
                Delete
              </Button>
            </div>
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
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
          <span className="text-sm font-medium text-text">Project progress</span>
          <span className="text-sm font-semibold" style={{ color: project.color }}>
            {stats.percent}%
          </span>
        </div>
        <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-elevated">
          <div
            className="h-full rounded-full transition-all"
            style={{ width: `${stats.percent}%`, backgroundColor: project.color }}
            role="progressbar"
            aria-valuenow={stats.percent}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={`${project.name} completion`}
          />
        </div>
        <p className="mt-2 text-xs text-muted">
          {stats.completed} of {stats.total} tasks completed · {stats.pending} pending
        </p>
      </Card>

      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-text">Tasks in this project</h2>
          <button
            type="button"
            onClick={() => (window.location.hash = `#/tasks?project=${encodeURIComponent(project.id)}`)}
            className="text-xs font-medium text-primary hover:underline"
          >
            Open in My Tasks
          </button>
        </div>

        {projectTasks.length === 0 ? (
          <EmptyState
            icon="checklist"
            title="No tasks yet"
            description="Add the first task to start tracking progress for this project."
            action={
              <Button variant="primary" onClick={() => openNewTask({ projectId: project.id })}>
                <span className="material-symbols-rounded text-lg" aria-hidden="true">
                  add
                </span>
                Add a task to this project
              </Button>
            }
          />
        ) : (
          <div className="flex flex-col gap-3">
            {projectTasks.map((task) => (
              <TaskCard
                key={task.id}
                task={task}
                onView={openTaskDetails}
                onEdit={openEditTask}
                onDelete={requestDeleteTask}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
