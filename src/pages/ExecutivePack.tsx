import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import DOMPurify from 'dompurify';
import { ArrowLeft, Printer } from 'lucide-react';
import rsLogo from '@/assets/rs-logo.png';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import MonthSelector from '@/components/MonthSelector';
import RevenueChart from '@/components/dashboard/RevenueChart';
import { useMonth } from '@/contexts/MonthContext';
import { formatCurrency, formatPercent } from '@/lib/format';
import { summarizeMonth } from '@/lib/monthSummary';
import { outOfServiceImpact } from '@/lib/outOfService';
import { isBelowCostFloor } from '@/lib/rateHealth';
import {
  DASHBOARD_CORE_KEY, CORE_STALE_TIME, fetchDashboardCore, fetchOtherIncome, otherIncomeQueryKey,
} from '@/pages/Dashboard';
import { analysisQueryKey, ANALYSIS_STALE_TIME, fetchMonthlyAnalysis } from '@/pages/Analysis';

const dayLabel = (iso: string) => {
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-ZA', { weekday: 'short', day: 'numeric', month: 'short' });
};

export default function ExecutivePack() {
  const { selectedMonth } = useMonth();

  const core = useQuery({ queryKey: DASHBOARD_CORE_KEY, queryFn: fetchDashboardCore, staleTime: CORE_STALE_TIME });
  const otherIncome = useQuery({
    queryKey: otherIncomeQueryKey(selectedMonth),
    queryFn: () => fetchOtherIncome(selectedMonth),
    enabled: Boolean(selectedMonth),
    staleTime: CORE_STALE_TIME,
  });
  const analysis = useQuery({
    queryKey: analysisQueryKey(selectedMonth),
    queryFn: () => fetchMonthlyAnalysis(selectedMonth),
    enabled: Boolean(selectedMonth),
    staleTime: ANALYSIS_STALE_TIME,
  });

  const monthLabel = useMemo(() => {
    const [y, m] = (selectedMonth || '').split('-').map(Number);
    return y && m ? new Date(y, m - 1, 1).toLocaleDateString('en-ZA', { month: 'long', year: 'numeric' }) : '';
  }, [selectedMonth]);

  const pack = useMemo(() => {
    if (!core.data || !selectedMonth) return null;
    const target = core.data.monthlyTargets[selectedMonth];
    const summary = summarizeMonth(core.data.allData, selectedMonth, new Date(), target?.available_rooms || core.data.totalRooms);
    const otherTotal = (otherIncome.data ?? []).reduce((s, i) => s + Number(i.revenue), 0);
    const dailyTarget = target?.target_revenue && summary.daysInMonth ? target.target_revenue / summary.daysInMonth : 0;
    const targetToDate = dailyTarget * summary.actual.length;
    const totalRevenue = summary.roomRevenue + otherTotal;
    const rooms = target?.available_rooms || core.data.totalRooms;
    const oosNights = target?.out_of_service_nights || 0;
    return {
      summary,
      target,
      otherTotal,
      dailyTarget,
      targetToDate,
      totalRevenue,
      variancePct: targetToDate > 0 ? ((totalRevenue - targetToDate) / targetToDate) * 100 : null,
      roomCost: target?.room_cost_per_occupied || 0,
      targetAdr: target?.breakeven_rate || 0,
      targetOccPct: (target?.target_occupancy || 0) * 100,
      oosNights,
      oos: outOfServiceImpact({
        availableRooms: rooms,
        daysInMonth: summary.daysInMonth,
        daysCounted: summary.daysCounted,
        oosNights,
        roomsSold: summary.roomsSold,
        targetAdr: target?.breakeven_rate || 0,
        targetOccupancy: target?.target_occupancy || 0,
      }),
      chart: summary.actual.map(d => {
        const [y, m, day] = d.date.slice(0, 10).split('-').map(Number);
        const date = new Date(y, m - 1, day);
        return {
          date: date.toLocaleDateString('en-ZA', { day: 'numeric', month: 'short' }),
          revenue: Number(d.revenue),
          target: dailyTarget,
          isWeekend: date.getDay() === 0 || date.getDay() === 6,
        };
      }),
    };
  }, [core.data, otherIncome.data, selectedMonth]);

  // With no month chosen the month queries never run, so they must not count as loading.
  const loading = Boolean(selectedMonth) && (core.isPending || otherIncome.isPending || analysis.isPending);
  const failed = core.isError || otherIncome.isError || analysis.isError;
  const inProgress = pack ? pack.summary.forecast.length > 0 || pack.summary.daysCounted < pack.summary.daysInMonth : false;
  const belowCostDays = pack ? pack.summary.actual.filter(d => isBelowCostFloor(d.average_rate, pack.roomCost)).length : 0;

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Toolbar — never printed */}
      <div className="print:hidden sticky top-0 z-40 border-b bg-card">
        <div className="mx-auto max-w-[680px] px-4 py-3 flex items-center justify-between gap-3 flex-wrap">
          <Button asChild variant="ghost" size="sm" className="gap-2">
            <Link to="/dashboard"><ArrowLeft className="w-4 h-4" />Back to dashboard</Link>
          </Button>
          <div className="flex items-center gap-2 flex-wrap">
            <MonthSelector />
            <Button onClick={() => window.print()} disabled={loading || failed || !pack} className="gap-2">
              <Printer className="w-4 h-4" />
              Print / Save as PDF
            </Button>
          </div>
        </div>
      </div>

      <main className="exec-pack mx-auto max-w-[680px] px-4 py-6 print:p-0 space-y-6">
        <p className="print:hidden text-sm text-muted-foreground">
          This is the pack as it will print. Choose <strong className="text-foreground">Print / Save as PDF</strong>, then pick "Save as PDF" as the printer to get a file you can email.
        </p>

        {/* Branded heading */}
        <header className="flex items-center justify-between gap-4 border-b-2 border-accent pb-4">
          <div>
            <p className="text-xs uppercase tracking-widest text-muted-foreground">Reserved Suites Illovo</p>
            <h1 className="text-2xl font-bold">Executive Performance Pack</h1>
            <p className="text-sm text-muted-foreground">
              {monthLabel}{inProgress ? ' — month to date' : ''} · Prepared {new Date().toLocaleDateString('en-ZA', { day: 'numeric', month: 'long', year: 'numeric' })}
            </p>
          </div>
          <img src={rsLogo} alt="Reserved Suites logo" className="h-14 w-auto shrink-0" />
        </header>

        {failed ? (
          <p role="alert" className="text-destructive">The figures for this pack could not be loaded. Please go back and try again.</p>
        ) : !selectedMonth && !core.isPending ? (
          <p className="text-muted-foreground">No data has been uploaded yet, so there is nothing to report.</p>
        ) : loading || !pack ? (
          <div className="space-y-3">
            <Skeleton className="h-40 w-full" />
            <Skeleton className="h-64 w-full" />
          </div>
        ) : pack.summary.actual.length === 0 ? (
          <p className="text-muted-foreground">There are no completed days recorded for {monthLabel} yet, so there is nothing to report.</p>
        ) : (
          <>
            <section className="space-y-2">
              <h2 className="text-lg font-semibold">Key figures</h2>
              <p className="text-xs text-muted-foreground">
                Actual results for {pack.summary.actual.length} completed {pack.summary.actual.length === 1 ? 'day' : 'days'}; forecast days are left out.
              </p>
              <table>
                <thead>
                  <tr><th className="text-left">Measure</th><th className="text-right">Actual</th><th className="text-right">Target</th></tr>
                </thead>
                <tbody>
                  <tr>
                    <td>Total revenue</td>
                    <td className="text-right font-semibold">{formatCurrency(pack.totalRevenue)}</td>
                    <td className="text-right">{pack.targetToDate > 0 ? formatCurrency(pack.targetToDate) : '—'}</td>
                  </tr>
                  <tr>
                    <td>Room revenue</td>
                    <td className="text-right">{formatCurrency(pack.summary.roomRevenue)}</td>
                    <td className="text-right">—</td>
                  </tr>
                  <tr>
                    <td>Other income</td>
                    <td className="text-right">{formatCurrency(pack.otherTotal)}</td>
                    <td className="text-right">—</td>
                  </tr>
                  <tr>
                    <td>Variance to target</td>
                    <td className={`text-right font-semibold ${pack.variancePct !== null && pack.variancePct < 0 ? 'text-destructive' : 'text-success'}`}>
                      {pack.variancePct === null ? '—' : `${pack.variancePct >= 0 ? '+' : ''}${pack.variancePct.toFixed(2)}%`}
                    </td>
                    <td className="text-right">
                      {pack.target?.target_revenue ? `${formatCurrency(pack.target.target_revenue)} for the month` : '—'}
                    </td>
                  </tr>
                  <tr>
                    <td>Occupancy</td>
                    <td className="text-right">{formatPercent(pack.summary.occupancyPct)}</td>
                    <td className="text-right">{pack.targetOccPct > 0 ? formatPercent(pack.targetOccPct) : '—'}</td>
                  </tr>
                  <tr>
                    <td>Average daily rate</td>
                    <td className="text-right">{formatCurrency(pack.summary.adr)}</td>
                    <td className="text-right">{pack.targetAdr > 0 ? formatCurrency(pack.targetAdr) : '—'}</td>
                  </tr>
                  <tr>
                    <td>Room nights sold</td>
                    <td className="text-right">{pack.summary.roomsSold.toLocaleString('en-ZA')}</td>
                    <td className="text-right">—</td>
                  </tr>
                  {pack.roomCost > 0 && (
                    <tr>
                      <td>Days with a rate below room cost</td>
                      <td className={`text-right ${belowCostDays > 0 ? 'text-destructive font-semibold' : ''}`}>{belowCostDays}</td>
                      <td className="text-right">Room cost {formatCurrency(pack.roomCost)}</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </section>

            {pack.oosNights > 0 && (
              <section className="space-y-2">
                <h2 className="text-lg font-semibold">Out-of-service rooms</h2>
                <table>
                  <tbody>
                    <tr>
                      <td>Out-of-service room nights</td>
                      <td className="text-right">{pack.oosNights.toLocaleString('en-ZA')} ({formatPercent(pack.oos.capacityLostPct)} of the month)</td>
                    </tr>
                    <tr>
                      <td>Potential revenue lost{inProgress ? ' to date' : ''} at target occupancy and rate</td>
                      <td className="text-right font-semibold text-destructive">{formatCurrency(pack.oos.lostRevenueAtTarget)}</td>
                    </tr>
                    <tr>
                      <td>Occupancy of rooms open for sale</td>
                      <td className="text-right">{formatPercent(pack.oos.occupancySellablePct)}</td>
                    </tr>
                    <tr>
                      <td>Occupancy of all rooms</td>
                      <td className="text-right">{formatPercent(pack.oos.occupancyAllRoomsPct)}</td>
                    </tr>
                  </tbody>
                </table>
              </section>
            )}

            <section className="pack-keep">
              <RevenueChart data={pack.chart} dailyTarget={pack.dailyTarget} />
            </section>

            {(otherIncome.data ?? []).length > 0 && (
              <section className="space-y-2">
                <h2 className="text-lg font-semibold">Other income</h2>
                <table>
                  <thead><tr><th className="text-left">Source</th><th className="text-right">Revenue</th></tr></thead>
                  <tbody>
                    {(otherIncome.data ?? []).map(i => (
                      <tr key={i.product_type}>
                        <td>{i.product_type}</td>
                        <td className="text-right">{formatCurrency(Number(i.revenue))}</td>
                      </tr>
                    ))}
                    <tr>
                      <td className="font-semibold">Total</td>
                      <td className="text-right font-semibold">{formatCurrency(pack.otherTotal)}</td>
                    </tr>
                  </tbody>
                </table>
              </section>
            )}

            <section className="space-y-2">
              <h2 className="text-lg font-semibold">Daily breakdown</h2>
              <table>
                <thead>
                  <tr>
                    <th className="text-left">Date</th>
                    <th className="text-right">Revenue</th>
                    <th className="text-right">Rooms sold</th>
                    <th className="text-right">Occupancy</th>
                    <th className="text-right">ADR</th>
                  </tr>
                </thead>
                <tbody>
                  {pack.summary.actual.map(d => {
                    const below = isBelowCostFloor(d.average_rate, pack.roomCost);
                    return (
                      <tr key={d.date}>
                        <td>{dayLabel(d.date)}</td>
                        <td className="text-right">{formatCurrency(Number(d.revenue))}</td>
                        <td className="text-right">{d.rooms_sold ?? '—'}</td>
                        <td className="text-right">{(d.occupancy ?? 0) > 0 ? formatPercent((d.occupancy as number) * 100) : '—'}</td>
                        <td className={`text-right ${below ? 'text-destructive font-semibold' : ''}`}>
                          {(d.average_rate ?? 0) > 0 ? formatCurrency(d.average_rate as number) : '—'}{below ? ' ▼' : ''}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              {belowCostDays > 0 && (
                <p className="text-xs text-muted-foreground">▼ Rate below the room cost of {formatCurrency(pack.roomCost)}.</p>
              )}
            </section>

            <section className="space-y-3 pack-flow">
              <h2 className="text-lg font-semibold">{analysis.data?.title || 'Monthly analysis'}</h2>
              {analysis.data ? (
                <>
                  {analysis.data.summary && (
                    <p className="text-sm leading-relaxed border-l-2 border-accent pl-3">{analysis.data.summary}</p>
                  )}
                  <div
                    className="prose prose-sm max-w-none text-foreground prose-headings:text-foreground prose-p:text-foreground prose-li:text-foreground prose-strong:text-foreground prose-td:text-foreground prose-a:text-primary [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:list-decimal [&_ol]:pl-6 [&_li]:my-1 [&_p]:whitespace-pre-wrap"
                    dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(analysis.data.content) }}
                  />
                </>
              ) : (
                <p className="text-sm text-muted-foreground">No written analysis has been added for {monthLabel} yet.</p>
              )}
            </section>
          </>
        )}
      </main>
    </div>
  );
}
