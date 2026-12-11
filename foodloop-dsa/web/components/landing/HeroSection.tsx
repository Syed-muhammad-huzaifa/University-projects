import Link from "next/link";
import type { AuthUser } from "@/lib/auth";
import type { FoodRecord } from "@/lib/types";
import { ArrowRight, Check, Clock, HeartHandshake, MapPin } from "lucide-react";
import { Countdown } from "./Countdown";

interface Props {
  user: AuthUser | null;
  totalBoxesLive: number;
  deal?: FoodRecord;
}

export function HeroSection({ user, totalBoxesLive, deal }: Props) {
  // Real deal if there is one, otherwise a clearly-sample card so the hero never looks empty.
  const name = deal?.name ?? "Chicken Biryani Box";
  const store = deal?.donor ?? "Kolachi Restaurant";
  const price = Math.round(deal?.discountedPrice ?? 290);
  const was = Math.round(deal?.originalPrice ?? 950);
  const hours = deal?.expiryHoursLeft ?? 2.5;
  const off = Math.round(deal?.discountPercent ?? 70);

  return (
    <section className="relative overflow-hidden bg-[#07261d] text-white grain">
      <div className="animate-blob pointer-events-none absolute -left-32 -top-32 h-[420px] w-[420px] rounded-full bg-emerald-500/30 blur-[110px]" />
      <div className="animate-blob pointer-events-none absolute -bottom-40 right-0 h-[460px] w-[460px] rounded-full bg-[#c8f560]/20 blur-[120px]" style={{ animationDelay: "-6s" }} />

      <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 pb-20 pt-16 sm:px-6 lg:grid-cols-12 lg:pb-28 lg:pt-24">
        <div className="lg:col-span-7">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 text-xs font-semibold backdrop-blur">
            <span className="animate-pulse-ring h-2 w-2 rounded-full bg-[#c8f560]" />
            <span className="tabular-nums">{totalBoxesLive}</span> boxes available in Karachi right now
          </div>

          <h1 className="mt-6 text-5xl font-black leading-[0.95] tracking-tight sm:text-6xl lg:text-7xl xl:text-[5.5rem]">
            Don&apos;t waste it.
            <br />
            <span className="relative inline-block text-[#c8f560]">
              Taste it.
              <svg className="absolute -bottom-2 left-0 w-full" viewBox="0 0 300 12" fill="none" aria-hidden>
                <path d="M2 8 C60 2, 120 12, 180 5 S270 3, 298 7" stroke="#c8f560" strokeWidth="3" strokeLinecap="round" />
              </svg>
            </span>
          </h1>

          <p className="mt-7 max-w-lg text-lg leading-relaxed text-emerald-50/80">
            Restaurants and bakeries have extra food every night. Grab it at up to <strong className="text-white">70% off</strong>.
            What nobody buys goes to a welfare kitchen.
          </p>

          <div className="mt-9 flex flex-wrap items-center gap-3">
            <Link
              href={user ? "/app" : "/auth?mode=signup"}
              className="group inline-flex items-center gap-2 rounded-full bg-[#c8f560] px-7 py-4 text-sm font-extrabold text-[#07261d] shadow-lg shadow-[#c8f560]/20 transition hover:bg-white"
            >
              {user ? "Go to my portal" : "Get started free"}
              <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
            </Link>
            <Link
              href={user ? "/app" : "/auth?mode=signup&role=partner"}
              className="inline-flex items-center gap-2 rounded-full border border-white/25 px-6 py-4 text-sm font-semibold transition hover:bg-white/10"
            >
              I run a restaurant
            </Link>
          </div>

          <dl className="mt-12 flex flex-wrap gap-x-10 gap-y-4 text-sm">
            {[
              ["Up to 70%", "cheaper than menu"],
              ["Rs 0", "delivery fee"],
              ["2 min", "to reserve"],
            ].map(([a, b]) => (
              <div key={a}>
                <dt className="text-2xl font-black text-white">{a}</dt>
                <dd className="text-emerald-100/60">{b}</dd>
              </div>
            ))}
          </dl>
        </div>

        {/* Phone mockup */}
        <div className="relative mx-auto w-full max-w-[340px] lg:col-span-5">
          <div className="animate-float-slow absolute -left-10 top-16 z-20 hidden rounded-2xl bg-white px-4 py-3 text-[#07261d] shadow-2xl lg:block" style={{ ["--r" as string]: "-6deg" }}>
            <div className="flex items-center gap-2 text-xs font-bold">
              <HeartHandshake className="h-4 w-4 text-purple-600" /> Unsold boxes → shelters
            </div>
            <div className="mt-0.5 text-[11px] text-slate-500">3 kitchens nearby</div>
          </div>
          <div className="animate-float absolute -right-6 bottom-28 z-20 hidden rounded-2xl bg-[#c8f560] px-4 py-3 text-[#07261d] shadow-2xl lg:block" style={{ ["--r" as string]: "5deg" }}>
            <div className="text-2xl font-black leading-none">-{off}%</div>
            <div className="text-[11px] font-bold">tonight only</div>
          </div>

          <div className="relative rounded-[44px] border-[6px] border-white/15 bg-slate-950 p-2 shadow-2xl shadow-black/40">
            <div className="overflow-hidden rounded-[36px] bg-[#f6f7f4] text-slate-900">
              <div className="relative h-44 bg-slate-900">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/images/hero-food.jpg" alt="Surplus biryani box" className="h-full w-full object-cover" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" />
                <span className="absolute left-3 top-3 rounded-full bg-[#c8f560] px-2.5 py-1 text-[11px] font-extrabold text-[#07261d]">{off}% OFF</span>
                <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-black/50 px-2.5 py-1 text-[11px] font-bold text-white backdrop-blur">
                  <Clock className="h-3 w-3" /> <Countdown hours={hours} />
                </span>
              </div>
              <div className="space-y-3 p-4">
                <div>
                  <p className="flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
                    <MapPin className="h-3 w-3" /> {store}
                  </p>
                  <h3 className="text-base font-extrabold">{name}</h3>
                </div>
                <div className="flex items-end justify-between">
                  <div>
                    <div className="text-[11px] text-slate-400 line-through">Rs {was}</div>
                    <div className="text-2xl font-black text-[#07261d]">Rs {price}</div>
                  </div>
                  <div className="rounded-full bg-[#07261d] px-4 py-2 text-xs font-bold text-white">Reserve</div>
                </div>
                <div className="flex items-center gap-2 rounded-2xl bg-emerald-50 p-3">
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-600 text-white"><Check className="h-4 w-4" /></div>
                  <div>
                    <div className="text-[11px] text-emerald-800">Your pickup code</div>
                    <div className="font-mono text-sm font-black tracking-widest text-[#07261d]">FL-104</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
          {!deal && <p className="mt-3 text-center text-[11px] text-emerald-100/40">Sample deal shown</p>}
        </div>
      </div>
    </section>
  );
}
