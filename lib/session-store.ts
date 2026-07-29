import { Task, TimesheetStatus } from "@/types";

const TASKS_KEY_PREFIX = "ticktock_tasks_";
const STATUS_KEY_PREFIX = "ticktock_status_";

function isBrowser(): boolean {
  return typeof window !== "undefined" && typeof window.sessionStorage !== "undefined";
}

export function getStoredTasks(timesheetId: string, initialTasks: Task[] = []): Task[] {
  if (!isBrowser()) return initialTasks;

  const key = `${TASKS_KEY_PREFIX}${timesheetId}`;
  const raw = sessionStorage.getItem(key);
  if (raw === null) {
    if (initialTasks.length > 0) {
      sessionStorage.setItem(key, JSON.stringify(initialTasks));
    }
    return initialTasks;
  }
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length === 0 && initialTasks.length > 0) {
      sessionStorage.setItem(key, JSON.stringify(initialTasks));
      return initialTasks;
    }
    return parsed;
  } catch {
    return initialTasks;
  }
}

export function saveStoredTasks(timesheetId: string, tasks: Task[]): void {
  if (!isBrowser()) return;
  const key = `${TASKS_KEY_PREFIX}${timesheetId}`;
  sessionStorage.setItem(key, JSON.stringify(tasks));
}

export function addStoredTask(
  timesheetId: string,
  taskData: Omit<Task, "id" | "created_at">,
  initialTasks: Task[] = []
): Task {
  const current = getStoredTasks(timesheetId, initialTasks);
  const newTask: Task = {
    ...taskData,
    id: `task-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
    created_at: new Date().toISOString(),
  };
  const updated = [...current, newTask];
  saveStoredTasks(timesheetId, updated);
  return newTask;
}

export function updateStoredTask(
  timesheetId: string,
  taskId: string,
  data: Partial<Omit<Task, "id" | "created_at">>,
  initialTasks: Task[] = []
): Task | null {
  const current = getStoredTasks(timesheetId, initialTasks);
  const idx = current.findIndex((t) => t.id === taskId);
  if (idx === -1) return null;

  const updatedTask = { ...current[idx], ...data };
  current[idx] = updatedTask;
  saveStoredTasks(timesheetId, current);
  return updatedTask;
}

export function deleteStoredTask(
  timesheetId: string,
  taskId: string,
  initialTasks: Task[] = []
): void {
  const current = getStoredTasks(timesheetId, initialTasks);
  const updated = current.filter((t) => t.id !== taskId);
  saveStoredTasks(timesheetId, updated);
}

export function getStoredStatus(
  timesheetId: string,
  initialStatus: TimesheetStatus
): TimesheetStatus {
  if (!isBrowser()) return initialStatus;

  const key = `${STATUS_KEY_PREFIX}${timesheetId}`;
  const raw = sessionStorage.getItem(key);
  if (raw === null) {
    sessionStorage.setItem(key, initialStatus);
    return initialStatus;
  }
  return raw as TimesheetStatus;
}

export function updateStoredStatus(
  timesheetId: string,
  status: TimesheetStatus
): void {
  if (!isBrowser()) return;
  const key = `${STATUS_KEY_PREFIX}${timesheetId}`;
  sessionStorage.setItem(key, status);
}

export function clearSessionStore(): void {
  if (!isBrowser()) return;
  const keysToRemove: string[] = [];
  for (let i = 0; i < sessionStorage.length; i++) {
    const key = sessionStorage.key(i);
    if (key && (key.startsWith(TASKS_KEY_PREFIX) || key.startsWith(STATUS_KEY_PREFIX))) {
      keysToRemove.push(key);
    }
  }
  keysToRemove.forEach((key) => sessionStorage.removeItem(key));
}
