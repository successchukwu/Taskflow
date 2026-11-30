import { useSyncExternalStore } from "react";
import { getStorageWriteFailed, subscribeStorageStatus } from "./storage";

export function useStorageWriteFailed(): boolean {
  return useSyncExternalStore(
    subscribeStorageStatus,
    getStorageWriteFailed,
    getStorageWriteFailed,
  );
}
