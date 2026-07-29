"use client";

import { TaskRow } from "./task-row";
import { Task } from "@/types";
import { formatHours } from "@/lib/utils";
import { useState } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";

interface DayGroupProps {
  dayName: string;
  date: Date;
  tasks: Task[];
  onDeleteTask?: (id: string) => void;
}

export function DayGroup({ dayName, date, tasks, onDeleteTask }: DayGroupProps) {
  const [expanded, setExpanded] = useState(true);
  const dayTotal = tasks.reduce((sum, t) => sum + t.hours, 0);
  const isToday = new Date().toDateString() === date.toDateString();

  return (
    <div className="rounded-lg border border-[var(--color-border)] bg-[var(--color-card)] overflow-hidden">
      <button
        onClick={() => setExpanded(!expanded)}
        className="flex w-full items-center justify-between px-4 py-3 hover:bg-[var(--color-muted)]/50 transition-colors"
      >
        <div className="flex items-center gap-2">
          {expanded ? (
            <ChevronDown className="h-4 w-4 text-[var(--color-muted-foreground)]" />
          ) : (
            <ChevronRight className="h-4 w-4 text-[var(--color-muted-foreground)]" />
          )}
          <span className="text-sm font-semibold text-[var(--color-foreground)]">
            {dayName}, {date.toLocaleDateString("en-US", { month: "short", day: "numeric" })}
          </span>
          {isToday && (
            <span className="rounded-full bg-[var(--color-primary)]/10 px-2 py-0.5 text-xs font-medium text-[var(--color-primary)]">
              Today
            </span>
          )}
        </div>
        <span className="text-sm font-medium text-[var(--color-muted-foreground)]">
          {formatHours(dayTotal)}
        </span>
      </button>
      {expanded && tasks.length > 0 && (
        <div className="divide-y divide-[var(--color-border)] border-t border-[var(--color-border)]">
          {tasks.map((task) => (
            <TaskRow key={task.id} task={task} onDelete={onDeleteTask} />
          ))}
        </div>
      )}
      {expanded && tasks.length === 0 && (
        <div className="border-t border-[var(--color-border)] px-4 py-6 text-center">
          <p className="text-sm text-[var(--color-muted-foreground)]">
            No entries for this day
          </p>
        </div>
      )}
    </div>
  );
}
