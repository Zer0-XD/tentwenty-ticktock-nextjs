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

interface DbStore {
  users: MockUser[];
  timesheets: TimesheetRecord[];
  tasks: TaskRecord[];
}

const SOURCE_DATA_DIR = path.join(process.cwd(), "data");
const TMP_DATA_DIR = path.join("/tmp", "ticktock-data");
const SEED_FILES = ["users.json", "timesheets.json", "tasks.json"];

// Preserve in-memory state across Next.js HMR reloads & serverless warm lambdas
const globalForDb = globalThis as unknown as {
  mockDbStore: DbStore | null;
  writableDirPromise: Promise<string> | null;
};

async function getWritableDataDir(): Promise<string> {
  if (!globalForDb.writableDirPromise) {
    globalForDb.writableDirPromise = (async () => {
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
  return globalForDb.writableDirPromise;
}

async function getStore(): Promise<DbStore> {
  if (!globalForDb.mockDbStore) {
    const dir = await getWritableDataDir();
    const [usersRaw, timesheetsRaw, tasksRaw] = await Promise.all([
      fs.readFile(path.join(dir, "users.json"), "utf-8"),
      fs.readFile(path.join(dir, "timesheets.json"), "utf-8"),
      fs.readFile(path.join(dir, "tasks.json"), "utf-8"),
    ]);

    globalForDb.mockDbStore = {
      users: JSON.parse(usersRaw),
      timesheets: JSON.parse(timesheetsRaw),
      tasks: JSON.parse(tasksRaw),
    };
  }
  return globalForDb.mockDbStore;
}

async function saveKey<K extends keyof DbStore>(key: K): Promise<void> {
  const store = await getStore();
  const dir = await getWritableDataDir();
  const filePath = path.join(dir, `${key}.json`);
  await fs.writeFile(filePath, JSON.stringify(store[key], null, 2), "utf-8");
}

export const db = {
  users: {
    async findAll(): Promise<MockUser[]> {
      const store = await getStore();
      return store.users;
    },
    async findByEmail(email: string): Promise<MockUser | null> {
      const store = await getStore();
      return store.users.find((u) => u.email === email) ?? null;
    },
    async findById(id: string): Promise<MockUser | null> {
      const store = await getStore();
      return store.users.find((u) => u.id === id) ?? null;
    },
  },
  timesheets: {
    async findByUserId(userId: string): Promise<TimesheetRecord[]> {
      const store = await getStore();
      return store.timesheets
        .filter((t) => t.user_id === userId)
        .sort((a, b) => b.week_start.localeCompare(a.week_start));
    },
    async findById(id: string): Promise<TimesheetRecord | null> {
      const store = await getStore();
      return store.timesheets.find((t) => t.id === id) ?? null;
    },
    async create(data: {
      user_id: string;
      week_start: string;
    }): Promise<TimesheetRecord> {
      const store = await getStore();
      const record: TimesheetRecord = {
        id: `ts-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
        user_id: data.user_id,
        week_start: data.week_start,
        status: "incomplete",
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      store.timesheets.push(record);
      await saveKey("timesheets");
      return record;
    },
    async updateStatus(
      id: string,
      status: TimesheetRecord["status"]
    ): Promise<void> {
      const store = await getStore();
      const idx = store.timesheets.findIndex((t) => t.id === id);
      if (idx !== -1) {
        store.timesheets[idx].status = status;
        store.timesheets[idx].updated_at = new Date().toISOString();
        await saveKey("timesheets");
      }
    },
  },
  tasks: {
    async findByTimesheetId(timesheetId: string): Promise<TaskRecord[]> {
      const store = await getStore();
      return store.tasks.filter((t) => t.timesheet_id === timesheetId);
    },
    async create(data: Omit<TaskRecord, "id" | "created_at">): Promise<TaskRecord> {
      const store = await getStore();
      const record: TaskRecord = {
        ...data,
        id: `task-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
        created_at: new Date().toISOString(),
      };
      store.tasks.push(record);
      await saveKey("tasks");
      return record;
    },
    async update(
      id: string,
      data: Partial<Omit<TaskRecord, "id" | "timesheet_id" | "created_at">>
    ): Promise<TaskRecord | null> {
      const store = await getStore();
      const idx = store.tasks.findIndex((t) => t.id === id);
      if (idx === -1) return null;
      store.tasks[idx] = { ...store.tasks[idx], ...data };
      await saveKey("tasks");
      return store.tasks[idx];
    },
    async delete(id: string): Promise<void> {
      const store = await getStore();
      store.tasks = store.tasks.filter((t) => t.id !== id);
      await saveKey("tasks");
    },
    async findById(id: string): Promise<TaskRecord | null> {
      const store = await getStore();
      return store.tasks.find((t) => t.id === id) ?? null;
    },
  },
};