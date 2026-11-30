import { useEffect, useRef, useState } from "react";
import { useUI } from "../../lib/uiContext";
import { useStore } from "../../lib/store";
import { Avatar } from "../profile/Avatar";
import { ThemeMenu } from "../ui/ThemeMenu";

interface TopbarProps {
  title: string;
  subtitle: string;
  route: string;
  onNavigateToTasks: () => void;
  onMenuOpen: () => void;
  onNewTask: () => void;
}

export function Topbar({
  title,
  subtitle,
  route,
  onNavigateToTasks,
  onMenuOpen,
  onNewTask,
}: TopbarProps) {
  const { searchQuery, setSearchQuery, openProfile } = useUI();
  const { settings } = useStore();
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const desktopInputRef = useRef<HTMLInputElement>(null);
  const mobileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (mobileSearchOpen) mobileInputRef.current?.focus();
  }, [mobileSearchOpen]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "/" || event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      const tag = target?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || target?.isContentEditable) {
        return;
      }
      event.preventDefault();
      if (window.matchMedia("(min-width: 768px)").matches) {
        desktopInputRef.current?.focus();
      } else {
        setMobileSearchOpen(true);
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

  const handleSearch = (value: string) => {
    setSearchQuery(value);
    if (value && route !== "tasks") onNavigateToTasks();
  };

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-background/80 backdrop-blur">
      <div className="flex items-center gap-1.5 px-3 py-3 sm:gap-2 md:px-8 md:py-4">
        <button
          type="button"
          onClick={onMenuOpen}
          aria-label="Open navigation"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-muted hover:bg-elevated hover:text-text md:hidden"
        >
          <span className="material-symbols-rounded">menu</span>
        </button>

        <div className="min-w-0 flex-1">
          <h1 className="truncate text-base font-semibold text-text sm:text-lg md:text-xl">
            {title}
          </h1>
          <p className="hidden truncate text-sm text-muted sm:block">{subtitle}</p>
        </div>

        <div className="relative hidden md:block">
          <span
            className="material-symbols-rounded pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-lg text-muted"
            aria-hidden="true"
          >
            search
          </span>
          <input
            ref={desktopInputRef}
            type="search"
            value={searchQuery}
            onChange={(event) => handleSearch(event.target.value)}
            placeholder="Search tasks…"
            aria-label="Search tasks"
            className="h-9 w-56 rounded-lg border border-border bg-surface pl-10 pr-3 text-sm text-text placeholder:text-muted/70 focus:border-primary focus:outline-none lg:w-64"
          />
        </div>

        <button
          type="button"
          onClick={() => setMobileSearchOpen((value) => !value)}
          aria-label="Search tasks"
          aria-expanded={mobileSearchOpen}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-muted hover:bg-elevated hover:text-text md:hidden"
        >
          <span className="material-symbols-rounded">
            {mobileSearchOpen ? "close" : "search"}
          </span>
        </button>

        <ThemeMenu />

        <button
          type="button"
          onClick={openProfile}
          aria-label="Edit profile"
          title={settings.profile.name || "Edit profile"}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-transform hover:scale-105"
        >
          <Avatar profile={settings.profile} size="sm" />
        </button>

        <button
          type="button"
          onClick={onNewTask}
          className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-lg bg-primary px-3 text-sm font-medium text-on-primary transition-colors hover:bg-primary-hover"
        >
          <span className="material-symbols-rounded text-lg" aria-hidden="true">
            add
          </span>
          <span className="hidden sm:inline">New Task</span>
          <span className="sm:hidden">New</span>
        </button>
      </div>

      {mobileSearchOpen && (
        <div className="px-3 pb-3 md:hidden">
          <div className="relative">
            <span
              className="material-symbols-rounded pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-lg text-muted"
              aria-hidden="true"
            >
              search
            </span>
            <input
              ref={mobileInputRef}
              type="search"
              value={searchQuery}
              onChange={(event) => handleSearch(event.target.value)}
              placeholder="Search tasks…"
              aria-label="Search tasks"
              className="h-10 w-full rounded-lg border border-border bg-surface pl-10 pr-3 text-sm text-text placeholder:text-muted/70 focus:border-primary focus:outline-none"
            />
          </div>
        </div>
      )}
    </header>
  );
}
