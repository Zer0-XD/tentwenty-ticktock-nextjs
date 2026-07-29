import { Badge } from "@/components/ui/badge";
import { Task, getProject, getWorkType } from "@/types";
import { formatHours } from "@/lib/utils";
import { Trash2 } from "lucide-react";

interface TaskRowProps {
  task: Task;
  onDelete?: (id: string) => void;
  showDate?: boolean;
}

export function TaskRow({ task, onDelete, showDate }: TaskRowProps) {
  const project = getProject(task.project_id);
  const workType = getWorkType(task.work_type_id);

  return (
    <div className="flex items-center justify-between gap-4 py-3 px-4 hover:bg-[var(--color-muted)]/50 transition-colors group">
      <div className="flex items-center gap-3 min-w-0 flex-1">
        {project && (
          <div
            className="h-2.5 w-2.5 rounded-full flex-shrink-0"
            style={{ backgroundColor: project.color }}
            title={project.name}
          />
        )}
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium text-[var(--color-foreground)] truncate">
            {task.description}
          </p>
          <div className="flex items-center gap-2 mt-0.5">
            <span className="text-xs text-[var(--color-muted-foreground)]">
              {project?.name}
            </span>
            <span className="text-xs text-[var(--color-muted-foreground)]">·</span>
            <span className="text-xs text-[var(--color-muted-foreground)]">
              {workType?.name}
            </span>
            {showDate && (
              <>
                <span className="text-xs text-[var(--color-muted-foreground)]">·</span>
                <span className="text-xs text-[var(--color-muted-foreground)]">
                  {new Date(task.date).toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                  })}
                </span>
              </>
            )}
          </div>
        </div>
      </div>
      <div className="flex items-center gap-3 flex-shrink-0">
        <Badge variant="default" className="font-mono">
          {formatHours(task.hours)}
        </Badge>
        {onDelete && (
          <button
            onClick={() => onDelete(task.id)}
            className="opacity-0 group-hover:opacity-100 rounded-md p-1 text-[var(--color-muted-foreground)] hover:text-[var(--color-error)] transition-all"
            title="Delete task"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        )}
      </div>
    </div>
  );
}
