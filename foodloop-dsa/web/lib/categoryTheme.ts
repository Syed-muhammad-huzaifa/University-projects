export interface CategoryStyle {
  badgeBg: string;
  badgeText: string;
  stripBg: string;
  emoji: string;
  imageSrc: string;
}

const STYLES: Record<string, CategoryStyle> = {
  "Cooked Meals": {
    badgeBg: "bg-orange-50 border-orange-200",
    badgeText: "text-orange-700",
    stripBg: "from-orange-50 to-amber-50/70",
    emoji: "🍛",
    imageSrc: "/images/cat-cooked.jpg",
  },
  Bakery: {
    badgeBg: "bg-amber-50 border-amber-200",
    badgeText: "text-amber-700",
    stripBg: "from-amber-50 to-yellow-50/70",
    emoji: "🥐",
    imageSrc: "/images/cat-bakery.jpg",
  },
  "Cafe & Snacks": {
    badgeBg: "bg-stone-100 border-stone-200",
    badgeText: "text-stone-700",
    stripBg: "from-stone-100 to-amber-50/50",
    emoji: "☕",
    imageSrc: "/images/cat-cafe.jpg",
  },
  Produce: {
    badgeBg: "bg-emerald-50 border-emerald-200",
    badgeText: "text-emerald-700",
    stripBg: "from-emerald-50 to-teal-50/70",
    emoji: "🥗",
    imageSrc: "/images/cat-produce.jpg",
  },
  Dairy: {
    badgeBg: "bg-sky-50 border-sky-200",
    badgeText: "text-sky-700",
    stripBg: "from-sky-50 to-cyan-50/70",
    emoji: "🥛",
    imageSrc: "/images/cat-dairy.jpg",
  },
  Groceries: {
    badgeBg: "bg-violet-50 border-violet-200",
    badgeText: "text-violet-700",
    stripBg: "from-violet-50 to-indigo-50/70",
    emoji: "🧺",
    imageSrc: "/images/cat-groceries.jpg",
  },
};

export function getCategoryStyle(category: string): CategoryStyle {
  return (
    STYLES[category] || {
      badgeBg: "bg-emerald-50 border-emerald-200",
      badgeText: "text-emerald-700",
      stripBg: "from-emerald-50 to-slate-50",
      emoji: "🍽️",
      imageSrc: "/images/hero-food.jpg",
    }
  );
}
