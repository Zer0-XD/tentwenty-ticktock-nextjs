"use client";

import { signOut } from "next-auth/react";
import { Avatar } from "@/components/ui/avatar";
import { LogOut, Clock, ChevronDown } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

const navItems = [
  { href: "/timesheets", label: "Timesheets", icon: Clock },
];

export function Navbar({ user }: { user: { name: string; email: string } }) {
  const pathname = usePathname();

  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <header className="sticky top-0 z-40 w-full border-b border-[var(--color-border)] bg-[var(--color-card)]">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-8">
          <span className="text-lg font-bold text-[var(--color-foreground)]">
            ticktock
          </span>
          <nav className="hidden md:flex items-center gap-1">
            <Link
              href={"/timesheets"}
              className={`flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors `}
            >
              Timehsheets
            </Link>

          </nav>
        </div>
        <div className="relative" ref={dropdownRef}>
          {/* Dropdown Trigger Button */}
          <button
            onClick={() => setIsOpen((prev) => !prev)}
            className="flex items-center gap-2 rounded-lg p-1.5 text-left hover:bg-[var(--color-muted)] transition-colors focus:outline-none"
          >
            <div className="flex flex-col">
              <span className="text-sm font-medium text-[var(--color-foreground)] leading-tight">
                {user.name}
              </span>
              <span className="text-xs text-[var(--color-muted-foreground)] leading-tight">
                {user.email}
              </span>
            </div>
            <ChevronDown className={`h-4 w-4 text-[var(--color-muted-foreground)] transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`} />
          </button>

          {/* Dropdown Menu */}
          {isOpen && (
            <div className="absolute right-0 top-full mt-2 w-56 rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] p-1.5 shadow-lg z-50 animate-in fade-in-80 zoom-in-95">
              {/* User Info Header in Menu */}
              <div className="px-3 py-2 border-b border-[var(--color-border)] mb-1">
                <p className="text-sm font-medium text-[var(--color-foreground)] truncate">
                  {user.name}
                </p>
                <p className="text-xs text-[var(--color-muted-foreground)] truncate">
                  {user.email}
                </p>
              </div>

              {/* Logout Action */}
              <button
                onClick={() => {
                  setIsOpen(false);
                  signOut({ callbackUrl: "/login" });
                }}
                className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors"
              >
                <LogOut className="h-4 w-4" />
                <span>Log out</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
