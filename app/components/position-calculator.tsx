"use client";

import { useMemo, useState, type ReactNode } from "react";
import {
  calculatePosition,
  formatMoney,
  formatPct,
  formatPrice,
  formatQuantity,
  validatePosition,
  type Direction,
  type PositionInput,
} from "@/lib/position";
import { PriceLadder } from "./price-ladder";

const LEVERAGE_PRESETS = [1, 2, 3, 5, 10, 20, 50, 100];

const DEFAULTS = {
  entry: "",
  stopLoss: "",
  takeProfit: "",
  leverage: "",
  capital: "",
  // Not a number about the user's trade — it's the exchange's rate, and the
  // liquidation price is wrong without one, so it keeps a sensible default.
  maintenanceMarginPct: "0.5",
};

const isBlank = (value: string) => value.trim() === "";

/** Empty and malformed inputs both become NaN so validation can catch them. */
function toNumber(value: string): number {
  const trimmed = value.trim();
  return trimmed === "" ? Number.NaN : Number(trimmed);
}

export function PositionCalculator() {
  const [direction, setDirection] = useState<Direction>("long");
  const [entry, setEntry] = useState(DEFAULTS.entry);
  const [stopLoss, setStopLoss] = useState(DEFAULTS.stopLoss);
  const [takeProfit, setTakeProfit] = useState(DEFAULTS.takeProfit);
  const [leverage, setLeverage] = useState(DEFAULTS.leverage);
  const [capital, setCapital] = useState(DEFAULTS.capital);
  const [maintenanceMarginPct, setMaintenanceMarginPct] = useState(
    DEFAULTS.maintenanceMarginPct,
  );

  const input: PositionInput = useMemo(
    () => ({
      direction,
      entry: toNumber(entry),
      stopLoss: toNumber(stopLoss),
      takeProfit: toNumber(takeProfit),
      leverage: toNumber(leverage),
      capital: toNumber(capital),
      maintenanceMarginRate: toNumber(maintenanceMarginPct) / 100,
    }),
    [
      direction,
      entry,
      stopLoss,
      takeProfit,
      leverage,
      capital,
      maintenanceMarginPct,
    ],
  );

  const errors = useMemo(() => validatePosition(input), [input]);
  const isValid = Object.keys(errors).length === 0;
  const result = useMemo(
    () => (isValid ? calculatePosition(input) : null),
    [isValid, input],
  );

  const isLong = direction === "long";

  /** A field the user hasn't filled in yet is incomplete, not wrong. */
  const errorFor = (value: string, error?: string) =>
    isBlank(value) ? undefined : error;

  function reset() {
    setDirection("long");
    setEntry(DEFAULTS.entry);
    setStopLoss(DEFAULTS.stopLoss);
    setTakeProfit(DEFAULTS.takeProfit);
    setLeverage(DEFAULTS.leverage);
    setCapital(DEFAULTS.capital);
    setMaintenanceMarginPct(DEFAULTS.maintenanceMarginPct);
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)] lg:items-start">
      <section className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-6">
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-zinc-400">
            Position
          </h2>
          <button
            type="button"
            onClick={reset}
            className="rounded-md px-2 py-1 text-xs text-zinc-500 transition hover:bg-zinc-800 hover:text-zinc-300"
          >
            Clear
          </button>
        </div>

        <div
          role="group"
          aria-label="Trade direction"
          className="mb-6 grid grid-cols-2 gap-1 rounded-xl bg-zinc-800/60 p-1"
        >
          <DirectionButton
            active={isLong}
            onClick={() => setDirection("long")}
            className="data-[active=true]:bg-emerald-500/15 data-[active=true]:text-emerald-400"
          >
            Long
          </DirectionButton>
          <DirectionButton
            active={!isLong}
            onClick={() => setDirection("short")}
            className="data-[active=true]:bg-rose-500/15 data-[active=true]:text-rose-400"
          >
            Short
          </DirectionButton>
        </div>

        <div className="space-y-4">
          <Field
            id="entry"
            label="Entry price"
            value={entry}
            onChange={setEntry}
            error={errorFor(entry, errors.entry)}
          />
          <Field
            id="stop-loss"
            label="Stop loss"
            value={stopLoss}
            onChange={setStopLoss}
            error={errorFor(stopLoss, errors.stopLoss)}
            accent="rose"
          />
          <Field
            id="take-profit"
            label="Take profit"
            value={takeProfit}
            onChange={setTakeProfit}
            error={errorFor(takeProfit, errors.takeProfit)}
            accent="emerald"
          />
          <Field
            id="capital"
            label="Capital"
            hint="margin you put up"
            value={capital}
            onChange={setCapital}
            error={errorFor(capital, errors.capital)}
          />

          <div>
            <Field
              id="leverage"
              label="Leverage"
              suffix="x"
              placeholder="1"
              value={leverage}
              onChange={setLeverage}
              error={errorFor(leverage, errors.leverage)}
            />
            <div className="mt-2 flex flex-wrap gap-1.5">
              {LEVERAGE_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setLeverage(String(preset))}
                  className={`rounded-md px-2.5 py-1 font-mono text-xs transition ${
                    toNumber(leverage) === preset
                      ? "bg-zinc-100 text-zinc-900"
                      : "bg-zinc-800 text-zinc-400 hover:bg-zinc-700 hover:text-zinc-200"
                  }`}
                >
                  {preset}x
                </button>
              ))}
            </div>
          </div>

          <Field
            id="mmr"
            label="Maintenance margin"
            hint="exchange rate, used for liquidation"
            suffix="%"
            value={maintenanceMarginPct}
            onChange={setMaintenanceMarginPct}
            error={errorFor(
              maintenanceMarginPct,
              errors.maintenanceMarginRate,
            )}
          />
        </div>
      </section>

      <section className="rounded-2xl border border-zinc-800 bg-zinc-900/50">
        {result ? (
          <>
            <div className="p-6">
              <div className="text-xs font-medium uppercase tracking-wider text-zinc-500">
                Risk / reward
              </div>
              <div className="mt-1 flex flex-wrap items-baseline gap-x-4 gap-y-1">
                <div className="flex items-baseline gap-1">
                  <span
                    className={`font-mono text-5xl font-semibold tabular-nums ${
                      (result.riskRewardRatio ?? 0) >= 2
                        ? "text-emerald-400"
                        : (result.riskRewardRatio ?? 0) >= 1
                          ? "text-zinc-100"
                          : "text-amber-400"
                    }`}
                  >
                    {result.riskRewardRatio?.toFixed(2) ?? "—"}
                  </span>
                  <span className="font-mono text-2xl text-zinc-600">: 1</span>
                </div>
                <p className="text-xs text-zinc-500">
                  Risking {formatPrice(result.riskPerUnit)} to make{" "}
                  {formatPrice(result.rewardPerUnit)} per unit
                </p>
              </div>

              {/* Full width so long figures have room instead of spilling out
                  of a narrow card alongside the ratio. */}
              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                <Highlight
                  label="Profit at target"
                  value={`+${formatMoney(result.profitAtTarget)}`}
                  sub={`${formatPct(result.returnOnCapitalPct)} of capital · ${formatPct(result.targetMovePct)} move`}
                  tone="emerald"
                />
                <Highlight
                  label="Loss at stop"
                  value={`-${formatMoney(result.lossAtStop)}`}
                  sub={`${formatPct(result.riskOfCapitalPct)} of capital · ${formatPct(result.stopMovePct)} move`}
                  tone="rose"
                />
              </div>
            </div>

            <PriceLadder
              entry={input.entry}
              stopLoss={input.stopLoss}
              takeProfit={input.takeProfit}
              result={result}
            />

            <dl className="grid grid-cols-2 gap-px border-t border-zinc-800 bg-zinc-800 sm:grid-cols-4">
              <Stat
                label="Liquidation price"
                value={formatPrice(result.liquidationPrice)}
                sub={`${formatPct(result.liquidationMovePct)} move`}
                tone={result.stopBeyondLiquidation ? "amber" : "default"}
              />
              <Stat
                label="Position size"
                value={formatMoney(result.notional)}
                sub={`${formatQuantity(input.leverage)}x on ${formatMoney(input.capital)}`}
              />
              <Stat
                label="Quantity"
                value={formatQuantity(result.quantity)}
                sub="units of the asset"
              />
              <Stat
                label="Stop-to-liq buffer"
                value={formatPrice(
                  Math.abs(result.liquidationPrice - input.stopLoss),
                )}
                sub={
                  result.stopBeyondLiquidation
                    ? "stop is past liquidation"
                    : "room left past your stop"
                }
                tone={result.stopBeyondLiquidation ? "amber" : "default"}
              />
            </dl>

            {result.stopBeyondLiquidation && (
              <div className="border-t border-amber-500/20 bg-amber-500/10 px-6 py-4 text-sm text-amber-300">
                <strong className="font-semibold">
                  Liquidation comes first.
                </strong>{" "}
                At {formatQuantity(input.leverage)}x you are liquidated at{" "}
                {formatPrice(result.liquidationPrice)}, before price reaches your{" "}
                {formatPrice(input.stopLoss)} stop — you would lose the full{" "}
                {formatMoney(input.capital)}. Lower the leverage or tighten the
                stop.
              </div>
            )}
          </>
        ) : (
          <div className="flex h-full min-h-64 flex-col items-center justify-center gap-2 p-10 text-center">
            <p className="text-sm text-zinc-400">
              Fill in the position to see the numbers.
            </p>
            <p className="max-w-xs text-xs text-zinc-600">
              {isLong
                ? "A long needs its stop below the entry and its target above."
                : "A short needs its stop above the entry and its target below."}
            </p>
          </div>
        )}
      </section>
    </div>
  );
}

function DirectionButton({
  active,
  onClick,
  className,
  children,
}: {
  active: boolean;
  onClick: () => void;
  className: string;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      data-active={active}
      aria-pressed={active}
      className={`rounded-lg py-2 text-sm font-semibold text-zinc-500 transition hover:text-zinc-300 ${className}`}
    >
      {children}
    </button>
  );
}

interface FieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  hint?: string;
  suffix?: string;
  placeholder?: string;
  accent?: "rose" | "emerald";
}

function Field({
  id,
  label,
  value,
  onChange,
  error,
  hint,
  suffix,
  placeholder = "0.00",
  accent,
}: FieldProps) {
  // Stop and take-profit keep a tinted border at rest, brightening on focus.
  const accentBorder =
    accent === "rose"
      ? "border-rose-400/40 focus-within:border-rose-400/80"
      : accent === "emerald"
        ? "border-emerald-400/40 focus-within:border-emerald-400/80"
        : "border-zinc-800 focus-within:border-zinc-500";

  // Only the label is tinted — the digits stay neutral across every field.
  const accentLabel =
    accent === "rose"
      ? "text-rose-300"
      : accent === "emerald"
        ? "text-emerald-300"
        : "text-zinc-300";

  return (
    <div>
      <label
        htmlFor={id}
        className={`flex items-baseline gap-2 text-sm ${accentLabel}`}
      >
        {label}
        {hint && <span className="text-xs text-zinc-600">{hint}</span>}
      </label>
      <div
        className={`mt-1.5 flex items-center rounded-lg border bg-zinc-950/60 transition ${
          error ? "border-rose-500" : accentBorder
        }`}
      >
        <input
          id={id}
          type="number"
          inputMode="decimal"
          step="any"
          min="0"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          className="w-full bg-transparent px-3 py-2.5 font-mono text-zinc-100 outline-none placeholder:text-zinc-700 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
          placeholder={placeholder}
        />
        {suffix && (
          <span className="pr-3 font-mono text-sm text-zinc-500">{suffix}</span>
        )}
      </div>
      {error && (
        <p id={`${id}-error`} className="mt-1 text-xs text-rose-400">
          {error}
        </p>
      )}
    </div>
  );
}

function Highlight({
  label,
  value,
  sub,
  tone,
}: {
  label: string;
  value: string;
  sub: string;
  tone: "emerald" | "rose";
}) {
  const tones = {
    emerald: "border-emerald-500/20 bg-emerald-500/5 text-emerald-400",
    rose: "border-rose-500/20 bg-rose-500/5 text-rose-400",
  };

  return (
    <div className={`min-w-0 rounded-xl border p-4 ${tones[tone]}`}>
      <div className="text-xs font-medium uppercase tracking-wider opacity-70">
        {label}
      </div>
      {/* break-all is the last resort for absurd figures — wrapping the number
          is still better than letting it run past the card. */}
      <div className="mt-1 font-mono text-xl font-semibold tabular-nums break-all sm:text-2xl">
        {value}
      </div>
      <div className="mt-1 text-xs text-zinc-500">{sub}</div>
    </div>
  );
}

function Stat({
  label,
  value,
  sub,
  tone = "default",
}: {
  label: string;
  value: string;
  sub: string;
  tone?: "default" | "amber";
}) {
  return (
    <div className="min-w-0 bg-zinc-900 px-5 py-4">
      <dt className="text-xs font-medium uppercase tracking-wider text-zinc-500">
        {label}
      </dt>
      <dd
        className={`mt-1 font-mono text-lg tabular-nums break-all ${
          tone === "amber" ? "text-amber-400" : "text-zinc-100"
        }`}
      >
        {value}
      </dd>
      <dd className="text-xs text-zinc-600">{sub}</dd>
    </div>
  );
}
