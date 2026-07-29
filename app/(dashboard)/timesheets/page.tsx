import { auth } from "@/auth";
import { getTimesheets, createTimesheet, getWeekStart } from "@/lib/data";
import { TimesheetTable } from "@/components/timesheets/timesheet-table";
import { Button } from "@/components/ui/button";
import { Plus, Clock } from "lucide-react";
import Link from "next/link";

import { Timesheet, TimesheetStatus } from "@/types";


export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function TimesheetsPage() {
  const session = await auth();
  const rawTimesheets = await getTimesheets(session!.user.id);

  const timesheets: Timesheet[] = rawTimesheets.map((ts) => {
    // Calculate total hours explicitly 
    const totalHours = ts.tasks.reduce(
      (sum, task) => sum + (Number(task.hours) || 0),
      0
    );

    //status logic
    let computedStatus: TimesheetStatus = "missing";
    if (totalHours >= 40) {
      computedStatus = "completed";
    } else if (totalHours > 0) {
      computedStatus = "incomplete";
    }

    return {
      ...ts,
      total_hours: totalHours,
      status: computedStatus,
    };
  });

  const currentWeek = getWeekStart();
  const hasCurrentWeek = timesheets.some((t) => t.week_start === currentWeek);


  return (
    <div className="flex flex-col gap-6">
      {timesheets.length > 0 ? (
        <TimesheetTable timesheets={timesheets} />
      ) : (
        <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-[var(--color-border)] py-16 px-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[var(--color-muted)] mb-4">
            <Clock className="h-6 w-6 text-[var(--color-muted-foreground)]" />
          </div>
          <h3 className="text-lg font-semibold text-[var(--color-foreground)] mb-1">
            No timesheets yet
          </h3>
          <p className="text-sm text-[var(--color-muted-foreground)] mb-4 text-center max-w-sm">
            Create your first timesheet to start logging your work hours.
          </p>
          <form
            action={async () => {
              "use server";
              const s = await auth();
              await createTimesheet(s!.user.id);
            }}
          >
            <Button type="submit">
              <Plus className="h-4 w-4" />
              Create your first timesheet
            </Button>
          </form>
        </div>
      )}
    </div>
  );
}