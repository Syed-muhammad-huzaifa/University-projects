/**
 * All production costs are calculated in US dollars by the backend, but the mill works in
 * Pakistani rupees, so the screen always shows PKR. One constant, one formatter.
 */
export const USD_TO_PKR = 280;

export function toPkr(usd: number): number {
  return usd * USD_TO_PKR;
}

/** "Rs 363,440" (no decimals — rupee amounts this size don't need paisa). */
export function pkr(usd: number, opts: { signed?: boolean } = {}): string {
  const value = Math.round(toPkr(usd));
  const body = `Rs ${Math.abs(value).toLocaleString("en-US")}`;
  if (!opts.signed) return value < 0 ? `−${body}` : body;
  if (value === 0) return body;
  return `${value > 0 ? "+" : "−"}${body}`;
}

/** Short form for tight places, e.g. map labels: "Rs 12.6k". */
export function pkrShort(usd: number): string {
  const value = toPkr(usd);
  return value >= 1000 ? `Rs ${(value / 1000).toFixed(value >= 10000 ? 0 : 1)}k` : `Rs ${Math.round(value)}`;
}
