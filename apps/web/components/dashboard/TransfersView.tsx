"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import {
  ArrowRight,
  Loader2,
  CheckCircle2,
  ChevronRight,
  RefreshCw,
  ArrowLeftRight,
} from "lucide-react";
import {
  createApiClient,
  getBeneficiaries,
  getTransferOptions,
  getTransferMethods,
  calculateTransferFee,
  createTransfer,
  getTransfers,
} from "@finsaint/core";
import { getBeneficiaryName, getDefaultAccount } from "@finsaint/core";
import type {
  Beneficiary,
  TransferMethod,
  TransferDetails,
  CreateTransferRequest,
} from "@finsaint/core";
import { useToken } from "@finsaint/auth/context";
import { cn, formatCurrency, formatDate } from "@/lib/utils";

// ─── Shared Inputs ───────────────────────────────────────────────────────────

const inputClass = (hasError?: boolean) =>
  cn(
    "w-full h-11 px-3 text-sm border rounded-md bg-background",
    "focus:outline-none focus:ring-2 focus:ring-ring placeholder:text-muted-foreground",
    hasError ? "border-destructive" : "border-border",
  );

// ─── Status Badge ────────────────────────────────────────────────────────────

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    completed: "bg-black text-white",
    failed: "border border-red-500 text-red-600",
    rejected: "border border-red-500 text-red-600",
    pending: "border border-border text-muted-foreground",
    processing: "border border-border text-muted-foreground",
    cancelled: "border border-border text-muted-foreground",
  };
  const key = status.toLowerCase();
  return (
    <span
      className={cn(
        "inline-flex items-center px-2 py-0.5 rounded text-[10px] font-medium uppercase tracking-wide",
        styles[key] ?? "border border-border text-muted-foreground",
      )}
    >
      {status}
    </span>
  );
}

// ─── Transfer History ─────────────────────────────────────────────────────────

function TransferHistorySkeleton() {
  return (
    <div className="space-y-2">
      {Array.from({ length: 5 }).map((_, i) => (
        <div key={i} className="h-14 rounded-lg border border-border animate-shimmer bg-muted" />
      ))}
    </div>
  );
}

function TransferHistory() {
  const token = useToken();
  const api = createApiClient(token);
  const [page, setPage] = useState(1);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["transfers", page],
    queryFn: () => getTransfers(api, { page, per_page: 15 }),
    enabled: !!token,
  });

  if (isLoading) return <TransferHistorySkeleton />;

  if (isError) {
    return (
      <div className="text-center py-16 border border-border rounded-lg space-y-2">
        <p className="text-sm text-muted-foreground">Failed to load transfers.</p>
        <button onClick={() => void refetch()} className="text-xs underline text-muted-foreground hover:text-foreground">
          Retry
        </button>
      </div>
    );
  }

  const transfers = data?.data?.my_transactions?.data ?? [];
  const meta = data?.data?.my_transactions;

  if (transfers.length === 0) {
    return (
      <div className="text-center py-16 border border-border rounded-lg">
        <ArrowLeftRight className="w-8 h-8 mx-auto text-muted-foreground mb-3" />
        <p className="text-sm font-medium">No transfers yet</p>
        <p className="text-xs text-muted-foreground mt-1">
          Your transfer history will appear here.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-border overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-muted/30">
              <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground">Date</th>
              <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground">Reference</th>
              <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground">Beneficiary</th>
              <th className="text-right px-4 py-3 text-xs font-medium text-muted-foreground">Amount</th>
              <th className="text-right px-4 py-3 text-xs font-medium text-muted-foreground">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {transfers.map((t: TransferDetails) => (
              <tr key={t.id} className="hover:bg-muted/20 transition-colors">
                <td className="px-4 py-3 text-xs text-muted-foreground">
                  {formatDate(t.created_at, "short")}
                </td>
                <td className="px-4 py-3 text-xs font-mono text-muted-foreground">
                  {t.reference}
                </td>
                <td className="px-4 py-3 text-sm font-medium">
                  {t.recipient_name ?? "—"}
                </td>
                <td className="px-4 py-3 text-sm text-right">
                  {formatCurrency(t.send_amount, t.from_currency)}
                </td>
                <td className="px-4 py-3 text-right">
                  <StatusBadge status={t.status_label} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {meta && meta.last_page > 1 && (
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>
            Page {meta.current_page} of {meta.last_page}
          </span>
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

// ─── New Transfer Form ────────────────────────────────────────────────────────

type TransferType = "internal" | "domestic" | "international";
type TransferStep = 1 | 2 | 3 | 4 | 5 | 6;

const transferFormSchema = z.object({
  type: z.enum(["internal", "domestic", "international"]),
  beneficiary_id: z.string().min(1, "Select a beneficiary"),
  transfer_amount: z.string().min(1, "Amount is required"),
  transfer_currency: z.string().min(1, "Currency is required"),
  source_currency: z.string().min(1, "Source currency is required"),
  transfer_method: z.string().min(1, "Method is required"),
  reason: z.string().min(1, "Reason is required"),
});

type TransferFormValues = z.infer<typeof transferFormSchema>;

function NewTransfer({ onComplete }: { onComplete: () => void }) {
  const token = useToken();
  const api = createApiClient(token);
  const qc = useQueryClient();

  const [step, setStep] = useState<TransferStep>(1);
  const [transferType, setTransferType] = useState<TransferType>("domestic");
  const [successRef, setSuccessRef] = useState("");

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    getValues,
    formState: { errors },
  } = useForm<TransferFormValues>({
    resolver: zodResolver(transferFormSchema),
    defaultValues: { type: "domestic" },
  });

  const watchedAmount = watch("transfer_amount");
  const watchedCurrency = watch("transfer_currency");
  const watchedSourceCurrency = watch("source_currency");
  const watchedMethod = watch("transfer_method");

  // Step 1: Type options
  const { data: optionsData, isLoading: optionsLoading } = useQuery({
    queryKey: ["transfer-options", transferType],
    queryFn: () => getTransferOptions(api, transferType),
    enabled: !!token && step >= 2,
  });

  // Step 2: Beneficiaries
  const { data: benData, isLoading: benLoading } = useQuery({
    queryKey: ["beneficiaries-select"],
    queryFn: () => getBeneficiaries(api, { per_page: 50 }),
    enabled: !!token && step >= 2,
  });

  // Step 3: Methods
  const { data: methodsData, isLoading: methodsLoading } = useQuery({
    queryKey: ["transfer-methods", transferType],
    queryFn: () => getTransferMethods(api, transferType),
    enabled: !!token && step >= 3,
  });

  // Step 4: Fee calculation
  const canCalculate =
    !!watchedAmount && !!watchedCurrency && !!watchedSourceCurrency && !!watchedMethod;

  const { data: feeData, isLoading: feeLoading, refetch: refetchFee } = useQuery({
    queryKey: [
      "transfer-fee",
      watchedAmount,
      watchedCurrency,
      watchedSourceCurrency,
      watchedMethod,
      transferType,
    ],
    queryFn: () =>
      calculateTransferFee(api, {
        amount: watchedAmount,
        from_currency: watchedSourceCurrency,
        to_currency: watchedCurrency,
        method_id: watchedMethod,
        type: transferType,
      }),
    enabled: !!token && step === 4 && canCalculate,
  });

  // Step 5: Create transfer
  const createMutation = useMutation({
    mutationFn: () => {
      const values = getValues();
      return createTransfer(api, {
        beneficiary_id: values.beneficiary_id,
        transfer_amount: values.transfer_amount,
        transfer_currency: values.transfer_currency,
        source_currency: values.source_currency,
        // Backend expects the method slug (e.g. "swift"), not the numeric portal_transfer_methods id.
        transfer_method: (selectedMethod?.name.toLowerCase() ??
          values.transfer_method) as CreateTransferRequest["transfer_method"],
        reason: values.reason,
        request_id: crypto.randomUUID(),
      });
    },
    onSuccess: (res) => {
      setSuccessRef(res.data.transaction_key);
      setStep(6);
      void qc.invalidateQueries({ queryKey: ["transfers"] });
    },
    onError: (err: unknown) => {
      toast.error(err instanceof Error ? err.message : "Transfer failed");
    },
  });

  const types: { value: TransferType; label: string; desc: string }[] = [
    { value: "internal", label: "Internal", desc: "Between your own accounts" },
    { value: "domestic", label: "Domestic", desc: "Within your country" },
    { value: "international", label: "International", desc: "Cross-border transfer" },
  ];

  const beneficiaries = benData?.data?.data ?? [];
  const methods = methodsData?.data ?? [];
  const options = optionsData?.data;
  const currencies = options?.currencies ?? [];
  const fee = feeData?.data;

  const filteredBeneficiaries = beneficiaries.filter(
    (b: Beneficiary) => b.type === transferType,
  );

  const selectedMethod = methods.find(
    (m: TransferMethod) => String(m.id) === watchedMethod,
  );

  // Step 6: Success
  if (step === 6) {
    return (
      <div className="text-center space-y-4 py-8">
        <div className="mx-auto w-12 h-12 rounded-full bg-black flex items-center justify-center">
          <CheckCircle2 className="w-6 h-6 text-white" />
        </div>
        <div>
          <h2 className="text-base font-semibold">Transfer submitted</h2>
          <p className="text-sm text-muted-foreground mt-1">
            Reference:{" "}
            <span className="font-mono font-medium text-foreground">{successRef}</span>
          </p>
        </div>
        <button
          onClick={onComplete}
          className="px-6 h-10 rounded-md bg-black text-white text-sm font-medium hover:opacity-90 transition-opacity"
        >
          Done
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-lg space-y-6">
      {/* Step indicator */}
      <div className="flex items-center gap-1">
        {[1, 2, 3, 4, 5].map((n) => (
          <div key={n} className="flex items-center gap-1">
            <div
              className={cn(
                "w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-medium",
                step > n
                  ? "bg-black text-white"
                  : step === n
                    ? "border border-black text-black"
                    : "border border-border text-muted-foreground",
              )}
            >
              {step > n ? "✓" : n}
            </div>
            {n < 5 && (
              <div className={cn("w-6 h-px", step > n ? "bg-black" : "bg-border")} />
            )}
          </div>
        ))}
        <span className="ml-2 text-xs text-muted-foreground">
          Step {Math.min(step, 5)} of 5
        </span>
      </div>

      {/* Step 1: Type selection */}
      {step === 1 && (
        <div className="space-y-3">
          <h2 className="text-sm font-medium">Select transfer type</h2>
          {types.map((t) => (
            <button
              key={t.value}
              onClick={() => {
                setTransferType(t.value);
                setValue("type", t.value);
                setStep(2);
              }}
              className={cn(
                "w-full flex items-center justify-between p-4 rounded-lg border text-left transition-colors",
                transferType === t.value
                  ? "border-black"
                  : "border-border hover:border-black/50",
              )}
            >
              <div>
                <p className="text-sm font-medium">{t.label}</p>
                <p className="text-xs text-muted-foreground mt-0.5">{t.desc}</p>
              </div>
              <ChevronRight className="w-4 h-4 text-muted-foreground" />
            </button>
          ))}
        </div>
      )}

      {/* Step 2: Beneficiary selection */}
      {step === 2 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-medium">Select beneficiary</h2>
            <button
              onClick={() => setStep(1)}
              className="text-xs text-muted-foreground hover:text-foreground"
            >
              Back
            </button>
          </div>

          {benLoading ? (
            <div className="space-y-2">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="h-16 rounded-lg border border-border animate-shimmer bg-muted" />
              ))}
            </div>
          ) : filteredBeneficiaries.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-8">
              No beneficiaries found for this transfer type. Add one first.
            </p>
          ) : (
            <div className="space-y-2">
              {filteredBeneficiaries.map((b: Beneficiary) => {
                const account = getDefaultAccount(b);
                return (
                  <button
                    key={b.id}
                    onClick={() => {
                      setValue("beneficiary_id", String(b.id));
                      if (account?.currency) {
                        setValue("transfer_currency", account.currency.toUpperCase());
                      }
                      setStep(3);
                    }}
                    className="w-full flex items-center justify-between p-4 rounded-lg border border-border hover:border-black/50 text-left transition-colors"
                  >
                    <div>
                      <p className="text-sm font-medium">{getBeneficiaryName(b)}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {account?.account_number ?? "—"}
                        {account?.bank_name ? ` · ${account.bank_name}` : ""}
                      </p>
                    </div>
                    <span className="text-[10px] font-medium text-muted-foreground uppercase border border-border rounded px-1.5 py-0.5">
                      {b.type}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Step 3: Amount & Method */}
      {step === 3 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-medium">Amount & method</h2>
            <button
              onClick={() => setStep(2)}
              className="text-xs text-muted-foreground hover:text-foreground"
            >
              Back
            </button>
          </div>

          {/* Amount */}
          <div className="space-y-1.5">
            <label className="text-xs font-medium">Amount</label>
            <input
              {...register("transfer_amount")}
              type="number"
              placeholder="0.00"
              min="0"
              step="0.01"
              className={inputClass(!!errors.transfer_amount)}
            />
            {errors.transfer_amount && (
              <p className="text-xs text-destructive">{errors.transfer_amount.message}</p>
            )}
          </div>

          {/* Source currency */}
          <div className="space-y-1.5">
            <label className="text-xs font-medium">Source currency</label>
            <input
              {...register("source_currency")}
              placeholder="USD"
              className={inputClass(!!errors.source_currency)}
            />
          </div>

          {/* Target currency */}
          {currencies.length > 0 ? (
            <div className="space-y-1.5">
              <label className="text-xs font-medium">Transfer currency</label>
              <select
                {...register("transfer_currency")}
                className={cn(inputClass(!!errors.transfer_currency), "appearance-none")}
              >
                <option value="">Select currency</option>
                {currencies.map((c: string) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
          ) : (
            <div className="space-y-1.5">
              <label className="text-xs font-medium">Transfer currency</label>
              <input
                {...register("transfer_currency")}
                placeholder="USD"
                className={inputClass(!!errors.transfer_currency)}
              />
            </div>
          )}

          {/* Method */}
          {methodsLoading ? (
            <div className="h-11 rounded-lg border border-border animate-shimmer bg-muted" />
          ) : (
            <div className="space-y-1.5">
              <label className="text-xs font-medium">Transfer method</label>
              <select
                {...register("transfer_method")}
                className={cn(inputClass(!!errors.transfer_method), "appearance-none")}
              >
                <option value="">Select method</option>
                {methods.map((m: TransferMethod) => (
                  <option key={m.id} value={String(m.id)}>
                    {m.name} {m.description ? `— ${m.description}` : ""}
                  </option>
                ))}
              </select>
              {errors.transfer_method && (
                <p className="text-xs text-destructive">{errors.transfer_method.message}</p>
              )}
            </div>
          )}

          {/* Reason */}
          <div className="space-y-1.5">
            <label className="text-xs font-medium">Reason</label>
            <input
              {...register("reason")}
              placeholder="e.g. Invoice payment"
              className={inputClass(!!errors.reason)}
            />
            {errors.reason && (
              <p className="text-xs text-destructive">{errors.reason.message}</p>
            )}
          </div>

          <button
            onClick={() => setStep(4)}
            disabled={!watchedAmount || !watchedMethod}
            className={cn(
              "w-full h-11 rounded-md bg-black text-white text-sm font-medium",
              "transition-opacity hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed",
              "flex items-center justify-center gap-2",
            )}
          >
            Preview fees
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Step 4: Fee preview */}
      {step === 4 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-medium">Transfer summary</h2>
            <button
              onClick={() => setStep(3)}
              className="text-xs text-muted-foreground hover:text-foreground"
            >
              Back
            </button>
          </div>

          {feeLoading ? (
            <div className="space-y-2">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-8 rounded border border-border animate-shimmer bg-muted" />
              ))}
            </div>
          ) : fee ? (
            <div className="rounded-lg border border-border divide-y divide-border">
              <div className="flex justify-between px-4 py-3">
                <span className="text-sm text-muted-foreground">Transfer amount</span>
                <span className="text-sm font-medium">
                  {formatCurrency(watchedAmount, watchedCurrency)}
                </span>
              </div>
              <div className="flex justify-between px-4 py-3">
                <span className="text-sm text-muted-foreground">Fee</span>
                <span className="text-sm font-medium">
                  {formatCurrency(fee.fee, fee.from_currency)}
                </span>
              </div>
              {fee.rate_label && (
                <div className="flex justify-between px-4 py-3">
                  <span className="text-sm text-muted-foreground">Exchange rate</span>
                  <span className="text-sm font-medium">{fee.rate_label}</span>
                </div>
              )}
              <div className="flex justify-between px-4 py-3">
                <span className="text-sm text-muted-foreground">Recipient gets</span>
                <span className="text-sm font-medium">
                  {formatCurrency(fee.recipient_gets, fee.to_currency)}
                </span>
              </div>
              <div className="flex justify-between px-4 py-3 bg-muted/30">
                <span className="text-sm font-semibold">Total debit</span>
                <span className="text-sm font-semibold">
                  {formatCurrency(fee.send_amount + fee.fee, fee.from_currency)}
                </span>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-2 text-sm text-muted-foreground py-4">
              <button
                onClick={() => void refetchFee()}
                className="flex items-center gap-1 text-xs underline"
              >
                <RefreshCw className="w-3 h-3" /> Retry calculation
              </button>
            </div>
          )}

          <button
            onClick={() => setStep(5)}
            disabled={!fee}
            className={cn(
              "w-full h-11 rounded-md bg-black text-white text-sm font-medium",
              "transition-opacity hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed",
              "flex items-center justify-center gap-2",
            )}
          >
            Confirm & send
          </button>
        </div>
      )}

      {/* Step 5: Confirm */}
      {step === 5 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-medium">Confirm transfer</h2>
            <button
              onClick={() => setStep(4)}
              className="text-xs text-muted-foreground hover:text-foreground"
            >
              Back
            </button>
          </div>

          <div className="rounded-lg border border-border p-4 space-y-2">
            <p className="text-xs text-muted-foreground">
              Type: <span className="text-foreground font-medium capitalize">{transferType}</span>
            </p>
            <p className="text-xs text-muted-foreground">
              Amount:{" "}
              <span className="text-foreground font-medium">
                {watchedAmount} {watchedCurrency}
              </span>
            </p>
            {fee && (
              <p className="text-xs text-muted-foreground">
                Total:{" "}
                <span className="text-foreground font-medium">
                  {formatCurrency(fee.send_amount + fee.fee, fee.from_currency)}
                </span>
              </p>
            )}
          </div>

          <button
            onClick={() => createMutation.mutate()}
            disabled={createMutation.isPending}
            className={cn(
              "w-full h-11 rounded-md bg-black text-white text-sm font-medium",
              "transition-opacity hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed",
              "flex items-center justify-center gap-2",
            )}
          >
            {createMutation.isPending && <Loader2 className="w-4 h-4 animate-spin" />}
            Submit transfer
          </button>
        </div>
      )}
    </div>
  );
}

// ─── Main View ───────────────────────────────────────────────────────────────

export function TransfersView() {
  const [tab, setTab] = useState<"new" | "history">("new");
  const [key, setKey] = useState(0); // reset new transfer form

  return (
    <div className="space-y-6">
      {/* Tabs */}
      <div className="flex gap-1 border-b border-border">
        {(["new", "history"] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={cn(
              "px-4 py-2.5 text-sm font-medium capitalize transition-colors border-b-2 -mb-px",
              tab === t
                ? "border-black text-black"
                : "border-transparent text-muted-foreground hover:text-black",
            )}
          >
            {t === "new" ? "New Transfer" : "History"}
          </button>
        ))}
      </div>

      {tab === "new" ? (
        <NewTransfer
          key={key}
          onComplete={() => {
            setTab("history");
            setKey((k) => k + 1);
          }}
        />
      ) : (
        <TransferHistory />
      )}
    </div>
  );
}
