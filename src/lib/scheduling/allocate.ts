/**
 * Split `total` minutes across weighted keys so that the integer parts
 * always add up to exactly `total` (largest-remainder method).
 * Keys with weight <= 0 receive 0. Ties are broken by input order.
 */
export function allocateMinutes<K extends string>(
  total: number,
  weights: Record<K, number>,
): Record<K, number> {
  const keys = Object.keys(weights) as K[];
  const result = {} as Record<K, number>;
  const safeTotal = Math.max(0, Math.round(total));
  const sum = keys.reduce((s, k) => s + Math.max(0, weights[k] || 0), 0);

  if (sum === 0 || safeTotal === 0) {
    keys.forEach((k) => (result[k] = 0));
    return result;
  }

  const parts = keys.map((k, index) => {
    const exact = (safeTotal * Math.max(0, weights[k] || 0)) / sum;
    return { k, index, floor: Math.floor(exact), rem: exact - Math.floor(exact) };
  });

  let leftover = safeTotal - parts.reduce((s, p) => s + p.floor, 0);
  const byRemainder = [...parts].sort((a, b) => b.rem - a.rem || a.index - b.index);
  for (const p of byRemainder) {
    if (leftover <= 0) break;
    if (p.rem > 0) {
      p.floor += 1;
      leftover -= 1;
    }
  }
  parts.forEach((p) => (result[p.k] = p.floor));
  return result;
}
