import { db, TimesheetRecord, TaskRecord } from "@/lib/db";
import { Task, Timesheet, TimesheetStatus } from "@/types";
import { unstable_noStore as noStore } from "next/cache";

function getWeekStart(date: Date = new Date()): string {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  d.setDate(diff);
  d.setHours(0, 0, 0, 0);
  return d.toISOString().split("T")[0];
}

function toTask(t: TaskRecord): Task {
  return {
    id: t.id,
    project_id: t.project_id,
    work_type_id: t.work_type_id,
    description: t.description,
    hours: t.hours,
    date: t.date,
    created_at: t.created_at,
  };
}

function toTimesheet(
  ts: TimesheetRecord,
  tasks: TaskRecord[]
): Timesheet {
  return {
    id: ts.id,
    user_id: ts.user_id,
    week_start: ts.week_start,
    status: ts.status as TimesheetStatus,
    created_at: ts.created_at,
    updated_at: ts.updated_at,
    tasks: tasks.map(toTask),
    total_hours: tasks.reduce((sum, t) => sum + t.hours, 0),
  };
}

export async function getTimesheets(userId: string): Promise<Timesheet[]> {
  noStore();
  const timesheets = await db.timesheets.findByUserId(userId);
  const result: Timesheet[] = [];
  for (const ts of timesheets) {
    const tasks = await db.tasks.findByTimesheetId(ts.id);
    result.push(toTimesheet(ts, tasks));
  }
  return result;
}

export async function getTimesheet(id: string): Promise<Timesheet | null> {
  noStore();
  const ts = await db.timesheets.findById(id);
  if (!ts) return null;
  const tasks = await db.tasks.findByTimesheetId(ts.id);
  return toTimesheet(ts, tasks);
}

export async function createTimesheet(
  userId: string,
  weekStart?: string
): Promise<Timesheet | null> {
  const start = weekStart ?? getWeekStart();
  const existing = await db.timesheets.findByUserId(userId);
  if (existing.some((t) => t.week_start === start)) {
    return null;
  }
  const record = await db.timesheets.create({
    user_id: userId,
    week_start: start,
  });
  return toTimesheet(record, []);
}

export async function addTask(
  timesheetId: string,
  task: Omit<Task, "id" | "created_at">
): Promise<Task | null> {
  const record = await db.tasks.create({
    timesheet_id: timesheetId,
    project_id: task.project_id,
    work_type_id: task.work_type_id,
    description: task.description,
    hours: task.hours,
    date: task.date,
  });
  return toTask(record);
}

export async function updateTask(
  taskId: string,
  data: Partial<Omit<Task, "id" | "created_at">>
): Promise<Task | null> {
  const record = await db.tasks.update(taskId, data);
  return record ? toTask(record) : null;
}

export async function deleteTask(taskId: string): Promise<boolean> {
  await db.tasks.delete(taskId);
  return true;
}

export async function updateTimesheetStatus(
  id: string,
  status: TimesheetStatus
): Promise<boolean> {
  await db.timesheets.updateStatus(id, status);
  return true;
}

export { getWeekStart };
