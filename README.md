# Position Calculator

A trading position calculator built with Next.js. Enter an entry price, stop
loss, target price, leverage and capital, and it works out what the trade
actually costs you.

## What it calculates

| Output               | Formula                                                    |
| -------------------- | ---------------------------------------------------------- |
| Position size        | `capital × leverage`                                        |
| Quantity             | `position size ÷ entry`                                     |
| Risk / reward         | `\|target − entry\| ÷ \|entry − stop\|`                       |
| Profit at target     | `(target − entry) × quantity` (sign flipped for shorts)      |
| Loss at stop         | `(entry − stop) × quantity` (sign flipped for shorts)        |
| Liquidation (long)   | `entry × (1 − 1/leverage + maintenance margin rate)`         |
| Liquidation (short)  | `entry × (1 + 1/leverage − maintenance margin rate)`         |

Liquidation assumes an **isolated margin** position: the price at which margin
plus unrealised PnL has decayed to the exchange's maintenance margin
requirement. The maintenance margin rate is an input (default 0.5%) because it
differs per exchange and per tier.

The app warns when the liquidation price sits between the entry and the stop
loss — the stop never fills, and the whole margin is gone.

Fees, funding and slippage are not modelled.

## Layout

- [lib/position.ts](lib/position.ts) — pure calculation, validation and
  formatting. No React.
- [app/components/position-calculator.tsx](app/components/position-calculator.tsx)
  — the client component holding the form state.
- [app/components/price-ladder.tsx](app/components/price-ladder.tsx) — the
  stop / entry / target / liquidation scale.
- [app/page.tsx](app/page.tsx) — server component wrapper.

## Development

```bash
npm run dev    # http://localhost:3000
npm run build
npm run lint
```
# position_calculator
