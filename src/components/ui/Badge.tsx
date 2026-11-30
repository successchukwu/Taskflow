import type { ReactNode } from "react";
import type { Priority, Status } from "../../types";
import { PRIORITY_LABELS, STATUS_LABELS } from "../../types";

type Tone = "neutral" | "low" | "medium" | "high" | "urgent" | "todo" | "progress" | "done" | "overdue";

const TONES: Record<Tone, string> = {
  neutral: "bg-elevated text-muted border-border",
  low: "bg-priority-low/15 text-priority-low border-priority-low/30",
  medium: "bg-priority-medium/15 text-priority-medium border-priority-medium/30",
  high: "bg-priority-high/15 text-priority-high border-priority-high/30",
  urgent: "bg-danger/15 text-danger border-danger/30",
  todo: "bg-status-todo/15 text-status-todo border-status-todo/30",
  progress: "bg-status-progress/15 text-status-progress border-status-progress/30",
  done: "bg-status-done/15 text-status-done border-status-done/30",
  overdue: "bg-danger/15 text-danger border-danger/30",
};

interface BadgeProps {
  tone?: Tone;
  children: ReactNode;
  className?: string;
}

export function Badge({ tone = "neutral", children, className = "" }: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium ${TONES[tone]} ${className}`}
    >
      {children}
    </span>
  );
}

const PRIORITY_TONES: Record<Priority, Tone> = {
  low: "low",
  medium: "medium",
  high: "high",
  urgent: "urgent",
};

export function PriorityBadge({ priority }: { priority: Priority }) {
  return <Badge tone={PRIORITY_TONES[priority]}>{PRIORITY_LABELS[priority]}</Badge>;
}

const STATUS_TONES: Record<Status, Tone> = {
  todo: "todo",
  "in-progress": "progress",
  done: "done",
};

export function StatusBadge({ status }: { status: Status }) {
  return <Badge tone={STATUS_TONES[status]}>{STATUS_LABELS[status]}</Badge>;
}
