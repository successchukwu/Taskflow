import { useEffect, useState } from "react";

export type Route = "dashboard" | "tasks" | "kanban" | "projects" | "project" | "settings";

export const ROUTES: Route[] = ["dashboard", "tasks", "kanban", "projects", "project", "settings"];

function parseHash(): Route {
  const raw = window.location.hash.replace(/^#\/?/, "");
  const path = raw.split("?")[0];
  const segment = path.split("/")[0];
  return ROUTES.includes(segment as Route) ? (segment as Route) : "dashboard";
}

export function getHashParam(name: string): string | null {
  const raw = window.location.hash.replace(/^#\/?/, "");
  const queryIndex = raw.indexOf("?");
  if (queryIndex === -1) return null;
  const params = new URLSearchParams(raw.slice(queryIndex + 1));
  return params.get(name);
}

export function useHashRoute(): {
  route: Route;
  navigate: (route: Route) => void;
} {
  const [route, setRoute] = useState<Route>(parseHash);

  useEffect(() => {
    const onHashChange = () => setRoute(parseHash());
    window.addEventListener("hashchange", onHashChange);
    if (!window.location.hash) {
      window.history.replaceState(null, "", "#/dashboard");
    }
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  const navigate = (next: Route) => {
    window.location.hash = `#/${next}`;
  };

  return { route, navigate };
}
