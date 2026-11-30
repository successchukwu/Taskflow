/* eslint-disable react-refresh/only-export-components */
import { createContext, useCallback, useContext, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { ProfileDialog } from "../components/profile/ProfileDialog";
import { getHashParam } from "./useHashRoute";

interface UIValue {
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  clearSearch: () => void;
  openProfile: () => void;
}

const UIContext = createContext<UIValue | null>(null);

export function UIProvider({ children }: { children: ReactNode }) {
  const [searchQuery, setSearchQuery] = useState(() => getHashParam("q") ?? "");
  const [profileOpen, setProfileOpen] = useState(false);

  const clearSearch = useCallback(() => setSearchQuery(""), []);
  const openProfile = useCallback(() => setProfileOpen(true), []);

  const value = useMemo<UIValue>(
    () => ({ searchQuery, setSearchQuery, clearSearch, openProfile }),
    [searchQuery, clearSearch, openProfile],
  );

  return (
    <UIContext value={value}>
      {children}
      <ProfileDialog open={profileOpen} onClose={() => setProfileOpen(false)} />
    </UIContext>
  );
}

export function useUI(): UIValue {
  const ctx = useContext(UIContext);
  if (!ctx) throw new Error("useUI must be used within a UIProvider");
  return ctx;
}
