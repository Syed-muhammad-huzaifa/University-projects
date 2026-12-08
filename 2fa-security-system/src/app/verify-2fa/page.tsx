import { redirect } from "next/navigation";
import { AuthShell } from "@/components/AuthShell";
import { Verify2faClient } from "@/components/Verify2faClient";
import { findUserById } from "@/lib/db";
import { getPending2faSession, getVerifiedSessionUser } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function Verify2faPage() {
  const session = await getVerifiedSessionUser();
  if (session) {
    redirect("/dashboard");
  }

  const pending = await getPending2faSession();
  if (!pending) {
    redirect("/login");
  }

  const user = await findUserById(pending.userId);
  if (!user || user.totp_verified !== 1) {
    redirect("/login");
  }

  return (
    <AuthShell
      titleLeading="Verify your"
      titleAccent="identity."
      subtitle="Enter the 6-digit code from your authenticator app."
      activeStep={2}
    >
      <Verify2faClient username={pending.username} />
    </AuthShell>
  );
}
