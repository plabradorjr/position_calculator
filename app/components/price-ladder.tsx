import { formatPrice, type PositionResult } from "@/lib/position";

interface PriceLadderProps {
  entry: number;
  stopLoss: number;
  takeProfit: number;
  result: PositionResult;
}

/**
 * Horizontal price scale showing where the stop, entry, target and liquidation
 * sit relative to each other, with the loss and profit zones shaded.
 */
export function PriceLadder({
  entry,
  stopLoss,
  takeProfit,
  result,
}: PriceLadderProps) {
  const liq = result.liquidationPrice;

  let min = Math.min(stopLoss, entry, takeProfit);
  let max = Math.max(stopLoss, entry, takeProfit);
  const coreSpan = max - min || entry * 0.01;

  // A low-leverage liquidation can sit orders of magnitude away and would
  // flatten everything else, so it only joins the scale when it is close by.
  const liqInScale = liq > min - coreSpan * 0.6 && liq < max + coreSpan * 0.6;
  if (liqInScale) {
    min = Math.min(min, liq);
    max = Math.max(max, liq);
  }

  const pad = (max - min) * 0.12 || entry * 0.01;
  const domainMin = min - pad;
  const domainMax = max + pad;
  const pos = (value: number) =>
    ((value - domainMin) / (domainMax - domainMin)) * 100;

  const lossFrom = pos(Math.min(entry, stopLoss));
  const lossTo = pos(Math.max(entry, stopLoss));
  const profitFrom = pos(Math.min(entry, takeProfit));
  const profitTo = pos(Math.max(entry, takeProfit));

  return (
    <div className="border-t border-zinc-800 px-6 py-5">
      <div className="relative h-28">
        <div className="absolute inset-x-0 top-10 h-3 overflow-hidden rounded-full bg-zinc-800">
          <div
            className="absolute inset-y-0 bg-rose-500/40"
            style={{ left: `${lossFrom}%`, width: `${lossTo - lossFrom}%` }}
          />
          <div
            className="absolute inset-y-0 bg-emerald-500/40"
            style={{
              left: `${profitFrom}%`,
              width: `${profitTo - profitFrom}%`,
            }}
          />
        </div>

        {liqInScale && (
          <Marker
            left={pos(liq)}
            label="Liquidation"
            value={liq}
            side="above"
            color="text-amber-400"
            tick="bg-amber-400"
          />
        )}
        <Marker
          left={pos(entry)}
          label="Entry"
          value={entry}
          side="above"
          color="text-zinc-100"
          tick="bg-zinc-100"
        />
        <Marker
          left={pos(stopLoss)}
          label="Stop loss"
          value={stopLoss}
          side="below"
          color="text-rose-400"
          tick="bg-rose-400"
        />
        <Marker
          left={pos(takeProfit)}
          label="Take profit"
          value={takeProfit}
          side="below"
          color="text-emerald-400"
          tick="bg-emerald-400"
        />
      </div>

      {!liqInScale && (
        <p className="text-center text-xs text-zinc-500">
          Liquidation at {formatPrice(liq)} sits off this scale.
        </p>
      )}
    </div>
  );
}

interface MarkerProps {
  left: number;
  label: string;
  value: number;
  side: "above" | "below";
  color: string;
  tick: string;
}

function Marker({ left, label, value, side, color, tick }: MarkerProps) {
  return (
    <div className="absolute inset-y-0 w-0" style={{ left: `${left}%` }}>
      <div
        className={`absolute left-1/2 top-8 h-10 w-0.5 -translate-x-1/2 rounded-full ${tick}`}
      />
      <div
        className={`absolute left-1/2 -translate-x-1/2 text-center leading-tight ${color} ${
          side === "above" ? "top-0" : "top-19"
        }`}
      >
        <div className="text-[10px] font-medium uppercase tracking-wider opacity-70">
          {label}
        </div>
        <div className="font-mono text-xs whitespace-nowrap">
          {formatPrice(value)}
        </div>
      </div>
    </div>
  );
}
