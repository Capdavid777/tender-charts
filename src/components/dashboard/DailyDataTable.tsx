import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { formatCurrency, formatPercent } from '@/lib/format';
import { CalendarDays, ArrowUp, ArrowDown, ChevronsUpDown, AlertTriangle, Download } from 'lucide-react';
import { cn } from '@/lib/utils';
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion';
import { isBelowCostFloor } from '@/lib/rateHealth';
import { toCsv, downloadCsv } from '@/lib/csv';



interface DailyRecord {
  date: string;
  revenue: number;
  occupancy: number | null;
  average_rate: number | null;
  rooms_sold: number | null;
}

interface DailyDataTableProps {
  data: DailyRecord[];
  dailyTarget?: number;
  title?: string;
  icon?: React.ReactNode;
  variant?: 'default' | 'forecast';
  /** Cost of servicing an occupied room; days with a lower rate are flagged. */
  roomCost?: number;
  /** File name (without extension) for the CSV export. */
  exportName?: string;
}

type SortKey = 'date' | 'revenue' | 'rooms_sold' | 'occupancy' | 'average_rate';
type SortDir = 'asc' | 'desc';

export default function DailyDataTable({ data, dailyTarget = 0, title = 'Daily Breakdown', icon, variant = 'default', roomCost = 0, exportName = 'daily-breakdown' }: DailyDataTableProps) {
  const prefersReduced = usePrefersReducedMotion();
  const [sortKey, setSortKey] = useState<SortKey>('date');
  const [sortDir, setSortDir] = useState<SortDir>('asc');

  if (data.length === 0) return null;

  const toggleSort = (key: SortKey) => {
    if (key === sortKey) {
      setSortDir(d => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      // Numeric columns are most useful highest-first on the first click
      setSortDir(key === 'date' ? 'asc' : 'desc');
    }
  };

  // Only show days with actual data
  const rows = [...data].filter(
    d => d.revenue > 0 || (d.rooms_sold ?? 0) > 0 || (d.occupancy ?? 0) > 0
  );

  const dir = sortDir === 'asc' ? 1 : -1;
  const sorted = rows.sort((a, b) => {
    if (sortKey === 'date') return a.date.localeCompare(b.date) * dir;
    const av = (a[sortKey] ?? 0) as number;
    const bv = (b[sortKey] ?? 0) as number;
    if (av === bv) return a.date.localeCompare(b.date);
    return (av - bv) * dir;
  });


  // Totals / averages
  const totalRevenue = sorted.reduce((s, d) => s + d.revenue, 0);
  const daysWithOcc = sorted.filter(d => (d.occupancy ?? 0) > 0);
  const avgOccupancy = daysWithOcc.length > 0
    ? daysWithOcc.reduce((s, d) => s + (d.occupancy || 0), 0) / daysWithOcc.length
    : 0;
  const daysWithRate = sorted.filter(d => (d.average_rate ?? 0) > 0);
  const avgRate = daysWithRate.length > 0
    ? daysWithRate.reduce((s, d) => s + (d.average_rate || 0), 0) / daysWithRate.length
    : 0;
  const totalRoomsSold = sorted.reduce((s, d) => s + (d.rooms_sold || 0), 0);

  // Best / weakest revenue day (only meaningful with more than one day)
  let bestDate: string | null = null;
  let worstDate: string | null = null;
  const revenueDays = sorted.filter(d => d.revenue > 0);
  if (revenueDays.length > 1) {
    bestDate = revenueDays.reduce((a, b) => (b.revenue > a.revenue ? b : a)).date;
    worstDate = revenueDays.reduce((a, b) => (b.revenue < a.revenue ? b : a)).date;
    if (bestDate === worstDate) worstDate = null;
  }

  const todayStr = new Date().toLocaleDateString('en-CA'); // YYYY-MM-DD, local

  const belowCostCount = sorted.filter(d => isBelowCostFloor(d.average_rate, roomCost)).length;

  // Exports the rows as shown, in the order they are sorted on screen.
  const exportCsv = () => {
    const money = (n: number) => n.toFixed(2);
    const headers = ['Date', 'Revenue (R)', 'Rooms Sold', 'Occupancy (%)', 'ADR (R)'];
    if (dailyTarget > 0) headers.push('Daily Target (R)', 'Target Progress (%)');
    if (roomCost > 0) headers.push('Room Cost (R)', 'Rate Below Room Cost');
    const line = (d: DailyRecord) => {
      const row: (string | number)[] = [
        d.date.slice(0, 10),
        money(d.revenue),
        d.rooms_sold ?? '',
        (d.occupancy ?? 0) > 0 ? ((d.occupancy as number) * 100).toFixed(2) : '',
        (d.average_rate ?? 0) > 0 ? money(d.average_rate as number) : '',
      ];
      if (dailyTarget > 0) row.push(money(dailyTarget), ((d.revenue / dailyTarget) * 100).toFixed(2));
      if (roomCost > 0) row.push(money(roomCost), isBelowCostFloor(d.average_rate, roomCost) ? 'Yes' : 'No');
      return row;
    };
    const totals: (string | number)[] = [
      'Total / Avg',
      money(totalRevenue),
      totalRoomsSold,
      avgOccupancy > 0 ? (avgOccupancy * 100).toFixed(2) : '',
      avgRate > 0 ? money(avgRate) : '',
    ];
    downloadCsv(`${exportName}.csv`, toCsv(headers, [...sorted.map(line), totals]));
  };

  const BelowCost = ({ rate }: { rate: number | null }) =>
    isBelowCostFloor(rate, roomCost) ? (
      <span
        className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-destructive bg-destructive/15 px-1.5 py-0.5 rounded whitespace-nowrap"
        title={`Below the room cost of ${formatCurrency(roomCost)}`}
      >
        <AlertTriangle className="w-3 h-3" aria-hidden="true" />
        Below cost
      </span>
    ) : null;

  const stickyHead = 'sticky top-0 z-20 bg-sidebar text-sidebar-foreground';
  const tableFoot = 'bg-secondary border-t-2 border-border';


  const SortHead = ({ label, colKey, align = 'right' }: { label: string; colKey: SortKey; align?: 'left' | 'right' }) => {
    const active = sortKey === colKey;
    const Icon = active ? (sortDir === 'asc' ? ArrowUp : ArrowDown) : ChevronsUpDown;
    return (
      <TableHead className={cn(stickyHead, align === 'right' ? 'text-right' : 'text-left')}
        aria-sort={active ? (sortDir === 'asc' ? 'ascending' : 'descending') : 'none'}>
        <Button
          type="button"
          variant="tableHeader"
          onClick={() => toggleSort(colKey)}
          aria-label={`Sort by ${label}`}
          className={cn(
            'w-full h-auto min-h-6 p-0 rounded-none whitespace-normal gap-1.5 text-sm font-semibold text-left',
            align === 'right' ? 'justify-end' : 'justify-start'
          )}
        >
          <span>{label}</span>
          <Icon aria-hidden="true" className="w-3.5 h-3.5" />
        </Button>
      </TableHead>
    );
  };

  return (
    <Card className={cn(variant === 'forecast' && 'border-dashed border-muted-foreground/30 bg-muted/20')}>
      <CardHeader className="flex flex-row items-start justify-between gap-3 flex-wrap space-y-0">
        <CardTitle className="flex items-center gap-2 flex-wrap">
          {icon || <CalendarDays className="w-5 h-5 text-primary" />}
          {title}
          {variant === 'forecast' && (
            <span className="text-xs font-normal text-muted-foreground bg-muted px-2 py-0.5 rounded-full">Projected</span>
          )}
          {belowCostCount > 0 && (
            <span className="inline-flex items-center gap-1 text-xs font-medium text-destructive bg-destructive/10 border border-destructive/30 px-2 py-0.5 rounded-full">
              <AlertTriangle className="w-3 h-3" aria-hidden="true" />
              {belowCostCount} {belowCostCount === 1 ? 'day' : 'days'} below room cost ({formatCurrency(roomCost)})
            </span>
          )}
        </CardTitle>
        <Button type="button" variant="outline" size="sm" onClick={exportCsv} className="gap-2">
          <Download className="w-4 h-4" />
          Export CSV
        </Button>
      </CardHeader>
      <CardContent>
        {/* ---------- Mobile: stacked cards ---------- */}
        <div className="sm:hidden">
          {/* Compact sort control mirrors the desktop column sorting */}
          <div className="flex flex-wrap gap-1.5 mb-3">
            {([
              { label: 'Date', key: 'date' },
              { label: 'Revenue', key: 'revenue' },
              { label: 'Rooms', key: 'rooms_sold' },
              { label: 'Occ.', key: 'occupancy' },
              { label: 'ADR', key: 'average_rate' },
            ] as { label: string; key: SortKey }[]).map(({ label, key }) => {
              const active = sortKey === key;
              const Icon = active ? (sortDir === 'asc' ? ArrowUp : ArrowDown) : ChevronsUpDown;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => toggleSort(key)}
                  aria-pressed={active}
                  aria-label={`Sort by ${label}`}
                  className={cn(
                    'flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors',
                    active
                      ? 'border-primary/40 bg-primary/10 text-foreground'
                      : 'border-border bg-secondary/40 text-muted-foreground'
                  )}
                >
                  {label}
                  <Icon className={cn('w-3 h-3', !active && 'opacity-40')} />
                </button>
              );
            })}
          </div>

          <div className="max-h-[420px] overflow-auto space-y-2 pr-0.5">
            {sorted.map((d, i) => {
              const dateLabel = new Date(d.date).toLocaleDateString('en-ZA', {
                weekday: 'short',
                day: 'numeric',
                month: 'short',
              });
              const occ = d.occupancy != null && d.occupancy > 0 ? d.occupancy * 100 : null;
              const progressPct = dailyTarget > 0 ? (d.revenue / dailyTarget) * 100 : 0;
              const progress = Math.min(progressPct, 100);
              const isBest = d.date === bestDate;
              const isWorst = d.date === worstDate;
              const isToday = d.date === todayStr;

              return (
                <div
                  key={d.date}
                  className={cn(
                    'rounded-lg border border-l-4 bg-card p-3',
                    isBest ? 'border-l-success bg-success/5' : isWorst ? 'border-l-destructive bg-destructive/5' : 'border-l-border',
                    isToday && 'ring-1 ring-inset ring-primary/40',
                    !prefersReduced && 'animate-fade-in'
                  )}
                  style={!prefersReduced ? { animationDelay: `${Math.min(i * 12, 300)}ms`, animationFillMode: 'both' } : undefined}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-sm font-medium">
                      {dateLabel}
                      {isBest && (
                        <span className="text-[10px] font-semibold uppercase tracking-wide text-success bg-success/15 px-1.5 py-0.5 rounded">Best</span>
                      )}
                      {isWorst && (
                        <span className="text-[10px] font-semibold uppercase tracking-wide text-destructive bg-destructive/15 px-1.5 py-0.5 rounded">Lowest</span>
                      )}
                    </div>
                    <div className="text-base font-semibold tabular-nums">{formatCurrency(d.revenue)}</div>
                  </div>

                  <div className="mt-2 grid grid-cols-3 gap-2 text-center">
                    <div>
                      <div className="text-[10px] uppercase tracking-wide text-muted-foreground">Rooms</div>
                      <div className="text-sm tabular-nums">{d.rooms_sold ?? '—'}</div>
                    </div>
                    <div>
                      <div className="text-[10px] uppercase tracking-wide text-muted-foreground">Occupancy</div>
                      <div className="text-sm tabular-nums">{occ != null ? formatPercent(occ) : '—'}</div>
                    </div>
                    <div>
                      <div className="text-[10px] uppercase tracking-wide text-muted-foreground">ADR</div>
                      <div className={cn('text-sm tabular-nums', isBelowCostFloor(d.average_rate, roomCost) && 'text-destructive font-semibold')}>
                        {(d.average_rate ?? 0) > 0 ? formatCurrency(d.average_rate!) : '—'}
                      </div>
                      <BelowCost rate={d.average_rate} />
                    </div>
                  </div>

                  {dailyTarget > 0 && (
                    <div className="mt-2.5 flex items-center gap-2">
                      <div className="flex-1 h-2 bg-secondary rounded-full overflow-hidden">
                        <div
                          className={cn(
                            'h-full rounded-full transition-all duration-500',
                            progressPct >= 100 ? 'bg-success' : progressPct >= 80 ? 'bg-accent' : 'bg-warning'
                          )}
                          style={{ width: `${progress}%` }}
                        />
                      </div>
                      <span className="text-[11px] font-medium text-muted-foreground w-9 text-right tabular-nums">
                        {Math.round(progressPct)}%
                      </span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Totals card */}
          <div className="mt-2 rounded-lg border-2 border-border bg-secondary p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-semibold">Total / Avg</span>
              <span className="text-base font-semibold tabular-nums">{formatCurrency(totalRevenue)}</span>
            </div>
            <div className="mt-2 grid grid-cols-3 gap-2 text-center">
              <div>
                <div className="text-[10px] uppercase tracking-wide text-muted-foreground">Rooms</div>
                <div className="text-sm font-semibold tabular-nums">{totalRoomsSold}</div>
              </div>
              <div>
                <div className="text-[10px] uppercase tracking-wide text-muted-foreground">Avg Occ.</div>
                <div className="text-sm font-semibold tabular-nums">
                  {avgOccupancy > 0 ? formatPercent(avgOccupancy * 100) : '—'}
                </div>
              </div>
              <div>
                <div className="text-[10px] uppercase tracking-wide text-muted-foreground">Avg ADR</div>
                <div className="text-sm font-semibold tabular-nums">
                  {avgRate > 0 ? formatCurrency(Math.round(avgRate)) : '—'}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ---------- Desktop: table ---------- */}
        {/* The shadcn Table renders its own overflow wrapper, so constrain that
            element directly — otherwise it, not this div, is the scrollport and
            the sticky header/footer never pin. */}
        <div className="hidden sm:block [&>div]:max-h-[400px] [&>div]:overflow-auto">
          <Table>

            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <SortHead label="Date" colKey="date" align="left" />
                <SortHead label="Revenue" colKey="revenue" />
                <SortHead label="Rooms Sold" colKey="rooms_sold" />
                <SortHead label="Occupancy" colKey="occupancy" />
                <SortHead label="ADR" colKey="average_rate" />

                {dailyTarget > 0 && (
                  <TableHead className={cn(stickyHead, 'text-left min-w-[180px]')}>Daily Target Progress</TableHead>
                )}
              </TableRow>
            </TableHeader>
            <TableBody>
              {sorted.map((d, i) => {
                const dateLabel = new Date(d.date).toLocaleDateString('en-ZA', {
                  weekday: 'short',
                  day: 'numeric',
                  month: 'short',
                });
                const occ = d.occupancy != null && d.occupancy > 0 ? d.occupancy * 100 : null;
                const progress = dailyTarget > 0 ? Math.min((d.revenue / dailyTarget) * 100, 100) : 0;
                const progressPct = dailyTarget > 0 ? (d.revenue / dailyTarget) * 100 : 0;
                const isBest = d.date === bestDate;
                const isWorst = d.date === worstDate;
                const isToday = d.date === todayStr;

                return (
                  <TableRow
                    key={d.date}
                    className={cn(
                      isBest && 'bg-success/10',
                      isWorst && 'bg-destructive/10',
                      isToday && 'ring-1 ring-inset ring-primary/40',
                      !prefersReduced && 'animate-fade-in'
                    )}
                    style={!prefersReduced ? { animationDelay: `${Math.min(i * 12, 300)}ms`, animationFillMode: 'both' } : undefined}
                  >
                    <TableCell className="font-medium">
                      <span className="flex items-center gap-2">
                        {dateLabel}
                        {isBest && (
                          <span className="text-[10px] font-semibold uppercase tracking-wide text-success bg-success/15 px-1.5 py-0.5 rounded">Best</span>
                        )}
                        {isWorst && (
                          <span className="text-[10px] font-semibold uppercase tracking-wide text-destructive bg-destructive/15 px-1.5 py-0.5 rounded">Lowest</span>
                        )}
                      </span>
                    </TableCell>

                    <TableCell className="text-right">{formatCurrency(d.revenue)}</TableCell>
                    <TableCell className="text-right">{d.rooms_sold ?? '—'}</TableCell>
                    <TableCell className="text-right">
                      {occ != null ? formatPercent(occ) : '—'}
                    </TableCell>
                    <TableCell className={cn('text-right', isBelowCostFloor(d.average_rate, roomCost) && 'text-destructive font-semibold')}>
                      <span className="inline-flex items-center justify-end gap-2 flex-wrap">
                        <BelowCost rate={d.average_rate} />
                        {(d.average_rate ?? 0) > 0 ? formatCurrency(d.average_rate!) : '—'}
                      </span>
                    </TableCell>
                    {dailyTarget > 0 && (
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <div className="flex-1 h-5 bg-secondary rounded-full overflow-hidden">
                            <div
                              className={cn(
                                'h-full rounded-full transition-all duration-500',
                                progressPct >= 100 ? 'bg-success' : progressPct >= 80 ? 'bg-accent' : 'bg-warning'
                              )}
                              style={{ width: `${progress}%` }}
                            />
                          </div>
                          <span className="text-xs font-medium text-muted-foreground w-10 text-right">
                            {Math.round(progressPct)}%
                          </span>
                        </div>
                      </TableCell>
                    )}
                  </TableRow>
                );
              })}
              {/* Summary row — sits naturally at the end of the table */}
              <TableRow className="font-semibold hover:bg-transparent">
                <TableCell className={tableFoot}>Total / Avg</TableCell>
                <TableCell className={cn(tableFoot, 'text-right')}>{formatCurrency(totalRevenue)}</TableCell>
                <TableCell className={cn(tableFoot, 'text-right')}>{totalRoomsSold}</TableCell>
                <TableCell className={cn(tableFoot, 'text-right')}>
                  {avgOccupancy > 0 ? formatPercent(avgOccupancy * 100) : '—'}
                </TableCell>
                <TableCell className={cn(tableFoot, 'text-right')}>
                  {avgRate > 0 ? formatCurrency(Math.round(avgRate)) : '—'}
                </TableCell>
                {dailyTarget > 0 && <TableCell className={tableFoot} />}
              </TableRow>

            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}