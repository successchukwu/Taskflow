import { useMemo } from "react";
import { useStore } from "../lib/store";
import { useProjectActions } from "../components/projects/ProjectActionsProvider";
import { Card } from "../components/ui/Card";
import { Button, IconButton } from "../components/ui/Button";
import { EmptyState } from "../components/ui/EmptyState";
import { projectTaskStats } from "../lib/utils";

export function Projects() {
  const { projects, tasks } = useStore();
  const { openNewProject, openEditProject, requestDeleteProject } = useProjectActions();

  const stats = useMemo(() => {
    const map = new Map<string, ReturnType<typeof projectTaskStats>>();
    for (const project of projects) {
      map.set(project.id, projectTaskStats(tasks, project.id));
    }
    return map;
  }, [projects, tasks]);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex justify-end">
        <Button variant="primary" onClick={openNewProject}>
          <span className="material-symbols-rounded text-lg" aria-hidden="true">
            add
          </span>
          New project
        </Button>
      </div>

      {projects.length === 0 ? (
        <EmptyState
          icon="folder"
          title="No projects yet"
          description="Projects group related tasks under a shared colour. Create one to get organised."
          action={
            <Button variant="primary" onClick={openNewProject}>
              <span className="material-symbols-rounded text-lg" aria-hidden="true">
                add
              </span>
              New project
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {projects.map((project) => {
            const stat = stats.get(project.id) ?? { total: 0, completed: 0, pending: 0, percent: 0 };
            return (
              <Card key={project.id} className="flex flex-col overflow-hidden transition-shadow hover:shadow-md">
                <div className="h-1.5 w-full" style={{ backgroundColor: project.color }} />
                <div className="flex flex-1 flex-col gap-3 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <button
                        type="button"
                        onClick={() =>
                          (window.location.hash = `#/project?id=${encodeURIComponent(project.id)}`)
                        }
                        className="truncate text-left font-semibold text-text hover:underline"
                      >
                        {project.name}
                      </button>
                      {project.description && (
                        <p className="mt-1 line-clamp-2 text-sm text-muted">
                          {project.description}
                        </p>
                      )}
                    </div>
                    <div className="flex shrink-0 items-center">
                      <IconButton label="Edit project" onClick={() => openEditProject(project)}>
                        <span className="material-symbols-rounded text-base">edit</span>
                      </IconButton>
                      <IconButton
                        label="Delete project"
                        onClick={() => requestDeleteProject(project)}
                        className="hover:text-danger"
                      >
                        <span className="material-symbols-rounded text-base">delete</span>
                      </IconButton>
                    </div>
                  </div>

                  <div className="flex flex-col gap-2">
                    <div className="flex items-center justify-between text-xs text-muted">
                      <span>
                        {stat.completed}/{stat.total} completed · {stat.pending} pending
                      </span>
                      <span>{stat.percent}%</span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-elevated">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{ width: `${stat.percent}%`, backgroundColor: project.color }}
                      />
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      (window.location.hash = `#/project?id=${encodeURIComponent(project.id)}`)
                    }
                    className="mt-auto inline-flex items-center justify-center gap-1.5 rounded-lg border border-border py-2 text-sm font-medium text-text transition-colors hover:bg-elevated"
                  >
                    <span className="material-symbols-rounded text-lg" aria-hidden="true">
                      folder_open
                    </span>
                    Open project
                  </button>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
