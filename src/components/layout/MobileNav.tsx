import { useEffect, useRef } from "react";
import { NAV_ITEMS } from "../../lib/navigation";
import type { Route } from "../../lib/useHashRoute";
import { useStore } from "../../lib/store";
import { useUI } from "../../lib/uiContext";
import { Avatar } from "../profile/Avatar";

interface MobileNavProps {
  open: boolean;
  route: Route;
  onNavigate: (route: Route) => void;
  onClose: () => void;
}

export function MobileNav({ open, route, onNavigate, onClose }: MobileNavProps) {
  const { settings } = useStore();
  const { openProfile } = useUI();
  const navRef = useRef<HTMLElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key === "Tab" && navRef.current) {
        const items = navRef.current.querySelectorAll<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
        );
        if (items.length === 0) return;
        const first = items[0];
        const last = items[items.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener("keydown", onKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
      previouslyFocused?.focus();
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-40 md:hidden"
      role="dialog"
      aria-modal="true"
      aria-label="Navigation menu"
    >
      <div
        className="animate-overlay-in absolute inset-0 bg-overlay backdrop-blur-sm"
        onClick={onClose}
        aria-hidden="true"
      />
      <nav
        ref={navRef}
        className="animate-drawer-in absolute left-0 top-0 flex h-full w-72 max-w-[80vw] flex-col gap-1 overflow-y-auto border-r border-border bg-surface p-4 shadow-xl"
      >
        <div className="mb-2 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="material-symbols-rounded text-2xl text-primary" aria-hidden="true">
              check_circle
            </span>
            <span className="text-lg font-semibold text-text">TaskFlow</span>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Close navigation"
            className="flex h-10 w-10 items-center justify-center rounded-lg text-muted hover:bg-elevated hover:text-text"
          >
            <span className="material-symbols-rounded">close</span>
          </button>
        </div>

        {NAV_ITEMS.map((item) => {
          const active =
            route === item.route || (item.route === "projects" && route === "project");
          return (
            <button
              key={item.route}
              type="button"
              onClick={() => {
                onNavigate(item.route);
                onClose();
              }}
              aria-current={active ? "page" : undefined}
              className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                active
                  ? "bg-primary/10 text-primary"
                  : "text-muted hover:bg-elevated hover:text-text"
              }`}
            >
              <span className="material-symbols-rounded text-xl" aria-hidden="true">
                {item.icon}
              </span>
              {item.label}
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => {
            onClose();
            openProfile();
          }}
          className="mt-2 flex w-full items-center gap-2 rounded-lg border border-border bg-background p-2 text-left transition-colors hover:bg-elevated"
          aria-label="Edit profile"
        >
          <Avatar profile={settings.profile} size="sm" />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-medium text-text">
              {settings.profile.name || "Set your name"}
            </span>
            <span className="block text-xs text-muted">Edit profile</span>
          </span>
        </button>

        <p className="mt-auto pt-3 text-xs leading-relaxed text-muted">
          Your data is stored only in this browser and is never uploaded.
        </p>
      </nav>
    </div>
  );
}
