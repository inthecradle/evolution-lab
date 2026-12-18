import { useId, useMemo, useRef } from "react";
import {
  approximationProjection,
  approximationRegionEnd,
  APPROXIMATION_QUALITY_THRESHOLD,
} from "../../model";
import { clamp, formatChartValue } from "../../utils/format";
import { AxisGrid, ChartDefs, InteractivePath } from "./InteractivePath";
import {
  COLORS,
  type CommonVisualizationProps,
  getSvgLocalPoint,
  PLOT,
  selectableProps,
  svgPath,
} from "./svgUtils";
import { usePointerDrag } from "./usePointerDrag";

const CURVE_SAMPLES = 120;

export type FitnessCurveComparisonProps = CommonVisualizationProps & {
  projection?: ReturnType<typeof approximationProjection>;
};

export function FitnessCurveComparison({
  state,
  params,
  selected,
  onSelect,
  onChange,
  showHeader = true,
  projection,
}: FitnessCurveComparisonProps) {
  const [alpha, rho, sigma] = state;
  const id = useId().replace(/:/g, "");
  const svgRef = useRef<SVGSVGElement>(null);

  const { start: startDrag, handlers: dragHandlers } = usePointerDrag<true>(
    (e) => {
      if (!svgRef.current) return;
      const p = getSvgLocalPoint(svgRef.current, e);
      if (p) {
        onChange([clamp((p.x - PLOT.left) / PLOT.width), rho, sigma]);
      }
    },
  );

  const regionEnd = useMemo(
    () => approximationRegionEnd(rho, sigma, params),
    [rho, sigma, params],
  );

  const curveData = useMemo(() => {
    const samples = Array.from({ length: CURVE_SAMPLES + 1 }, (_, i) => {
      const a = i / CURVE_SAMPLES;
      return {
        alpha: a,
        ...approximationProjection([a, rho, sigma], params),
      };
    });
    let min = Infinity;
    let max = -Infinity;
    for (const s of samples) {
      if (s.fullFitness < min) min = s.fullFitness;
      if (s.fullFitness > max) max = s.fullFitness;
      if (s.lowAbstractionApprox < min) min = s.lowAbstractionApprox;
      if (s.lowAbstractionApprox > max) max = s.lowAbstractionApprox;
    }
    const pad = Math.max(0.15, (max - min) * 0.14);
    const yMin = min - pad;
    const yMax = max + pad;
    const toY = (f: number) =>
      PLOT.bottom - ((f - yMin) / (yMax - yMin)) * PLOT.height;
    const fullPath = svgPath(
      samples.map((s) => ({
        x: PLOT.left + s.alpha * PLOT.width,
        y: toY(s.fullFitness),
      })),
    );
    const approxPath = svgPath(
      samples.map((s) => ({
        x: PLOT.left + s.alpha * PLOT.width,
        y: toY(s.lowAbstractionApprox),
      })),
    );
    return { yMin, yMax, fullPath, approxPath };
  }, [params, rho, sigma]);

  const { yMin, yMax, fullPath, approxPath } = curveData;
  const toY = (f: number) =>
    PLOT.bottom - ((f - yMin) / (yMax - yMin)) * PLOT.height;
  const current = projection ?? approximationProjection(state, params);
  const x = PLOT.left + alpha * PLOT.width;
  const fullY = toY(current.fullFitness);
  const approxY = toY(current.lowAbstractionApprox);

  return (
    <section
      className="ev-visual-card ev-comparison"
      data-testid="curve-comparison"
    >
      {showHeader && (
        <div className="ev-visual-head">
          <div>
            <span className="ev-eyebrow">FULL vs LOW-ABSTRACTION VIEW</span>
            <h3>近似は、どこまで重なる？</h3>
          </div>
          <span className="ev-chart-badge">DEMO APPROXIMATION</span>
        </div>
      )}
      <svg
        ref={svgRef}
        viewBox="0 0 580 370"
        className="ev-chart"
        aria-label="完全適応度と低抽象近似を比較。横軸は抽象度α、縦軸は適応度F"
        {...dragHandlers}
      >
        <ChartDefs id={id} />
        <rect
          data-testid="approximation-region"
          data-alpha-max={regionEnd}
          x={PLOT.left}
          y={PLOT.top}
          width={PLOT.width * regionEnd}
          height={PLOT.height}
          fill={COLORS.mint}
          opacity=".09"
          pointerEvents="none"
        />
        <line
          x1={PLOT.left + PLOT.width * regionEnd}
          x2={PLOT.left + PLOT.width * regionEnd}
          y1={PLOT.top}
          y2={PLOT.bottom}
          stroke={COLORS.mint}
          strokeOpacity=".45"
          strokeDasharray="2 5"
          pointerEvents="none"
        />
        <text
          x={PLOT.left + 10}
          y={PLOT.top + 17}
          fill="#7caaa2"
          fontSize="9"
          letterSpacing=".7"
          pointerEvents="none"
        >
          DEMO APPROX. RANGE
        </text>
        <AxisGrid
          yMin={yMin}
          yMax={yMax}
          selected={selected}
          onSelect={onSelect}
        />
        <g clipPath={`url(#${id}-plot)`}>
          <path
            d={`${fullPath} L${PLOT.right},${PLOT.bottom} L${PLOT.left},${PLOT.bottom} Z`}
            fill={`url(#${id}-area)`}
            pointerEvents="none"
          />
          <line
            x1={x}
            x2={x}
            y1={PLOT.top}
            y2={PLOT.bottom}
            stroke={COLORS.mint}
            strokeOpacity=".35"
            strokeDasharray="3 5"
            pointerEvents="none"
          />
          <InteractivePath
            d={fullPath}
            selection="fitness"
            selected={selected}
            onSelect={onSelect}
            label="完全適応度 F の曲線を選択"
            testId="full-fitness-curve"
            stroke={COLORS.mint}
            strokeWidth={selected === "fitness" ? 4 : 2.5}
            hitWidth={17}
          />
          <InteractivePath
            d={approxPath}
            selection="approximation"
            selected={selected}
            onSelect={onSelect}
            label="低抽象近似の曲線と説明を選択"
            testId="low-abstraction-curve"
            stroke={COLORS.muted}
            strokeWidth={selected === "approximation" ? 3.5 : 2}
            strokeDasharray="7 6"
            hitWidth={17}
          />
          <g
            {...selectableProps(
              "approximation",
              selected,
              onSelect,
              "教育用診断量 ΔF demo を選択",
            )}
            data-testid="demo-gap"
          >
            <line
              x1={x}
              x2={x}
              y1={fullY}
              y2={approxY}
              stroke={COLORS.gold}
              strokeWidth="2"
            />
            <line
              x1={x - 5}
              x2={x + 5}
              y1={approxY}
              y2={approxY}
              stroke={COLORS.gold}
            />
            <circle
              cx={x}
              cy={approxY}
              r="4"
              fill="#111923"
              stroke={COLORS.muted}
              strokeWidth="2"
            />
          </g>
        </g>
        <circle
          cx={x}
          cy={fullY}
          r="12"
          fill={COLORS.mint}
          opacity=".13"
          pointerEvents="none"
        />
        <circle
          cx={x}
          cy={fullY}
          r="5"
          fill="#e7fff8"
          stroke={COLORS.mint}
          strokeWidth="2"
          pointerEvents="none"
        />
        <circle
          {...selectableProps(
            "alpha",
            selected,
            onSelect,
            "現在のα。ドラッグまたは左右キーで抽象度を変更",
          )}
          data-testid="curve-current-point"
          cx={x}
          cy={fullY}
          r="16"
          fill="transparent"
          style={{ cursor: "ew-resize", touchAction: "none" }}
          onPointerDown={(e) => {
            if (e.button !== 0) return;
            e.preventDefault();
            e.currentTarget.focus();
            startDrag(e, true, svgRef.current);
            onSelect("alpha");
          }}
          onKeyDown={(e) => {
            if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
              e.preventDefault();
              onSelect("alpha");
              onChange([
                clamp(
                  alpha +
                    (e.key === "ArrowLeft" ? -1 : 1) *
                      (e.shiftKey ? 0.05 : 0.01),
                ),
                rho,
                sigma,
              ]);
            } else if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              onSelect("alpha");
            }
          }}
        />
        <text
          x={x > PLOT.right - 100 ? x - 12 : x + 12}
          y={Math.max(PLOT.top + 14, fullY - 14)}
          textAnchor={x > PLOT.right - 100 ? "end" : "start"}
          fill={COLORS.mint}
          fontSize="12"
          pointerEvents="none"
        >
          F = {formatChartValue(current.fullFitness)}
        </text>
      </svg>
      <div className="ev-chart-legend">
        <button
          onClick={() => onSelect("fitness")}
          data-selected={selected === "fitness"}
        >
          <i style={{ background: COLORS.mint }} />
          FULL FITNESS
        </button>
        <button
          onClick={() => onSelect("approximation")}
          data-selected={selected === "approximation"}
        >
          <i className="ev-dashed-key" />
          LOW APPROX.
        </button>
        <span className="ev-gap-readout">
          ΔF demo <strong>{formatChartValue(current.demoGap)}</strong>
        </span>
      </div>
      <p className="ev-chart-note">
        点を左右にドラッグして α を変更。ρ・σ を固定した断面です。
        <br />
        色付きの帯：α=0から近似指標{APPROXIMATION_QUALITY_THRESHOLD}
        %以上が続く範囲 （α ≤ {regionEnd.toFixed(3)}）。省略項の割合が
        {100 - APPROXIMATION_QUALITY_THRESHOLD}%以下という教育用の目安で、
        完全な一致や定理上の境界ではありません。
      </p>
    </section>
  );
}
