import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";
import type { TimesheetRecord } from "@/lib/db";

const { db, auth } = vi.hoisted(() => {
  return {
    db: {
      timesheets: { findById: vi.fn(), updateStatus: vi.fn() },
    },
    auth: vi.fn(),
  };
});

vi.mock("@/lib/db", () => ({ db }));
vi.mock("@/auth", () => ({ auth }));

import { POST } from "@/app/api/timesheets/[id]/submit/route";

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

function makeRequest() {
  return new NextRequest("http://localhost/api/timesheets/ts-1/submit", {
    method: "POST",
  });
}

function makeParams(id: string) {
  return { params: Promise.resolve({ id }) };
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe("POST /api/timesheets/[id]/submit", () => {
  it("returns 401 when there is no session", async () => {
    auth.mockResolvedValue(null);
    const res = await POST(makeRequest(), makeParams("ts-1"));
    expect(res.status).toBe(401);
  });

  it("returns 404 when the timesheet does not exist", async () => {
    auth.mockResolvedValue({ user: { id: "user-1" } });
    db.timesheets.findById.mockResolvedValue(null);
    const res = await POST(makeRequest(), makeParams("ts-1"));
    expect(res.status).toBe(404);
  });

  it("returns 404 when the timesheet belongs to another user", async () => {
    auth.mockResolvedValue({ user: { id: "user-1" } });
    db.timesheets.findById.mockResolvedValue(makeTimesheet({ user_id: "someone-else" }));
    const res = await POST(makeRequest(), makeParams("ts-1"));
    expect(res.status).toBe(404);
  });

  it("returns 400 when the timesheet is not in incomplete status", async () => {
    auth.mockResolvedValue({ user: { id: "user-1" } });
    db.timesheets.findById.mockResolvedValue(makeTimesheet({ status: "completed" }));
    const res = await POST(makeRequest(), makeParams("ts-1"));
    const body = await res.json();
    expect(res.status).toBe(400);
    expect(body.error).toMatch(/already submitted/i);
  });

  it("submits an incomplete timesheet successfully", async () => {
    auth.mockResolvedValue({ user: { id: "user-1" } });
    db.timesheets.findById.mockResolvedValue(makeTimesheet({ status: "incomplete" }));
    db.timesheets.updateStatus.mockResolvedValue(undefined);

    const res = await POST(makeRequest(), makeParams("ts-1"));
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.success).toBe(true);
    expect(db.timesheets.updateStatus).toHaveBeenCalledWith("ts-1", "incomplete");
  });
});
