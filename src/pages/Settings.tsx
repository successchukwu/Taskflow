import { useMemo, useRef, useState } from "react";
import type { ChangeEvent } from "react";
import type { TaskView, Theme } from "../types";
import { THEMES, THEME_LABELS } from "../types";
import { useStore } from "../lib/store";
import { listCorruptBackups } from "../lib/storage";
import { useUI } from "../lib/uiContext";
import { Avatar } from "../components/profile/Avatar";
import { Card } from "../components/ui/Card";
import { Button } from "../components/ui/Button";
import { ConfirmDialog } from "../components/ui/ConfirmDialog";
import { useToast } from "../components/ui/Toast";

const THEME_SWATCHES: Record<Theme, string[]> = {
  light: ["#f8fafc", "#ffffff", "#4f46e5"],
  dark: ["#020617", "#0f172a", "#6366f1"],
  green: ["#ecfdf5", "#ffffff", "#059669"],
  pink: ["#fdf2f8", "#ffffff", "#db2777"],
};

interface ToggleProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  description: string;
}

function Toggle({ checked, onChange, label, description }: ToggleProps) {
  return (
    <div className="flex items-start justify-between gap-4 py-3">
      <div className="min-w-0">
        <p className="text-sm font-medium text-text">{label}</p>
        <p className="mt-0.5 text-xs text-muted">{description}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className={`relative mt-0.5 inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
          checked ? "bg-primary" : "bg-elevated ring-1 ring-inset ring-border"
        }`}
      >
        <span
          className={`inline-block h-4 w-4 transform rounded-full bg-on-primary shadow transition-transform ${
            checked ? "translate-x-6" : "translate-x-1"
          }`}
        />
      </button>
    </div>
  );
}

export function Settings() {
  const {
    settings,
    updateSettings,
    setTheme,
    exportData,
    previewImport,
    importData,
    clearAll,
    tasks,
    projects,
  } = useStore();
  const { openProfile } = useUI();
  const { toast } = useToast();
  const fileRef = useRef<HTMLInputElement>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const [pendingImport, setPendingImport] = useState<{
    raw: string;
    fileName: string;
    tasks: number;
    projects: number;
  } | null>(null);
  const corruptBackups = useMemo(() => listCorruptBackups(), []);

  const downloadJson = (data: string, fileName: string) => {
    const blob = new Blob([data], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleExport = () => {
    downloadJson(exportData(), `taskflow-backup-${new Date().toISOString().slice(0, 10)}.json`);
    toast("Backup downloaded.", "success");
  };

  const handleDownloadRecovery = () => {
    if (corruptBackups.length === 0) return;
    const payload = {
      app: "taskflow-recovery",
      exportedAt: new Date().toISOString(),
      note: "Raw copies of data that could not be read. Review carefully before re-importing.",
      entries: corruptBackups,
    };
    downloadJson(
      JSON.stringify(payload, null, 2),
      `taskflow-recovery-${new Date().toISOString().slice(0, 10)}.json`,
    );
    toast("Set-aside data downloaded.", "success");
  };

  const handleImportClick = () => fileRef.current?.click();

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    try {
      const text = await file.text();
      const result = previewImport(text);
      if (!result.ok) {
        toast(result.error ?? "Import failed.", "error");
        return;
      }
      setPendingImport({
        raw: text,
        fileName: file.name,
        tasks: result.tasks?.length ?? 0,
        projects: result.projects?.length ?? 0,
      });
    } catch {
      toast("Could not read that file.", "error");
    }
  };

  const confirmImport = () => {
    if (!pendingImport) return;
    const result = importData(pendingImport.raw);
    setPendingImport(null);
    if (!result.ok) {
      toast(result.error ?? "Import failed.", "error");
      return;
    }
    toast("Data imported successfully.", "success");
  };

  const handleClear = () => {
    clearAll();
    setConfirmClear(false);
    toast("All local data cleared.", "success");
  };

  const setView = (taskView: TaskView) => updateSettings({ taskView });

  return (
    <div className="flex max-w-3xl flex-col gap-5">
      <Card className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <Avatar profile={settings.profile} size="lg" />
          <div className="min-w-0">
            <h2 className="truncate text-base font-semibold text-text">
              {settings.profile.name || "Unnamed"}
            </h2>
            <p className="text-sm text-muted">
              Personalise the name and picture shown in TaskFlow.
            </p>
          </div>
        </div>
        <Button variant="secondary" onClick={openProfile}>
          <span className="material-symbols-rounded text-lg" aria-hidden="true">
            person
          </span>
          Edit profile
        </Button>
      </Card>

      <Card className="p-4">
        <h2 className="text-sm font-semibold text-text">Appearance</h2>
        <p className="mt-1 text-sm text-muted">
          Choose a theme. Your preference is saved in this browser.
        </p>
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {THEMES.map((theme) => {
            const active = settings.theme === theme;
            return (
              <button
                key={theme}
                type="button"
                onClick={() => setTheme(theme)}
                aria-pressed={active}
                className={`flex flex-col gap-2 rounded-xl border p-3 text-left transition-colors ${
                  active ? "border-primary ring-2 ring-primary/30" : "border-border hover:bg-elevated"
                }`}
              >
                <span className="flex gap-1">
                  {THEME_SWATCHES[theme].map((swatch, index) => (
                    <span
                      key={`${theme}-${index}`}
                      className="h-5 w-5 rounded-full border border-border"
                      style={{ backgroundColor: swatch }}
                      aria-hidden="true"
                    />
                  ))}
                </span>
                <span className="flex items-center justify-between text-sm font-medium text-text">
                  {THEME_LABELS[theme]}
                  {active && (
                    <span
                      className="material-symbols-rounded text-base text-primary"
                      aria-hidden="true"
                    >
                      check
                    </span>
                  )}
                </span>
              </button>
            );
          })}
        </div>
      </Card>

      <Card className="p-4">
        <h2 className="text-sm font-semibold text-text">Preferences</h2>
        <p className="mt-1 text-sm text-muted">
          These settings only affect how TaskFlow looks and behaves for you.
        </p>

        <div className="mt-4 flex flex-col gap-3 border-b border-border pb-3 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
          <div className="min-w-0">
            <p className="text-sm font-medium text-text">Default task view</p>
            <p className="mt-0.5 text-xs text-muted">
              How the My Tasks page displays your tasks.
            </p>
          </div>
          <div
            role="group"
            aria-label="Default task view"
            className="flex shrink-0 items-center self-start rounded-lg border border-border bg-background p-0.5 sm:self-auto"
          >
            <button
              type="button"
              onClick={() => setView("list")}
              aria-pressed={settings.taskView === "list"}
              className={`flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
                settings.taskView === "list"
                  ? "bg-primary/10 text-primary"
                  : "text-muted hover:text-text"
              }`}
            >
              <span className="material-symbols-rounded text-base" aria-hidden="true">
                view_list
              </span>
              List
            </button>
            <button
              type="button"
              onClick={() => setView("card")}
              aria-pressed={settings.taskView === "card"}
              className={`flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
                settings.taskView === "card"
                  ? "bg-primary/10 text-primary"
                  : "text-muted hover:text-text"
              }`}
            >
              <span className="material-symbols-rounded text-base" aria-hidden="true">
                grid_view
              </span>
              Cards
            </button>
          </div>
        </div>

        <Toggle
          checked={settings.confirmDelete}
          onChange={(value) => updateSettings({ confirmDelete: value })}
          label="Confirm before deleting"
          description="Ask for confirmation before a task or project is permanently deleted."
        />

        <div className="border-t border-border">
          <Toggle
            checked={settings.sidebarCollapsed}
            onChange={(value) => updateSettings({ sidebarCollapsed: value })}
            label="Collapse sidebar by default"
            description="Start with a compact icon-only sidebar on larger screens."
          />
        </div>
      </Card>

      <Card className="p-4">
        <h2 className="text-sm font-semibold text-text">Your data</h2>
        <p className="mt-1 text-sm text-muted">
          Your tasks are stored locally in this browser. They are{" "}
          <strong className="text-text">not automatically synchronized</strong> across devices or
          browsers. Clearing browser data may remove your saved tasks. This is local storage, not a
          cloud backup — export a backup if you want to keep a copy.
        </p>
        <p className="mt-3 text-sm text-muted" aria-live="polite">
          Currently storing <strong className="text-text">{tasks.length}</strong> tasks and{" "}
          <strong className="text-text">{projects.length}</strong> projects.
        </p>

        <div className="mt-4 flex flex-wrap gap-2">
          <Button variant="secondary" onClick={handleExport}>
            <span className="material-symbols-rounded text-lg" aria-hidden="true">
              download
            </span>
            Export JSON
          </Button>
          <Button variant="secondary" onClick={handleImportClick}>
            <span className="material-symbols-rounded text-lg" aria-hidden="true">
              upload
            </span>
            Import JSON
          </Button>
          <Button variant="danger" onClick={() => setConfirmClear(true)}>
            <span className="material-symbols-rounded text-lg" aria-hidden="true">
              delete_forever
            </span>
            Clear all data
          </Button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={handleFileChange}
          />
        </div>

        {corruptBackups.length > 0 && (
          <div className="mt-4 rounded-lg border border-warning/40 bg-warning/5 p-3">
            <div className="flex items-start gap-2">
              <span className="material-symbols-rounded text-lg text-warning" aria-hidden="true">
                warning
              </span>
              <div className="min-w-0">
                <p className="text-sm font-medium text-text">
                  {corruptBackups.length} unreadable{" "}
                  {corruptBackups.length === 1 ? "copy" : "copies"} set aside
                </p>
                <p className="mt-0.5 text-xs text-muted">
                  Some saved data could not be read, so it was kept instead of being deleted. Download
                  it to inspect or recover your information — nothing here has been removed.
                </p>
                <button
                  type="button"
                  onClick={handleDownloadRecovery}
                  className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:underline"
                >
                  <span className="material-symbols-rounded text-base" aria-hidden="true">
                    download
                  </span>
                  Download set-aside data
                </button>
              </div>
            </div>
          </div>
        )}
      </Card>

      <Card className="p-4">
        <h2 className="text-sm font-semibold text-text">About TaskFlow</h2>
        <p className="mt-1 text-sm text-muted">
          A simple, open-source task manager. No account, no login, no tracking. Open it and start
          working.
        </p>
        <dl className="mt-3 grid grid-cols-2 gap-2 text-sm">
          <dt className="text-muted">Version</dt>
          <dd className="text-text">1.0.0</dd>
          <dt className="text-muted">Storage</dt>
          <dd className="text-text">Browser localStorage</dd>
          <dt className="text-muted">Framework</dt>
          <dd className="text-text">React + Vite + Tailwind</dd>
        </dl>
      </Card>

      <ConfirmDialog
        open={pendingImport !== null}
        title="Replace your data?"
        message={`Importing "${pendingImport?.fileName ?? ""
          }" will replace your current data (${tasks.length} tasks, ${projects.length} projects) with ${pendingImport?.tasks ?? 0
          } tasks and ${pendingImport?.projects ?? 0} projects. Export a backup first if you need to keep the current data.`}
        confirmLabel="Import and replace"
        onConfirm={confirmImport}
        onCancel={() => setPendingImport(null)}
      />

      <ConfirmDialog
        open={confirmClear}
        title="Clear all data"
        message="This permanently deletes every task and project stored in this browser. This cannot be undone. Consider exporting a backup first if you might need this data."
        confirmLabel="Delete everything"
        danger
        onConfirm={handleClear}
        onCancel={() => setConfirmClear(false)}
      />
    </div>
  );
}
