import type {
  AvatarPresetId,
  AvatarRef,
  ExportPayload,
  Priority,
  Profile,
  Project,
  Settings,
  Status,
  Task,
  TaskView,
  Theme,
} from "../types";
import { AVATAR_PRESET_IDS } from "../types";

export const STORAGE_KEYS = {
  tasks: "taskflow.tasks.v1",
  projects: "taskflow.projects.v1",
  settings: "taskflow.settings.v1",
} as const;

export const SCHEMA_VERSION = 1;

const STORAGE_PREFIX = "taskflow.";
const MAX_IMPORT_LENGTH = 2_000_000;

const LEGACY_THEME_KEY = "theme";

const STATUS_VALUES: Status[] = ["todo", "in-progress", "done"];
const PRIORITY_VALUES: Priority[] = ["low", "medium", "high", "urgent"];
const THEME_VALUES: Theme[] = ["light", "dark", "green", "pink"];
const TASK_VIEW_VALUES: TaskView[] = ["list", "card"];
const MAX_AVATAR_DATA_URL_LENGTH = 700_000;

export const DEFAULT_SETTINGS: Settings = {
  theme: "light",
  profile: { name: "", avatar: null },
  sidebarCollapsed: false,
  taskView: "list",
  confirmDelete: true,
};

export interface LoadResult<T> {
  value: T;
  recovered: boolean;
}

let storageWriteFailed = false;
const storageListeners = new Set<() => void>();

function setStorageWriteFailed(failed: boolean): void {
  if (storageWriteFailed === failed) return;
  storageWriteFailed = failed;
  for (const listener of storageListeners) listener();
}

export function subscribeStorageStatus(listener: () => void): () => void {
  storageListeners.add(listener);
  return () => {
    storageListeners.delete(listener);
  };
}

export function getStorageWriteFailed(): boolean {
  return storageWriteFailed;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function asString(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}

function asNullableString(value: unknown): string | null {
  return typeof value === "string" && value.length > 0 ? value : null;
}

function asIsoOrNull(value: unknown): string | null {
  if (typeof value !== "string" || !value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

function isEmpty(value: unknown): boolean {
  return value === null || value === undefined || value === "";
}

/**
 * Safely parse a JSON string. Returns null on any failure rather than throwing.
 */
function safeParse(raw: string): unknown {
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function sanitizeTask(value: unknown): Task | null {
  if (!isRecord(value)) return null;
  const title = asString(value.title).trim();
  if (!title) return null;

  const status = STATUS_VALUES.includes(value.status as Status)
    ? (value.status as Status)
    : "todo";
  const priority = PRIORITY_VALUES.includes(value.priority as Priority)
    ? (value.priority as Priority)
    : "medium";

  const createdAt = asIsoOrNull(value.createdAt) ?? new Date().toISOString();
  const updatedAt = asIsoOrNull(value.updatedAt) ?? createdAt;

  return {
    id: asString(value.id) || cryptoRandomId(),
    title,
    description: asString(value.description),
    status,
    priority,
    dueDate: asIsoOrNull(value.dueDate),
    projectId: asNullableString(value.projectId),
    createdAt,
    updatedAt,
    completedAt: status === "done" ? asIsoOrNull(value.completedAt) ?? updatedAt : null,
  };
}

function sanitizeProject(value: unknown): Project | null {
  if (!isRecord(value)) return null;
  const name = asString(value.name).trim();
  if (!name) return null;
  const createdAt = asIsoOrNull(value.createdAt) ?? new Date().toISOString();
  return {
    id: asString(value.id) || cryptoRandomId(),
    name,
    description: asString(value.description),
    color: asString(value.color) || "#6366f1",
    createdAt,
    updatedAt: asIsoOrNull(value.updatedAt) ?? createdAt,
  };
}

function sanitizeSettings(value: unknown): Settings {
  if (!isRecord(value)) return { ...DEFAULT_SETTINGS };
  const theme = THEME_VALUES.includes(value.theme as Theme)
    ? (value.theme as Theme)
    : DEFAULT_SETTINGS.theme;
  const taskView = TASK_VIEW_VALUES.includes(value.taskView as TaskView)
    ? (value.taskView as TaskView)
    : DEFAULT_SETTINGS.taskView;
  return {
    theme,
    profile: sanitizeProfile(value.profile),
    sidebarCollapsed:
      typeof value.sidebarCollapsed === "boolean"
        ? value.sidebarCollapsed
        : DEFAULT_SETTINGS.sidebarCollapsed,
    taskView,
    confirmDelete:
      typeof value.confirmDelete === "boolean"
        ? value.confirmDelete
        : DEFAULT_SETTINGS.confirmDelete,
  };
}

function sanitizeAvatar(value: unknown): AvatarRef | null {
  if (!isRecord(value)) return null;
  if (value.kind === "preset") {
    return AVATAR_PRESET_IDS.includes(value.id as AvatarPresetId)
      ? { kind: "preset", id: value.id as AvatarPresetId }
      : null;
  }
  if (value.kind === "upload") {
    const dataUrl = asString(value.dataUrl);
    if (
      dataUrl.startsWith("data:image/") &&
      dataUrl.length > 0 &&
      dataUrl.length <= MAX_AVATAR_DATA_URL_LENGTH
    ) {
      return { kind: "upload", dataUrl };
    }
  }
  return null;
}

function sanitizeProfile(value: unknown): Profile {
  if (!isRecord(value)) return { ...DEFAULT_SETTINGS.profile };
  return {
    name: asString(value.name).trim().slice(0, 60),
    avatar: sanitizeAvatar(value.avatar),
  };
}

function cryptoRandomId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `id-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function backupCorrupt(key: string, raw: string): void {
  try {
    localStorage.setItem(`${key}.corrupt.${Date.now()}`, raw);
  } catch {
    // Backup is best-effort; ignore storage quota failures.
  }
}

function readRaw(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

const VERSIONED_KEY_PATTERN = /^taskflow\.(tasks|projects|settings)\.v(\d+)$/;

export function hasNewerStoredVersion(): number | null {
  let highest: number | null = null;
  try {
    for (let index = 0; index < localStorage.length; index += 1) {
      const key = localStorage.key(index);
      if (!key) continue;
      const match = VERSIONED_KEY_PATTERN.exec(key);
      if (!match) continue;
      const version = Number(match[2]);
      if (version > SCHEMA_VERSION && (highest === null || version > highest)) {
        highest = version;
      }
    }
  } catch {
    return null;
  }
  return highest;
}

export interface CorruptBackup {
  key: string;
  raw: string;
}

export function listCorruptBackups(): CorruptBackup[] {
  const backups: CorruptBackup[] = [];
  try {
    for (let index = 0; index < localStorage.length; index += 1) {
      const key = localStorage.key(index);
      if (!key || !key.startsWith(`${STORAGE_PREFIX}`) || !key.includes(".corrupt.")) continue;
      const raw = localStorage.getItem(key);
      if (raw !== null) backups.push({ key, raw });
    }
  } catch {
    return [];
  }
  return backups;
}

function sanitizeListEntries<T>(
  entries: unknown[],
  sanitize: (value: unknown) => T | null,
): { value: T[]; recovered: boolean } {
  let recovered = false;
  const value: T[] = [];
  const seen = new Set<string>();
  for (const entry of entries) {
    const clean = sanitize(entry);
    if (!clean) {
      recovered = true;
      continue;
    }
    const record = clean as unknown as { id: string };
    if (seen.has(record.id)) {
      recovered = true;
      continue;
    }
    seen.add(record.id);
    value.push(clean);
  }
  return { value, recovered };
}

function loadList<T>(
  key: string,
  sanitize: (value: unknown) => T | null,
): LoadResult<T[]> {
  const raw = readRaw(key);
  if (isEmpty(raw)) return { value: [], recovered: false };

  const parsed = safeParse(raw as string);
  if (!Array.isArray(parsed)) {
    backupCorrupt(key, raw as string);
    return { value: [], recovered: true };
  }

  return sanitizeListEntries(parsed, sanitize);
}

export function loadTasks(): LoadResult<Task[]> {
  return loadList(STORAGE_KEYS.tasks, sanitizeTask);
}

export function loadProjects(): LoadResult<Project[]> {
  return loadList(STORAGE_KEYS.projects, sanitizeProject);
}

export function loadSettings(): LoadResult<Settings> {
  const raw = readRaw(STORAGE_KEYS.settings);

  if (isEmpty(raw)) {
    // Migrate the legacy standalone "theme" key used by the previous version.
    const legacy = readRaw(LEGACY_THEME_KEY);
    if (legacy && THEME_VALUES.includes(legacy as Theme)) {
      return { value: { ...DEFAULT_SETTINGS, theme: legacy as Theme }, recovered: false };
    }
    return { value: { ...DEFAULT_SETTINGS }, recovered: false };
  }

  const parsed = safeParse(raw as string);
  if (!isRecord(parsed)) {
    backupCorrupt(STORAGE_KEYS.settings, raw as string);
    return { value: { ...DEFAULT_SETTINGS }, recovered: true };
  }
  return { value: sanitizeSettings(parsed), recovered: false };
}

function persist(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    setStorageWriteFailed(false);
  } catch {
    // Ignore write failures (private mode / quota). In-memory state stays intact.
    setStorageWriteFailed(true);
  }
}

export function saveTasks(tasks: Task[]): void {
  persist(STORAGE_KEYS.tasks, tasks);
}

export function saveProjects(projects: Project[]): void {
  persist(STORAGE_KEYS.projects, projects);
}

export function saveSettings(settings: Settings): void {
  persist(STORAGE_KEYS.settings, settings);
  try {
    localStorage.setItem(LEGACY_THEME_KEY, settings.theme);
  } catch {
    // ignore
  }
}

export function clearAllData(): void {
  try {
    localStorage.removeItem(STORAGE_KEYS.tasks);
    localStorage.removeItem(STORAGE_KEYS.projects);
    localStorage.removeItem(STORAGE_KEYS.settings);
  } catch {
    // ignore
  }
}

export function buildExportPayload(
  tasks: Task[],
  projects: Project[],
  settings: Settings,
): ExportPayload {
  return {
    app: "taskflow",
    version: SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    tasks,
    projects,
    settings,
  };
}

export interface ImportResult {
  ok: boolean;
  error?: string;
  tasks?: Task[];
  projects?: Project[];
  settings?: Settings;
}

type Migration = (payload: Record<string, unknown>) => Record<string, unknown>;

// Register one entry per schema bump (e.g. 1 -> 2) so older backups can be
// upgraded in order. Empty while only v1 exists.
const MIGRATIONS = new Map<number, Migration>();

function migratePayload(
  payload: Record<string, unknown>,
  fromVersion: number,
): Record<string, unknown> {
  let current = payload;
  for (let version = fromVersion; version < SCHEMA_VERSION; version += 1) {
    const migrate = MIGRATIONS.get(version);
    if (migrate) current = migrate(current);
  }
  return current;
}

export function parseImport(raw: string): ImportResult {
  if (raw.length > MAX_IMPORT_LENGTH) {
    return { ok: false, error: "That backup file is too large to import." };
  }

  const parsed = safeParse(raw);
  if (!isRecord(parsed)) {
    return { ok: false, error: "That file is not valid JSON." };
  }
  if (parsed.app !== "taskflow") {
    return { ok: false, error: "This JSON is not a TaskFlow export." };
  }

  const version = parsed.version;
  if (typeof version !== "number" || !Number.isInteger(version) || version < 1) {
    return { ok: false, error: "This file is missing a valid TaskFlow schema version." };
  }
  if (version > SCHEMA_VERSION) {
    return {
      ok: false,
      error: "This backup was created by a newer version of TaskFlow and can't be opened here.",
    };
  }

  const payload = migratePayload(parsed, version);
  if (!Array.isArray(payload.tasks)) {
    return { ok: false, error: "This JSON is not a TaskFlow export." };
  }

  const tasks = sanitizeListEntries(payload.tasks, sanitizeTask).value;
  const projects = Array.isArray(payload.projects)
    ? sanitizeListEntries(payload.projects, sanitizeProject).value
    : [];
  const settings = sanitizeSettings(payload.settings);

  return { ok: true, tasks, projects, settings };
}
