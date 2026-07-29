"use client";

import { useState, useMemo, useRef, useEffect } from "react";
import Link from "next/link";
import { ArrowDown, ChevronDown, Calendar as CalendarIcon, X } from "lucide-react";
import { DateRange, DayPicker } from "react-day-picker";
import { format, isWithinInterval, startOfMonth, endOfMonth, subMonths, subDays, startOfYear, endOfYear } from "date-fns";
import "react-day-picker/dist/style.css";

import { Timesheet, TimesheetStatus } from "@/types";
import { formatDateRange } from "@/lib/utils";
import { getStoredStatus, getStoredTasks } from "@/lib/session-store";

interface TimesheetTableProps {
  timesheets: Timesheet[];
}

export function TimesheetTable({ timesheets }: TimesheetTableProps) {
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [effectiveTimesheets, setEffectiveTimesheets] = useState<Timesheet[]>(timesheets);

  useEffect(() => {
    setEffectiveTimesheets(
      timesheets.map((t) => {
        const storedTasks = getStoredTasks(t.id, t.tasks);
        const totalHours = storedTasks.reduce(
          (sum, task) => sum + (Number(task.hours) || 0),
          0
        );
        let computedStatus: TimesheetStatus = "missing";
        if (totalHours >= 40) {
          computedStatus = "completed";
        } else if (totalHours > 0) {
          computedStatus = "incomplete";
        }
        return {
          ...t,
          tasks: storedTasks,
          total_hours: totalHours,
          status: computedStatus,
        };
      })
    );
  }, [timesheets]);

  // Date Range Picker States
  const [selectedRange, setSelectedRange] = useState<DateRange | undefined>(undefined);
  const [activePreset, setActivePreset] = useState<string>("all");
  const [isDatePopoverOpen, setIsDatePopoverOpen] = useState<boolean>(false);

  const [perPage, setPerPage] = useState<number>(5);
  const [currentPage, setCurrentPage] = useState<number>(1);

  const popoverRef = useRef<HTMLDivElement>(null);

  // Close popover when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (popoverRef.current && !popoverRef.current.contains(event.target as Node)) {
        setIsDatePopoverOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Filter logic based on Date Range
  const filteredTimesheets = useMemo(() => {
    return effectiveTimesheets.filter((t) => {
      if (statusFilter !== "all" && t.status.toLowerCase() !== statusFilter.toLowerCase()) {
        return false;
      }
      if (selectedRange?.from) {
        const itemDate = new Date(t.week_start);
        const startDate = new Date(selectedRange.from);
        startDate.setHours(0, 0, 0, 0);

        const endDate = selectedRange.to ? new Date(selectedRange.to) : new Date(selectedRange.from);
        endDate.setHours(23, 59, 59, 999);

        if (!isWithinInterval(itemDate, { start: startDate, end: endDate })) {
          return false;
        }
      }

      return true;
    });
  }, [timesheets, statusFilter, selectedRange]);

  //pagination
  const totalItems = filteredTimesheets.length;
  const totalPages = Math.ceil(totalItems / perPage) || 1;

  const paginatedTimesheets = useMemo(() => {
    const start = (currentPage - 1) * perPage;
    return filteredTimesheets.slice(start, start + perPage);
  }, [filteredTimesheets, currentPage, perPage]);

  const handlePresetSelect = (presetKey: string) => {
    const now = new Date();
    setActivePreset(presetKey);

    switch (presetKey) {
      case "this_month":
        setSelectedRange({ from: startOfMonth(now), to: endOfMonth(now) });
        break;
      case "last_month": {
        const lastM = subMonths(now, 1);
        setSelectedRange({ from: startOfMonth(lastM), to: endOfMonth(lastM) });
        break;
      }
      case "last_30_days":
        setSelectedRange({ from: subDays(now, 30), to: now });
        break;
      case "this_year":
        setSelectedRange({ from: startOfYear(now), to: endOfYear(now) });
        break;
      case "all":
      default:
        setSelectedRange(undefined);
        break;
    }
    setCurrentPage(1);
  };

  const handleClearDateFilter = (e: React.MouseEvent) => {
    e.stopPropagation();
    setSelectedRange(undefined);
    setActivePreset("all");
    setCurrentPage(1);
  };

  const getDateFilterLabel = () => {
    if (!selectedRange?.from) return "Date Range";
    if (selectedRange.from && !selectedRange.to) {
      return format(selectedRange.from, "MMM d, yyyy");
    }
    if (selectedRange.from && selectedRange.to) {
      return `${format(selectedRange.from, "MMM d")} - ${format(selectedRange.to, "MMM d, yyyy")}`;
    }
    return "Date Range";
  };

  const getBadgeStyle = (status: string) => {
    const s = status.toLowerCase();
    if (s === "completed") return { text: "COMPLETED", bg: "bg-emerald-100 text-emerald-800" };
    if (s === "incomplete") return { text: "INCOMPLETE", bg: "bg-amber-100 text-amber-800" };
    return { text: "MISSING", bg: "bg-rose-100 text-rose-700" };
  };

  const getActionText = (status: string) => {
    const s = status.toLowerCase();
    if (s === "completed") return "View";
    if (s === "incomplete") return "Update";
    return "Create";
  };

  const getPageNumbers = () => {
    const pages: (number | string)[] = [];
    if (totalPages <= 7) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
    } else {
      if (currentPage <= 4) {
        pages.push(1, 2, 3, 4, 5, "...", totalPages);
      } else if (currentPage >= totalPages - 3) {
        pages.push(1, "...", totalPages - 4, totalPages - 3, totalPages - 2, totalPages - 1, totalPages);
      } else {
        pages.push(1, "...", currentPage - 1, currentPage, currentPage + 1, "...", totalPages);
      }
    }
    return pages;
  };

  return (
    <div className="w-full max-w-6xl mx-auto space-y-6 px-4 sm:px-0">
      <div className="bg-white rounded-2xl border border-gray-100 p-4 sm:p-6 shadow-sm space-y-6">
        <h1 className="text-2xl font-bold text-gray-900">Your Timesheets</h1>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">

          <div className="relative w-full sm:w-auto" ref={popoverRef}>
            <button
              type="button"
              onClick={() => setIsDatePopoverOpen((prev) => !prev)}
              className={`w-full sm:w-auto inline-flex items-center justify-between gap-3 border rounded-xl px-4 py-2 text-sm transition-all ${selectedRange?.from
                ? "bg-primary/60 border-blue-200 text-[var(--color-primary-foreground)] font-medium shadow-xs"
                : "bg-white border-gray-200 text-gray-600 hover:bg-gray-50"
                }`}
            >
              <div className="flex items-center gap-2">
                <span>{getDateFilterLabel()}</span>
              </div>

              <div className="flex items-center gap-1">
                {selectedRange?.from && (
                  <span
                    onClick={handleClearDateFilter}
                    className="p-0.5 rounded-full hover:bg-primary text-[var(--color-primary-foreground)] transition-colors"
                  >
                    <X className="w-3.5 h-3.5" />
                  </span>
                )}
                <ChevronDown className="w-4 h-4 text-gray-400" />
              </div>
            </button>


            {isDatePopoverOpen && (
              <div className="absolute left-0 mt-2 bg-white rounded-2xl border border-gray-100 shadow-2xl z-30 p-4 sm:p-5 flex flex-col md:flex-row gap-6">
                <div className="w-full md:w-36 flex flex-col gap-1 border-b md:border-b-0 md:border-r border-gray-100 pb-3 md:pb-0 md:pr-4">
                  <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Presets</p>
                  {[
                    { id: "all", label: "All Time" },
                    { id: "this_month", label: "This Month" },
                    { id: "last_month", label: "Last Month" },
                    { id: "last_30_days", label: "Last 30 Days" },
                    { id: "this_year", label: "This Year" },
                  ].map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => handlePresetSelect(preset.id)}
                      className={`text-left text-xs px-3 py-2 rounded-lg transition-all ${activePreset === preset.id
                        ? "bg-primary text-[var(--color-primary-foreground)] font-medium shadow-xs"
                        : "text-gray-600 hover:bg-gray-100"
                        }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>

                <div className="space-y-4">
                  <DayPicker
                    mode="range"
                    numberOfMonths={1}
                    selected={selectedRange}
                    onSelect={(range) => {
                      setSelectedRange(range);
                      setActivePreset("custom");
                      setCurrentPage(1);
                    }}
                  />

                  {/* Footer Actions */}
                  <div className="flex items-center justify-between border-t border-gray-100 pt-3">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedRange(undefined);
                        setActivePreset("all");
                      }}
                      className="text-xs font-medium text-gray-500 hover:text-gray-800 underline"
                    >
                      Reset
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsDatePopoverOpen(false)}
                      className="px-4 py-1.5 text-xs bg-primary text-[var(--color-primary-foreground)] font-medium rounded-lg hover:bg-[var(--color-primary-button-hover)] transition-colors shadow-xs"
                    >
                      Apply
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Status Filter */}
          <div className="relative w-full sm:w-auto">
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full sm:w-auto appearance-none bg-white border border-gray-200 rounded-xl px-4 py-2 pr-9 text-sm text-gray-600 focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
            >
              <option value="all">Status</option>
              <option value="completed">Completed</option>
              <option value="incomplete">Incomplete</option>
              <option value="missing">Missing</option>
            </select>
            <ChevronDown className="w-4 h-4 text-gray-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>
        </div>

        {/* --- DESKTOP TABLE VIEW --- */}
        <div className="hidden md:block overflow-x-auto border border-gray-100 rounded-lg">
          <table className="w-full text-left text-sm text-gray-600">
            <thead className="bg-[#F9FAFB] border-b border-gray-100 text-xs font-semibold text-gray-500 tracking-wider">
              <tr>
                <th className="px-2 py-4 ">
                  <div className="flex items-center gap-1.5">
                    WEEK # <ArrowDown className="w-3 h-3 text-gray-400" />
                  </div>
                </th>
                <th className="px-6 py-4">
                  <div className="flex items-center gap-1.5">
                    DATE <ArrowDown className="w-3 h-3 text-gray-400" />
                  </div>
                </th>
                <th className="px-6 py-4">
                  <div className="flex items-center gap-1.5">
                    STATUS <ArrowDown className="w-3 h-3 text-gray-400" />
                  </div>
                </th>
                <th className="px-6 py-4 text-center">ACTIONS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {paginatedTimesheets.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-6 py-8 text-center text-gray-400">
                    No timesheets found.
                  </td>
                </tr>
              ) : (
                paginatedTimesheets.map((ts, index) => {
                  const weekNum = (currentPage - 1) * perPage + index + 1;
                  const start = new Date(ts.week_start);
                  const end = new Date(start);
                  end.setDate(start.getDate() + 4);

                  const badge = getBadgeStyle(ts.status);
                  const actionText = getActionText(ts.status);

                  return (
                    <tr key={ts.id} className="col-span hover:bg-gray-50/50 transition-colors">
                      <td className="px-6 py-4 font-medium text-gray-800 bg-[#F9FAFB]">
                        {weekNum}
                      </td>
                      <td className="px-6 py-4 text-gray-600">
                        {formatDateRange(start, end)}
                      </td>
                      <td className="px-6 py-4">
                        <span
                          className={`inline-block px-3 py-1 text-xs font-light rounded-full tracking-wide ${badge.bg}`}
                        >
                          {badge.text}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-center">
                        <Link
                          href={`/timesheets/${ts.id}`}
                          className="text-blue-600 hover:text-blue-800 font-medium transition-colors"
                        >
                          {actionText}
                        </Link>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* --- MOBILE CARDS VIEW --- */}
        <div className="block md:hidden space-y-3">
          {paginatedTimesheets.length === 0 ? (
            <div className="p-6 text-center text-gray-400 border border-gray-100 rounded-xl">
              No timesheets found.
            </div>
          ) : (
            paginatedTimesheets.map((ts, index) => {
              const weekNum = (currentPage - 1) * perPage + index + 1;
              const start = new Date(ts.week_start);
              const end = new Date(start);
              end.setDate(start.getDate() + 4);

              const badge = getBadgeStyle(ts.status);
              const actionText = getActionText(ts.status);

              return (
                <div
                  key={ts.id}
                  className="p-4 border border-gray-100 rounded-xl bg-white shadow-2xs space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-gray-500 bg-gray-100 px-2.5 py-1 rounded-md">
                      Week #{weekNum}
                    </span>
                    <span
                      className={`inline-block px-2.5 py-0.5 text-xs font-light rounded-full tracking-wide ${badge.bg}`}
                    >
                      {badge.text}
                    </span>
                  </div>

                  <div className="text-sm font-medium text-gray-800">
                    {formatDateRange(start, end)}
                  </div>

                  <div className="pt-2 border-t border-gray-50 flex justify-end">
                    <Link
                      href={`/timesheets/${ts.id}`}
                      className="text-sm text-blue-600 hover:text-blue-800 font-semibold"
                    >
                      {actionText} →
                    </Link>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer & Pagination */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-2">
          <div className="relative w-full sm:w-auto flex justify-start">
            <select
              value={perPage}
              onChange={(e) => {
                setPerPage(Number(e.target.value));
                setCurrentPage(1);
              }}
              className="appearance-none bg-white border border-gray-200 rounded-lg px-3 py-1.5 pr-8 text-xs text-gray-600 focus:outline-none focus:ring-1 focus:ring-blue-500 cursor-pointer"
            >
              <option value={5}>5 per page</option>
              <option value={10}>10 per page</option>
              <option value={20}>20 per page</option>
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-gray-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>

          <div className="flex items-center justify-center w-full sm:w-auto overflow-x-auto gap-1 border border-gray-200 rounded-xl p-1 text-xs text-gray-600">
            <button
              onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))}
              disabled={currentPage === 1}
              className="px-3 py-1 hover:bg-gray-100 rounded-md transition-colors disabled:opacity-40 disabled:hover:bg-transparent"
            >
              Previous
            </button>

            {getPageNumbers().map((page, idx) =>
              typeof page === "number" ? (
                <button
                  key={idx}
                  onClick={() => setCurrentPage(page)}
                  className={`px-2.5 py-1 rounded-md transition-colors ${currentPage === page
                    ? "text-blue-600 font-semibold bg-blue-50"
                    : "hover:bg-gray-100"
                    }`}
                >
                  {page}
                </button>
              ) : (
                <span key={idx} className="px-1 text-gray-400">
                  {page}
                </span>
              )
            )}

            <button
              onClick={() => setCurrentPage((p) => Math.min(p + 1, totalPages))}
              disabled={currentPage === totalPages}
              className="px-3 py-1 hover:bg-gray-100 rounded-md transition-colors disabled:opacity-40 disabled:hover:bg-transparent"
            >
              Next
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}