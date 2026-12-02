import { useState, useMemo } from 'react';
import { useQuery, type QueryClient } from '@tanstack/react-query';
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Download, TrendingUp, TrendingDown, Trophy, Target, Gauge, BarChart3 } from 'lucide-react';
import { formatCurrency, formatPercent } from '@/lib/format';
import { supabase } from '@/integrations/supabase/client';
import MonthSelector from '@/components/MonthSelector';
import { useMonth } from '@/contexts/MonthContext';
import {
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
  Legend,
} from 'recharts';
import KPICard from '@/components/dashboard/KPICard';
import { axisProps, gridProps, lineCursor, CHART_COLORS } from '@/lib/chartTheme';

interface YearData {
  year: string;
  revenue: number;
  occupancy: number;
  roomsSold: number;
  avgRate: number;
}

const historicalQueryKey = (monthNum: number | null) => ['historical-by-month', monthNum] as const;
const HISTORICAL_STALE_TIME = 1000 * 60 * 5;

async function fetchHistoricalByMonth(monthNum: number): Promise<YearData[]> {
  {

      const [dailyRes, annualRes] = await Promise.all([
        supabase
          .from('daily_revenue')
          .select('date, revenue, rooms_sold, average_rate, occupancy')
          .is('room_type_id', null)
          .order('date', { ascending: true }),
        supabase
          .from('annual_summary')
          .select('*')
          .order('year', { ascending: true }),
      ]);

      if (dailyRes.error) throw dailyRes.error;

      // Group daily data by year for the selected month
      const yearMap = new Map<number, { revenue: number; roomsSold: number; rates: number[]; occupancies: number[] }>();

      const today = new Date();
      today.setHours(0, 0, 0, 0);

      (dailyRes.data || []).forEach(row => {
        const d = new Date(row.date);
        d.setHours(0, 0, 0, 0);
        if (d.getMonth() + 1 !== monthNum) return;
        // Exclude forecast data (today and future dates)
        if (d >= today) return;
        const year = d.getFullYear();
        const existing = yearMap.get(year) || { revenue: 0, roomsSold: 0, rates: [], occupancies: [] };
        existing.revenue += Number(row.revenue || 0);
        existing.roomsSold += Number(row.rooms_sold || 0);
        if (row.average_rate && Number(row.average_rate) > 0) existing.rates.push(Number(row.average_rate));
        if (row.occupancy && Number(row.occupancy) > 0) existing.occupancies.push(Number(row.occupancy));
        yearMap.set(year, existing);
      });

      // For years without daily data, fall back to annual_summary
      if (annualRes.data) {
        annualRes.data.forEach(row => {
          if (!yearMap.has(row.year)) {
            yearMap.set(row.year, {
              revenue: Number(row.total_revenue),
              roomsSold: Number(row.total_rooms_sold),
              rates: row.average_rate ? [Number(row.average_rate)] : [],
              occupancies: row.occupancy_percentage ? [Number(row.occupancy_percentage) / 100] : [],
            });
          }
        });
      }

      return Array.from(yearMap.entries())
        .sort(([a], [b]) => a - b)
        .map(([year, d]) => ({
          year: String(year),
          revenue: d.revenue,
          roomsSold: d.roomsSold,
          occupancy: d.occupancies.length > 0
            ? Number(((d.occupancies.reduce((s, v) => s + v, 0) / d.occupancies.length) * 100).toFixed(2))
            : 0,
          avgRate: d.rates.length > 0
            ? Number((d.rates.reduce((s, v) => s + v, 0) / d.rates.length).toFixed(2))
            : 0,
        }));
  }
}

/** Warm the Historical page's data when its nav link is hovered/focused. */
export function prefetchRouteData(queryClient: QueryClient, month?: string) {
  const monthNum = month ? Number(month.split('-')[1]) : null;
  if (!monthNum) return;
  queryClient.prefetchQuery({
    queryKey: historicalQueryKey(monthNum),
    queryFn: () => fetchHistoricalByMonth(monthNum),
    staleTime: HISTORICAL_STALE_TIME,
  });
}

type MetricKey = 'revenue' | 'revpar' | 'avgRate' | 'occupancy';
const METRICS: { key: MetricKey; label: string }[] = [
  { key: 'revenue', label: 'Revenue' },
  { key: 'revpar', label: 'RevPAR' },
  { key: 'avgRate', label: 'ADR' },
  { key: 'occupancy', label: 'Occupancy' },
];
const fmtMetric = (k: MetricKey, v: number) => (k === 'occupancy' ? formatPercent(v) : formatCurrency(v));
const pctChange = (cur: number, prev: number | undefined) =>
  prev === undefined || prev === 0 ? null : ((cur - prev) / prev) * 100;

function DeltaChip({ value, suffix = '%' }: { value: number | null; suffix?: string }) {
  if (value === null || !isFinite(value)) return <span className="text-xs text-muted-foreground">—</span>;
  const up = value >= 0;
  return (
    <span className={`inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[11px] font-medium tabular-nums ${up ? 'bg-success/15 text-success' : 'bg-destructive/15 text-destructive'}`}>
      {up ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
      {up ? '+' : ''}{value.toFixed(1)}{suffix}
    </span>
  );
}

export default function Historical() {
  const prefersReducedMotion = usePrefersReducedMotion();
  const [sortColumn, setSortColumn] = useState<string>('year');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc');
  const [metric, setMetric] = useState<MetricKey>('revenue');
  const { selectedMonth } = useMonth();

  const monthNum = selectedMonth ? Number(selectedMonth.split('-')[1]) : null;
  const selectedYear = selectedMonth ? selectedMonth.split('-')[0] : '';
  const monthName = monthNum
    ? new Date(2000, monthNum - 1).toLocaleDateString('en-ZA', { month: 'long' })
    : '';
  const now = new Date();
  const inProgress = monthNum === now.getMonth() + 1 && Number(selectedYear) === now.getFullYear();
  const daysCounted = now.getDate() - 1;
  const daysInSelMonth = monthNum ? new Date(Number(selectedYear), monthNum, 0).getDate() : 0;
  const partialNote = `${monthName} in progress: ${daysCounted} of ${daysInSelMonth} days counted, so no comparison yet`;

  const { data: historicalData = [] } = useQuery<YearData[]>({
    queryKey: historicalQueryKey(monthNum),
    enabled: monthNum !== null,
    queryFn: () => fetchHistoricalByMonth(monthNum as number),
    staleTime: HISTORICAL_STALE_TIME,
  });

  // Enrich with RevPAR and YoY deltas (sorted ascending by year)
  const enriched = useMemo(() => {
    const asc = [...historicalData].sort((a, b) => Number(a.year) - Number(b.year));
    return asc.map((d, i) => {
      const prev = asc[i - 1];
      const revpar = Number(((d.avgRate * d.occupancy) / 100).toFixed(2));
      const prevRevpar = prev ? (prev.avgRate * prev.occupancy) / 100 : undefined;
      if (inProgress && d.year === selectedYear) {
        return { ...d, revpar, yoyRevenue: null, yoyOccPts: null, yoyAdr: null, yoyRevpar: null };
      }
      return {
        ...d,
        revpar,
        yoyRevenue: pctChange(d.revenue, prev?.revenue),
        yoyOccPts: prev ? d.occupancy - prev.occupancy : null,
        yoyAdr: pctChange(d.avgRate, prev?.avgRate),
        yoyRevpar: pctChange(revpar, prevRevpar),
      };
    });
  }, [historicalData, inProgress, selectedYear]);

  const stats = useMemo(() => {
    if (enriched.length === 0) return null;
    const current = enriched.find(d => d.year === selectedYear) ?? enriched[enriched.length - 1];
    const prev = enriched.find(d => Number(d.year) === Number(current.year) - 1);
    const record = enriched.reduce((m, d) => (d.revenue > m.revenue ? d : m), enriched[0]);
    const window5 = enriched.filter(d => Number(d.year) < Number(current.year)).slice(-5);
    const base = window5.length ? window5 : enriched;
    const avg = (k: MetricKey) => base.reduce((s, d) => s + d[k], 0) / base.length;
    const revparLeader = enriched.reduce((m, d) => (d.revpar > m.revpar ? d : m), enriched[0]);
    return {
      current, prev, record, revparLeader, benchYears: base.length,
      bench: { revenue: avg('revenue'), revpar: avg('revpar'), avgRate: avg('avgRate'), occupancy: avg('occupancy') },
    };
  }, [enriched, selectedYear]);

  const handleSort = (column: string) => {
    if (sortColumn === column) setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    else { setSortColumn(column); setSortDirection('desc'); }
  };

  const sortedData = useMemo(() => [...enriched].sort((a, b) => {
    const aValue = a[sortColumn as keyof typeof a];
    const bValue = b[sortColumn as keyof typeof b];
    const multiplier = sortDirection === 'asc' ? 1 : -1;
    if (typeof aValue === 'string') return aValue.localeCompare(bValue as string) * multiplier;
    return (((aValue as number) ?? -Infinity) - ((bValue as number) ?? -Infinity)) * multiplier;
  }), [enriched, sortColumn, sortDirection]);

  const exportToCSV = () => {
    const headers = ['Year', 'Rooms Sold', 'Occupancy %', 'Revenue', 'Avg Rate', 'RevPAR', 'YoY Revenue %', 'YoY Occupancy pts', 'YoY ADR %', 'YoY RevPAR %'];
    const f = (v: number | null) => (v === null ? '' : v.toFixed(2));
    const rows = enriched.map(d => [d.year, d.roomsSold, d.occupancy, d.revenue, d.avgRate, d.revpar, f(d.yoyRevenue), f(d.yoyOccPts), f(d.yoyAdr), f(d.yoyRevpar)]);
    const csvContent = [headers.join(','), ...rows.map(row => row.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `historical_${monthName.toLowerCase()}_data.csv`;
    link.click();
  };

  const ChartTooltip = ({ active, payload, label }: any) => {
    if (!active || !payload?.length) return null;
    return (
      <div className="bg-card border rounded-lg shadow-lg p-3">
        <p className="font-medium text-foreground mb-2">{label}</p>
        {payload.map((entry: any, i: number) => (
          <p key={i} className="text-sm" style={{ color: entry.color }}>
            {entry.name}: {entry.dataKey === 'occupancy' ? formatPercent(entry.value) : formatCurrency(entry.value)}
          </p>
        ))}
      </div>
    );
  };

  const metricLabel = METRICS.find(m => m.key === metric)!.label;
  const yFmt = (v: number) =>
    metric === 'occupancy' ? `${v}%` : metric === 'revenue' ? `R${(v / 1000).toFixed(0)}k` : `R${Math.round(v)}`;
  const isRecord = (year: string) => stats?.record.year === year;
  const isCurrent = (year: string) => stats?.current.year === year;

  const columns = [
    { key: 'year', label: 'Year' },
    { key: 'roomsSold', label: 'Rooms Sold' },
    { key: 'occupancy', label: 'Occupancy' },
    { key: 'revenue', label: 'Revenue' },
    { key: 'avgRate', label: 'ADR' },
    { key: 'revpar', label: 'RevPAR' },
  ];

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div>
            <h2 className="text-2xl font-bold text-foreground">Historical Trends</h2>
            <p className="text-muted-foreground">How every {monthName || 'month'} compares year over year</p>
          </div>
          <div className="flex items-center gap-2">
            <MonthSelector />
            <Button onClick={exportToCSV} variant="outline" className="gap-2">
              <Download className="w-4 h-4" />
              Export CSV
            </Button>
          </div>
        </div>

        {stats && (
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <KPICard
              title={`Revenue vs ${stats.prev ? stats.prev.year : 'last year'}`}
              value={formatCurrency(stats.current.revenue)}
              subtitle={inProgress && isCurrent(stats.current.year) ? partialNote : stats.prev
                ? `${stats.current.revenue >= stats.prev.revenue ? '+' : ''}${formatCurrency(stats.current.revenue - stats.prev.revenue)} vs ${formatCurrency(stats.prev.revenue)} in ${stats.prev.year}`
                : `No ${monthName} data for the prior year`}
              icon={stats.current.yoyRevenue !== null && stats.current.yoyRevenue < 0 ? <TrendingDown className="w-5 h-5" /> : <TrendingUp className="w-5 h-5" />}
              trend={stats.current.yoyRevenue !== null ? { value: Number(stats.current.yoyRevenue.toFixed(1)), label: `vs ${stats.prev?.year ?? 'last year'}` } : undefined}
            />
            <KPICard
              title={`Record year (${stats.record.year})`}
              value={formatCurrency(stats.record.revenue)}
              subtitle={inProgress && isCurrent(stats.current.year) ? partialNote : isCurrent(stats.record.year)
                ? `${stats.current.year} is the best ${monthName} on record`
                : `${stats.current.year} is ${formatCurrency(stats.record.revenue - stats.current.revenue)} below the record`}
              icon={<Trophy className="w-5 h-5" />}
            />
            <KPICard
              title={`${stats.benchYears}-year average`}
              value={formatCurrency(stats.bench.revenue)}
              subtitle={inProgress && isCurrent(stats.current.year) ? `Occupancy ${formatPercent(stats.bench.occupancy)} · ${partialNote}` : `Occupancy ${formatPercent(stats.bench.occupancy)} · ${stats.current.year} is ${stats.current.revenue >= stats.bench.revenue ? 'above' : 'below'} average`}
              icon={<Target className="w-5 h-5" />}
            />
            <KPICard
              title="RevPAR (earnings per room)"
              value={formatCurrency(stats.current.revpar)}
              subtitle={`Best: ${stats.revparLeader.year} at ${formatCurrency(stats.revparLeader.revpar)} · avg ${formatCurrency(stats.bench.revpar)}`}
              icon={<Gauge className="w-5 h-5" />}
              trend={stats.current.yoyRevpar !== null ? { value: Number(stats.current.yoyRevpar.toFixed(1)), label: 'vs last year' } : undefined}
            />
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          <Card className="lg:col-span-3">
            <CardHeader className="flex flex-row items-center justify-between flex-wrap gap-3 space-y-0">
              <CardTitle className="flex items-center gap-2">
                <BarChart3 className="w-5 h-5 text-accent" />
                {monthName} {metricLabel} by Year
              </CardTitle>
              <div className="flex rounded-lg border bg-secondary/40 p-0.5" role="tablist" aria-label="Chart metric">
                {METRICS.map(m => (
                  <button
                    key={m.key}
                    type="button"
                    role="tab"
                    aria-selected={metric === m.key}
                    onClick={() => setMetric(m.key)}
                    className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${metric === m.key ? 'bg-primary text-primary-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'}`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </CardHeader>
            <CardContent>
              <div className="h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={enriched} margin={{ top: 20, right: 20, left: 10, bottom: 10 }}>
                    <CartesianGrid {...gridProps} />
                    <XAxis dataKey="year" {...axisProps} />
                    <YAxis tickFormatter={yFmt} {...axisProps} />
                    <Tooltip content={<ChartTooltip />} cursor={lineCursor} />
                    {stats && (
                      <ReferenceLine
                        y={stats.bench[metric]}
                        stroke="hsl(var(--accent))"
                        strokeDasharray="6 4"
                        label={{ value: `Avg ${fmtMetric(metric, stats.bench[metric])}`, position: 'insideTopRight', fill: 'hsl(var(--muted-foreground))', fontSize: 11 }}
                      />
                    )}
                    <Bar dataKey={metric} name={metricLabel} fill={CHART_COLORS[0]} radius={[6, 6, 0, 0]} maxBarSize={56}
                      isAnimationActive={!prefersReducedMotion} animationDuration={900} />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-success" />
                Rate vs Volume
              </CardTitle>
              <p className="text-sm text-muted-foreground">Was growth driven by higher rates (ADR) or more rooms filled (occupancy)?</p>
            </CardHeader>
            <CardContent>
              <div className="h-[260px]">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={enriched} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                    <CartesianGrid {...gridProps} />
                    <XAxis dataKey="year" {...axisProps} />
                    <YAxis yAxisId="adr" tickFormatter={(v) => `R${Math.round(v)}`} {...axisProps} />
                    <YAxis yAxisId="occ" orientation="right" domain={[0, 100]} tickFormatter={(v) => `${v}%`} {...axisProps} />
                    <Tooltip content={<ChartTooltip />} cursor={lineCursor} />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    <Bar yAxisId="adr" dataKey="avgRate" name="ADR" fill={CHART_COLORS[0]} radius={[4, 4, 0, 0]} maxBarSize={36}
                      isAnimationActive={!prefersReducedMotion} />
                    <Line yAxisId="occ" type="monotone" dataKey="occupancy" name="Occupancy" stroke={CHART_COLORS[1]} strokeWidth={3}
                      dot={{ fill: CHART_COLORS[1], strokeWidth: 2 }} isAnimationActive={!prefersReducedMotion} />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Year-by-Year {monthName} Comparison</CardTitle>
            <p className="text-sm text-muted-foreground">Coloured badges show the change from the year before.</p>
          </CardHeader>
          <CardContent>
            {/* Mobile: stacked cards */}
            <div className="sm:hidden">
              <div className="flex flex-wrap gap-1.5 mb-3">
                {columns.map(({ key, label }) => {
                  const active = sortColumn === key;
                  const Icon = sortDirection === 'asc' ? TrendingUp : TrendingDown;
                  return (
                    <button key={key} type="button" onClick={() => handleSort(key)} aria-pressed={active} aria-label={`Sort by ${label}`}
                      className={`flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors ${active ? 'border-primary/40 bg-primary/10 text-foreground' : 'border-border bg-secondary/40 text-muted-foreground'}`}>
                      {label}
                      {active && <Icon className="w-3 h-3" />}
                    </button>
                  );
                })}
              </div>
              <div className="space-y-2">
                {sortedData.map((row, index) => (
                  <div key={row.year}
                    className={`rounded-lg border border-l-4 ${isRecord(row.year) ? 'border-l-accent' : 'border-l-primary/40'} bg-card p-3 ${prefersReducedMotion ? '' : 'animate-fade-in'}`}
                    style={prefersReducedMotion ? undefined : { animationDelay: `${Math.min(index * 30, 300)}ms`, animationFillMode: 'both' }}>
                    <div className="flex items-start justify-between gap-2">
                      <span className="flex items-center gap-1.5 text-sm font-semibold">
                        {row.year}
                        {isRecord(row.year) && <Trophy className="w-3.5 h-3.5 text-accent" aria-label="Record year" />}
                        {isCurrent(row.year) && <span className="rounded bg-primary/15 px-1.5 text-[10px] text-primary">Selected</span>}
                      </span>
                      <div className="text-right">
                        <div className="text-base font-semibold tabular-nums">{formatCurrency(row.revenue)}</div>
                        <DeltaChip value={row.yoyRevenue} />
                      </div>
                    </div>
                    <div className="mt-2 grid grid-cols-4 gap-2 text-center">
                      {[
                        { l: 'Rooms', v: row.roomsSold.toLocaleString() },
                        { l: 'Occ.', v: formatPercent(row.occupancy) },
                        { l: 'ADR', v: formatCurrency(row.avgRate) },
                        { l: 'RevPAR', v: formatCurrency(row.revpar) },
                      ].map(c => (
                        <div key={c.l}>
                          <div className="text-[10px] uppercase tracking-wide text-muted-foreground">{c.l}</div>
                          <div className="text-xs tabular-nums">{c.v}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Desktop: table */}
            <div className="hidden sm:block overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b">
                    {columns.map(({ key, label }) => (
                      <th key={key} className="text-left py-3 px-4 font-medium text-muted-foreground cursor-pointer hover:text-foreground transition-colors" onClick={() => handleSort(key)}>
                        <div className="flex items-center gap-1">
                          {label}
                          {sortColumn === key && (sortDirection === 'asc' ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />)}
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {sortedData.map((row) => (
                    <tr key={row.year} className={`border-b last:border-0 hover:bg-muted/50 ${isCurrent(row.year) ? 'bg-primary/5' : ''}`}>
                      <td className="py-3 px-4 font-medium">
                        <div className="flex items-center gap-2">
                          {row.year}
                          {isRecord(row.year) && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-accent/15 px-2 py-0.5 text-[11px] font-medium text-accent">
                              <Trophy className="w-3 h-3" /> Record
                            </span>
                          )}
                          {isCurrent(row.year) && <span className="rounded-full bg-primary/15 px-2 py-0.5 text-[11px] text-primary">Selected</span>}
                        </div>
                      </td>
                      <td className="py-3 px-4 tabular-nums">{row.roomsSold.toLocaleString()}</td>
                      <td className="py-3 px-4 tabular-nums"><div className="flex items-center gap-2">{formatPercent(row.occupancy)}<DeltaChip value={row.yoyOccPts} suffix=" pts" /></div></td>
                      <td className="py-3 px-4 tabular-nums"><div className="flex items-center gap-2">{formatCurrency(row.revenue)}<DeltaChip value={row.yoyRevenue} /></div></td>
                      <td className="py-3 px-4 tabular-nums"><div className="flex items-center gap-2">{formatCurrency(row.avgRate)}<DeltaChip value={row.yoyAdr} /></div></td>
                      <td className="py-3 px-4 tabular-nums"><div className="flex items-center gap-2">{formatCurrency(row.revpar)}<DeltaChip value={row.yoyRevpar} /></div></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
