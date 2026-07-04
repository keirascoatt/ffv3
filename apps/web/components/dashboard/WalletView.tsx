"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Loader2, CreditCard, CheckCircle2, Clock } from "lucide-react";
import { createApiClient, getWalletStatus, requestWallet } from "@finsaint/core";
import { useToken } from "@finsaint/auth/context";
import { cn } from "@/lib/utils";

export function WalletView() {
  const token = useToken();
  const api = createApiClient(token);
  const qc = useQueryClient();

  const { data: walletData, isLoading } = useQuery({
    queryKey: ["wallet-status"],
    queryFn: () => getWalletStatus(api),
    enabled: !!token,
  });

  const requestMutation = useMutation({
    mutationFn: () => requestWallet(api),
    onSuccess: (data) => {
      toast.success(data.message ?? "Wallet request submitted");
      void qc.invalidateQueries({ queryKey: ["wallet-status"] });
    },
    onError: (err: unknown) => {
      toast.error(err instanceof Error ? err.message : "Request failed");
    },
  });

  if (isLoading) {
    return (
      <div className="max-w-sm space-y-4 animate-shimmer">
        <div className="h-24 w-full bg-muted rounded-lg" />
        <div className="h-11 w-36 bg-muted rounded-md" />
      </div>
    );
  }

  const status = walletData?.data;
  const isRequested = status?.is_wallet_requested ?? false;
  const isAssigned = status?.is_wallet_assigned ?? false;

  return (
    <div className="max-w-sm space-y-6">
      <div className="rounded-lg border border-border p-6 space-y-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full border border-border flex items-center justify-center">
            <CreditCard className="w-5 h-5 text-muted-foreground" />
          </div>
          <div>
            <p className="text-sm font-medium">Finsaint Wallet</p>
            <p className="text-xs text-muted-foreground">
              {isAssigned
                ? "Your wallet is active"
                : isRequested
                ? "Request under review"
                : "Not yet requested"}
            </p>
          </div>
          <div className="ml-auto">
            {isAssigned ? (
              <CheckCircle2 className="w-5 h-5 text-green-600" />
            ) : isRequested ? (
              <Clock className="w-5 h-5 text-yellow-500" />
            ) : null}
          </div>
        </div>

        {isAssigned && (
          <p className="text-xs text-muted-foreground">
            Your wallet has been assigned. Contact support for wallet details.
          </p>
        )}

        {isRequested && !isAssigned && (
          <p className="text-xs text-muted-foreground">
            Your wallet request is being processed. You&apos;ll be notified once it&apos;s assigned.
          </p>
        )}

        {!isRequested && !isAssigned && (
          <>
            <p className="text-xs text-muted-foreground">
              Request a Finsaint wallet to send and receive funds directly. This is a one-time request.
            </p>
            <button
              onClick={() => requestMutation.mutate()}
              disabled={requestMutation.isPending}
              className={cn(
                "w-full h-11 bg-black text-white rounded-md text-sm font-medium",
                "transition-opacity hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed",
                "flex items-center justify-center gap-2",
              )}
            >
              {requestMutation.isPending && <Loader2 className="w-4 h-4 animate-spin" />}
              Request wallet
            </button>
          </>
        )}
      </div>
    </div>
  );
}
