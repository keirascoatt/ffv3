import type { Metadata } from "next";
import { KycView } from "@/components/dashboard/KycView";

export const metadata: Metadata = { title: "KYC Verification" };

export default function Page() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-lg font-semibold">Identity Verification</h1>
        <p className="text-sm text-muted-foreground">
          Complete your identity verification to unlock all features.
        </p>
      </div>
      <KycView />
    </div>
  );
}
