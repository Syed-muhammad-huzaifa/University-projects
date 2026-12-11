import Link from "next/link";
import { ArrowUpRight, HeartHandshake, ShoppingBag, Store } from "lucide-react";
import { Reveal } from "./Reveal";

const ROLES = [
  { icon: ShoppingBag, who: "Shoppers", line: "Dinner for less, in two taps.", href: "/auth?mode=signup&role=customer", span: "lg:col-span-2", style: "bg-white text-[#07261d]" },
  { icon: Store, who: "Restaurants & bakeries", line: "Turn leftovers into money. List a box in 30 seconds.", href: "/auth?mode=signup&role=partner", span: "", style: "bg-[#07261d] text-white" },
  { icon: HeartHandshake, who: "Welfare kitchens", line: "Get urgent food sent to you, fairly.", href: "/auth?mode=signup&role=ngo", span: "", style: "bg-purple-600 text-white" },
];

export function ForEveryone() {
  return (
    <section className="mx-auto max-w-7xl px-4 pb-24 sm:px-6">
      <Reveal>
        <h2 className="max-w-xl text-4xl font-black tracking-tight text-[#07261d] sm:text-5xl">One app. Everyone wins.</h2>
      </Reveal>
      <div className="mt-10 grid gap-5 lg:grid-cols-4">
        {ROLES.map((r, i) => (
          <Reveal key={r.who} delay={i * 100} className={r.span}>
            <Link href={r.href} className={`group flex h-full min-h-[220px] flex-col justify-between rounded-[32px] p-7 transition duration-300 hover:-translate-y-1.5 hover:shadow-2xl ${r.style}`}>
              <div className="flex items-start justify-between">
                <r.icon className="h-8 w-8" />
                <ArrowUpRight className="h-6 w-6 opacity-40 transition group-hover:translate-x-1 group-hover:-translate-y-1 group-hover:opacity-100" />
              </div>
              <div>
                <div className="text-2xl font-black">{r.who}</div>
                <div className="mt-1 text-sm opacity-70">{r.line}</div>
              </div>
            </Link>
          </Reveal>
        ))}
      </div>
    </section>
  );
}
