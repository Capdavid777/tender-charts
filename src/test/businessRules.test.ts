import { describe, it, expect } from 'vitest';
import { isBelowCostFloor } from '@/lib/rateHealth';
import { outOfServiceImpact } from '@/lib/outOfService';
import { summarizeMonth } from '@/lib/monthSummary';
import { toTargetRow, validateTargetForm } from '@/lib/targets';
import { toCsv } from '@/lib/csv';

describe('rate floor warning', () => {
  it('flags a day whose rate is below the occupied-room cost', () => {
    // November 2026: ADR R879.24 against a room cost of R898.07
    expect(isBelowCostFloor(879.24, 898.07)).toBe(true);
  });
  it('does not flag a rate at or above the cost, or days without a rate or cost', () => {
    expect(isBelowCostFloor(898.07, 898.07)).toBe(false);
    expect(isBelowCostFloor(1418.17, 779.99)).toBe(false);
    expect(isBelowCostFloor(0, 898.07)).toBe(false);
    expect(isBelowCostFloor(500, 0)).toBe(false);
  });
});

describe('out-of-service impact', () => {
  // October 2026: 49 rooms, 31 days, 370 out-of-service nights, 540 sold,
  // targets of 65% occupancy and R1,404.62 ADR.
  const october = outOfServiceImpact({
    availableRooms: 49, daysInMonth: 31, daysCounted: 31, oosNights: 370,
    roomsSold: 540, targetAdr: 1404.62, targetOccupancy: 0.65,
  });
  it('removes out-of-service nights from the rooms that could be sold', () => {
    expect(october.physicalNights).toBe(1519);
    expect(october.sellableNights).toBe(1149);
    expect(october.occupancyAllRoomsPct).toBeCloseTo(35.55, 2);
    expect(october.occupancySellablePct).toBeCloseTo(47.0, 2);
    expect(october.capacityLostPct).toBeCloseTo(24.36, 2);
  });
  it('values the lost nights at target rate and target occupancy', () => {
    expect(october.lostRevenueAtTarget).toBeCloseTo(337811.11, 2);
    expect(october.lostRevenueMax).toBeCloseTo(519709.4, 2);
  });
  it('spreads the month figure evenly while the month is in progress', () => {
    const half = outOfServiceImpact({
      availableRooms: 50, daysInMonth: 30, daysCounted: 15, oosNights: 300,
      roomsSold: 300, targetAdr: 1000, targetOccupancy: 0.5,
    });
    expect(half.oosNightsToDate).toBe(150);
    expect(half.sellableNights).toBe(600);
    expect(half.occupancySellablePct).toBe(50);
    // 150 nights to date x 50% x R1,000
    expect(half.lostRevenueAtTarget).toBe(75000);
    expect(half.lostRevenueMax).toBe(150000);
  });
});

describe('month summary', () => {
  const rows = [
    { date: '2026-12-01', revenue: 1000, rooms_sold: 10, average_rate: 100, occupancy: 0.2 },
    { date: '2026-12-02', revenue: 3000, rooms_sold: 20, average_rate: 150, occupancy: 0.4 },
    { date: '2026-12-03', revenue: 9000, rooms_sold: 30, average_rate: 300, occupancy: 0.6 },
    { date: '2026-11-30', revenue: 500, rooms_sold: 5, average_rate: 100, occupancy: 0.1 },
  ];
  it('counts only days before today as actual and leaves forecast out', () => {
    const s = summarizeMonth(rows, '2026-12', new Date(2026, 11, 3));
    expect(s.actual).toHaveLength(2);
    expect(s.forecast).toHaveLength(1);
    expect(s.roomRevenue).toBe(4000);
    expect(s.roomsSold).toBe(30);
    expect(s.occupancyPct).toBe(30);
    expect(s.adr).toBe(125);
    expect(s.daysInMonth).toBe(31);
  });
  it('falls back to rooms sold when no daily occupancy is stored', () => {
    const noOcc = rows.map(r => ({ ...r, occupancy: null }));
    // 30 rooms sold over 2 days of 50 rooms
    expect(summarizeMonth(noOcc, '2026-12', new Date(2026, 11, 3), 50).occupancyPct).toBe(30);
  });
});

describe('targets form', () => {
  const december = {
    targetRevenue: 1233165.72, targetOccupancyPct: 55, roomCost: 779.99,
    targetAdr: 1418.17, availableRooms: 51, oosNights: 0,
  };
  it('stores occupancy as a fraction and money as entered', () => {
    expect(toTargetRow(december, '2026-12')).toEqual({
      year: 2026, month: 12, target_revenue: 1233165.72, target_occupancy: 0.55,
      room_cost_per_occupied: 779.99, breakeven_rate: 1418.17, available_rooms: 51,
      out_of_service_nights: 0,
    });
    expect(validateTargetForm(december, '2026-12')).toBeNull();
  });
  it('rejects occupancy over 100% and more out-of-service nights than the month holds', () => {
    expect(validateTargetForm({ ...december, targetOccupancyPct: 120 }, '2026-12')).toMatch(/occupancy/i);
    expect(validateTargetForm({ ...december, targetOccupancyPct: 55.25 }, '2026-12')).toMatch(/whole percentage/i);
    expect(validateTargetForm({ ...december, oosNights: 51 * 31 + 1 }, '2026-12')).toMatch(/1.?581/);
  });
});

describe('csv export', () => {
  it('quotes cells that contain commas or quotes', () => {
    expect(toCsv(['Date', 'Note'], [['2026-12-01', 'Best, "so far"']]))
      .toBe('Date,Note\r\n2026-12-01,"Best, ""so far"""');
  });
});
