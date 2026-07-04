import type { Metadata } from "next";
import { TransfersView } from "@/components/dashboard/TransfersView";

export const metadata: Metadata = { title: "Transfers" };

export default function TransfersPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-lg font-semibold">Transfers</h1>
        <p className="text-sm text-muted-foreground">
          Send money and view transfer history
        </p>
      </div>
      <TransfersView />
    </div>
  );
}
