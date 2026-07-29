import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";
import type { TaskRecord, TimesheetRecord } from "@/lib/db";

const { db, auth } = vi.hoisted(() => {
  return {
    db: {
      timesheets: { findById: vi.fn() },
      tasks: {
        findByTimesheetId: vi.fn(),
        create: vi.fn(),
        update: vi.fn(),
        delete: vi.fn(),
        findById: vi.fn(),
      },
    },
    auth: vi.fn(),
  };
});

vi.mock("@/lib/db", () => ({ db }));
vi.mock("@/auth", () => ({ auth }));

import { GET, POST, DELETE, PATCH } from "@/app/api/tasks/route";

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

describe("GET /api/tasks", () => {
  it("returns 401 when there is no session", async () => {
    auth.mockResolvedValue(null);
    const req = new NextRequest("http://localhost/api/tasks?timesheet_id=ts-1");

    const res = await GET(req);

    expect(res.status).toBe(401);
  });

  it("returns 400 when timesheet_id is missing", async () => {
    auth.mockResolvedValue({ user: { id: "user-1" } });
    const req = new NextRequest("http://localhost/api/tasks");

    const res = await GET(req);

    expect(res.status).toBe(400);
  });

  it("returns 404 when the timesheet is not owned by the user", async () => {
    auth.mockResolvedValue({ user: { id: "user-1" } });
    db.timesheets.findById.mockResolvedValue(makeTimesheet({ user_id: "someone-else" }));
    const req = new NextRequest("http://localhost/api/tasks?timesheet_id=ts-1");

    const res = await GET(req);

    expect(res.status).toBe(404);
  });

  it("returns the tasks for an owned timesheet", async () => {
    auth.mockResolvedValue({ user: { id: "user-1" } });
    db.timesheets.findById.mockResolvedValue(makeTimesheet());
    db.tasks.findByTimesheetId.mockResolvedValue([makeTask()]);
    const req = new NextRequest("http://localhost/api/tasks?timesheet_id=ts-1");

    const res = await GET(req);
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body).toHaveLength(1);
    expect(body[0].id).toBe("task-1");
  });
});

describe("POST /api/tasks", () => {
  const validBody = {
    timesheet_id: "ts-1",
    project_id: "proj-alpha",
    work_type_id: "development",
    description: "Did some work",
    hours: 4,
    date: "2026-01-05",
  };

  function makeRequest(body: unknown) {
    return new NextRequest("http://localhost/api/tasks", {
      method: "POST",
      body: JSON.stringify(body),
    });
  }

  it("returns 401 when there is no session", async () => {
    auth.mockResolvedValue(null);
    const res = await POST(makeRequest(validBody));
    expect(res.status).toBe(401);
  });

  it("returns 400 when required fields are missing", async () => {
    auth.mockResolvedValue({ user: { id: "user-1" } });
    const { hours, ...rest } = validBody;
    const res = await POST(makeRequest(rest));
    expect(res.status).toBe(400);
  });

  it("returns 404 when the timesheet is not owned by the user", async () => {
    auth.mockResolvedValue({ user: { id: "user-1" } });
    db.timesheets.findById.mockResolvedValue(makeTimesheet({ user_id: "someone-else" }));
    const res = await POST(makeRequest(validBody));
    expect(res.status).toBe(404);
  });

  it("returns 403 when the timesheet is locked", async () => {
    auth.mockResolvedValue({ user: { id: "user-1" } });
    db.timesheets.findById.mockResolvedValue(makeTimesheet({ status: "completed" }));
    const res = await POST(makeRequest(validBody));
    const body = await res.json();
    expect(res.status).toBe(403);
    expect(body.error).toMatch(/locked/i);
  });

  it("creates the task when the timesheet is editable", async () => {
    auth.mockResolvedValue({ user: { id: "user-1" } });
    db.timesheets.findById.mockResolvedValue(makeTimesheet({ status: "incomplete" }));
    db.tasks.create.mockResolvedValue(makeTask());

    const res = await POST(makeRequest(validBody));
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.id).toBe("task-1");
    expect(db.tasks.create).toHaveBeenCalledWith(
      expect.objectContaining({ timesheet_id: "ts-1", hours: 4 })
    );
  });
});

describe("DELETE /api/tasks", () => {
  function makeRequest(taskId?: string) {
    const url = taskId
      ? `http://localhost/api/tasks?id=${taskId}`
      : "http://localhost/api/tasks";
    return new NextRequest(url, { method: "DELETE" });
  }

  it("returns 401 when there is no session", async () => {
    auth.mockResolvedValue(null);
    const res = await DELETE(makeRequest("task-1"));
    expect(res.status).toBe(401);
  });

  it("returns 400 when the task id is missing", async () => {
    auth.mockResolvedValue({ user: { id: "user-1" } });
    const res = await DELETE(makeRequest());
    expect(res.status).toBe(400);
  });

  it("returns 404 when the task does not exist", async () => {
    auth.mockResolvedValue({ user: { id: "user-1" } });
    db.tasks.findById.mockResolvedValue(null);
    const res = await DELETE(makeRequest("task-1"));
    expect(res.status).toBe(404);
  });

  it("returns 403 when the parent timesheet is locked", async () => {
    auth.mockResolvedValue({ user: { id: "user-1" } });
    db.tasks.findById.mockResolvedValue(makeTask());
    db.timesheets.findById.mockResolvedValue(makeTimesheet({ status: "completed" }));

    const res = await DELETE(makeRequest("task-1"));

    expect(res.status).toBe(403);
    expect(db.tasks.delete).not.toHaveBeenCalled();
  });

  it("deletes the task when the timesheet is editable and owned", async () => {
    auth.mockResolvedValue({ user: { id: "user-1" } });
    db.tasks.findById.mockResolvedValue(makeTask());
    db.timesheets.findById.mockResolvedValue(makeTimesheet({ status: "incomplete" }));

    const res = await DELETE(makeRequest("task-1"));
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.success).toBe(true);
    expect(db.tasks.delete).toHaveBeenCalledWith("task-1");
  });
});

describe("PATCH /api/tasks", () => {
  function makeRequest(taskId: string | undefined, body: unknown) {
    const url = taskId
      ? `http://localhost/api/tasks?id=${taskId}`
      : "http://localhost/api/tasks";
    return new NextRequest(url, { method: "PATCH", body: JSON.stringify(body) });
  }

  it("returns 401 when there is no session", async () => {
    auth.mockResolvedValue(null);
    const res = await PATCH(makeRequest("task-1", { hours: 5 }));
    expect(res.status).toBe(401);
  });

  it("returns 400 when the task id is missing", async () => {
    auth.mockResolvedValue({ user: { id: "user-1" } });
    const res = await PATCH(makeRequest(undefined, { hours: 5 }));
    expect(res.status).toBe(400);
  });

  it("returns 403 when the parent timesheet is locked", async () => {
    auth.mockResolvedValue({ user: { id: "user-1" } });
    db.tasks.findById.mockResolvedValue(makeTask());
    db.timesheets.findById.mockResolvedValue(makeTimesheet({ status: "completed" }));

    const res = await PATCH(makeRequest("task-1", { hours: 5 }));

    expect(res.status).toBe(403);
  });

  it("only updates fields that were provided", async () => {
    auth.mockResolvedValue({ user: { id: "user-1" } });
    db.tasks.findById.mockResolvedValue(makeTask());
    db.timesheets.findById.mockResolvedValue(makeTimesheet({ status: "incomplete" }));
    db.tasks.update.mockResolvedValue(makeTask({ hours: 5 }));

    const res = await PATCH(makeRequest("task-1", { hours: 5 }));
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.hours).toBe(5);
    expect(db.tasks.update).toHaveBeenCalledWith("task-1", { hours: 5 });
  });
});
