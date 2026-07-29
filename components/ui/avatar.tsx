import { cn } from "@/lib/utils";

interface AvatarProps {
  name: string;
  email?: string;
  className?: string;
}

function getInitials(name: string): string {
  const parts = name.split(" ").filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
  return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
}

export function Avatar({ name, email, className }: AvatarProps) {
  const initials = getInitials(name);
  return (
    <div
      className={cn(
        "flex h-9 w-9 items-center justify-center rounded-full bg-[var(--color-primary)] text-sm font-semibold text-[var(--color-primary-foreground)]",
        className
      )}
      title={email ?? name}
    >
      {initials}
    </div>
  );
}
