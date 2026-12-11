import Link from "next/link";
import type { AuthUser } from "@/lib/auth";
import type { FoodRecord, WasteReport } from "@/lib/types";
import { Leaf } from "lucide-react";
import { HeroSection } from "./landing/HeroSection";
import { Marquee } from "./landing/Marquee";
import { HowItWorks } from "./landing/HowItWorks";
import { FeaturedDealsSection } from "./landing/FeaturedDealsSection";
import { ForEveryone } from "./landing/ForEveryone";
import { SavingsCalculator } from "./landing/SavingsCalculator";
import { ImpactBanner } from "./landing/ImpactBanner";

interface Props {
  user: AuthUser | null;
  featuredDeals: FoodRecord[];
  wasteReport: WasteReport;
}

export function LandingPage({ user, featuredDeals, wasteReport }: Props) {
  const totalBoxesLive = featuredDeals.reduce((sum, d) => sum + d.quantity, 0);

  return (
    <div className="min-h-screen bg-[#f6f7f4] text-slate-900">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-white focus:p-2">
        Skip to content
      </a>

      {/* Floating pill navigation */}
      <header className="fixed inset-x-0 top-4 z-50 px-4">
        <div className="mx-auto flex max-w-3xl items-center justify-between rounded-full border border-white/15 bg-[#07261d]/80 py-2 pl-5 pr-2 text-white shadow-2xl shadow-black/20 backdrop-blur-xl">
          <Link href="/" className="flex items-center gap-2 text-base font-black">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#c8f560] text-[#07261d]">
              <Leaf className="h-4 w-4" />
            </span>
            FoodLoop
          </Link>
          <nav aria-label="Main" className="hidden items-center gap-6 text-xs font-semibold text-emerald-50/80 md:flex">
            <a href="#how" className="transition hover:text-white">How it works</a>
            <a href="#deals" className="transition hover:text-white">Deals</a>
            <a href="#impact" className="transition hover:text-white">Impact</a>
          </nav>
          <div className="flex items-center gap-1.5">
            {user ? (
              <Link href="/app" className="rounded-full bg-[#c8f560] px-4 py-2 text-xs font-extrabold text-[#07261d] transition hover:bg-white">
                My portal
              </Link>
            ) : (
              <>
                <Link href="/auth?mode=login" className="rounded-full px-3.5 py-2 text-xs font-bold transition hover:bg-white/10">
                  Sign in
                </Link>
                <Link href="/auth?mode=signup" className="rounded-full bg-[#c8f560] px-4 py-2 text-xs font-extrabold text-[#07261d] transition hover:bg-white">
                  Sign up
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main id="main">
        <HeroSection user={user} totalBoxesLive={totalBoxesLive} deal={featuredDeals[0]} />
        <Marquee deals={featuredDeals} />
        <HowItWorks />
        <FeaturedDealsSection user={user} deals={featuredDeals} />
        <ForEveryone />
        <SavingsCalculator />
        <ImpactBanner wasteReport={wasteReport} />
      </main>

      <footer className="bg-[#031a13] py-10 text-xs text-emerald-100/50">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-2 font-bold text-white">
            <Leaf className="h-4 w-4 text-[#c8f560]" /> FoodLoop
          </div>
          <div>Data Structures &amp; Algorithms semester project · Aseem Raheem, Shuja Shamim, Syed Muhammad Huzaifa</div>
        </div>
      </footer>
    </div>
  );
}
