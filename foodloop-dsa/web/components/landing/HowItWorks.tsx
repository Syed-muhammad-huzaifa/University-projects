import { Reveal } from "./Reveal";

const STEPS = [
  {
    n: "01",
    title: "Find a box",
    desc: "Stores post what is left at closing time. The boxes ending soonest are shown first.",
    visual: (
      <div className="space-y-2">
        {[["Biryani box", "Rs 290", "02:14"], ["Bakery box", "Rs 350", "01:48"], ["Fruit crate", "Rs 240", "07:55"]].map(([a, b, c]) => (
          <div key={a} className="flex items-center justify-between rounded-xl bg-white/10 px-3 py-2 text-xs">
            <span className="font-bold">{a}</span>
            <span className="text-emerald-200">{b}</span>
            <span className="rounded-md bg-[#c8f560] px-1.5 py-0.5 font-mono font-bold text-[#07261d]">{c}</span>
          </div>
        ))}
      </div>
    ),
  },
  {
    n: "02",
    title: "Reserve in a tap",
    desc: "Choose how many boxes you want and get your pickup code instantly.",
    visual: (
      <div className="rounded-2xl bg-white p-4 text-center text-[#07261d]">
        <div className="text-[11px] font-semibold text-slate-500">Your pickup code</div>
        <div className="mt-1 font-mono text-3xl font-black tracking-widest">FL-104</div>
        <div className="mt-2 inline-block rounded-full bg-emerald-100 px-3 py-1 text-[11px] font-bold text-emerald-800">2 boxes · Rs 580</div>
      </div>
    ),
  },
  {
    n: "03",
    title: "Collect. Or it feeds someone.",
    desc: "Show your code at the counter. Boxes nobody buys are sent to the nearest welfare kitchen.",
    visual: (
      <div className="flex items-center justify-between text-xs font-bold">
        <span className="rounded-xl bg-white/10 px-3 py-2">Store</span>
        <span className="h-0.5 flex-1 bg-gradient-to-r from-[#c8f560] to-purple-400" />
        <span className="rounded-xl bg-purple-500/30 px-3 py-2">Shelter</span>
      </div>
    ),
  },
];

export function HowItWorks() {
  return (
    <section id="how" className="mx-auto max-w-7xl px-4 py-24 sm:px-6">
      <Reveal>
        <p className="text-xs font-bold uppercase tracking-widest text-emerald-700">How it works</p>
        <h2 className="mt-3 max-w-2xl text-4xl font-black tracking-tight text-[#07261d] sm:text-5xl">
          From closing-time leftovers to your dinner in three steps.
        </h2>
      </Reveal>

      <div className="mt-14 grid gap-6 lg:grid-cols-3">
        {STEPS.map((s, i) => (
          <Reveal key={s.n} delay={i * 120}>
            <div className="group relative h-full overflow-hidden rounded-[32px] bg-[#07261d] p-7 text-white transition duration-300 hover:-translate-y-2">
              <div className="text-7xl font-black text-white/10 transition group-hover:text-[#c8f560]/40">{s.n}</div>
              <h3 className="mt-2 text-2xl font-extrabold">{s.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-emerald-100/70">{s.desc}</p>
              <div className="mt-6">{s.visual}</div>
            </div>
          </Reveal>
        ))}
      </div>
    </section>
  );
}
