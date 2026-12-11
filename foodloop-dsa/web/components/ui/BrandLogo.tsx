import Link from "next/link";
import { Leaf } from "lucide-react";

interface Props {
  subtitle?: string;
  badge?: string;
  href?: string;
}

export function BrandLogo({ subtitle, badge, href = "/" }: Props) {
  return (
    <Link href={href} className="flex items-center gap-2.5">
      <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#07261d] text-emerald-300 shadow-xs">
        <Leaf className="h-5 w-5" />
      </div>
      <div>
        <div className="flex items-center gap-2">
          <span className="text-lg font-extrabold tracking-tight text-[#07261d]">
            FoodLoop
          </span>
          {badge && (
            <span className="hidden rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700 ring-1 ring-emerald-200 sm:inline-block">
              {badge}
            </span>
          )}
        </div>
        {subtitle && <p className="text-xs text-slate-500">{subtitle}</p>}
      </div>
    </Link>
  );
}
