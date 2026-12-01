"use client";

import { useState } from "react";

interface Point {
  week: string;
  value: number;
}

/**
 * A single-series bar chart. One colour, so no legend: the card title names it.
 * Hovering or focusing a column shows its exact value.
 */
export function SignupsChart({ data }: { data: Point[] }) {
  const [active, setActive] = useState<number | null>(null);
  const max = 25; // round axis ceiling
  const ticks = [0, 10, 20];

  return (
    <div>
      <div className="relative h-48">
        {/* Recessive gridlines */}
        {ticks.map((t) => (
          <div
            key={t}
            className="absolute inset-x-0 flex items-center gap-2"
            style={{ bottom: `${(t / max) * 100}%` }}
          >
            <span className="w-5 translate-y-1/2 text-right text-[11px] tabular-nums text-subtle-foreground">{t}</span>
            <div className="h-px flex-1 bg-border" />
          </div>
        ))}

        {/* Bars */}
        <div className="absolute inset-y-0 left-7 right-0 flex items-end gap-[2px]">
          {data.map((d, i) => (
            <div
              key={d.week}
              tabIndex={0}
              role="img"
              aria-label={`Week of ${d.week}: ${d.value} sign-ups`}
              onMouseEnter={() => setActive(i)}
              onMouseLeave={() => setActive(null)}
              onFocus={() => setActive(i)}
              onBlur={() => setActive(null)}
              className="relative flex h-full flex-1 items-end justify-center outline-none"
            >
              <div
                className="w-full max-w-9 rounded-t-[4px] bg-chart transition-opacity"
                style={{
                  height: `${(d.value / max) * 100}%`,
                  opacity: active === null || active === i ? 1 : 0.45,
                }}
              />
              {active === i && (
                <div
                  className="pointer-events-none absolute z-10 -translate-y-2 whitespace-nowrap rounded-md border border-border bg-surface px-2.5 py-1.5 text-xs shadow-sm"
                  style={{ bottom: `${(d.value / max) * 100}%` }}
                >
                  <p className="text-subtle-foreground">w/c {d.week}</p>
                  <p className="font-medium tabular-nums">{d.value} sign-ups</p>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* X-axis labels: every other week to avoid crowding */}
      <div className="ml-7 mt-2 flex gap-[2px]">
        {data.map((d, i) => (
          <span key={d.week} className="flex-1 text-center text-[11px] text-subtle-foreground">
            {i % 2 === 0 ? d.week : ""}
          </span>
        ))}
      </div>

      <details className="mt-4 text-[13px]">
        <summary className="cursor-pointer text-muted-foreground hover:text-foreground">View as table</summary>
        <table className="mt-2 w-full max-w-xs">
          <thead>
            <tr className="text-left text-xs text-subtle-foreground">
              <th className="py-1 font-normal">Week commencing</th>
              <th className="py-1 text-right font-normal">Sign-ups</th>
            </tr>
          </thead>
          <tbody>
            {data.map((d) => (
              <tr key={d.week} className="border-t border-border">
                <td className="py-1">{d.week}</td>
                <td className="py-1 text-right tabular-nums">{d.value}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  );
}
