"use client";

import { Task, PROJECTS } from "@/types";
import { AlertTriangle, X } from "lucide-react";

interface DeleteEntryModalProps {
  open: boolean;
  onClose: () => void;
  task: Task | null;
  onConfirm: (id: string) => void | Promise<void>;
}

export function DeleteEntryModal({
  open,
  onClose,
  task,
  onConfirm,
}: DeleteEntryModalProps) {
  if (!open || !task) return null;

  const projectName =
    PROJECTS.find((p) => p.id === task.project_id)?.name ?? task.project_id;

  const handleConfirm = () => {
    onConfirm(task.id);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-md rounded-2xl bg-white shadow-xl overflow-hidden border border-gray-100 flex flex-col">
        <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100">
          <h2 className="text-xl font-semibold text-gray-900">Delete Entry</h2>
          <button
            onClick={onClose}
            type="button"
            className="p-1 text-gray-400 hover:text-gray-600 rounded-md transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          <div className="flex items-start gap-3 rounded-xl border border-red-100 bg-red-50 px-4 py-3">
            <AlertTriangle className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
            <p className="text-sm text-red-800">
              This action cannot be undone. The entry will be permanently removed from your
              timesheet.
            </p>
          </div>

          <div className="rounded-xl border border-gray-100 bg-gray-50 px-4 py-3 space-y-1.5">
            <p className="text-sm font-medium text-gray-900">{task.description}</p>
            <p className="text-xs text-gray-500">
              {projectName} · {task.hours} hrs · {task.date}
            </p>
          </div>

          <div className="flex items-center gap-3 pt-2">
            <button
              type="button"
              onClick={handleConfirm}
              className="flex-1 rounded-xl bg-red-600 px-5 py-3 text-sm font-semibold text-white hover:bg-red-700 transition-colors shadow-sm"
            >
              Delete entry
            </button>
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-xl border border-gray-200 bg-white px-5 py-3 text-sm font-semibold text-gray-700 hover:bg-gray-50 transition-colors"
            >
              Cancel
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
