import { describe, it, expect, vi, beforeEach } from "vitest";

const accessMock = vi.fn();
const mkdirMock = vi.fn();
const readFileMock = vi.fn();
const writeFileMock = vi.fn();

vi.mock("fs", () => {
  const promises = {
    access: accessMock,
    mkdir: mkdirMock,
    readFile: readFileMock,
    writeFile: writeFileMock,
  };
  const constants = { W_OK: 2 };
  return { promises, constants, default: { promises, constants } };
});

beforeEach(() => {
  vi.clearAllMocks();
  vi.resetModules();
});

describe("db writable-dir fallback", () => {
  it("uses the bundled data dir when it is writable", async () => {
    accessMock.mockResolvedValue(undefined); // W_OK check succeeds
    readFileMock.mockResolvedValue("[]");

    const { db } = await import("@/lib/db");
    await db.users.findAll();

    expect(readFileMock).toHaveBeenCalledWith(
      expect.stringContaining(`${require("path").sep}data${require("path").sep}users.json`),
      "utf-8"
    );
    expect(mkdirMock).not.toHaveBeenCalled();
  });

  it("falls back to /tmp and seeds it when the data dir is read-only", async () => {
    // First access() call checks W_OK on the source dir -> reject (read-only).
    // Subsequent access() calls check whether each seed file already exists
    // in /tmp -> reject too, so every file gets seeded from source.
    accessMock.mockRejectedValue(new Error("EROFS: read-only file system"));
    readFileMock.mockResolvedValue('[{"id":"1"}]');
    writeFileMock.mockResolvedValue(undefined);
    mkdirMock.mockResolvedValue(undefined);

    const { db } = await import("@/lib/db");
    const users = await db.users.findAll();

    expect(mkdirMock).toHaveBeenCalledWith(
      expect.stringContaining(`${require("path").sep}tmp${require("path").sep}ticktock-data`),
      { recursive: true }
    );
    // Seeded all three files from the source dir into /tmp.
    expect(writeFileMock).toHaveBeenCalledTimes(3);
    // Final read comes from /tmp, not the source dir.
    expect(readFileMock).toHaveBeenLastCalledWith(
      expect.stringContaining(`${require("path").sep}tmp${require("path").sep}ticktock-data${require("path").sep}users.json`),
      "utf-8"
    );
    expect(users).toEqual([{ id: "1" }]);
  });

  it("only resolves the writable dir once per module instance", async () => {
    accessMock.mockResolvedValue(undefined);
    readFileMock.mockResolvedValue("[]");

    const { db } = await import("@/lib/db");
    await db.users.findAll();
    await db.timesheets.findByUserId("user-1");
    await db.tasks.findByTimesheetId("ts-1");

    // access() (the W_OK check) should only run once, on first use.
    expect(accessMock).toHaveBeenCalledTimes(1);
  });

  it("writes new data to /tmp when the source dir is read-only", async () => {
    accessMock.mockRejectedValue(new Error("EROFS"));
    readFileMock.mockResolvedValue("[]");
    writeFileMock.mockResolvedValue(undefined);
    mkdirMock.mockResolvedValue(undefined);

    const { db } = await import("@/lib/db");
    await db.tasks.create({
      timesheet_id: "ts-1",
      project_id: "proj-alpha",
      work_type_id: "development",
      description: "Test task",
      hours: 2,
      date: "2026-01-05",
    });

    const tasksWriteCall = writeFileMock.mock.calls.find((call) =>
      String(call[0]).endsWith("tasks.json")
    );
    expect(tasksWriteCall?.[0]).toContain(
      `${require("path").sep}tmp${require("path").sep}ticktock-data`
    );
  });
});
