import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 px-6 text-center">
      <h1 className="text-3xl font-extrabold text-[#07261d]">Page not found</h1>
      <p className="text-sm text-slate-600">The page you are looking for does not exist.</p>
      <Link href="/" className="rounded-full bg-[#07261d] px-6 py-3 text-sm font-bold text-white hover:bg-emerald-900">
        Back to home
      </Link>
    </main>
  );
}
