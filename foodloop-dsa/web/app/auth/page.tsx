import { redirect } from "next/navigation";
import { AuthView } from "@/components/AuthView";
import { getSessionUser, type UserRole } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function AuthPage({
  searchParams,
}: {
  searchParams: Promise<{ mode?: string; role?: string }>;
}) {
  const user = await getSessionUser();
  if (user) {
    redirect("/app");
  }

  const sp = await searchParams;
  const initialMode = sp.mode === "signup" ? "signup" : "login";
  const initialRole: UserRole =
    sp.role === "partner" || sp.role === "ngo" ? sp.role : "customer";

  return <AuthView initialMode={initialMode} initialRole={initialRole} />;
}
