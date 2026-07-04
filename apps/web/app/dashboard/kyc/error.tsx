"use client";

import { useEffect } from "react";

export default function KycError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[KYC page error]", error);
  }, [error]);

  return (
    <div className="space-y-4 max-w-lg">
      <div className="rounded-lg border border-destructive/40 bg-destructive/5 p-5 space-y-2">
        <p className="text-sm font-semibold text-destructive">Something went wrong on this page</p>
        <p className="text-xs text-muted-foreground font-mono break-all">
          {error.message || "Unknown error"}
        </p>
      </div>
      <button
        onClick={reset}
        className="h-9 px-4 border border-border rounded-md text-sm font-medium hover:bg-muted transition-colors"
      >
        Try again
      </button>
    </div>
  );
}
