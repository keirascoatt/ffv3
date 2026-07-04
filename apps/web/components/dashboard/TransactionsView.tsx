"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { createApiClient, getBalance, getTransactions } from "@finsaint/core";
import type { Transaction, TransactionStatus } from "@finsaint/core";
import { useToken } from "@finsaint/auth/context";
import { cn, formatCurrency, formatDate } from "@/lib/utils";
import { ArrowDownLeft, ArrowUpRight, Receipt } from "lucide-react";

// ─── Status badge ─────────────────────────────────────────────────────────────

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    confirmed: "bg-black text-white",
    pending: "border border-border text-muted-foreground",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center px-2 py-0.5 rounded text-[10px] font-medium uppercase tracking-wide",
        styles[status] ?? "border border-border text-muted-foreground",
      )}
    >
      {status}
    </span>
  );
}

// ─── Skeleton ─────────────────────────────────────────────────────────────────

function Skeleton() {
  return (
    <div className="space-y-2 mt-6">
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="h-14 rounded-lg border border-border animate-shimmer bg-muted" />
      ))}
    </div>
  );
}

// ─── Date range helper ────────────────────────────────────────────────────────

function toISODate(date: Date): string {
  return date.toISOString().split("T")[0] ?? "";
}

function defaultDates() {
  const to = new Date();
  const from = new Date();
  from.setDate(from.getDate() - 30);
  return { from: toISODate(from), to: toISODate(to) };
}

// ─── Transaction list ─────────────────────────────────────────────────────────

function TransactionList({
  currency,
}: {
  currency: string;
}) {
  const token = useToken();
  const api = createApiClient(token);
  const dates = defaultDates();

  const [fromDate, setFromDate] = useState(dates.from);
  const [toDate, setToDate] = useState(dates.to);
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState<"all" | TransactionStatus>("all");

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["transactions", currency, fromDate, toDate, page],
    queryFn: () =>
      getTransactions(api, {
        currency,
        from_date: fromDate,
        to_date: toDate,
        per_page: 20,
        page,
      }),
    enabled: !!token && !!currency,
  });

  const allTransactions = data?.data?.transactions ?? [];
  const transactions =
    statusFilter === "all"
      ? allTransactions
      : allTransactions.filter((t) => t.status === statusFilter);
  const meta = data?.data?.meta;

  const statusFilters: { value: "all" | TransactionStatus; label: string }[] = [
    { value: "all", label: "All" },
    { value: "confirmed", label: "Confirmed" },
    { value: "pending", label: "Pending" },
  ];

  return (
    <div className="space-y-4">
      {/* Date range filter */}
      <div className="flex items-center gap-3 flex-wrap">
        <div className="flex items-center gap-2">
          <label className="text-xs text-muted-foreground">From</label>
          <input
            type="date"
            value={fromDate}
            onChange={(e) => { setFromDate(e.target.value); setPage(1); }}
            className="h-8 px-2 text-xs border border-border rounded-md bg-background focus:outline-none focus:ring-1 focus:ring-ring"
          />
        </div>
        <div className="flex items-center gap-2">
          <label className="text-xs text-muted-foreground">To</label>
          <input
            type="date"
            value={toDate}
            onChange={(e) => { setToDate(e.target.value); setPage(1); }}
            className="h-8 px-2 text-xs border border-border rounded-md bg-background focus:outline-none focus:ring-1 focus:ring-ring"
          />
        </div>
        <div className="flex items-center gap-1 rounded-md border border-border p-0.5">
          {statusFilters.map((f) => (
            <button
              key={f.value}
              type="button"
              onClick={() => { setStatusFilter(f.value); setPage(1); }}
              className={cn(
                "h-7 px-2.5 rounded text-xs font-medium transition-colors",
                statusFilter === f.value
                  ? "bg-black text-white"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <Skeleton />
      ) : isError ? (
        <div className="rounded-lg border border-border p-8 text-center space-y-2">
          <p className="text-sm text-muted-foreground">Failed to load transactions.</p>
          <button onClick={() => void refetch()} className="text-xs underline text-muted-foreground hover:text-foreground">
            Retry
          </button>
        </div>
      ) : transactions.length === 0 ? (
        <div className="text-center py-12 border border-border rounded-lg">
          <Receipt className="w-7 h-7 mx-auto text-muted-foreground mb-3" />
          <p className="text-sm font-medium">No transactions found</p>
          <p className="text-xs text-muted-foreground mt-1">
            {allTransactions.length > 0
              ? "Try a different status filter."
              : "Try adjusting the date range filter."}
          </p>
        </div>
      ) : (
        <div className="rounded-lg border border-border overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/30">
                <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground">Date</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground">Description</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground">SRN</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground">Counterparty</th>
                <th className="text-right px-4 py-3 text-xs font-medium text-muted-foreground">Amount</th>
                <th className="text-right px-4 py-3 text-xs font-medium text-muted-foreground">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {transactions.map((t: Transaction) => (
                <tr key={t.srn} className="hover:bg-muted/20 transition-colors">
                  <td className="px-4 py-3 text-xs text-muted-foreground whitespace-nowrap">
                    {formatDate(t.date, "medium", true)}
                  </td>
                  <td className="px-4 py-3 text-xs text-muted-foreground max-w-[180px] truncate">
                    {t.note || t.long_note || "—"}
                  </td>
                  <td className="px-4 py-3 text-xs font-mono text-muted-foreground">
                    {t.srn}
                  </td>
                  <td className="px-4 py-3 text-xs text-muted-foreground">
                    {t.counterparty ?? "—"}
                  </td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    <span
                      className={cn(
                        "text-sm font-medium flex items-center justify-end gap-1",
                        t.type === "credit" ? "text-foreground" : "text-foreground",
                      )}
                    >
                      {t.type === "credit" ? (
                        <ArrowDownLeft className="w-3.5 h-3.5 text-muted-foreground" />
                      ) : (
                        <ArrowUpRight className="w-3.5 h-3.5 text-muted-foreground" />
                      )}
                      {t.type === "credit" ? "+" : "−"}
                      {formatCurrency(t.amount, t.currency)}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <StatusBadge status={t.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {meta && meta.last_page > 1 && (
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>Page {meta.current_page} of {meta.last_page}</span>
          <div className="flex gap-2">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={meta.current_page === 1}
              className="px-3 py-1.5 border border-border rounded text-xs disabled:opacity-40 hover:bg-muted transition-colors"
            >
              Previous
            </button>
            <button
              onClick={() => setPage((p) => Math.min(meta.last_page, p + 1))}
              disabled={meta.current_page === meta.last_page}
              className="px-3 py-1.5 border border-border rounded text-xs disabled:opacity-40 hover:bg-muted transition-colors"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Main exported view ───────────────────────────────────────────────────────

export function TransactionsView() {
  const token = useToken();
  const api = createApiClient(token);
  const [activeCurrency, setActiveCurrency] = useState<string | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ["balance"],
    queryFn: () => getBalance(api),
    enabled: !!token,
  });

  const balances = Object.keys(data?.data?.balances ?? {});
  const currency = activeCurrency ?? balances[0] ?? null;

  if (isLoading) {
    return (
      <div className="space-y-4 mt-4">
        <div className="flex gap-2">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-8 w-16 rounded animate-shimmer bg-muted" />
          ))}
        </div>
        <Skeleton />
      </div>
    );
  }

  if (balances.length === 0) return null;

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-sm font-semibold">Transaction History</h2>
        <p className="text-xs text-muted-foreground mt-0.5">
          Recent account activity
        </p>
      </div>

      {/* Currency tabs */}
      <div className="flex gap-1 border-b border-border">
        {balances.map((currencyCode) => (
          <button
            key={currencyCode}
            onClick={() => setActiveCurrency(currencyCode)}
            className={cn(
              "px-3 py-2 text-xs font-medium transition-colors border-b-2 -mb-px",
              currency === currencyCode
                ? "border-black text-black"
                : "border-transparent text-muted-foreground hover:text-black",
            )}
          >
            {currencyCode}
          </button>
        ))}
      </div>

      {currency && <TransactionList currency={currency} />}
    </div>
  );
}
