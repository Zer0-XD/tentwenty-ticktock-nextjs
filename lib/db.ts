import { promises as fs, constants as fsConstants } from "fs";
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

const SOURCE_DATA_DIR = path.join(process.cwd(), "data");
const TMP_DATA_DIR = path.join("/tmp", "ticktock-data");
const SEED_FILES = ["users.json", "timesheets.json", "tasks.json"];

// Serverless platforms (Vercel, Netlify, etc.) deploy the app onto a
// read-only filesystem — only /tmp is writable, and it doesn't persist
// across cold starts or across function instances. We still want writes
// to work for demo purposes, so: try the bundled data dir first, and if
// it's not writable, fall back to /tmp, seeding it from the bundled JSON
// on first use. This makes data durable within a single warm instance,
// but it WILL reset on cold start / redeploy — this is not real
// persistence. For that, swap this file for a real database.
let writableDataDirPromise: Promise<string> | null = null;

async function getWritableDataDir(): Promise<string> {
  if (!writableDataDirPromise) {
    writableDataDirPromise = (async () => {
      try {
        await fs.access(SOURCE_DATA_DIR, fsConstants.W_OK);
        return SOURCE_DATA_DIR;
      } catch {
        await fs.mkdir(TMP_DATA_DIR, { recursive: true });
        for (const filename of SEED_FILES) {
          const dest = path.join(TMP_DATA_DIR, filename);
          try {
            await fs.access(dest);
          } catch {
            const raw = await fs.readFile(
              path.join(SOURCE_DATA_DIR, filename),
              "utf-8"
            );
            await fs.writeFile(dest, raw, "utf-8");
          }
        }
        return TMP_DATA_DIR;
      }
    })();
  }
  return writableDataDirPromise;
}

async function readJson<T>(filename: string): Promise<T[]> {
  const dir = await getWritableDataDir();
  const filePath = path.join(dir, filename);
  const raw = await fs.readFile(filePath, "utf-8");
  return JSON.parse(raw) as T[];
}

async function writeJson<T>(filename: string, data: T[]): Promise<void> {
  const dir = await getWritableDataDir();
  const filePath = path.join(dir, filename);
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
