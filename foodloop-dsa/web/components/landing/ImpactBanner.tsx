import Link from "next/link";
import type { WasteReport } from "@/lib/types";
import { ArrowRight } from "lucide-react";
import { CountUp } from "./CountUp";
import { Reveal } from "./Reveal";

export function ImpactBanner({ wasteReport }: { wasteReport: WasteReport }) {
  const stats = [
    { v: wasteReport.totalServingsDelivered, s: "", label: "meals rescued" },
    { v: Math.round(wasteReport.totalCustomerSavings), p: "Rs ", label: "saved by shoppers" },
    { v: Math.round(wasteReport.totalServingsDelivered * 2.5), s: " kg", label: "CO₂ not released" },
    { v: Math.round(wasteReport.rescueRatePercent), s: "%", label: "of food rescued" },
  ];
  return (
    <section id="impact" className="relative overflow-hidden bg-[#07261d] py-24 text-white grain">
      <div className="animate-blob pointer-events-none absolute right-0 top-0 h-96 w-96 rounded-full bg-[#c8f560]/15 blur-[110px]" />
      <div className="relative mx-auto max-w-7xl px-4 sm:px-6">
        <Reveal>
          <p className="text-xs font-bold uppercase tracking-widest text-[#c8f560]">Our impact</p>
          <h2 className="mt-3 max-w-2xl text-4xl font-black tracking-tight sm:text-6xl">
            Every box is a meal that <span className="text-[#c8f560]">didn&apos;t hit the bin.</span>
          </h2>
        </Reveal>
        <div className="mt-14 grid grid-cols-2 gap-x-6 gap-y-10 lg:grid-cols-4">
          {stats.map((s) => (
            <div key={s.label} className="border-t border-white/15 pt-5">
              <div className="text-4xl font-black text-white sm:text-5xl">
                <CountUp value={s.v} prefix={s.p} suffix={s.s} />
              </div>
              <div className="mt-1 text-sm text-emerald-100/60">{s.label}</div>
            </div>
          ))}
        </div>
        <div className="mt-14">
          <Link href="/auth?mode=signup" className="group inline-flex items-center gap-2 rounded-full bg-[#c8f560] px-7 py-4 text-sm font-extrabold text-[#07261d] transition hover:bg-white">
            Join FoodLoop <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
          </Link>
        </div>
      </div>
    </section>
  );
}
