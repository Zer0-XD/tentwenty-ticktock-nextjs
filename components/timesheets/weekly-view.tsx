"use client";

import { useState } from "react";
import { MoreHorizontal, Plus } from "lucide-react";
import { Task, TimesheetStatus, PROJECTS } from "@/types";
import { AddEntryModal } from "@/components/timesheets/add-entry-modal";
import { EditEntryModal } from "@/components/timesheets/edit-entry-modal";
import { DeleteEntryModal } from "@/components/timesheets/delete-entry-modal";
import { isTimesheetEditable } from "@/lib/timesheet-utils";
import { toLocalDateStr } from "@/lib/utils";

interface WeeklyViewProps {
  weekStart: Date;
  weekEnd: Date;
  tasks: Task[];
  status: TimesheetStatus;
  onAddTask: (task: {
    project_id: string;
    work_type_id: string;
    description: string;
    hours: number;
    date: string;
  }) => Promise<void>;
  onUpdateTask?: (id: string, task: Partial<Task>) => Promise<void>;
  onDeleteTask: (id: string) => Promise<void>;
  onSubmit?: () => Promise<void>;
  onPrevWeek: () => void;
  onNextWeek: () => void;
}

export function WeeklyView({
  weekStart,
  weekEnd,
  tasks,
  status: propStatus,
  onAddTask,
  onUpdateTask,
  onDeleteTask,
}: WeeklyViewProps) {
  const [activeMenuId, setActiveMenuId] = useState<string | null>(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [selectedDate, setSelectedDate] = useState<string>("");
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);

  // Helper to resolve display name from project_id
  const getProjectLabel = (projectId?: string) => {
    if (!projectId) return "Project Name";
    const found = PROJECTS?.find((p) => p.id === projectId);
    return found ? found.name : projectId;
  };

  // Generate 5 work days (Mon-Fri) based on weekStart
  const days = Array.from({ length: 5 }, (_, i) => {
    const d = new Date(weekStart);
    d.setDate(d.getDate() + i);
    return d;
  });

  const weekDates = days.map(toLocalDateStr);

  // Calculate total hours and dynamic status
  const totalHours = tasks.reduce((sum, t) => sum + (Number(t.hours) || 0), 0);
  const targetHours = 40;
  const progressPercent = Math.min(100, Math.round((totalHours / targetHours) * 100));

  const computedStatus: TimesheetStatus =
    totalHours >= 40 ? "completed" : totalHours > 0 ? "incomplete" : "missing";

  const getStatusBadge = (s: TimesheetStatus) => {
    if (s === "completed") return { text: "COMPLETED", bg: "bg-emerald-100 text-emerald-800" };
    if (s === "incomplete") return { text: "INCOMPLETE", bg: "bg-amber-100 text-amber-800" };
    return { text: "MISSING", bg: "bg-rose-100 text-rose-700" };
  };

  const statusBadge = getStatusBadge(computedStatus);
  const editable = isTimesheetEditable(computedStatus);

  const formatDateRange = (start: Date, end: Date) => {
    const startStr = start.toLocaleDateString("en-US", { day: "numeric" });
    const endStr = end.toLocaleDateString("en-US", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
    return `${startStr} - ${endStr}`;
  };

  const handleOpenAddModal = (date: Date) => {
    setSelectedDate(toLocalDateStr(date));
    setIsAddModalOpen(true);
  };

  const handleOpenEditModal = (task: Task) => {
    setSelectedTask(task);
    setIsEditModalOpen(true);
  };

  const handleOpenDeleteModal = (task: Task) => {
    setSelectedTask(task);
    setIsDeleteModalOpen(true);
  };

  return (
    <div className="w-full max-w-6xl mx-auto space-y-6">
      {/* Main Container */}
      <div className="bg-white rounded-2xl border border-gray-100 p-8 shadow-sm space-y-8">
        {/* Header Section */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold text-gray-900">This week’s timesheet</h1>
              <span
                className={`inline-block px-3 py-1 text-xs font-medium rounded-full tracking-wide ${statusBadge.bg}`}
              >
                {statusBadge.text}
              </span>
            </div>
            <p className="text-sm text-gray-400 mt-1">
              {formatDateRange(weekStart, weekEnd)}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-end sm:items-center gap-4">
            {/* Progress Indicator */}
            <div className="flex flex-col items-end min-w-[180px]">
              <div className="flex items-center gap-2 text-xs font-medium text-gray-600 mb-1.5">
                <span className="bg-gray-100 px-2 py-0.5 rounded text-gray-700 font-semibold">
                  {totalHours}/{targetHours} hrs
                </span>
                <span className="text-gray-400">{progressPercent}%</span>
              </div>

              <div className="w-full h-1.5 bg-gray-100 rounded-full overflow-hidden flex">
                <div
                  className="bg-orange-500 h-full transition-all duration-300"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {!editable && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
            This timesheet is {computedStatus} and cannot be edited.
          </div>
        )}

        {/* Days List */}
        <div className="space-y-8">
          {days.map((day) => {
            const dateISO = toLocalDateStr(day);
            const dayTasks = tasks.filter((t) => t.date === dateISO);
            const dayLabel = day.toLocaleDateString("en-US", {
              month: "short",
              day: "numeric",
            });

            return (
              <div key={dateISO} className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
                {/* Date Header Column */}
                <div className="md:col-span-2 pt-2">
                  <span className="font-bold text-gray-900 text-base">{dayLabel}</span>
                </div>

                {/* Tasks & Add Button Area */}
                <div className="md:col-span-10 space-y-3">
                  {/* Task Items */}
                  {dayTasks.map((task) => (
                    <div
                      key={task.id}
                      className="flex items-center justify-between bg-white border border-gray-200/80 rounded-xl px-5 py-3.5 shadow-2xs hover:border-gray-300 transition-colors relative"
                    >
                      {/* Task Description field from task.json */}
                      <span className="text-sm font-medium text-gray-800">
                        {task.description || "No description provided"}
                      </span>

                      <div className="flex items-center gap-3">
                        <span className="text-xs text-gray-400 font-medium">
                          {task.hours} hrs
                        </span>

                        {/* Project Name Badge */}
                        <span className="bg-[#E1EFFE] text-[#1E429F] font-semibold px-2.5 py-1 rounded-md capitalize text-xs">
                          {getProjectLabel(task.project_id)}
                        </span>

                        {/* Action Menu Toggle */}
                        {editable && (
                          <div className="relative">
                            <button
                              onClick={() =>
                                setActiveMenuId(activeMenuId === task.id ? null : task.id)
                              }
                              className="p-1 text-gray-400 hover:text-gray-600 rounded-md transition-colors"
                            >
                              <MoreHorizontal className="w-4 h-4" />
                            </button>

                            {/* Popover Menu */}
                            {activeMenuId === task.id && (
                              <div className="absolute right-0 top-full mt-1 w-28 bg-white border border-gray-100 rounded-lg shadow-lg py-1 z-10 text-xs">
                                <button
                                  onClick={() => {
                                    setActiveMenuId(null);
                                    handleOpenEditModal(task);
                                  }}
                                  className="w-full text-left px-4 py-2 text-gray-700 hover:bg-gray-50 font-medium"
                                >
                                  Edit
                                </button>
                                <button
                                  onClick={() => {
                                    setActiveMenuId(null);
                                    handleOpenDeleteModal(task);
                                  }}
                                  className="w-full text-left px-4 py-2 text-red-500 hover:bg-red-50 font-medium"
                                >
                                  Delete
                                </button>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}

                  {/* Add New Task Button -> Triggers Modal */}
                  {editable && (
                    <button
                      onClick={() => handleOpenAddModal(day)}
                      className="w-full py-3 border border-dashed bg-transparent border-[#6B7280] rounded-xl flex items-center justify-center gap-1.5 text-xs font-semibold text-[#6B7280] hover:text-primary-button bg-primary/60 hover:bg-blue-50 transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Add new task
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Add Entry Modal */}
      <AddEntryModal
        open={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        defaultDate={selectedDate}
        onAdd={async (entry) => {
          await onAddTask(entry);
        }}
      />

      <EditEntryModal
        open={isEditModalOpen}
        onClose={() => {
          setIsEditModalOpen(false);
          setSelectedTask(null);
        }}
        task={selectedTask}
        weekDates={weekDates}
        onSave={async (id, entry) => {
          if (onUpdateTask) {
            await onUpdateTask(id, entry);
          }
        }}
      />

      <DeleteEntryModal
        open={isDeleteModalOpen}
        onClose={() => {
          setIsDeleteModalOpen(false);
          setSelectedTask(null);
        }}
        task={selectedTask}
        onConfirm={async (id) => {
          await onDeleteTask(id);
        }}
      />
    </div>
  );
}