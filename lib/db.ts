import { promises as fs } from "fs";
import path from "path";

export interface MockUser {
  id: string;
  email: string;
  password: string;
  name: string;
  role: "employee" | "manager" | "admin";
}

export interface TaskRecord {
  id: string;
  timesheet_id: string;
  project_id: string;
  work_type_id: string;
  description: string;
  hours: number;
  date: string;
  created_at: string;
}

export interface TimesheetRecord {
  id: string;
  user_id: string;
  week_start: string;
  status: "completed" | "incomplete" | "missing";
  created_at: string;
  updated_at: string;
}

const DATA_DIR = path.join(process.cwd(), "data");

async function readJson<T>(filename: string): Promise<T[]> {
  const filePath = path.join(DATA_DIR, filename);
  const raw = await fs.readFile(filePath, "utf-8");
  return JSON.parse(raw) as T[];
}

async function writeJson<T>(filename: string, data: T[]): Promise<void> {
  const filePath = path.join(DATA_DIR, filename);
  await fs.writeFile(filePath, JSON.stringify(data, null, 2), "utf-8");
}

export const db = {
  users: {
    async findAll(): Promise<MockUser[]> {
      return readJson<MockUser>("users.json");
    },
    async findByEmail(email: string): Promise<MockUser | null> {
      const users = await readJson<MockUser>("users.json");
      return users.find((u) => u.email === email) ?? null;
    },
    async findById(id: string): Promise<MockUser | null> {
      const users = await readJson<MockUser>("users.json");
      return users.find((u) => u.id === id) ?? null;
    },
  },
  timesheets: {
    async findByUserId(userId: string): Promise<TimesheetRecord[]> {
      const all = await readJson<TimesheetRecord>("timesheets.json");
      return all
        .filter((t) => t.user_id === userId)
        .sort((a, b) => b.week_start.localeCompare(a.week_start));
    },
    async findById(id: string): Promise<TimesheetRecord | null> {
      const all = await readJson<TimesheetRecord>("timesheets.json");
      return all.find((t) => t.id === id) ?? null;
    },
    async create(data: {
      user_id: string;
      week_start: string;
    }): Promise<TimesheetRecord> {
      const all = await readJson<TimesheetRecord>("timesheets.json");
      const record: TimesheetRecord = {
        id: `ts-${Date.now()}`,
        user_id: data.user_id,
        week_start: data.week_start,
        status: "incomplete",
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      all.push(record);
      await writeJson("timesheets.json", all);
      return record;
    },
    async updateStatus(
      id: string,
      status: TimesheetRecord["status"]
    ): Promise<void> {
      const all = await readJson<TimesheetRecord>("timesheets.json");
      const idx = all.findIndex((t) => t.id === id);
      if (idx !== -1) {
        all[idx].status = status;
        all[idx].updated_at = new Date().toISOString();
        await writeJson("timesheets.json", all);
      }
    },
  },
  tasks: {
    async findByTimesheetId(timesheetId: string): Promise<TaskRecord[]> {
      const all = await readJson<TaskRecord>("tasks.json");
      return all.filter((t) => t.timesheet_id === timesheetId);
    },
    async create(data: Omit<TaskRecord, "id" | "created_at">): Promise<TaskRecord> {
      const all = await readJson<TaskRecord>("tasks.json");
      const record: TaskRecord = {
        ...data,
        id: `task-${Date.now()}`,
        created_at: new Date().toISOString(),
      };
      all.push(record);
      await writeJson("tasks.json", all);
      return record;
    },
    async update(
      id: string,
      data: Partial<Omit<TaskRecord, "id" | "timesheet_id" | "created_at">>
    ): Promise<TaskRecord | null> {
      const all = await readJson<TaskRecord>("tasks.json");
      const idx = all.findIndex((t) => t.id === id);
      if (idx === -1) return null;
      all[idx] = { ...all[idx], ...data };
      await writeJson("tasks.json", all);
      return all[idx];
    },
    async delete(id: string): Promise<void> {
      const all = await readJson<TaskRecord>("tasks.json");
      const filtered = all.filter((t) => t.id !== id);
      await writeJson("tasks.json", filtered);
    },
    async findById(id: string): Promise<TaskRecord | null> {
      const all = await readJson<TaskRecord>("tasks.json");
      return all.find((t) => t.id === id) ?? null;
    },
  },
};
