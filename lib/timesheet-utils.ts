import { TimesheetStatus } from "@/types";

export function isTimesheetEditable(status: TimesheetStatus): boolean {
  return status === "incomplete" || status === "missing";
}
