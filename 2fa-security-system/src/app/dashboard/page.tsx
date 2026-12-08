import { redirect } from "next/navigation";
import { DashboardClient } from "@/components/DashboardClient";
import { getRecentAuthLogs } from "@/lib/db";
import { getVerifiedSessionUser } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const user = await getVerifiedSessionUser();
  if (!user) {
    redirect("/login");
  }

  const logs = await getRecentAuthLogs(user.id, 15);

  return (
    <DashboardClient
      user={{
        id: user.id,
        username: user.username,
        passwordHash: user.password_hash,
        totpVerified: user.totp_verified === 1,
        createdAt: user.created_at,
        lastLoginAt: user.last_login_at,
      }}
      logs={logs}
    />
  );
}
