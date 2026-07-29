import { describe, it, expect } from "vitest";
import {
  cn,
  formatHours,
  toLocalDateStr,
  formatDateRange,
  getStatusColor,
} from "@/lib/utils";

describe("cn", () => {
  it("merges class names", () => {
    expect(cn("px-2", "py-1")).toBe("px-2 py-1");
  });

  it("resolves conflicting tailwind classes with the last one winning", () => {
    expect(cn("px-2", "px-4")).toBe("px-4");
  });

  it("drops falsy values", () => {
    expect(cn("px-2", false, undefined, null, "py-1")).toBe("px-2 py-1");
  });
});

describe("formatHours", () => {
  it("formats whole numbers with one decimal", () => {
    expect(formatHours(8)).toBe("8.0h");
  });

  it("formats fractional hours", () => {
    expect(formatHours(7.25)).toBe("7.3h");
  });

  it("formats zero", () => {
    expect(formatHours(0)).toBe("0.0h");
  });
});

describe("toLocalDateStr", () => {
  it("formats a date as YYYY-MM-DD using local time", () => {
    const date = new Date(2026, 0, 5); // Jan 5 2026, local time
    expect(toLocalDateStr(date)).toBe("2026-01-05");
  });

  it("pads single-digit months and days", () => {
    const date = new Date(2026, 8, 3); // Sep 3 2026
    expect(toLocalDateStr(date)).toBe("2026-09-03");
  });
});

describe("formatDateRange", () => {
  it("formats a range within the same month", () => {
    const start = new Date(2026, 0, 5);
    const end = new Date(2026, 0, 11);
    expect(formatDateRange(start, end)).toBe("Jan 5 – 11, 2026");
  });

  it("formats a range spanning two months", () => {
    const start = new Date(2026, 0, 28);
    const end = new Date(2026, 1, 3);
    expect(formatDateRange(start, end)).toBe("Jan 28 – Feb 3, 2026");
  });
});

describe("getStatusColor", () => {
  it.each([
    ["approved", "success"],
    ["pending", "warning"],
    ["rejected", "error"],
    ["draft", "muted"],
    ["something-unknown", "muted"],
  ])("maps status %s to %s", (status, expected) => {
    expect(getStatusColor(status)).toBe(expected);
  });
});
