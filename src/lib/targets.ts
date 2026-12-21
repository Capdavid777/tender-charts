import { z } from 'zod';
import { daysInMonthOf } from '@/lib/monthSummary';

/** What an admin types into the targets form. Occupancy is a percentage (55 = 55%). */
export const TargetFormSchema = z.object({
  targetRevenue: z.number().min(0).max(1_000_000_000),
  // Stored to two decimals as a fraction, so only whole percentages survive a save.
  targetOccupancyPct: z.number().int().min(0).max(100),
  roomCost: z.number().min(0).max(1_000_000),
  targetAdr: z.number().min(0).max(1_000_000),
  availableRooms: z.number().int().min(0).max(10_000),
  oosNights: z.number().int().min(0),
});

export type TargetForm = z.infer<typeof TargetFormSchema>;

/** Returns a plain-language problem with the form, or null when it can be saved. */
export function validateTargetForm(form: TargetForm, monthKey: string): string | null {
  const parsed = TargetFormSchema.safeParse(form);
  if (!parsed.success) {
    const field = parsed.error.issues[0]?.path[0];
    const labels: Record<string, string> = {
      targetRevenue: 'Target revenue',
      targetOccupancyPct: 'Target occupancy must be a whole percentage between 0 and 100.',
      roomCost: 'Room cost',
      targetAdr: 'Average daily rate target',
      availableRooms: 'Total rooms must be a whole number.',
      oosNights: 'Out-of-service room nights must be a whole number.',
    };
    const label = labels[String(field)] ?? 'One of the values';
    return label.endsWith('.') ? label : `${label} must be zero or more.`;
  }
  const capacity = form.availableRooms * daysInMonthOf(monthKey);
  if (form.oosNights > capacity) {
    return `Out-of-service room nights can't exceed the month's ${capacity.toLocaleString('en-ZA')} room nights.`;
  }
  return null;
}

/** The stored row: occupancy is kept as a fraction (0.55), money as entered. */
export function toTargetRow(form: TargetForm, monthKey: string) {
  const [year, month] = monthKey.split('-').map(Number);
  return {
    year,
    month,
    target_revenue: form.targetRevenue,
    target_occupancy: Number((form.targetOccupancyPct / 100).toFixed(4)),
    room_cost_per_occupied: form.roomCost,
    breakeven_rate: form.targetAdr,
    available_rooms: form.availableRooms,
    out_of_service_nights: form.oosNights,
  };
}
