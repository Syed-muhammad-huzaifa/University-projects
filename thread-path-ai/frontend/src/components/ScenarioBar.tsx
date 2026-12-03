"use client";

import React from "react";
import { Layers } from "lucide-react";
import type { ScenarioItem } from "@/lib/api";

interface ScenarioBarProps {
  scenarios: ScenarioItem[];
  activeScenarioId: string | null;
  busy: boolean;
  onSelectScenario: (scenarioId: string) => void;
}

export function ScenarioBar({
  scenarios,
  activeScenarioId,
  busy,
  onSelectScenario,
}: ScenarioBarProps) {
  if (!scenarios.length) return null;

  return (
    <section className="rounded-xl border border-stone-200 bg-white p-4 shadow-sm">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Layers className="h-4 w-4 text-[#C2410C]" />
          <h2 className="text-sm font-semibold text-slate-900">
            Quick Mill Situations (1-Click Test)
          </h2>
        </div>
        <span className="text-[11px] text-slate-500">
          Test rush deliveries, machine outages, or shift congestion instantly
        </span>
      </div>
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
        {scenarios.map((sc) => {
          const active = activeScenarioId === sc.id;
          return (
            <button
              key={sc.id}
              type="button"
              disabled={busy}
              onClick={() => onSelectScenario(sc.id)}
              className={`rounded-xl border p-3 text-left transition duration-200 ${
                active
                  ? "border-[#C2410C] bg-orange-50/70 text-slate-900 shadow-sm"
                  : "border-stone-200 bg-[#FAF9F7] text-slate-800 hover:-translate-y-0.5 hover:border-stone-300 hover:bg-white"
              } disabled:opacity-50`}
            >
              <div className="text-xs font-bold text-slate-900">{sc.title}</div>
              <div
                className={`mt-1 text-[11px] leading-snug ${
                  active ? "text-[#9A3412]" : "text-slate-500"
                }`}
              >
                {sc.subtitle}
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
