import { redirect } from "next/navigation";
import { AuthShell } from "@/components/AuthShell";
import { Setup2faClient } from "@/components/Setup2faClient";
import { findUserById } from "@/lib/db";
import { getSetup2faSession } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function Setup2faPage() {
  const setupSession = await getSetup2faSession();
  if (!setupSession) {
    redirect("/login");
  }

  const user = await findUserById(setupSession.userId);
  if (!user || user.totp_verified === 1) {
    redirect("/login");
  }

  return (
    <AuthShell
      titleLeading="Pair your"
      titleAccent="device."
      subtitle="Scan the QR code with your authenticator app and confirm the 6-digit code."
      activeStep={2}
    >
      <Setup2faClient />
    </AuthShell>
  );
}
