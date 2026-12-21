export interface DailyRow {
  date: string; // YYYY-MM-DD
  revenue: number;
  rooms_sold: number | null;
  average_rate: number | null;
  occupancy: number | null;
}

export interface MonthSummary {
  /** Days before today: what actually happened. */
  actual: DailyRow[];
  /** Today onwards: forecast, never counted in the figures below. */
  forecast: DailyRow[];
  daysInMonth: number;
  /** Actual days that carry occupancy or rooms sold. */
  daysCounted: number;
  roomRevenue: number;
  roomsSold: number;
  /** Average of the daily occupancy figures, as a percentage. */
  occupancyPct: number;
  /** Simple average of the daily rates, rounded to the rand. */
  adr: number;
}

export function localDateKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function daysInMonthOf(monthKey: string): number {
  const [year, month] = monthKey.split('-').map(Number);
  if (!year || !month) return 0;
  return new Date(year, month, 0).getDate();
}

/** Month figures from the property-wide daily rows, matching the Overview page's rules. */
export function summarizeMonth(rows: DailyRow[], monthKey: string, today: Date = new Date(), availableRooms = 0): MonthSummary {
  const todayKey = localDateKey(today);
  const inMonth = rows.filter(r => r.date.slice(0, 7) === monthKey);
  const actual = inMonth.filter(r => r.date.slice(0, 10) < todayKey);
  const forecast = inMonth.filter(r => r.date.slice(0, 10) >= todayKey);

  const withData = actual.filter(r => (r.occupancy ?? 0) > 0 || (r.rooms_sold ?? 0) > 0);
  const withOcc = withData.some(r => (r.occupancy ?? 0) > 0);
  const withRate = actual.filter(r => (r.average_rate ?? 0) > 0);

  return {
    actual,
    forecast,
    daysInMonth: daysInMonthOf(monthKey),
    daysCounted: withData.length,
    roomRevenue: actual.reduce((s, r) => s + Number(r.revenue || 0), 0),
    roomsSold: actual.reduce((s, r) => s + Number(r.rooms_sold || 0), 0),
    occupancyPct: withOcc
      ? Number(((withData.reduce((s, r) => s + (r.occupancy || 0), 0) / withData.length) * 100).toFixed(2))
      // No stored occupancy: fall back to rooms sold against the rooms available.
      : withData.length > 0 && availableRooms > 0
        ? Number(((withData.reduce((s, r) => s + (r.rooms_sold || 0), 0) / (availableRooms * withData.length)) * 100).toFixed(2))
        : 0,
    adr: withRate.length > 0
      ? Math.round(withRate.reduce((s, r) => s + (r.average_rate || 0), 0) / withRate.length)
      : 0,
  };
}
