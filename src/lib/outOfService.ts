export interface OutOfServiceInput {
  /** Rooms the property has in total. */
  availableRooms: number;
  daysInMonth: number;
  /** Completed days the rooms-sold figure covers. */
  daysCounted: number;
  /** Out-of-service room nights recorded for the whole month. */
  oosNights: number;
  /** Room nights sold over the counted days. */
  roomsSold: number;
  targetAdr: number;
  /** Target occupancy as a fraction, e.g. 0.65. */
  targetOccupancy: number;
}

export interface OutOfServiceImpact {
  /** Out-of-service nights as a percentage of the month's total room nights. */
  capacityLostPct: number;
  /** Room nights across all rooms for the counted days. */
  physicalNights: number;
  /** Out-of-service nights attributed to the counted days (spread evenly over the month). */
  oosNightsToDate: number;
  /** Room nights that could actually be sold over the counted days. */
  sellableNights: number;
  /** Rooms sold as a percentage of all rooms. */
  occupancyAllRoomsPct: number;
  /** Rooms sold as a percentage of the rooms that could be sold. */
  occupancySellablePct: number;
  /** Revenue the out-of-service nights to date would have earned at target occupancy and target rate. */
  lostRevenueAtTarget: number;
  /** Revenue if every out-of-service night to date had sold at the target rate. */
  lostRevenueMax: number;
}

const pct = (part: number, whole: number) => (whole > 0 ? Math.min((part / whole) * 100, 100) : 0);

export function outOfServiceImpact(input: OutOfServiceInput): OutOfServiceImpact {
  const rooms = Math.max(input.availableRooms, 0);
  const daysInMonth = Math.max(input.daysInMonth, 0);
  const daysCounted = Math.min(Math.max(input.daysCounted, 0), daysInMonth);
  const oos = Math.max(input.oosNights, 0);
  const sold = Math.max(input.roomsSold, 0);

  const monthNights = rooms * daysInMonth;
  const physicalNights = rooms * daysCounted;
  const oosNightsToDate = daysInMonth > 0 ? oos * (daysCounted / daysInMonth) : 0;
  const sellableNights = Math.max(physicalNights - oosNightsToDate, 0);

  return {
    capacityLostPct: pct(oos, monthNights),
    physicalNights,
    oosNightsToDate,
    sellableNights,
    occupancyAllRoomsPct: pct(sold, physicalNights),
    occupancySellablePct: pct(sold, sellableNights),
    lostRevenueAtTarget: oosNightsToDate * Math.max(input.targetOccupancy, 0) * Math.max(input.targetAdr, 0),
    lostRevenueMax: oosNightsToDate * Math.max(input.targetAdr, 0),
  };
}
