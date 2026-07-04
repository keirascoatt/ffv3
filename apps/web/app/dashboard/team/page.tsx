import type { Metadata } from "next";
import { TeamView } from "@/components/dashboard/TeamView";

export const metadata: Metadata = { title: "Team" };

export default function TeamPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-lg font-semibold">Team</h1>
        <p className="text-sm text-muted-foreground">
          Manage members and roles
        </p>
      </div>
      <TeamView />
    </div>
  );
}
