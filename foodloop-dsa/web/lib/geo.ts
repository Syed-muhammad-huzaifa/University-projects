export const NEIGHBORHOODS = [
  "Clifton",
  "Saddar",
  "Gulshan",
  "North Nazimabad",
  "Korangi",
] as const;

export function estimateNeighborhoodKm(areaA: string, areaB: string): number {
  const a = areaA.toLowerCase();
  const b = areaB.toLowerCase();
  if (a === b) return 1.5;
  const idx = (s: string) => {
    if (s.includes("clifton")) return 0;
    if (s.includes("saddar")) return 1;
    if (s.includes("gulshan")) return 2;
    if (s.includes("north")) return 3;
    if (s.includes("korangi")) return 4;
    return -1;
  };
  const table = [
    [1.5, 5.5, 11.0, 15.0, 14.0],
    [5.5, 1.5, 8.5, 10.5, 12.0],
    [11.0, 8.5, 1.5, 6.5, 10.0],
    [15.0, 10.5, 6.5, 1.5, 16.5],
    [14.0, 12.0, 10.0, 16.5, 1.5],
  ];
  const ia = idx(a);
  const ib = idx(b);
  if (ia >= 0 && ib >= 0) return table[ia][ib];
  return 6.5;
}
