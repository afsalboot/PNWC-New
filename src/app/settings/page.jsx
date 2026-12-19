"use client";

import { Settings2 } from "lucide-react";
import { AppLayout, EmptyState } from "@/components/app/ui";

export default function SettingsPage() {
  return (
    <AppLayout activeView="Settings" loading={false}>
      <EmptyState icon={Settings2} title="Settings are coming soon" message="Workspace configuration options will appear here once they are finalised." />
    </AppLayout>
  );
}
