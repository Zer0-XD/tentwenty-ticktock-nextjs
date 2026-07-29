"use client";

import { WeeklyView } from "@/components/timesheets/weekly-view";
import { Task, TimesheetStatus } from "@/types";
import { toLocalDateStr } from "@/lib/utils";
import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";

interface WeeklyViewClientProps {
  timesheetId: string;
  weekStart: string;
  status: TimesheetStatus;
  initialTasks: Task[];
}

async function loadTasks(timesheetId: string): Promise<Task[]> {
  const res = await fetch(`/api/tasks?timesheet_id=${timesheetId}`, {
    cache: "no-store",
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error ?? "Failed to load tasks");
  }
  return res.json();
}

async function parseApiError(res: Response): Promise<string> {
  const data = await res.json().catch(() => ({}));
  return data.error ?? `Request failed (${res.status})`;
}

export function WeeklyViewClient({
  timesheetId,
  weekStart,
  status,
  initialTasks,
}: WeeklyViewClientProps) {
  const router = useRouter();
  const [tasks, setTasks] = useState<Task[]>(initialTasks);
  const [currentWeekStart, setCurrentWeekStart] = useState(weekStart);
  const [error, setError] = useState<string | null>(null);

  const start = new Date(currentWeekStart + "T00:00:00");

  const refreshTasks = useCallback(async () => {
    const nextTasks = await loadTasks(timesheetId);
    setTasks(nextTasks);
  }, [timesheetId]);

  const handleAddTask = async (task: Omit<Task, "id" | "created_at">) => {
    setError(null);
    const res = await fetch("/api/tasks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...task, timesheet_id: timesheetId }),
    });

    if (!res.ok) {
      setError(await parseApiError(res));
      return;
    }

    await refreshTasks();
  };

  const handleUpdateTask = async (id: string, updatedData: Partial<Task>) => {
    setError(null);
    const res = await fetch(`/api/tasks?id=${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(updatedData),
    });

    if (!res.ok) {
      setError(await parseApiError(res));
      return;
    }

    await refreshTasks();
  };

  const handleDeleteTask = async (id: string) => {
    setError(null);
    const res = await fetch(`/api/tasks?id=${id}`, { method: "DELETE" });

    if (!res.ok) {
      setError(await parseApiError(res));
      return;
    }

    await refreshTasks();
  };

  const handleSubmit = async () => {
    setError(null);
    const res = await fetch(`/api/timesheets/${timesheetId}/submit`, {
      method: "POST",
    });

    if (!res.ok) {
      setError(await parseApiError(res));
      return;
    }

    router.refresh();
  };

  const shiftWeek = (days: number) => {
    const d = new Date(currentWeekStart + "T00:00:00");
    d.setDate(d.getDate() + days);
    const newDateStr = toLocalDateStr(d);
    setCurrentWeekStart(newDateStr);
    router.push(`/timesheets/${timesheetId}?week=${newDateStr}`);
  };

  return (
    <div className="space-y-4">
      {error && (
        <div className="max-w-6xl mx-auto rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}
      <WeeklyView
        weekStart={start}
        weekEnd={new Date(start.getFullYear(), start.getMonth(), start.getDate() + 5)}
        tasks={tasks}
        status={status}
        onAddTask={handleAddTask}
        onUpdateTask={handleUpdateTask}
        onDeleteTask={handleDeleteTask}
        onSubmit={handleSubmit}
        onPrevWeek={() => shiftWeek(-7)}
        onNextWeek={() => shiftWeek(7)}
      />
    </div>
  );
}
