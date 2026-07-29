export const PROJECTS = [
  { id: "proj-alpha", name: "Project Alpha", color: "#2563eb" },
  { id: "proj-beta", name: "Project Beta", color: "#16a34a" },
  { id: "proj-gamma", name: "Project Gamma", color: "#d97706" },
  { id: "proj-delta", name: "Project Delta", color: "#9333ea" },
  { id: "internal", name: "Internal", color: "#475569" },
] as const;

export const WORK_TYPES = [
  { id: "development", name: "Development" },
  { id: "design", name: "Design" },
  { id: "meeting", name: "Meeting" },
  { id: "research", name: "Research" },
  { id: "testing", name: "Testing" },
  { id: "documentation", name: "Documentation" },
] as const;

export type Project = (typeof PROJECTS)[number];
export type WorkType = (typeof WORK_TYPES)[number];

export type TimesheetStatus = "completed" | "incomplete" | "missing";

export interface Task {
  id: string;
  project_id: string;
  work_type_id: string;
  description: string;
  hours: number;
  date: string;
  created_at: string;
}

export interface Timesheet {
  id: string;
  user_id: string;
  week_start: string;
  status: TimesheetStatus;
  total_hours: number;
  created_at: string;
  updated_at: string;
  tasks: Task[];
}

export interface User {
  id: string;
  email: string;
  name: string;
  role: "user" | "manager" | "admin";
}

export function getProject(id: string): Project | undefined {
  return PROJECTS.find((p) => p.id === id);
}

export function getWorkType(id: string): WorkType | undefined {
  return WORK_TYPES.find((w) => w.id === id);
}
