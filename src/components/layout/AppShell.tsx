import { useState } from "react";
import type { ReactNode } from "react";
import { ROUTE_META } from "../../lib/navigation";
import type { Route } from "../../lib/useHashRoute";
import { Sidebar } from "./Sidebar";
import { Topbar } from "./Topbar";
import { MobileNav } from "./MobileNav";

interface AppShellProps {
  route: Route;
  title?: string;
  subtitle?: string;
  onNavigate: (route: Route) => void;
  onNewTask: () => void;
  children: ReactNode;
}

export function AppShell({ route, title, subtitle, onNavigate, onNewTask, children }: AppShellProps) {
  const [navOpen, setNavOpen] = useState(false);
  const meta = ROUTE_META[route];

  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar route={route} onNavigate={onNavigate} onNewTask={onNewTask} />
      <MobileNav
        open={navOpen}
        route={route}
        onNavigate={onNavigate}
        onClose={() => setNavOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar
          title={title ?? meta.title}
          subtitle={subtitle ?? meta.subtitle}
          route={route}
          onNavigateToTasks={() => onNavigate("tasks")}
          onMenuOpen={() => setNavOpen(true)}
          onNewTask={onNewTask}
        />
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-5 md:px-8 md:py-6">
          {children}
        </main>
      </div>
    </div>
  );
}
