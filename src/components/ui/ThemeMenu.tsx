import { useEffect, useRef, useState } from "react";
import type { Theme } from "../../types";
import { THEMES, THEME_LABELS } from "../../types";
import { useStore } from "../../lib/store";

const THEME_ICONS: Record<Theme, string> = {
  light: "light_mode",
  dark: "dark_mode",
  green: "eco",
  pink: "local_florist",
};

export function ThemeMenu() {
  const { settings, setTheme } = useStore();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    const first = menuRef.current?.querySelector<HTMLButtonElement>('[role="menuitemradio"]');
    first?.focus();
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div className="relative" ref={containerRef}>
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Theme: ${THEME_LABELS[settings.theme]}. Change theme`}
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-muted transition-colors hover:bg-elevated hover:text-text"
      >
        <span className="material-symbols-rounded" aria-hidden="true">
          {THEME_ICONS[settings.theme]}
        </span>
      </button>

      {open && (
        <div
          ref={menuRef}
          role="menu"
          aria-label="Choose theme"
          className="absolute right-0 top-11 z-50 w-44 overflow-hidden rounded-xl border border-border bg-surface p-1 shadow-lg"
        >
          {THEMES.map((theme) => {
            const active = settings.theme === theme;
            return (
              <button
                key={theme}
                type="button"
                role="menuitemradio"
                aria-checked={active}
                onClick={() => {
                  setTheme(theme);
                  setOpen(false);
                  buttonRef.current?.focus();
                }}
                className={`flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-sm transition-colors ${
                  active ? "bg-primary/10 text-primary" : "text-text hover:bg-elevated"
                }`}
              >
                <span className="material-symbols-rounded text-lg" aria-hidden="true">
                  {THEME_ICONS[theme]}
                </span>
                <span className="flex-1">{THEME_LABELS[theme]}</span>
                {active && (
                  <span className="material-symbols-rounded text-base" aria-hidden="true">
                    check
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
