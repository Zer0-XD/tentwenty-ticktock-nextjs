import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { db, TaskRecord } from "@/lib/db";
import { isTimesheetEditable } from "@/lib/timesheet-utils";
import { TimesheetStatus } from "@/types";

function toTaskResponse(record: TaskRecord) {
  return {
    id: record.id,
    project_id: record.project_id,
    work_type_id: record.work_type_id,
    description: record.description,
    hours: record.hours,
    date: record.date,
    created_at: record.created_at,
  };
}

async function getOwnedTimesheet(timesheetId: string, userId: string) {
  const ts = await db.timesheets.findById(timesheetId);
  if (!ts || ts.user_id !== userId) return null;
  return ts;
}

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const timesheetId = new URL(req.url).searchParams.get("timesheet_id");
  if (!timesheetId) {
    return NextResponse.json({ error: "Missing timesheet_id" }, { status: 400 });
  }

  const ts = await getOwnedTimesheet(timesheetId, session.user.id);
  if (!ts) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const tasks = await db.tasks.findByTimesheetId(timesheetId);
  return NextResponse.json(tasks.map(toTaskResponse));
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const { timesheet_id, project_id, work_type_id, description, hours, date } = body;

  if (
    !timesheet_id ||
    !project_id ||
    !work_type_id ||
    !description ||
    hours == null ||
    !date
  ) {
    return NextResponse.json({ error: "Missing fields" }, { status: 400 });
  }

  const ts = await getOwnedTimesheet(timesheet_id, session.user.id);
  if (!ts) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  if (!isTimesheetEditable(ts.status as TimesheetStatus)) {
    return NextResponse.json(
      { error: "This timesheet is locked and cannot be edited" },
      { status: 403 }
    );
  }

  const task = await db.tasks.create({
    timesheet_id,
    project_id,
    work_type_id,
    description,
    hours: Number(hours),
    date,
  });

  return NextResponse.json(toTaskResponse(task));
}

export async function DELETE(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const taskId = new URL(req.url).searchParams.get("id");
  if (!taskId) {
    return NextResponse.json({ error: "Missing task id" }, { status: 400 });
  }

  const task = await db.tasks.findById(taskId);
  if (!task) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const ts = await getOwnedTimesheet(task.timesheet_id, session.user.id);
  if (!ts) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  if (!isTimesheetEditable(ts.status as TimesheetStatus)) {
    return NextResponse.json(
      { error: "This timesheet is locked and cannot be edited" },
      { status: 403 }
    );
  }

  await db.tasks.delete(taskId);
  return NextResponse.json({ success: true });
}

export async function PATCH(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const taskId = new URL(req.url).searchParams.get("id");
  if (!taskId) {
    return NextResponse.json({ error: "Missing task id" }, { status: 400 });
  }

  const task = await db.tasks.findById(taskId);
  if (!task) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const ts = await getOwnedTimesheet(task.timesheet_id, session.user.id);
  if (!ts) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  if (!isTimesheetEditable(ts.status as TimesheetStatus)) {
    return NextResponse.json(
      { error: "This timesheet is locked and cannot be edited" },
      { status: 403 }
    );
  }

  const body = await req.json();
  const { project_id, work_type_id, description, hours, date } = body;

  const updated = await db.tasks.update(taskId, {
    ...(project_id !== undefined && { project_id }),
    ...(work_type_id !== undefined && { work_type_id }),
    ...(description !== undefined && { description }),
    ...(hours !== undefined && { hours: Number(hours) }),
    ...(date !== undefined && { date }),
  });

  if (!updated) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  return NextResponse.json(toTaskResponse(updated));
}
