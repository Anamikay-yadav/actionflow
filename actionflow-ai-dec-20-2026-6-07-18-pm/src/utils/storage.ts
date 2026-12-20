import type {
  ActionTask,
  ActivityEvent,
  AppPreferences,
  ProblemRecord,
  UserSession,
} from '../types/actionflow';

const STORAGE_KEYS = {
  problems: 'actionflow_problems_v1',
  tasks: 'actionflow_tasks_v1',
  activity: 'actionflow_activity_v1',
  session: 'actionflow_session_v1',
  preferences: 'actionflow_preferences_v1',
} as const;

export const DEFAULT_PREFERENCES: AppPreferences = {
  defaultCategory: 'Operations',
  autoOpenAnalysisAfterSubmit: true,
  compactTables: false,
  organizationName: 'ActionFlow Workspace',
};

function safeRead<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWrite<T>(key: string, value: T): boolean {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function generateId(prefix: string): string {
  const random =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().slice(0, 8)
      : Math.random().toString(36).slice(2, 10);
  return `${prefix}-${Date.now().toString(36)}-${random}`;
}

export function loadProblems(): ProblemRecord[] {
  const data = safeRead<ProblemRecord[]>(STORAGE_KEYS.problems, []);
  return Array.isArray(data) ? data : [];
}

export function saveProblems(problems: ProblemRecord[]): boolean {
  return safeWrite(STORAGE_KEYS.problems, problems);
}

export function loadTasks(): ActionTask[] {
  const data = safeRead<ActionTask[]>(STORAGE_KEYS.tasks, []);
  return Array.isArray(data) ? data : [];
}

export function saveTasks(tasks: ActionTask[]): boolean {
  return safeWrite(STORAGE_KEYS.tasks, tasks);
}

export function loadActivity(): ActivityEvent[] {
  const data = safeRead<ActivityEvent[]>(STORAGE_KEYS.activity, []);
  return Array.isArray(data) ? data : [];
}

export function saveActivity(events: ActivityEvent[]): boolean {
  return safeWrite(STORAGE_KEYS.activity, events.slice(0, 100));
}

export function loadSession(): UserSession | null {
  return safeRead<UserSession | null>(STORAGE_KEYS.session, null);
}

export function saveSession(session: UserSession | null): void {
  if (!session) {
    try {
      window.localStorage.removeItem(STORAGE_KEYS.session);
    } catch {
      // ignore storage errors
    }
    return;
  }
  safeWrite(STORAGE_KEYS.session, session);
}

export function loadPreferences(): AppPreferences {
  const saved = safeRead<Partial<AppPreferences>>(STORAGE_KEYS.preferences, {});
  return { ...DEFAULT_PREFERENCES, ...saved };
}

export function savePreferences(prefs: AppPreferences): void {
  safeWrite(STORAGE_KEYS.preferences, prefs);
}

export function clearAllWorkspaceData(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEYS.problems);
    window.localStorage.removeItem(STORAGE_KEYS.tasks);
    window.localStorage.removeItem(STORAGE_KEYS.activity);
  } catch {
    // ignore storage errors
  }
}

export function estimateStorageUsageKb(): number {
  try {
    let bytes = 0;
    Object.values(STORAGE_KEYS).forEach((key) => {
      const value = window.localStorage.getItem(key);
      if (value) bytes += value.length * 2;
    });
    return Math.round((bytes / 1024) * 10) / 10;
  } catch {
    return 0;
  }
}
