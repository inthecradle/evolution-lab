import { useId, useMemo } from "react";
import type { Sample } from "../../model";
import type { Selection } from "../../selection";
import { formatChartValue } from "../../utils/format";
import { InteractivePath } from "./InteractivePath";
import { COLORS, selectableProps, svgPath, TIME_PLOT } from "./svgUtils";

const TIME_TICKS = [0, 0.5, 1] as const;

export type FitnessTimeGraphProps = {
  history: Sample[];
  selected: Selection;
  onSelect: (id: Selection) => void;
  showHeader?: boolean;
};

export function FitnessTimeGraph({
  history,
  selected,
  onSelect,
  showHeader = true,
}: FitnessTimeGraphProps) {
  const id = useId().replace(/:/g, "");

  const graph = useMemo(() => {
    const current = history.at(-1);
    const duration = Math.max(5, (current?.time ?? 0) * 1.1);
    let min = history.length ? Infinity : 0;
    let max = history.length ? -Infinity : 1;
    for (const s of history) {
      if (s.fitness < min) min = s.fitness;
      if (s.fitness > max) max = s.fitness;
    }
    const pad = Math.max(0.12, (max - min) * 0.2);
    const yMin = min - pad;
    const yMax = max + pad;
    const gx = (t: number) => TIME_PLOT.left + (t / duration) * TIME_PLOT.width;
    const gy = (f: number) =>
      TIME_PLOT.bottom - ((f - yMin) / (yMax - yMin)) * TIME_PLOT.height;
    const curve = svgPath(
      history.map((s) => ({ x: gx(s.time), y: gy(s.fitness) })),
    );
    let tangentPath: string | null = null;
    if (current) {
      const tangentDt = Math.min(
        duration * 0.09,
        ((yMax - yMin) * 0.25) / Math.max(0.001, Math.abs(current.rate)),
      );
      tangentPath = svgPath([
        {
          x: gx(current.time - tangentDt),
          y: gy(current.fitness - tangentDt * current.rate),
        },
        {
          x: gx(current.time + tangentDt),
          y: gy(current.fitness + tangentDt * current.rate),
        },
      ]);
    }
    return { current, duration, yMin, yMax, gx, gy, curve, tangentPath };
  }, [history]);

  const { current, duration, yMin, yMax, gx, gy, curve, tangentPath } = graph;

  return (
    <section
      className="ev-visual-card ev-time-card"
      data-selected={selected === "fitness-rate"}
      data-testid="fitness-time-graph"
    >
      {showHeader && (
        <div className="ev-visual-head">
          <div>
            <span className="ev-eyebrow">EVOLUTIONARY TIME</span>
            <h3>適応度の変化を追う</h3>
          </div>
          <button
            className="ev-rate-value"
            data-selected={selected === "fitness-rate"}
            onClick={() => onSelect("fitness-rate")}
          >
            dF/dt = {current && current.rate >= 0 ? "+" : ""}
            {formatChartValue(current?.rate ?? 0)}
          </button>
        </div>
      )}
      <svg
        viewBox="0 0 580 190"
        className="ev-chart"
        aria-label="進化時間に対する適応度F。黄色の接線は現在の適応度変化率。"
      >
        <defs>
          <clipPath id={`${id}-time-clip`}>
            <rect
              x={TIME_PLOT.left}
              y={TIME_PLOT.top}
              width={TIME_PLOT.width}
              height={TIME_PLOT.clipHeight}
            />
          </clipPath>
        </defs>
        <g className="ev-grid" pointerEvents="none">
          {TIME_TICKS.map((t) => {
            const yVal = yMin + t * (yMax - yMin);
            const yPos = gy(yVal);
            return (
              <g key={t}>
                <line
                  x1={TIME_PLOT.left}
                  x2={TIME_PLOT.right}
                  y1={yPos}
                  y2={yPos}
                />
                <text x={TIME_PLOT.left - 10} y={yPos + 4} textAnchor="end">
                  {formatChartValue(yVal)}
                </text>
                <text x={gx(duration * t)} y="167" textAnchor="middle">
                  {formatChartValue(duration * t)}
                </text>
              </g>
            );
          })}
        </g>
        <text x={TIME_PLOT.left} y="17" fill={COLORS.muted} fontSize="11">
          F(z(t))
        </text>
        <text
          x={TIME_PLOT.right}
          y="186"
          fill={COLORS.muted}
          fontSize="10"
          textAnchor="end"
        >
          EVOLUTIONARY TIME t
        </text>
        <g clipPath={`url(#${id}-time-clip)`}>
          <path
            {...selectableProps(
              "fitness",
              selected,
              onSelect,
              "適応度の時間変化を選択",
            )}
            d={curve}
            stroke={COLORS.mint}
            strokeWidth="2.3"
            fill="none"
          />
          {current && tangentPath && (
            <>
              <InteractivePath
                d={tangentPath}
                selection="fitness-rate"
                selected={selected}
                onSelect={onSelect}
                label="接線 dF/dt を選択"
                testId="fitness-tangent"
                stroke={COLORS.gold}
                strokeWidth={selected === "fitness-rate" ? 4 : 2}
                hitWidth={17}
              />
              <circle
                cx={gx(current.time)}
                cy={gy(current.fitness)}
                r="4"
                fill={COLORS.mint}
                pointerEvents="none"
              />
            </>
          )}
        </g>
        {history.length < 2 && (
          <text
            x="290"
            y="90"
            fill={COLORS.muted}
            fontSize="12"
            textAnchor="middle"
          >
            再生すると F(t) の軌跡が現れます
          </text>
        )}
      </svg>
      <p className="ev-chart-note">
        黄色の接線が現在の
        dF/dt。状態・パラメータを変更すると、新しい軌跡になります。
      </p>
    </section>
  );
}
