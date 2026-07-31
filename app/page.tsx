import { PositionCalculator } from "./components/position-calculator";

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-10 sm:px-6 sm:py-14">
      <header className="mb-8">
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-100">
          Position Calculator
        </h1>
        <p className="mt-1 text-sm text-zinc-500">
          Size a leveraged trade before you take it: risk/reward, liquidation
          price, and what you stand to make or lose.
        </p>
      </header>

      <PositionCalculator />

      <footer className="mt-8 text-xs leading-relaxed text-zinc-600">
        Figures assume an isolated-margin position and exclude trading fees,
        funding, and slippage. Liquidation prices vary between exchanges — check
        yours before relying on the number.
      </footer>
    </main>
  );
}
