import { redirect } from "next/navigation";
import { FoodLoopApp } from "@/components/FoodLoopApp";
import { getSessionUser } from "@/lib/auth";
import { runCppBridge } from "@/lib/cppBridge";
import { getDbStatus } from "@/lib/dbSync";
import { filterForUser } from "@/lib/roleView";

export const dynamic = "force-dynamic";

export default async function AppPortalPage() {
  const user = await getSessionUser();
  if (!user) {
    redirect("/auth?mode=login");
  }

  const snapshot = await runCppBridge(["--action", "snapshot"]);
  snapshot.dbStatus = await getDbStatus();

  return <FoodLoopApp initialData={filterForUser(snapshot, user)} currentUser={user} />;
}
