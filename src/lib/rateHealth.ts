/**
 * A day's rate is unhealthy when rooms were sold for less than it costs to
 * service an occupied room. Days without a rate or without a known cost are
 * never flagged.
 */
export function isBelowCostFloor(averageRate: number | null | undefined, roomCost: number | null | undefined): boolean {
  const rate = Number(averageRate ?? 0);
  const cost = Number(roomCost ?? 0);
  return rate > 0 && cost > 0 && rate < cost;
}
