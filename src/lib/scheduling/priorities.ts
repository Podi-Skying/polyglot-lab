/**
 * Set one language's priority and rescale the other active languages so
 * all active priorities still sum to 100. Integers only.
 */
export function rebalancePriorities(
  items: { id: string; priority: number }[],
  changedId: string,
  newValue: number,
): Record<string, number> {
  const value = Math.min(100, Math.max(0, Math.round(newValue)));
  const others = items.filter((i) => i.id !== changedId);
  const out: Record<string, number> = { [changedId]: value };
  if (others.length === 0) {
    out[changedId] = 100;
    return out;
  }
  const remaining = 100 - value;
  const othersSum = others.reduce((s, o) => s + o.priority, 0);
  // Proportional when possible, otherwise split evenly.
  const raw = others.map((o) => (othersSum > 0 ? (o.priority / othersSum) * remaining : remaining / others.length));
  const floors = raw.map(Math.floor);
  let leftover = remaining - floors.reduce((s, x) => s + x, 0);
  raw
    .map((r, i) => ({ i, rem: r - floors[i] }))
    .sort((a, b) => b.rem - a.rem || a.i - b.i)
    .forEach(({ i }) => {
      if (leftover > 0) {
        floors[i] += 1;
        leftover -= 1;
      }
    });
  others.forEach((o, i) => (out[o.id] = floors[i]));
  return out;
}

/** Make active priorities sum to 100 (e.g. after pausing or adding a language). */
export function normalizePriorities(items: { id: string; priority: number }[]): Record<string, number> {
  if (items.length === 0) return {};
  const sum = items.reduce((s, i) => s + Math.max(0, i.priority), 0);
  const raw = items.map((i) => (sum > 0 ? (Math.max(0, i.priority) / sum) * 100 : 100 / items.length));
  const floors = raw.map(Math.floor);
  let leftover = 100 - floors.reduce((s, x) => s + x, 0);
  raw
    .map((r, i) => ({ i, rem: r - floors[i] }))
    .sort((a, b) => b.rem - a.rem || a.i - b.i)
    .forEach(({ i }) => {
      if (leftover > 0) {
        floors[i] += 1;
        leftover -= 1;
      }
    });
  return Object.fromEntries(items.map((it, i) => [it.id, floors[i]]));
}
