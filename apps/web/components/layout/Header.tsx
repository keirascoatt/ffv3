"use client";

import { useAuth } from "@finsaint/auth/context";
import { initials } from "@/lib/utils";

export function Header() {
  const { user } = useAuth();

  const name = user
    ? `${user.f_name} ${user.l_name}`
    : "";

  return (
    <header className="flex h-14 items-center justify-between border-b border-border bg-background px-6">
      <div />
      {user && (
        <div className="flex items-center gap-3">
          <span className="text-sm text-muted-foreground hidden sm:block">
            {user.email}
          </span>
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-foreground text-background text-xs font-medium">
            {initials(name)}
          </div>
        </div>
      )}
    </header>
  );
}
