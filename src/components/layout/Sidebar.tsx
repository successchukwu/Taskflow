import { NAV_ITEMS } from "../../lib/navigation";
import type { Route } from "../../lib/useHashRoute";
import { useStore } from "../../lib/store";
import { useUI } from "../../lib/uiContext";
import { Avatar } from "../profile/Avatar";

interface SidebarProps {
  route: Route;
  onNavigate: (route: Route) => void;
  onNewTask: () => void;
}

export function Sidebar({ route, onNavigate, onNewTask }: SidebarProps) {
  const { settings, updateSettings } = useStore();
  const { openProfile } = useUI();
  const { profile } = settings;
  const collapsed = settings.sidebarCollapsed;

  return (
    <aside
      className={`hidden shrink-0 flex-col border-r border-border bg-surface transition-[width] duration-200 md:flex ${
        collapsed ? "w-20" : "w-64"
      }`}
    >
      <div className={`flex items-center gap-2 px-4 py-5 ${collapsed ? "justify-center" : ""}`}>
        <span className="material-symbols-rounded text-2xl text-primary" aria-hidden="true">
          check_circle
        </span>
        {!collapsed && (
          <span className="flex-1 text-lg font-semibold tracking-tight text-text">TaskFlow</span>
        )}
      </div>

      <nav className={`flex flex-1 flex-col gap-1 ${collapsed ? "px-2" : "px-3"}`} aria-label="Main navigation">
        {NAV_ITEMS.map((item) => {
          const active =
            route === item.route || (item.route === "projects" && route === "project");
          return (
            <button
              key={item.route}
              type="button"
              onClick={() => onNavigate(item.route)}
              aria-current={active ? "page" : undefined}
              title={collapsed ? item.label : undefined}
              aria-label={collapsed ? item.label : undefined}
              className={`flex items-center rounded-lg py-2 text-sm font-medium transition-colors ${
                collapsed ? "justify-center px-0" : "gap-3 px-3"
              } ${
                active
                  ? "bg-primary/10 text-primary"
                  : "text-muted hover:bg-elevated hover:text-text"
              }`}
            >
              <span className="material-symbols-rounded text-xl" aria-hidden="true">
                {item.icon}
              </span>
              {!collapsed && item.label}
            </button>
          );
        })}
      </nav>

      <div className={`flex flex-col gap-2 p-3 ${collapsed ? "items-center" : ""}`}>
        <button
          type="button"
          onClick={onNewTask}
          title={collapsed ? "New task" : undefined}
          aria-label={collapsed ? "New task" : undefined}
          className={`flex items-center justify-center gap-2 rounded-lg bg-primary py-2 text-sm font-medium text-on-primary transition-colors hover:bg-primary-hover ${
            collapsed ? "w-10" : "w-full px-3"
          }`}
        >
          <span className="material-symbols-rounded text-lg" aria-hidden="true">
            add
          </span>
          {!collapsed && "New Task"}
        </button>

        <button
          type="button"
          onClick={openProfile}
          title={collapsed ? profile.name || "Edit profile" : undefined}
          className={`flex items-center gap-2 rounded-lg border border-border bg-background p-2 text-left transition-colors hover:bg-elevated ${
            collapsed ? "justify-center" : "w-full"
          }`}
          aria-label="Edit profile"
        >
          <Avatar profile={profile} size="sm" />
          {!collapsed && (
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-medium text-text">
                {profile.name || "Set your name"}
              </span>
              <span className="block text-xs text-muted">Edit profile</span>
            </span>
          )}
        </button>

        {!collapsed && (
          <p className="px-1 text-xs leading-relaxed text-muted">
            Your data is stored only in this browser and is never uploaded.
          </p>
        )}

        <button
          type="button"
          onClick={() => updateSettings({ sidebarCollapsed: !collapsed })}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          className={`hidden items-center gap-2 rounded-lg py-2 text-xs font-medium text-muted transition-colors hover:bg-elevated hover:text-text md:flex ${
            collapsed ? "w-10 justify-center" : "w-full justify-center"
          }`}
        >
          <span className="material-symbols-rounded text-lg" aria-hidden="true">
            {collapsed ? "chevron_right" : "chevron_left"}
          </span>
          {!collapsed && "Collapse"}
        </button>
      </div>
    </aside>
  );
}
