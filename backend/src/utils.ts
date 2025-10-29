export function formatNumber(n: number | null | undefined) {
  if (n == null) return '-';
  if (n >= 1_00_00_000) return `${Math.round(n/1_00_00_000)} Cr`;
  if (n >= 1_00_000) return `${Math.round(n/1_00_000)} L`;
  if (n >= 1000) return `${Math.round(n/1000)}k`;
  return `${n}`;
}
