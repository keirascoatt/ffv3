"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { createApiClient, getBalance, ApiError } from "@finsaint/core";
import { useToken } from "@finsaint/auth/context";
import { formatCurrency } from "@/lib/utils";
import { cn } from "@/lib/utils";

function BalanceSkeleton() {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: 3 }).map((_, i) => (
        <div
          key={i}
          className="rounded-lg border border-border p-5 space-y-3 animate-shimmer"
        >
          <div className="h-4 w-16 bg-muted rounded" />
          <div className="h-7 w-32 bg-muted rounded" />
          <div className="h-3 w-24 bg-muted rounded" />
        </div>
      ))}
    </div>
  );
}

export function BalanceView() {
  const token = useToken();
  const api = createApiClient(token);

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ["balance"],
    queryFn: () => getBalance(api),
    enabled: !!token,
  });

  if (isLoading) return <BalanceSkeleton />;

  if (error) {
    const isNotApproved = error instanceof ApiError && error.status === 403;
    if (isNotApproved) {
      return (
        <div className="rounded-lg border border-border p-6 text-center space-y-3">
          <p className="text-sm text-muted-foreground">
            Complete your identity verification to access your balance.
          </p>
          <Link
            href="/dashboard/kyc"
            className="inline-block text-sm font-medium underline underline-offset-2 hover:opacity-70 transition-opacity"
          >
            Complete verification →
          </Link>
        </div>
      );
    }
    return (
      <div className="rounded-lg border border-border p-6 text-center space-y-3">
        <p className="text-sm text-muted-foreground">
          Unable to load balance. Please try again.
        </p>
        <button
          onClick={() => void refetch()}
          className="text-xs underline text-muted-foreground hover:text-foreground transition-colors"
        >
          Retry
        </button>
      </div>
    );
  }

  const balances = Object.entries(data?.data?.balances ?? {});

  if (balances.length === 0) {
    return (
      <div className="rounded-lg border border-border p-6 text-center">
        <p className="text-sm text-muted-foreground">No balances found.</p>
      </div>
    );
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {balances.map(([currencyCode, amount]) => (
        <div
          key={currencyCode}
          className="rounded-lg border border-border p-5 space-y-1"
        >
          <p className="text-xs text-muted-foreground font-medium uppercase tracking-wide">
            {currencyCode}
          </p>
          <p
            className={cn(
              "text-2xl font-semibold tracking-tight",
              amount < 0 && "text-red-600",
            )}
          >
            {formatCurrency(amount, currencyCode)}
          </p>
        </div>
      ))}
    </div>
  );
}
