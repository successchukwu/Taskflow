import { useMemo, useRef, useState } from "react";
import type { FormEvent } from "react";
import { useDiscardGuard } from "../../lib/useDiscardGuard";
import type { Project } from "../../types";
import { PROJECT_COLORS } from "../../types";
import { Modal } from "../ui/Modal";
import { Button } from "../ui/Button";
import { Input, Textarea } from "../ui/Input";
import { useStore } from "../../lib/store";
import { useToast } from "../ui/Toast";

interface ProjectFormModalProps {
  open: boolean;
  onClose: () => void;
  project?: Project | null;
}

export function ProjectFormModal({ open, onClose, project = null }: ProjectFormModalProps) {
  if (!open) return null;
  return <ProjectForm key={project?.id ?? "new"} onClose={onClose} project={project} />;
}

interface ProjectFormProps {
  onClose: () => void;
  project: Project | null;
}

function ProjectForm({ onClose, project }: ProjectFormProps) {
  const { addProject, updateProject } = useStore();
  const { toast } = useToast();

  const initial = useMemo(
    () => ({
      name: project?.name ?? "",
      description: project?.description ?? "",
      color: project?.color ?? PROJECT_COLORS[0],
    }),
    [project],
  );

  const [name, setName] = useState(initial.name);
  const [description, setDescription] = useState(initial.description);
  const [color, setColor] = useState(initial.color);
  const [error, setError] = useState("");
  const submittedRef = useRef(false);

  const dirty = name !== initial.name || description !== initial.description || color !== initial.color;
  const { requestClose, discardDialog } = useDiscardGuard(dirty, onClose);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submittedRef.current) return;

    const trimmed = name.trim();
    if (!trimmed) {
      setError("Please enter a project name.");
      return;
    }

    submittedRef.current = true;
    if (project) {
      updateProject(project.id, { name: trimmed, description, color });
      toast("Project updated.", "success");
    } else {
      addProject({ name: trimmed, description, color });
      toast("Project created.", "success");
    }
    onClose();
  };

  return (
    <>
      <Modal
      open
      onClose={requestClose}
      title={project ? "Edit project" : "New project"}
      footer={
        <>
          <Button variant="secondary" onClick={requestClose}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" form="project-form">
            {project ? "Save changes" : "Create project"}
          </Button>
        </>
      }
    >
      <form id="project-form" onSubmit={handleSubmit} className="flex flex-col gap-4">
        <Input
          label="Name"
          value={name}
          onChange={(event) => {
            setName(event.target.value);
            if (error) setError("");
          }}
          placeholder="e.g. Website redesign"
          required
          error={error}
          autoFocus
          maxLength={80}
        />

        <Textarea
          label="Description"
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          placeholder="What is this project about?"
          maxLength={500}
        />

        <fieldset className="flex flex-col gap-1.5">
          <legend className="text-sm font-medium text-text">Colour</legend>
          <div className="flex flex-wrap gap-2">
            {PROJECT_COLORS.map((value) => (
              <button
                key={value}
                type="button"
                onClick={() => setColor(value)}
                aria-label={`Use colour ${value}`}
                aria-pressed={color === value}
                className={`h-8 w-8 rounded-full border-2 transition-transform hover:scale-110 ${
                  color === value ? "border-text" : "border-transparent"
                }`}
                style={{ backgroundColor: value }}
              />
            ))}
          </div>
        </fieldset>
      </form>
    </Modal>
      {discardDialog}
    </>
  );
}
