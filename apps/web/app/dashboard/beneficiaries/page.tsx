import type { Metadata } from "next";
import { BeneficiariesView } from "@/components/dashboard/BeneficiariesView";

export const metadata: Metadata = { title: "Beneficiaries" };

export default function BeneficiariesPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-lg font-semibold">Beneficiaries</h1>
        <p className="text-sm text-muted-foreground">
          Manage your transfer recipients
        </p>
      </div>
      <BeneficiariesView />
    </div>
  );
}
