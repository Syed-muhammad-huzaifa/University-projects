"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { AuthUser } from "@/lib/auth";
import type { FoodLoopSnapshot, FoodRecord } from "@/lib/types";
import { CheckCircle2, Database, XCircle } from "lucide-react";
import { SidebarNav, type AppTab } from "./ui/SidebarNav";
import { MarketplaceView } from "./MarketplaceView";
import { OrdersView } from "./OrdersView";
import { PartnerPortalView } from "./PartnerPortalView";
import { WelfareImpactView } from "./WelfareImpactView";
import { ReserveModal } from "./ReserveModal";

interface Props {
  initialData: FoodLoopSnapshot;
  currentUser: AuthUser;
}

export function FoodLoopApp({ initialData, currentUser }: Props) {
  const router = useRouter();
  const initialTab: AppTab =
    currentUser.role === "partner"
      ? "partner"
      : currentUser.role === "ngo"
        ? "welfare"
        : "marketplace";

  const [data, setData] = useState<FoodLoopSnapshot>(initialData);
  const [activeTab, setActiveTab] = useState<AppTab>(initialTab);
  const [buyerName, setBuyerName] = useState(currentUser.name);
  const [buyerArea, setBuyerArea] = useState(currentUser.area || "Clifton");
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<{ ok: boolean; text: string } | null>(null);
  const [reserveTarget, setReserveTarget] = useState<FoodRecord | null>(null);
  const [sortedOverride, setSortedOverride] = useState<FoodRecord[] | null>(null);

  // Messages disappear on their own after a few seconds
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 5000);
    return () => clearTimeout(t);
  }, [toast]);

  const runAction = useCallback(
    async (action: string, payload?: Record<string, string | number>) => {
      setBusy(true);
      try {
        const res = await fetch("/api/foodloop", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action, payload }),
        });
        if (res.status === 401) {
          router.push("/auth?mode=login");
          return;
        }
        const json = (await res.json()) as FoodLoopSnapshot;
        if (json.foods) setData(json);

        if (json.actionResult && "records" in json.actionResult) {
          setSortedOverride(json.actionResult.records);
        } else {
          setSortedOverride(null);
          setToast({ ok: json.ok, text: json.message });
        }
      } catch (err) {
        setToast({
          ok: false,
          text: err instanceof Error ? err.message : "Something went wrong",
        });
      } finally {
        setBusy(false);
      }
    },
    [router]
  );

  async function handleLogout() {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {
      // Redirect home even if network request fails
    }
    router.push("/");
    router.refresh();
  }

  const activePassesCount = (data.orders || []).filter(
    (o) => o.status === "Assigned"
  ).length;

  return (
    <div className="min-h-screen bg-[#f6f7f4] text-slate-900 lg:flex">
      <SidebarNav
        activeTab={activeTab}
        onSelectTab={(tab) => {
          setActiveTab(tab);
          setToast(null);
        }}
        activePassesCount={activePassesCount}
        currentUser={currentUser}
        wasteReport={data.wasteReport}
        onLogout={handleLogout}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <main className="mx-auto w-full max-w-6xl flex-1 space-y-6 px-4 py-6 sm:px-8">
          {toast && (
            <div
              className={`flex items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-xs font-medium shadow-xs ${
                toast.ok
                  ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                  : "border-rose-200 bg-rose-50 text-rose-900"
              }`}
            >
              <div className="flex items-center gap-2">
                {toast.ok ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                ) : (
                  <XCircle className="h-4 w-4 shrink-0 text-rose-600" />
                )}
                <span>{toast.text}</span>
              </div>
              <button
                onClick={() => setToast(null)}
                className="text-slate-500 hover:text-slate-900"
              >
                Close
              </button>
            </div>
          )}

          {activeTab === "marketplace" && (
            <MarketplaceView
              foods={data.foods}
              wasteReport={data.wasteReport}
              buyerArea={buyerArea}
              onAreaChange={(area) => setBuyerArea(area)}
              busy={busy}
              onReserveClick={(food) => setReserveTarget(food)}
              onSortRequest={(field) => runAction("sort", { field })}
              onSearchRequest={(query) =>
                runAction("search-linear", { field: "name", query })
              }
              sortedOverride={sortedOverride}
              onClearOverride={() => setSortedOverride(null)}
            />
          )}

          {activeTab === "orders" && (
            <OrdersView
              foods={data.foods}
              orders={data.orders || []}
              organizations={data.organizations}
              history={data.deliveryHistoryList}
              busy={busy}
              onMarkOrder={(orderId, outcome, notes) =>
                runAction("mark-order", { orderId, outcome, notes: notes || "" })
              }
            />
          )}

          {activeTab === "partner" && (
            <PartnerPortalView
              foods={data.foods}
              orders={data.orders || []}
              wasteReport={data.wasteReport}
              defaultStore={
                currentUser.role === "partner" ? currentUser.organizationName : "All"
              }
              defaultArea={currentUser.area}
              busy={busy}
              onRunAction={runAction}
            />
          )}

          {activeTab === "welfare" && (
            <WelfareImpactView
              foods={data.foods}
              organizations={data.organizations}
              orders={data.orders || []}
              pendingRequests={data.pendingRequestsQueue}
              wasteReport={data.wasteReport}
              simulationHour={data.simulationHour}
              isNgo={currentUser.role === "ngo"}
              busy={busy}
              onRunAction={runAction}
            />
          )}
        </main>

        <footer className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-2 border-t border-slate-200/80 px-4 py-5 text-xs text-slate-500 sm:px-8">
          <span>FoodLoop — good food, zero waste</span>
          {data.dbStatus && (
            <span className="inline-flex items-center gap-1.5">
              <Database className="h-3.5 w-3.5" />
              {data.dbStatus.connected ? "Database Synced" : "Saved locally"}
            </span>
          )}
        </footer>
      </div>

      {reserveTarget && (
        <ReserveModal
          food={reserveTarget}
          defaultBuyerName={buyerName}
          busy={busy}
          onClose={() => setReserveTarget(null)}
          onConfirm={async (foodId, name, portions, note) => {
            setBuyerName(name);
            await runAction("claim-food", {
              foodId,
              buyerName: name,
              portions,
              note,
            });
            setReserveTarget(null);
            setActiveTab("orders");
          }}
        />
      )}
    </div>
  );
}
