"use client";

import { useEffect, useState } from "react";
import { PROJECTS, WORK_TYPES, Task } from "@/types";
import { ChevronDown, Info, Minus, Plus, X } from "lucide-react";

interface EditEntryModalProps {
  open: boolean;
  onClose: () => void;
  task: Task | null;
  weekDates: string[];
  onSave: (
    id: string,
    entry: {
      project_id: string;
      work_type_id: string;
      description: string;
      hours: number;
      date: string;
    }
  ) => void | Promise<void>;
}

export function EditEntryModal({
  open,
  onClose,
  task,
  weekDates,
  onSave,
}: EditEntryModalProps) {
  const [projectId, setProjectId] = useState("");
  const [workTypeId, setWorkTypeId] = useState("");
  const [description, setDescription] = useState("");
  const [hours, setHours] = useState(1);
  const [date, setDate] = useState("");

  useEffect(() => {
    if (!open || !task) return;
    setProjectId(task.project_id);
    setWorkTypeId(task.work_type_id);
    setDescription(task.description);
    setHours(task.hours);
    setDate(task.date);
  }, [open, task]);

  if (!open || !task) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!projectId || !workTypeId || !description.trim() || !date) return;

    onSave(task.id, {
      project_id: projectId,
      work_type_id: workTypeId,
      description: description.trim(),
      hours,
      date,
    });

    onClose();
  };

  const formatDateLabel = (dateStr: string) => {
    const d = new Date(dateStr + "T00:00:00");
    return d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-lg rounded-2xl bg-white shadow-xl overflow-hidden border border-gray-100 flex flex-col">
        <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100">
          <h2 className="text-xl font-semibold text-gray-900">Edit Entry</h2>
          <button
            onClick={onClose}
            type="button"
            className="p-1 text-gray-400 hover:text-gray-600 rounded-md transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-5 p-6">
          <div className="flex flex-col gap-1.5">
            <label className="flex items-center gap-1.5 text-sm font-semibold text-gray-800">
              Select Project <span className="text-gray-900">*</span>
              <Info className="w-4 h-4 text-gray-400" />
            </label>
            <div className="relative">
              <select
                value={projectId}
                onChange={(e) => setProjectId(e.target.value)}
                required
                className="w-full appearance-none rounded-xl border border-gray-200 bg-white px-4 py-3 pr-10 text-sm text-gray-700 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 cursor-pointer"
              >
                {PROJECTS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-4 h-4 text-gray-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="flex items-center gap-1.5 text-sm font-semibold text-gray-800">
              Type of Work <span className="text-gray-900">*</span>
              <Info className="w-4 h-4 text-gray-400" />
            </label>
            <div className="relative">
              <select
                value={workTypeId}
                onChange={(e) => setWorkTypeId(e.target.value)}
                required
                className="w-full appearance-none rounded-xl border border-gray-200 bg-white px-4 py-3 pr-10 text-sm text-gray-700 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 cursor-pointer"
              >
                {WORK_TYPES.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-4 h-4 text-gray-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-semibold text-gray-800">
              Date <span className="text-gray-900">*</span>
            </label>
            <div className="relative">
              <select
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
                className="w-full appearance-none rounded-xl border border-gray-200 bg-white px-4 py-3 pr-10 text-sm text-gray-700 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 cursor-pointer"
              >
                {weekDates.map((d) => (
                  <option key={d} value={d}>
                    {formatDateLabel(d)}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-4 h-4 text-gray-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-semibold text-gray-800">
              Task description <span className="text-gray-900">*</span>
            </label>
            <textarea
              rows={4}
              placeholder="Write text here ..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              required
              className="w-full rounded-xl border border-gray-200 bg-white p-4 text-sm text-gray-700 placeholder:text-gray-400 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 resize-none"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-semibold text-gray-800">
              Hours <span className="text-gray-900">*</span>
            </label>
            <div className="flex items-center w-fit border border-gray-200 rounded-lg overflow-hidden bg-gray-50/50">
              <button
                type="button"
                onClick={() => setHours((h) => Math.max(1, h - 1))}
                className="p-2 text-gray-600 hover:bg-gray-100 border-r border-gray-200 transition-colors"
              >
                <Minus className="w-4 h-4" />
              </button>
              <div className="w-12 text-center text-sm font-medium text-gray-700 bg-white py-1.5">
                {hours}
              </div>
              <button
                type="button"
                onClick={() => setHours((h) => Math.min(24, h + 1))}
                className="p-2 text-gray-600 hover:bg-gray-100 border-l border-gray-200 transition-colors"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="flex items-center gap-3 pt-4 border-t border-gray-100 mt-2">
            <button
              type="submit"
              className="flex-1 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700 transition-colors shadow-sm"
            >
              Save changes
            </button>
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-xl border border-gray-200 bg-white px-5 py-3 text-sm font-semibold text-gray-700 hover:bg-gray-50 transition-colors"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
