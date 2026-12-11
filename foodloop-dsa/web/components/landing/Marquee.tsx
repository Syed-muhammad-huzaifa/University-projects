import type { FoodRecord } from "@/lib/types";

const FALLBACK = ["Fresh bakery boxes", "Biryani at closing time", "Cafe sandwiches", "Fruit crates", "Dairy saver packs", "BBQ tonight", "Daal & naan combos"];

/** Endless scrolling ticker of what is available. */
export function Marquee({ deals }: { deals: FoodRecord[] }) {
  const items = deals.length
    ? deals.map((d) => `${d.name} · Rs ${Math.round(d.discountedPrice)}`)
    : FALLBACK;
  const loop = [...items, ...items];
  return (
    <div className="overflow-hidden border-y border-[#07261d]/10 bg-[#c8f560] py-3.5" aria-hidden>
      <div className="animate-marquee flex w-max gap-10 whitespace-nowrap text-sm font-extrabold text-[#07261d]">
        {loop.map((t, i) => (
          <span key={i} className="flex items-center gap-10">
            {t}
            <span className="text-[#07261d]/40">✦</span>
          </span>
        ))}
      </div>
    </div>
  );
}
