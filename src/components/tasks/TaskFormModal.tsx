import { useMemo, useRef, useState } from "react";
import type { FormEvent } from "react";
import { useDiscardGuard } from "../../lib/useDiscardGuard";
import { Modal } from "../ui/Modal";
import { Button } from "../ui/Button";
import { Input, Select, Textarea } from "../ui/Input";
import { useStore } from "../../lib/store";
import { useToast } from "../ui/Toast";
import { PRIORITIES, PRIORITY_LABELS, STATUSES, STATUS_LABELS } from "../../types";
import type { Priority, Status, Task, TaskDraft } from "../../types";
import { dateInputToISO, toDateInputValue } from "../../lib/utils";

interface TaskFormModalProps {
  open: boolean;
  onClose: () => void;
  task?: Task | null;
  defaultStatus?: Status;
  defaultProjectId?: string | null;
}

export function TaskFormModal({
  open,
  onClose,
  task = null,
  defaultStatus = "todo",
  defaultProjectId = null,
}: TaskFormModalProps) {
  if (!open) return null;
  return (
    <TaskForm
      key={task?.id ?? "new"}
      onClose={onClose}
      task={task}
      defaultStatus={defaultStatus}
      defaultProjectId={defaultProjectId}
    />
  );
}

interface TaskFormProps {
  onClose: () => void;
  task: Task | null;
  defaultStatus: Status;
  defaultProjectId: string | null;
}

function TaskForm({ onClose, task, defaultStatus, defaultProjectId }: TaskFormProps) {
  const { addTask, updateTask, projects } = useStore();
  const { toast } = useToast();

  const initial = useMemo(
    () => ({
      title: task?.title ?? "",
      description: task?.description ?? "",
      status: task?.status ?? defaultStatus,
      priority: task?.priority ?? "medium",
      dueDate: toDateInputValue(task?.dueDate ?? null),
      projectId: task?.projectId ?? defaultProjectId ?? "",
    }),
    [task, defaultStatus, defaultProjectId],
  );

  const [title, setTitle] = useState(initial.title);
  const [description, setDescription] = useState(initial.description);
  const [status, setStatus] = useState<Status>(initial.status);
  const [priority, setPriority] = useState<Priority>(initial.priority);
  const [dueDate, setDueDate] = useState(initial.dueDate);
  const [projectId, setProjectId] = useState(initial.projectId);
  const [error, setError] = useState("");
  const [dueError, setDueError] = useState("");
  const submittedRef = useRef(false);

  const dirty = title !== initial.title || description !== initial.description || status !== initial.status || priority !== initial.priority || dueDate !== initial.dueDate || projectId !== initial.projectId;
  const { requestClose, discardDialog } = useDiscardGuard(dirty, onClose);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submittedRef.current) return;

    const trimmed = title.trim();
    if (!trimmed) {
      setError("Please enter a task title.");
      return;
    }

    if (dueDate && dateInputToISO(dueDate) === null) {
      setDueError("Please enter a valid due date.");
      return;
    }

    submittedRef.current = true;
    const draft: TaskDraft = {
      title: trimmed,
      description,
      status,
      priority,
      dueDate: dateInputToISO(dueDate),
      projectId: projectId || null,
    };

    if (task) {
      updateTask(task.id, draft);
      toast("Task updated.", "success");
    } else {
      addTask(draft);
      toast("Task created.", "success");
    }
    onClose();
  };

  return (
    <>
      <Modal
      open
      onClose={requestClose}
      title={task ? "Edit task" : "New task"}
      size="lg"
      footer={
        <>
          <Button variant="secondary" onClick={requestClose}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" form="task-form">
            {task ? "Save changes" : "Create task"}
          </Button>
        </>
      }
    >
      <form id="task-form" onSubmit={handleSubmit} className="flex flex-col gap-4">
        <Input
          label="Title"
          value={title}
          onChange={(event) => {
            setTitle(event.target.value);
            if (error) setError("");
          }}
          placeholder="e.g. Draft the launch announcement"
          required
          error={error}
          autoFocus
          maxLength={140}
        />

        <Textarea
          label="Description"
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          placeholder="Add any details, links, or context…"
          maxLength={2000}
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Select
            label="Status"
            value={status}
            onChange={(event) => setStatus(event.target.value as Status)}
          >
            {STATUSES.map((value) => (
              <option key={value} value={value}>
                {STATUS_LABELS[value]}
              </option>
            ))}
          </Select>

          <Select
            label="Priority"
            value={priority}
            onChange={(event) => setPriority(event.target.value as Priority)}
          >
            {PRIORITIES.map((value) => (
              <option key={value} value={value}>
                {PRIORITY_LABELS[value]}
              </option>
            ))}
          </Select>

          <Input
            label="Due date"
            type="date"
            value={dueDate}
            error={dueError}
            onChange={(event) => {
              setDueDate(event.target.value);
              if (dueError) setDueError("");
            }}
          />

          <Select
            label="Project"
            value={projectId}
            onChange={(event) => setProjectId(event.target.value)}
          >
            <option value="">No project</option>
            {projects.map((project) => (
              <option key={project.id} value={project.id}>
                {project.name}
              </option>
            ))}
          </Select>
        </div>
      </form>
    </Modal>
      {discardDialog}
    </>
  );
}
