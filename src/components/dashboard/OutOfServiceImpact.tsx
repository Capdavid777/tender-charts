import { Wrench } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { formatCurrency, formatPercent } from '@/lib/format';
import type { OutOfServiceImpact as Impact } from '@/lib/outOfService';

interface OutOfServiceImpactProps {
  oosNights: number;
  roomsSold: number;
  impact: Impact;
  /** True while the month still has days to run. */
  inProgress: boolean;
  isAdmin: boolean;
}

export default function OutOfServiceImpact({ oosNights, roomsSold, impact, inProgress, isAdmin }: OutOfServiceImpactProps) {
  if (oosNights <= 0) {
    // Staff see nothing until a figure exists; admins are told where to add it.
    if (!isAdmin) return null;
    return (
      <Card className="border-dashed">
        <CardContent className="py-4 flex items-center gap-3 text-sm text-muted-foreground">
          <Wrench className="w-4 h-4 shrink-0 text-primary" />
          <span>
            No out-of-service room nights recorded for this month. Add them under <strong className="text-foreground">Targets</strong> to see what they cost.
          </span>
        </CardContent>
      </Card>
    );
  }

  const unsold = Math.max(impact.sellableNights - roomsSold, 0);
  const total = Math.max(impact.physicalNights, 1);
  const soldW = (Math.min(roomsSold, impact.sellableNights) / total) * 100;
  const unsoldW = (unsold / total) * 100;
  const oosW = (impact.oosNightsToDate / total) * 100;

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 flex-wrap">
          <Wrench className="w-5 h-5 text-primary" />
          Out-of-Service Rooms
          {inProgress && (
            <span className="text-xs font-normal text-muted-foreground bg-muted px-2 py-0.5 rounded-full">Month to date</span>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <p className="text-xs uppercase tracking-wide text-muted-foreground">Out-of-service room nights</p>
            <p className="text-2xl font-bold tabular-nums">{oosNights.toLocaleString('en-ZA')}</p>
            <p className="text-xs text-muted-foreground">{formatPercent(impact.capacityLostPct)} of the month's room nights</p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-wide text-muted-foreground">Potential revenue lost{inProgress ? ' to date' : ''}</p>
            <p className="text-2xl font-bold tabular-nums text-destructive">{formatCurrency(impact.lostRevenueAtTarget)}</p>
            <p className="text-xs text-muted-foreground">At target occupancy and target rate. Up to {formatCurrency(impact.lostRevenueMax)} if every night had sold.</p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-wide text-muted-foreground">Occupancy of rooms open for sale</p>
            <p className="text-2xl font-bold tabular-nums text-success">{formatPercent(impact.occupancySellablePct)}</p>
            <p className="text-xs text-muted-foreground">
              {roomsSold.toLocaleString('en-ZA')} sold of {Math.round(impact.sellableNights).toLocaleString('en-ZA')} sellable room nights
            </p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-wide text-muted-foreground">Occupancy of all rooms</p>
            <p className="text-2xl font-bold tabular-nums">{formatPercent(impact.occupancyAllRoomsPct)}</p>
            <p className="text-xs text-muted-foreground">
              {roomsSold.toLocaleString('en-ZA')} sold of {impact.physicalNights.toLocaleString('en-ZA')} room nights
            </p>
          </div>
        </div>

        <div>
          <div className="flex h-3 w-full overflow-hidden rounded-full bg-secondary" role="img"
            aria-label={`${roomsSold} room nights sold, ${Math.round(unsold)} open but unsold, ${Math.round(impact.oosNightsToDate)} out of service`}>
            <div className="h-full bg-success" style={{ width: `${soldW}%` }} />
            <div className="h-full bg-muted-foreground/30" style={{ width: `${unsoldW}%` }} />
            <div className="h-full bg-destructive" style={{ width: `${oosW}%` }} />
          </div>
          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
            <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-success" />Sold</span>
            <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-muted-foreground/30" />Open but unsold</span>
            <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-destructive" />Out of service</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
