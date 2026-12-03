import { useEffect, useMemo, useRef, useState } from "react";
import type { GrowthPoint } from "@/components/home/useStoryHome";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const monthLabel = (key: string) => `${MONTHS[Number(key.slice(5, 7)) - 1]} ${key.slice(0, 4)}`;

/** A milestone is the first month the shelf reached a round number, plus both ends. */
type Milestone = { index: number; value: string; caption: string; minor: boolean };

const milestonesFor = (points: GrowthPoint[], step: number): Milestone[] => {
  if (points.length === 0) return [];
  const last = points.length - 1;
  const out: Milestone[] = [{ index: 0, value: `${points[0].total}`, caption: "day one", minor: false }];
  for (let target = step; target < points[last].total; target += step) {
    const index = points.findIndex((p) => p.total >= target);
    // Too close to either end, the labels would sit on top of each other.
    if (index <= 2 || index >= last - 3) continue;
    out.push({ index, value: `${target}`, caption: monthLabel(points[index].month), minor: target % (step * 2) !== 0 });
  }
  out.push({ index: last, value: `${points[last].total}`, caption: "today", minor: false });
  return out;
};

/** Width of the element, kept in step as the window resizes. */
const useWidth = () => {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return [ref, width] as const;
};

/**
 * The About page's "where it got to" chart: how many milks were on the shelf at
 * the end of each month since the first one was logged. A running total, not a
 * per-year count — new milks per year peaked in 2023, so a per-year chart
 * would tell the opposite of the story this section is telling.
 *
 * Drawn at the element's real pixel width rather than a scaled viewBox, so the
 * labels stay the size of the page's other small print on every screen.
 */
export const ShelfGrowth = ({ points }: { points: GrowthPoint[] }) => {
  const [ref, width] = useWidth();
  const [hover, setHover] = useState<number | null>(null);

  const narrow = width < 640;
  const height = narrow ? 240 : 320;
  const pad = { l: 34, r: narrow ? 16 : 24, t: 64, b: 30 };

  const max = points.length ? points[points.length - 1].total : 0;
  const ceiling = Math.max(50, Math.ceil((max * 1.05) / 50) * 50);
  const gridStep = ceiling > 200 ? 100 : 50;

  const x = (i: number) => pad.l + (points.length > 1 ? (i * (width - pad.l - pad.r)) / (points.length - 1) : 0);
  const y = (v: number) => height - pad.b - (v * (height - pad.t - pad.b)) / ceiling;

  const milestones = useMemo(() => milestonesFor(points, 50), [points]);
  const shown = milestones.filter((m) => !(narrow && m.minor));

  const years = points
    .map((p, i) => ({ i, month: p.month }))
    .filter(({ i, month }) => month.endsWith("-01") && i > 2);

  const yearTotals = useMemo(() => {
    const byYear = new Map<string, number>();
    points.forEach((p) => byYear.set(p.month.slice(0, 4), p.total));
    return [...byYear.entries()];
  }, [points]);

  const line = points.map((p, i) => `${x(i).toFixed(1)},${y(p.total).toFixed(1)}`).join(" L");
  const first = points[0];
  const last = points[points.length - 1];

  return (
    <div ref={ref} className="relative w-full">
      {width > 0 && points.length > 1 && (
        <svg
          width={width}
          height={height}
          role="img"
          aria-label={`Milks on the shelf: ${first.total} in ${monthLabel(first.month)}, ${last.total} today.`}
          className="block overflow-visible"
          onMouseLeave={() => setHover(null)}
        >
          {Array.from({ length: ceiling / gridStep + 1 }, (_, k) => k * gridStep).map((v) => (
            <g key={v}>
              <line x1={pad.l} x2={width - pad.r} y1={y(v)} y2={y(v)} className="stroke-story-ink/10" />
              <text x={pad.l - 8} y={y(v) + 4} textAnchor="end" className="fill-story-muted text-[11px]">
                {v}
              </text>
            </g>
          ))}
          {years.map(({ i, month }) => (
            <text key={month} x={x(i)} y={height - pad.b + 20} textAnchor="middle" className="fill-story-muted text-[11px]">
              {month.slice(0, 4)}
            </text>
          ))}

          <path d={`M${x(0)},${y(0)} L${line} L${x(points.length - 1)},${y(0)} Z`} className="fill-story-green/15" />
          <path d={`M${line}`} fill="none" strokeWidth={2.5} strokeLinejoin="round" className="stroke-story-green" />

          {shown.map((m) => {
            const cx = x(m.index);
            const cy = y(points[m.index].total);
            const top = cy - 44;
            const anchor = m.index === 0 ? "start" : m.index === points.length - 1 ? "end" : "middle";
            const tx = anchor === "start" ? cx - 4 : anchor === "end" ? cx + 4 : cx;
            return (
              <g key={m.index} aria-hidden>
                <line x1={cx} x2={cx} y1={cy - 6} y2={top + 10} strokeDasharray="2 3" className="stroke-story-muted/60" />
                <circle cx={cx} cy={cy} r={5} strokeWidth={2} className="fill-story-green stroke-story-cream" />
                <text x={tx} y={top - 6} textAnchor={anchor} className="story-num fill-story-ink text-[17px]">
                  {m.value}
                </text>
                <text x={tx} y={top + 7} textAnchor={anchor} className="fill-story-muted text-[11px]">
                  {m.caption}
                </text>
              </g>
            );
          })}

          {hover !== null && (
            <g aria-hidden pointerEvents="none">
              <line
                x1={x(hover)}
                x2={x(hover)}
                y1={pad.t - 8}
                y2={height - pad.b}
                className="stroke-story-ink/25"
              />
              <circle cx={x(hover)} cy={y(points[hover].total)} r={4} strokeWidth={2} className="fill-story-paper stroke-story-green-dark" />
            </g>
          )}

          {/* Hit strips wider than the line, one per month. */}
          {points.map((p, i) => {
            const w = (width - pad.l - pad.r) / Math.max(1, points.length - 1);
            return (
              <rect
                key={p.month}
                x={x(i) - w / 2}
                y={pad.t - 8}
                width={w}
                height={height - pad.t - pad.b + 8}
                fill="transparent"
                onMouseEnter={() => setHover(i)}
              />
            );
          })}
        </svg>
      )}

      {hover !== null && (
        <div
          aria-hidden
          className="pointer-events-none absolute top-0 z-10 -translate-x-1/2 rounded-lg bg-story-ink px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap text-white shadow-lg"
          style={{ left: Math.min(Math.max(x(hover), 70), width - 70) }}
        >
          {monthLabel(points[hover].month)} · {points[hover].total} milks
        </div>
      )}

      <table className="sr-only">
        <caption>Milks on the shelf at the end of each year</caption>
        <thead>
          <tr>
            <th scope="col">Year</th>
            <th scope="col">Milks</th>
          </tr>
        </thead>
        <tbody>
          {yearTotals.map(([year, total]) => (
            <tr key={year}>
              <td>{year}</td>
              <td>{total}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};
