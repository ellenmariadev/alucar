"use client";

import { ChevronDown, LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/auth/auth-provider";
import { Button } from "@/components/ui/button";

export function UserMenu() {
  const router = useRouter();
  const { user, logout } = useAuth();

  if (!user) {
    return null;
  }

  const initials = user.name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");

  function handleLogout(): void {
    logout();
    router.replace("/login");
  }

  return (
    <details className="relative">
      <summary className="flex cursor-pointer list-none items-center gap-2 rounded-full border border-white-20 bg-surface px-2 py-1 text-small font-medium transition-colors hover:bg-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
        <span
          className="flex size-8 items-center justify-center rounded-full bg-primary text-caption font-bold text-primary-foreground"
          aria-hidden="true"
        >
          {initials || "U"}
        </span>
        <span className="hidden max-w-32 truncate sm:inline">{user.name}</span>
        <ChevronDown className="size-icon-sm text-muted-foreground" aria-hidden="true" />
      </summary>
      <div
        role="menu"
        className="absolute right-0 top-full z-20 mt-2 w-56 rounded-lg border border-white-20 bg-surface p-2 shadow-lg"
      >
        <div className="min-w-0 px-2 py-2">
          <p className="truncate text-small font-medium text-foreground">{user.name}</p>
          <p className="truncate text-caption text-muted-foreground">{user.email}</p>
        </div>
        <Button
          variant="ghost"
          size="sm"
          className="w-full justify-start"
          leftIcon={<LogOut />}
          onClick={handleLogout}
        >
          Log out
        </Button>
      </div>
    </details>
  );
}
