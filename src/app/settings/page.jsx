"use client";

import { ShieldAlert, ShieldCheck } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { AppLayout } from "@/components/app/ui";
import { FingerprintSetting } from "@/components/app/FingerprintLogin";
import { DeleteAccountSetting, SettingsCard } from "@/components/app/SettingsSections";
import { TeamManagement } from "@/components/app/TeamManagement";

export default function SettingsPage() {
  const { user, loading } = useAuth();

  return (
    <AppLayout activeView="Settings" title="Settings" loading={loading}>
      <div className="grid w-full max-w-4xl gap-4 sm:gap-5">
        <SettingsCard icon={ShieldCheck} title="Sign-in" subtitle="How you sign in to PNWC on this device.">
          <FingerprintSetting user={user} />
        </SettingsCard>

        {user?.role === "super_admin" && <TeamManagement currentUser={user} />}

        <SettingsCard icon={ShieldAlert} title="Danger zone" subtitle="Actions here can't be undone." tone="danger">
          <DeleteAccountSetting user={user} />
        </SettingsCard>
      </div>
    </AppLayout>
  );
}
