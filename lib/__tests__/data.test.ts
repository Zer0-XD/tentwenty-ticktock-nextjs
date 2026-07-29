import { describe, it, expect, vi, beforeEach } from "vitest";
import type { TaskRecord, TimesheetRecord } from "@/lib/db";

const { db } = vi.hoisted(() => {
  return {
    db: {
      timesheets: {
        findByUserId: vi.fn(),
        findById: vi.fn(),
        create: vi.fn(),
        updateStatus: vi.fn(),
      },
      tasks: {
        findByTimesheetId: vi.fn(),
        create: vi.fn(),
        update: vi.fn(),
        delete: vi.fn(),
        findById: vi.fn(),
      },
    },
  };
});

vi.mock("@/lib/db", () => ({ db }));
vi.mock("next/cache", () => ({ unstable_noStore: vi.fn() }));

import {
  getTimesheets,
  getTimesheet,
  createTimesheet,
  addTask,
  updateTask,
  deleteTask,
  updateTimesheetStatus,
  getWeekStart,
} from "@/lib/data";

function makeTimesheet(overrides: Partial<TimesheetRecord> = {}): TimesheetRecord {
  return {
    id: "ts-1",
    user_id: "user-1",
    week_start: "2026-01-05",
    status: "incomplete",
    created_at: "2026-01-05T00:00:00.000Z",
    updated_at: "2026-01-05T00:00:00.000Z",
    ...overrides,
  };
}

function makeTask(overrides: Partial<TaskRecord> = {}): TaskRecord {
  return {
    id: "task-1",
    timesheet_id: "ts-1",
    project_id: "proj-alpha",
    work_type_id: "development",
    description: "Did some work",
    hours: 4,
    date: "2026-01-05",
    created_at: "2026-01-05T00:00:00.000Z",
    ...overrides,
  };
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe("getWeekStart", () => {
  it("returns the Monday of the given week", () => {
    // Wednesday Jan 7 2026 -> Monday Jan 5 2026
    expect(getWeekStart(new Date(2026, 0, 7))).toBe("2026-01-05");
  });

  it("treats Sunday as the end of the week, not the start", () => {
    // Sunday Jan 11 2026 -> Monday Jan 5 2026
    expect(getWeekStart(new Date(2026, 0, 11))).toBe("2026-01-05");
  });

  it("returns the same date when given a Monday", () => {
    expect(getWeekStart(new Date(2026, 0, 5))).toBe("2026-01-05");
  });
});

describe("getTimesheets", () => {
  it("attaches tasks and computes total_hours for each timesheet", async () => {
    db.timesheets.findByUserId.mockResolvedValue([makeTimesheet()]);
    db.tasks.findByTimesheetId.mockResolvedValue([
      makeTask({ hours: 3 }),
      makeTask({ id: "task-2", hours: 2.5 }),
    ]);

    const result = await getTimesheets("user-1");

    expect(db.timesheets.findByUserId).toHaveBeenCalledWith("user-1");
    expect(result).toHaveLength(1);
    expect(result[0].total_hours).toBe(5.5);
    expect(result[0].tasks).toHaveLength(2);
  });

  it("returns an empty array when the user has no timesheets", async () => {
    db.timesheets.findByUserId.mockResolvedValue([]);
    const result = await getTimesheets("user-1");
    expect(result).toEqual([]);
  });
});

describe("getTimesheet", () => {
  it("returns null when the timesheet does not exist", async () => {
    db.timesheets.findById.mockResolvedValue(null);
    const result = await getTimesheet("missing-id");
    expect(result).toBeNull();
    expect(db.tasks.findByTimesheetId).not.toHaveBeenCalled();
  });

  it("returns the timesheet with tasks attached when found", async () => {
    db.timesheets.findById.mockResolvedValue(makeTimesheet());
    db.tasks.findByTimesheetId.mockResolvedValue([makeTask()]);

    const result = await getTimesheet("ts-1");

    expect(result?.id).toBe("ts-1");
    expect(result?.tasks).toHaveLength(1);
    expect(result?.total_hours).toBe(4);
  });
});

describe("createTimesheet", () => {
  it("creates a timesheet for a new week", async () => {
    db.timesheets.findByUserId.mockResolvedValue([]);
    db.timesheets.create.mockResolvedValue(makeTimesheet({ week_start: "2026-01-12" }));

    const result = await createTimesheet("user-1", "2026-01-12");

    expect(db.timesheets.create).toHaveBeenCalledWith({
      user_id: "user-1",
      week_start: "2026-01-12",
    });
    expect(result?.week_start).toBe("2026-01-12");
    expect(result?.tasks).toEqual([]);
  });

  it("returns null when a timesheet for that week already exists", async () => {
    db.timesheets.findByUserId.mockResolvedValue([
      makeTimesheet({ week_start: "2026-01-12" }),
    ]);

    const result = await createTimesheet("user-1", "2026-01-12");

    expect(result).toBeNull();
    expect(db.timesheets.create).not.toHaveBeenCalled();
  });

  it("defaults to the current week when no weekStart is given", async () => {
    db.timesheets.findByUserId.mockResolvedValue([]);
    db.timesheets.create.mockResolvedValue(makeTimesheet());

    await createTimesheet("user-1");

    expect(db.timesheets.create).toHaveBeenCalledWith(
      expect.objectContaining({ user_id: "user-1" })
    );
  });
});

describe("addTask", () => {
  it("creates a task under the given timesheet", async () => {
    db.tasks.create.mockResolvedValue(makeTask());

    const result = await addTask("ts-1", {
      project_id: "proj-alpha",
      work_type_id: "development",
      description: "Did some work",
      hours: 4,
      date: "2026-01-05",
    });

    expect(db.tasks.create).toHaveBeenCalledWith({
      timesheet_id: "ts-1",
      project_id: "proj-alpha",
      work_type_id: "development",
      description: "Did some work",
      hours: 4,
      date: "2026-01-05",
    });
    expect(result?.id).toBe("task-1");
  });
});

describe("updateTask", () => {
  it("returns the updated task when found", async () => {
    db.tasks.update.mockResolvedValue(makeTask({ hours: 6 }));
    const result = await updateTask("task-1", { hours: 6 });
    expect(result?.hours).toBe(6);
  });

  it("returns null when the task does not exist", async () => {
    db.tasks.update.mockResolvedValue(null);
    const result = await updateTask("missing", { hours: 6 });
    expect(result).toBeNull();
  });
});

describe("deleteTask", () => {
  it("deletes the task and returns true", async () => {
    db.tasks.delete.mockResolvedValue(undefined);
    const result = await deleteTask("task-1");
    expect(db.tasks.delete).toHaveBeenCalledWith("task-1");
    expect(result).toBe(true);
  });
});

describe("updateTimesheetStatus", () => {
  it("updates the status and returns true", async () => {
    db.timesheets.updateStatus.mockResolvedValue(undefined);
    const result = await updateTimesheetStatus("ts-1", "completed");
    expect(db.timesheets.updateStatus).toHaveBeenCalledWith("ts-1", "completed");
    expect(result).toBe(true);
  });
});
