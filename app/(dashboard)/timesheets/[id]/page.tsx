import { auth } from "@/auth";
import { getTimesheet } from "@/lib/data";
import { WeeklyViewClient } from "@/components/timesheets/weekly-view-client";
import { notFound } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function TimesheetDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await auth();
  const { id } = await params;
  const timesheet = await getTimesheet(id);

  if (!timesheet || timesheet.user_id !== session!.user.id) {
    notFound();
  }

  return (
    <WeeklyViewClient
      timesheetId={timesheet.id}
      weekStart={timesheet.week_start}
      status={timesheet.status}
      initialTasks={timesheet.tasks}
    />
  );
}
