export type Direction = "long" | "short";

export interface PositionInput {
  /** Price the position is opened at. */
  entry: number;
  /** Price the position is closed at for a loss. */
  stopLoss: number;
  /** Price the position is closed at for a profit. */
  takeProfit: number;
  /** Leverage multiplier, 1 = unleveraged. */
  leverage: number;
  /** Margin committed to the trade, in quote currency. */
  capital: number;
  direction: Direction;
  /** Exchange maintenance margin rate as a fraction, e.g. 0.005 for 0.5%. */
  maintenanceMarginRate: number;
}

export interface PositionResult {
  direction: Direction;
  /** Total value of the position: capital x leverage. */
  notional: number;
  /** Units of the base asset controlled by the position. */
  quantity: number;
  riskPerUnit: number;
  rewardPerUnit: number;
  /** Reward divided by risk. Null when the stop sits on the entry. */
  riskRewardRatio: number | null;
  /** Positive number: money made if the target is hit. */
  profitAtTarget: number;
  /** Positive number: money lost if the stop is hit. */
  lossAtStop: number;
  /** Profit at target as a percentage of capital. */
  returnOnCapitalPct: number;
  /** Loss at stop as a percentage of capital. */
  riskOfCapitalPct: number;
  /** Unleveraged price move to the target, as a percentage. */
  targetMovePct: number;
  /** Unleveraged price move to the stop, as a percentage. */
  stopMovePct: number;
  /** Price at which the margin is wiped out. */
  liquidationPrice: number;
  /** Unleveraged price move to liquidation, as a percentage. */
  liquidationMovePct: number;
  /** True when the position liquidates before the stop loss is reached. */
  stopBeyondLiquidation: boolean;
}

export type FieldName =
  | "entry"
  | "stopLoss"
  | "takeProfit"
  | "leverage"
  | "capital"
  | "maintenanceMarginRate";

export type ValidationErrors = Partial<Record<FieldName, string>>;

export function validatePosition(input: PositionInput): ValidationErrors {
  const errors: ValidationErrors = {};
  const { entry, stopLoss, takeProfit, leverage, capital, direction } = input;

  if (!Number.isFinite(entry) || entry <= 0) {
    errors.entry = "Enter a price above 0.";
  }
  if (!Number.isFinite(capital) || capital <= 0) {
    errors.capital = "Enter an amount above 0.";
  }
  if (!Number.isFinite(leverage) || leverage < 1) {
    errors.leverage = "Leverage must be at least 1.";
  }
  if (
    !Number.isFinite(input.maintenanceMarginRate) ||
    input.maintenanceMarginRate < 0 ||
    input.maintenanceMarginRate >= 1
  ) {
    errors.maintenanceMarginRate = "Enter a rate between 0% and 100%.";
  }

  if (!Number.isFinite(stopLoss) || stopLoss <= 0) {
    errors.stopLoss = "Enter a price above 0.";
  } else if (!errors.entry) {
    if (direction === "long" && stopLoss >= entry) {
      errors.stopLoss = "A long's stop must sit below the entry.";
    } else if (direction === "short" && stopLoss <= entry) {
      errors.stopLoss = "A short's stop must sit above the entry.";
    }
  }

  if (!Number.isFinite(takeProfit) || takeProfit <= 0) {
    errors.takeProfit = "Enter a price above 0.";
  } else if (!errors.entry) {
    if (direction === "long" && takeProfit <= entry) {
      errors.takeProfit = "A long's target must sit above the entry.";
    } else if (direction === "short" && takeProfit >= entry) {
      errors.takeProfit = "A short's target must sit below the entry.";
    }
  }

  return errors;
}

/**
 * Isolated-margin liquidation price: the point where the position's equity
 * (margin + unrealised PnL) has decayed to the maintenance margin requirement.
 */
export function liquidationPrice(
  entry: number,
  leverage: number,
  direction: Direction,
  maintenanceMarginRate: number,
): number {
  const move = 1 / leverage - maintenanceMarginRate;
  const price = direction === "long" ? entry * (1 - move) : entry * (1 + move);
  return Math.max(price, 0);
}

export function calculatePosition(input: PositionInput): PositionResult {
  const {
    entry,
    stopLoss,
    takeProfit,
    leverage,
    capital,
    direction,
    maintenanceMarginRate,
  } = input;

  const sign = direction === "long" ? 1 : -1;
  const notional = capital * leverage;
  const quantity = notional / entry;

  const riskPerUnit = Math.abs(entry - stopLoss);
  const rewardPerUnit = Math.abs(takeProfit - entry);

  const liq = liquidationPrice(
    entry,
    leverage,
    direction,
    maintenanceMarginRate,
  );

  return {
    direction,
    notional,
    quantity,
    riskPerUnit,
    rewardPerUnit,
    riskRewardRatio: riskPerUnit > 0 ? rewardPerUnit / riskPerUnit : null,
    profitAtTarget: (takeProfit - entry) * sign * quantity,
    lossAtStop: (entry - stopLoss) * sign * quantity,
    returnOnCapitalPct: (((takeProfit - entry) * sign * quantity) / capital) * 100,
    riskOfCapitalPct: (((entry - stopLoss) * sign * quantity) / capital) * 100,
    targetMovePct: ((takeProfit - entry) / entry) * 100,
    stopMovePct: ((stopLoss - entry) / entry) * 100,
    liquidationPrice: liq,
    liquidationMovePct: ((liq - entry) / entry) * 100,
    stopBeyondLiquidation:
      direction === "long" ? stopLoss <= liq : stopLoss >= liq,
  };
}

/** Prices span many orders of magnitude, so scale the precision to the value. */
export function formatPrice(value: number): string {
  if (!Number.isFinite(value)) return "—";
  const abs = Math.abs(value);
  const decimals = abs >= 1000 ? 2 : abs >= 1 ? 4 : abs >= 0.01 ? 6 : 8;
  return value.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: decimals,
  });
}

export function formatMoney(value: number): string {
  if (!Number.isFinite(value)) return "—";
  return value.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function formatQuantity(value: number): string {
  if (!Number.isFinite(value)) return "—";
  return value.toLocaleString("en-US", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 6,
  });
}

export function formatPct(value: number, decimals = 2): string {
  if (!Number.isFinite(value)) return "—";
  return `${value >= 0 ? "" : "-"}${Math.abs(value).toFixed(decimals)}%`;
}
