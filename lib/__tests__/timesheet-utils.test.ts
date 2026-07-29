import { describe, it, expect } from "vitest";
import { isTimesheetEditable } from "@/lib/timesheet-utils";

describe("isTimesheetEditable", () => {
  it("returns true for incomplete timesheets", () => {
    expect(isTimesheetEditable("incomplete")).toBe(true);
  });

  it("returns true for missing timesheets", () => {
    expect(isTimesheetEditable("missing")).toBe(true);
  });

  it("returns false for completed timesheets", () => {
    expect(isTimesheetEditable("completed")).toBe(false);
  });
});
