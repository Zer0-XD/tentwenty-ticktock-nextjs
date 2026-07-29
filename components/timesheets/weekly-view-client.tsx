"use client";

import { WeeklyView } from "@/components/timesheets/weekly-view";
import { Task, TimesheetStatus } from "@/types";
import { toLocalDateStr } from "@/lib/utils";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import {
  getStoredTasks,
  addStoredTask,
  updateStoredTask,
  deleteStoredTask,
  getStoredStatus,
  updateStoredStatus,
} from "@/lib/session-store";

interface WeeklyViewClientProps {
  timesheetId: string;
  weekStart: string;
  status: TimesheetStatus;
  initialTasks: Task[];
}

export function WeeklyViewClient({
  timesheetId,
  weekStart,
  status: initialStatus,
  initialTasks,
}: WeeklyViewClientProps) {
  const router = useRouter();
  const [tasks, setTasks] = useState<Task[]>(initialTasks);
  const [timesheetStatus, setTimesheetStatus] = useState<TimesheetStatus>(initialStatus);
  const [currentWeekStart, setCurrentWeekStart] = useState(weekStart);
  const [error, setError] = useState<string | null>(null);

  const start = new Date(currentWeekStart + "T00:00:00");

  // Load state from sessionStorage on mount
  useEffect(() => {
    const stored = getStoredTasks(timesheetId, initialTasks);
    setTasks(stored);
    const storedStatus = getStoredStatus(timesheetId, initialStatus);
    setTimesheetStatus(storedStatus);
  }, [timesheetId, initialTasks, initialStatus]);

  const handleAddTask = async (taskData: Omit<Task, "id" | "created_at">) => {
    setError(null);
    try {
      const newTask = addStoredTask(timesheetId, taskData, tasks);
      setTasks((prev) => [...prev, newTask]);

      // Silently sync with server if endpoint available
      fetch("/api/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...taskData, timesheet_id: timesheetId }),
      }).catch(() => {});
    } catch (err: any) {
      setError(err?.message ?? "Failed to add task");
    }
  };

  const handleUpdateTask = async (id: string, updatedData: Partial<Task>) => {
    setError(null);
    try {
      const updated = updateStoredTask(timesheetId, id, updatedData, tasks);
      if (updated) {
        setTasks((prev) => prev.map((t) => (t.id === id ? updated : t)));
      }

      // Silently sync with server if endpoint available
      fetch(`/api/tasks?id=${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updatedData),
      }).catch(() => {});
    } catch (err: any) {
      setError(err?.message ?? "Failed to update task");
    }
  };

  const handleDeleteTask = async (id: string) => {
    setError(null);
    try {
      deleteStoredTask(timesheetId, id, tasks);
      setTasks((prev) => prev.filter((t) => t.id !== id));

      // Silently sync with server if endpoint available
      fetch(`/api/tasks?id=${id}`, { method: "DELETE" }).catch(() => {});
    } catch (err: any) {
      setError(err?.message ?? "Failed to delete task");
    }
  };

  const handleSubmit = async () => {
    setError(null);
    try {
      updateStoredStatus(timesheetId, "completed");
      setTimesheetStatus("completed");

      // Silently sync with server if endpoint available
      fetch(`/api/timesheets/${timesheetId}/submit`, {
        method: "POST",
      }).catch(() => {});
    } catch (err: any) {
      setError(err?.message ?? "Failed to submit timesheet");
    }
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
        status={timesheetStatus}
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

