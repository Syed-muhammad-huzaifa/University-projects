import { redirect } from "next/navigation";
import { AuthShell } from "@/components/AuthShell";
import { LoginForm } from "@/components/LoginForm";
import { getVerifiedSessionUser } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ setup?: string; loggedOut?: string }>;
}) {
  const session = await getVerifiedSessionUser();
  if (session) {
    redirect("/dashboard");
  }

  const params = await searchParams;

  return (
    <AuthShell
      titleLeading="Welcome"
      titleAccent="back."
      subtitle="Enter your username and password to continue to 2FA."
      activeStep={1}
    >
      <LoginForm
        setupComplete={params.setup === "complete"}
        loggedOut={params.loggedOut === "1"}
      />
    </AuthShell>
  );
}
