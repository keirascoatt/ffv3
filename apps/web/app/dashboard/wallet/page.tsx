import type { Metadata } from "next";
import { WalletView } from "@/components/dashboard/WalletView";

export const metadata: Metadata = { title: "Wallet" };

export default function WalletPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-lg font-semibold">Wallet</h1>
        <p className="text-sm text-muted-foreground">
          Request and manage your Finsaint wallet.
        </p>
      </div>
      <WalletView />
    </div>
  );
}
