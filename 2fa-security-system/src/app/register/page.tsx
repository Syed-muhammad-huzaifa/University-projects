import { redirect } from "next/navigation";
import { AuthShell } from "@/components/AuthShell";
import { RegisterForm } from "@/components/RegisterForm";
import { getVerifiedSessionUser } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function RegisterPage() {
  const session = await getVerifiedSessionUser();
  if (session) {
    redirect("/dashboard");
  }

  return (
    <AuthShell
      titleLeading="Create your"
      titleAccent="account."
      subtitle="Enter a username and password, then link your authenticator app."
      activeStep={1}
    >
      <RegisterForm />
    </AuthShell>
  );
}
