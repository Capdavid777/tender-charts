import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Settings2, Save } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger,
} from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { supabase } from '@/integrations/supabase/client';
import { toTargetRow, validateTargetForm } from '@/lib/targets';
import { daysInMonthOf } from '@/lib/monthSummary';

export interface StoredTarget {
  target_revenue: number;
  target_occupancy: number | null;
  available_rooms: number;
  breakeven_rate: number;
  room_cost_per_occupied: number;
  out_of_service_nights: number;
}

interface TargetsManagerProps {
  targets: Record<string, StoredTarget>;
  /** Month the dialog opens on, as YYYY-MM. */
  month: string;
  /** Rooms to suggest for a month that has no targets yet. */
  fallbackRooms: number;
}

const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

type Fields = {
  targetRevenue: string;
  targetOccupancyPct: string;
  roomCost: string;
  targetAdr: string;
  availableRooms: string;
  oosNights: string;
};

const show = (n: number | null | undefined) => (n ? String(Number(n)) : '');

function fieldsFor(target: StoredTarget | undefined, fallbackRooms: number): Fields {
  return {
    targetRevenue: show(target?.target_revenue),
    targetOccupancyPct: target?.target_occupancy ? String(Number((target.target_occupancy * 100).toFixed(2))) : '',
    roomCost: show(target?.room_cost_per_occupied),
    targetAdr: show(target?.breakeven_rate),
    availableRooms: String(target?.available_rooms || fallbackRooms || ''),
    oosNights: String(target?.out_of_service_nights ?? 0),
  };
}

/** Accepts "1 233 165,72", "1,233,165.72" and "R1233165.72". */
function parseAmount(text: string): number {
  let t = text.replace(/[R\s%]/gi, '');
  if (t === '') return 0;
  if (t.includes(',') && t.includes('.')) t = t.replace(/,/g, '');
  else if (/,\d{1,2}$/.test(t)) t = t.replace(',', '.');
  else t = t.replace(/,/g, '');
  return Number(t);
}

export default function TargetsManager({ targets, month, fallbackRooms }: TargetsManagerProps) {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [monthKey, setMonthKey] = useState(month);
  const [fields, setFields] = useState<Fields>(() => fieldsFor(targets[month], fallbackRooms));
  const [problem, setProblem] = useState<string | null>(null);

  const thisYear = new Date().getFullYear();
  const years = useMemo(() => [thisYear - 1, thisYear, thisYear + 1, thisYear + 2], [thisYear]);
  const [yearStr, monthStr] = (monthKey || `${thisYear}-01`).split('-');

  // Each time the dialog opens, start on the month the page is showing.
  useEffect(() => {
    if (open) {
      const start = month || `${thisYear}-${String(new Date().getMonth() + 1).padStart(2, '0')}`;
      setMonthKey(start);
      setFields(fieldsFor(targets[start], fallbackRooms));
      setProblem(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const pickMonth = (key: string) => {
    setMonthKey(key);
    setFields(fieldsFor(targets[key], fallbackRooms));
    setProblem(null);
  };

  const set = (name: keyof Fields) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setFields(f => ({ ...f, [name]: e.target.value }));

  const save = useMutation({
    mutationFn: async () => {
      const form = {
        targetRevenue: parseAmount(fields.targetRevenue),
        targetOccupancyPct: parseAmount(fields.targetOccupancyPct),
        roomCost: parseAmount(fields.roomCost),
        targetAdr: parseAmount(fields.targetAdr),
        availableRooms: parseAmount(fields.availableRooms),
        oosNights: parseAmount(fields.oosNights),
      };
      if (Object.values(form).some(v => Number.isNaN(v))) throw new Error('Please enter numbers only.');
      const issue = validateTargetForm(form, monthKey);
      if (issue) throw new Error(issue);
      const { error } = await supabase
        .from('monthly_targets')
        .upsert(toTargetRow(form, monthKey) as never, { onConflict: 'year,month' });
      if (error) throw new Error('The targets could not be saved. Please try again.');
    },
    onSuccess: () => {
      // Targets feed every page, so refresh everything that is on screen.
      queryClient.invalidateQueries();
      window.dispatchEvent(new Event('app:refresh-data'));
      toast.success(`Targets saved for ${MONTH_NAMES[Number(monthStr) - 1]} ${yearStr}`);
      setOpen(false);
    },
    onError: (e: Error) => setProblem(e.message),
  });

  const exists = Boolean(targets[monthKey]);
  const capacity = (parseAmount(fields.availableRooms) || 0) * daysInMonthOf(monthKey);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" className="gap-2">
          <Settings2 className="w-4 h-4" />
          Targets
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Monthly targets</DialogTitle>
          <DialogDescription>
            Set or adjust the targets for any month. Changes show across the dashboard straight away.
          </DialogDescription>
        </DialogHeader>

        <form
          className="space-y-4"
          onSubmit={e => { e.preventDefault(); setProblem(null); save.mutate(); }}
        >
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="target-month">Month</Label>
              <Select value={monthStr} onValueChange={m => pickMonth(`${yearStr}-${m}`)}>
                <SelectTrigger id="target-month"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {MONTH_NAMES.map((name, i) => (
                    <SelectItem key={name} value={String(i + 1).padStart(2, '0')}>{name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="target-year">Year</Label>
              <Select value={yearStr} onValueChange={y => pickMonth(`${y}-${monthStr}`)}>
                <SelectTrigger id="target-year"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {(years.includes(Number(yearStr)) ? years : [Number(yearStr), ...years]).map(y => (
                    <SelectItem key={y} value={String(y)}>{y}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <p className="text-xs text-muted-foreground">
            {exists ? 'Showing the targets saved for this month.' : 'No targets saved for this month yet.'}
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="target-revenue">Target revenue (R)</Label>
              <Input id="target-revenue" inputMode="decimal" value={fields.targetRevenue} onChange={set('targetRevenue')} placeholder="1233165.72" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="target-occupancy">Target occupancy (whole %)</Label>
              <Input id="target-occupancy" inputMode="decimal" value={fields.targetOccupancyPct} onChange={set('targetOccupancyPct')} placeholder="55" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="target-adr">Average daily rate target (R)</Label>
              <Input id="target-adr" inputMode="decimal" value={fields.targetAdr} onChange={set('targetAdr')} placeholder="1418.17" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="target-cost">Room cost per occupied room (R)</Label>
              <Input id="target-cost" inputMode="decimal" value={fields.roomCost} onChange={set('roomCost')} placeholder="779.99" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="target-rooms">Total rooms</Label>
              <Input id="target-rooms" inputMode="numeric" value={fields.availableRooms} onChange={set('availableRooms')} placeholder="51" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="target-oos">Out-of-service room nights</Label>
              <Input id="target-oos" inputMode="numeric" value={fields.oosNights} onChange={set('oosNights')} placeholder="0" />
              {capacity > 0 && (
                <p className="text-xs text-muted-foreground">Out of {capacity.toLocaleString('en-ZA')} room nights in the month.</p>
              )}
            </div>
          </div>

          {problem && (
            <p role="alert" className="text-sm text-destructive">{problem}</p>
          )}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={save.isPending} className="gap-2">
              <Save className="w-4 h-4" />
              {save.isPending ? 'Saving…' : 'Save targets'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
