import { LandingPage } from "@/components/LandingPage";
import { getSessionUser } from "@/lib/auth";
import { runCppBridge } from "@/lib/cppBridge";
import type { FoodRecord, WasteReport } from "@/lib/types";

export const dynamic = "force-dynamic";

const EMPTY_REPORT = {
  totalServingsDelivered: 0,
  totalCustomerSavings: 0,
  rescueRatePercent: 0,
} as WasteReport;

export default async function Home() {
  const user = await getSessionUser();

  let featuredDeals: FoodRecord[] = [];
  let wasteReport = EMPTY_REPORT;
  try {
    const snapshot = await runCppBridge(["--action", "snapshot"]);
    // Public page: only listing info, never buyer names or pickup codes.
    featuredDeals = snapshot.foods
      .filter((f) => (f.status === "Pending" || f.status === "Failed") && f.quantity > 0 && f.expiryHoursLeft > 0)
      .map((f) => ({ ...f, buyerName: "", pickupCode: "" }));
    wasteReport = snapshot.wasteReport;
  } catch (err) {
    console.error("[home] engine unavailable:", err);
  }

  return <LandingPage user={user} featuredDeals={featuredDeals} wasteReport={wasteReport} />;
}
