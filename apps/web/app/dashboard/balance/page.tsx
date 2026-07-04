import type { Metadata } from "next";
import { BalanceView } from "@/components/dashboard/BalanceView";
import { TransactionsView } from "@/components/dashboard/TransactionsView";

export const metadata: Metadata = { title: "Balance" };

export default function BalancePage() {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-lg font-semibold">Balance</h1>
        <p className="text-sm text-muted-foreground">
          Your multi-currency account balances
        </p>
      </div>
      <BalanceView />
      <div className="border-t border-border pt-6">
        <TransactionsView />
      </div>
    </div>
  );
}
