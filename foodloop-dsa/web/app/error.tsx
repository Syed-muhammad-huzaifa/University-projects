"use client";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 px-6 text-center">
      <h1 className="text-3xl font-extrabold text-[#07261d]">Something went wrong</h1>
      <p className="max-w-md text-sm text-slate-600">
        Please try again. If it keeps happening, make sure the C++ engine is built (<code>npm run engine:build</code>).
      </p>
      <button onClick={reset} className="rounded-full bg-[#07261d] px-6 py-3 text-sm font-bold text-white hover:bg-emerald-900">
        Try again
      </button>
    </main>
  );
}
