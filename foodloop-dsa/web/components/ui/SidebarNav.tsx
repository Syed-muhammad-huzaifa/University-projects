"use client";

import type { AuthUser } from "@/lib/auth";
import type { WasteReport } from "@/lib/types";
import {
  HeartHandshake,
  LogOut,
  ShoppingBag,
  Store,
  Ticket,
} from "lucide-react";
import { BrandLogo } from "./BrandLogo";
import { ImpactRing } from "./ImpactRing";

export type AppTab = "marketplace" | "orders" | "partner" | "welfare";

interface Props {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  activePassesCount: number;
  currentUser: AuthUser;
  wasteReport: WasteReport;
  onLogout: () => void;
}

const NAV_ITEMS: Array<{
  id: AppTab;
  roles: string[];
  label: string;
  hint: string;
  icon: typeof ShoppingBag;
}> = [
  { id: "marketplace", roles: ["customer"], label: "Browse Deals", hint: "Find a box near you", icon: ShoppingBag },
  { id: "orders", roles: ["customer"], label: "My Orders", hint: "Pickup codes", icon: Ticket },
  { id: "partner", roles: ["partner"], label: "My Store", hint: "Add boxes, hand over orders", icon: Store },
  { id: "welfare", roles: ["partner", "ngo"], label: "Shelters", hint: "Requests and dispatch", icon: HeartHandshake },
];

export function SidebarNav({
  activeTab,
  onSelectTab,
  activePassesCount,
  currentUser,
  wasteReport,
  onLogout,
}: Props) {
  const roleLabel =
    currentUser.role === "partner"
      ? "Store"
      : currentUser.role === "ngo"
        ? "Shelter"
        : "Shopper";

  return (
    <aside className="flex flex-col justify-between border-b border-slate-200 bg-white p-4 lg:sticky lg:top-0 lg:h-screen lg:w-68 lg:shrink-0 lg:border-b-0 lg:border-r lg:p-5">
      <div className="space-y-6">
        <div className="flex items-center justify-between lg:block">
          <BrandLogo badge={roleLabel} />
          <button
            type="button"
            onClick={onLogout}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 lg:hidden"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        </div>

        {/* Clean User Pill */}
        <div className="hidden rounded-2xl border border-slate-200/80 bg-[#f8f9f6] p-3 lg:block">
          <div className="truncate text-sm font-bold text-slate-900">
            {currentUser.organizationName || currentUser.name}
          </div>
          <div className="mt-0.5 text-[11px] text-slate-500">
            {roleLabel} · {currentUser.area}
          </div>
        </div>

        {/* Navigation Links */}
        <nav className="grid grid-cols-2 gap-1.5 sm:grid-cols-4 lg:grid-cols-1 lg:gap-1">
          {NAV_ITEMS.filter((item) => item.roles.includes(currentUser.role)).map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onSelectTab(item.id)}
                className={`flex items-center justify-between gap-2.5 rounded-2xl px-4 py-3 text-left transition ${
                  active
                    ? "bg-[#07261d] text-white shadow-sm"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      active ? "text-[#c8f560]" : "text-slate-400"
                    }`}
                  />
                  <div className="min-w-0">
                    <div className="truncate text-sm font-bold">{item.label}</div>
                    <div
                      className={`hidden truncate text-[11px] lg:block ${
                        active ? "text-emerald-200/80" : "text-slate-400"
                      }`}
                    >
                      {item.hint}
                    </div>
                  </div>
                </div>
                {item.id === "orders" && activePassesCount > 0 && (
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] font-extrabold tabular-nums ${
                      active
                        ? "bg-emerald-400 text-slate-950"
                        : "bg-emerald-600 text-white"
                    }`}
                  >
                    {activePassesCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom Impact Ring + Sign Out (Desktop) */}
      <div className="hidden space-y-3 lg:block">
        <div className="flex items-center gap-3 rounded-2xl bg-[#07261d] p-3.5 text-white">
          <ImpactRing percent={wasteReport.rescueRatePercent} size={52} strokeWidth={5} />
          <div className="min-w-0 text-xs">
            <div className="font-bold text-emerald-300">Food rescued</div>
            <div className="mt-0.5 text-[11px] text-emerald-100/80 tabular-nums">
              {wasteReport.totalServingsDelivered} meals saved
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onLogout}
          className="flex w-full items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
        >
          <LogOut className="h-3.5 w-3.5" />
          Sign Out
        </button>
      </div>
    </aside>
  );
}
