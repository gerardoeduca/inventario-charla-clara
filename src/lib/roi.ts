export const MONTHLY_PLAN_COP = 120000;

export function computeRoi(avgPrice: number, lostItems: number, planCost = MONTHLY_PLAN_COP) {
  const price = Math.max(0, Number.isFinite(avgPrice) ? avgPrice : 0);
  const items = Math.max(0, Number.isFinite(lostItems) ? lostItems : 0);
  const recovered = price * items;
  return { recovered, planCost, net: recovered - planCost, breakEvenItems: price > 0 ? Math.ceil(planCost / price) : null };
}
