"use client";

import type {
  FoodRecord,
  FoodRequest,
  OrderRecord,
  OrganizationRecord,
  WasteReport,
} from "@/lib/types";
import { RotateCcw } from "lucide-react";
import { MetricCard } from "@/components/ui/MetricCard";
import { ShelterDispatchPanel } from "./portal/ShelterDispatchPanel";

interface Props {
  foods: FoodRecord[];
  organizations: OrganizationRecord[];
  orders: OrderRecord[];
  pendingRequests: FoodRequest[];
  wasteReport: WasteReport;
  orgName: string;
  busy: boolean;
  onRunAction: (action: string, payload?: Record<string, string | number>) => Promise<void>;
}

/** The shelter's page: ask for food, then confirm when it arrives. */
export function WelfareImpactView({
  foods,
  organizations,
  orders,
  pendingRequests,
  wasteReport,
  orgName,
  busy,
  onRunAction,
}: Props) {
  const foodMap = new Map(foods.map((f) => [f.foodId, f]));
  const myOrg = organizations.find((o) => o.name.toLowerCase() === orgName.toLowerCase());

  const availableBoxCount = foods.reduce(
    (sum, f) => (f.status === "Pending" || f.status === "Failed" ? sum + f.quantity : sum),
    0
  );
  const myRequests = pendingRequests.filter((r) => r.orgId === myOrg?.orgId);
  const onTheWay = orders.filter(
    (o) => o.orgId > 0 && o.orgId === myOrg?.orgId && o.status === "Assigned"
  );

  return (
    <div className="space-y-6">
      <section className="rounded-[28px] bg-white p-5 shadow-sm">
        <h2 className="text-lg font-extrabold text-[#07261d]">{orgName || "My shelter"}</h2>
        <p className="text-xs text-slate-500">
          Ask for food. Unsold boxes from stores are sent to you.
        </p>
      </section>

      <section className="grid gap-4 sm:grid-cols-3">
        <MetricCard label="Boxes up for grabs" value={availableBoxCount} highlight="forest" />
        <MetricCard label="My waiting requests" value={myRequests.length} highlight="amber" />
        <MetricCard
          label="Meals received (all shelters)"
          value={wasteReport.totalServingsDelivered}
          highlight="emerald"
        />
      </section>

      <ShelterDispatchPanel
        myOrg={myOrg}
        requests={myRequests}
        onTheWay={onTheWay}
        availableBoxCount={availableBoxCount}
        foodMap={foodMap}
        busy={busy}
        onRunAction={onRunAction}
      />

      <div className="text-center">
        <button
          disabled={busy}
          onClick={() => {
            if (window.confirm("Reset all demo data? This replaces every box and order.")) {
              onRunAction("load-sample");
            }
          }}
          className="inline-flex items-center gap-1 text-xs font-semibold text-slate-400 hover:text-slate-700"
        >
          <RotateCcw className="h-3 w-3" /> Reset demo data
        </button>
      </div>
    </div>
  );
}
