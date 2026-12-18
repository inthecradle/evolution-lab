import { useId, useMemo, useRef } from "react";
import type { KeyboardEvent } from "react";
import { fitnessModel, flow, gradient } from "../../model";
import type { Sample, Vec3 } from "../../model";
import type { Selection, TermId } from "../../selection";
import { clamp } from "../../utils/format";
import { AxisGrid, ChartDefs, InteractivePath } from "./InteractivePath";
import { Landscape3D } from "./Landscape3D";
import {
  buildContours,
  COLORS,
  type CommonVisualizationProps,
  getSvgLocalPoint,
  heatColor,
  PLOT,
  selectableProps,
  stateToPlotPoint,
  svgPath,
} from "./svgUtils";
import { usePointerDrag } from "./usePointerDrag";

const GRID_DIVISIONS = 32;
const FIELD_COLS = 8;
const FIELD_ROWS = 6;
const FIELD_ARROW_LENGTH = 14;

const LAYERS: Partial<
  Record<
    Selection,
    {
      name: string;
      color: string;
      key: TermId;
      testId: string;
    }
  >
> = {
  share: {
    name: "Share · 共有利益",
    color: COLORS.mint,
    key: "share",
    testId: "share-layer",
  },
  group: {
    name: "G · 集団利益",
    color: "#67E8A5",
    key: "group",
    testId: "group-layer",
  },
  presence: {
    name: "Pres · 臨場感利益",
    color: COLORS.blue,
    key: "presence",
    testId: "presence-layer",
  },
  symbolic: {
    name: "Sym · 象徴文化利益",
    color: "#C495FF",
    key: "symbolic",
    testId: "symbol-layer",
  },
  cost: {
    name: "−C · コスト",
    color: "#FF6B6B",
    key: "cost",
    testId: "cost-layer",
  },
  base: {
    name: "−V · 基礎項",
    color: COLORS.muted,
    key: "base",
    testId: "base-layer",
  },
};

export type FitnessLandscapeProps = CommonVisualizationProps & {
  history: Sample[];
  advanced: boolean;
  dynamics?: ReturnType<typeof flow>;
};

export function FitnessLandscape(props: FitnessLandscapeProps) {
  const {
    state,
    params,
    selected,
    onSelect,
    onChange,
    history,
    advanced,
    showHeader = true,
    dynamics,
  } = props;
  const sigma = state[2];
  const id = useId().replace(/:/g, "");
  const svgRef = useRef<SVGSVGElement>(null);
  const layer = LAYERS[selected];

  const { start: startDrag, handlers: dragHandlers } = usePointerDrag<true>(
    (e) => {
      if (!svgRef.current) return;
      const p = getSvgLocalPoint(svgRef.current, e);
      if (p) {
        onChange([
          clamp((p.x - PLOT.left) / PLOT.width),
          clamp((PLOT.bottom - p.y) / PLOT.height),
          sigma,
        ]);
      }
    },
  );

  const baseTerrain = useMemo(() => {
    const n = GRID_DIVISIONS;
    const values = Array.from({ length: n + 1 }, (_, j) =>
      Array.from(
        { length: n + 1 },
        (_, i) => fitnessModel([i / n, j / n, sigma], params).total,
      ),
    );
    let min = Infinity;
    let max = -Infinity;
    for (const row of values) {
      for (const v of row) {
        if (v < min) min = v;
        if (v > max) max = v;
      }
    }
    const cells = Array.from({ length: n * n }, (_, k) => {
      const i = k % n;
      const j = Math.floor(k / n);
      const terms = fitnessModel([(i + 0.5) / n, (j + 0.5) / n, sigma], params);
      return { i, j, terms };
    });
    const levels = Array.from(
      { length: 9 },
      (_, i) => min + ((i + 1) / 10) * (max - min),
    );
    return {
      n,
      cells,
      min,
      max,
      contours: buildContours(values, levels),
    };
  }, [params, sigma]);

  const layerOverlay = useMemo(() => {
    if (!layer) return null;
    const values = baseTerrain.cells.map((c) => Math.abs(c.terms[layer.key]));
    const layerMax = Math.max(1e-8, ...values);
    return { values, layerMax };
  }, [baseTerrain, layer]);

  const vectorField = useMemo(() => {
    const arrows: {
      key: number;
      x1: number;
      y1: number;
      x2: number;
      y2: number;
    }[] = [];
    for (let k = 0; k < FIELD_COLS * FIELD_ROWS; k++) {
      const z: Vec3 = [
        ((k % FIELD_COLS) + 0.5) / FIELD_COLS,
        (Math.floor(k / FIELD_COLS) + 0.5) / FIELD_ROWS,
        sigma,
      ];
      const p = stateToPlotPoint(z);
      const g = gradient(z, params);
      const dx = g[0] * PLOT.width;
      const dy = -g[1] * PLOT.height;
      const norm = Math.hypot(dx, dy);
      if (norm < 1e-6) continue;
      arrows.push({
        key: k,
        x1: p.x,
        y1: p.y,
        x2: p.x + (FIELD_ARROW_LENGTH * dx) / norm,
        y2: p.y + (FIELD_ARROW_LENGTH * dy) / norm,
      });
    }
    return arrows;
  }, [params, sigma]);

  const vectors = dynamics ?? flow(state, params);
  const current = stateToPlotPoint(state);
  const scale =
    0.18 /
    Math.max(
      1,
      Math.hypot(...vectors.gradient),
      Math.hypot(...vectors.velocity),
    );

  const cellWidth = PLOT.width / baseTerrain.n + 0.5;
  const cellHeight = PLOT.height / baseTerrain.n + 0.5;

  function pointKey(e: KeyboardEvent<SVGCircleElement>) {
    const d = e.shiftKey ? 0.05 : 0.01;
    const offsets: Record<string, [number, number]> = {
      ArrowLeft: [-d, 0],
      ArrowRight: [d, 0],
      ArrowUp: [0, d],
      ArrowDown: [0, -d],
    };
    if (offsets[e.key]) {
      e.preventDefault();
      onSelect("state");
      const [a, r] = offsets[e.key];
      onChange([clamp(state[0] + a), clamp(state[1] + r), sigma]);
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onSelect("state");
    }
  }

  const vectorEntries = [
    {
      key: "gradient" as const,
      v: vectors.gradient,
      color: COLORS.gold,
      label: "適応度勾配 ∇F を選択",
      testId: "gradient-vector",
      strokeWidth: selected === "gradient" ? 4 : 1.7,
      strokeDasharray: "4 2",
      marker: "gradient",
    },
    {
      key: "zdot" as const,
      v: vectors.velocity,
      color: COLORS.blue,
      label: "進行方向 ż を選択",
      testId: "motion-vector",
      strokeWidth: selected === "zdot" ? 4 : 2.6,
      strokeDasharray: undefined,
      marker: "velocity",
    },
  ];

  return (
    <section
      className="ev-visual-card"
      data-testid="fitness-landscape"
      data-selected={selected === "fitness"}
    >
      {showHeader && (
        <div className="ev-visual-head">
          <div>
            <span className="ev-eyebrow">FITNESS LANDSCAPE</span>
            <h3>
              {advanced ? "3つの進化座標を見渡す" : "適応度の地形を動かす"}
            </h3>
          </div>
          <button
            className="ev-chart-badge"
            onClick={() => onSelect(advanced ? "fitness" : "sigma")}
            data-selected={selected === (advanced ? "fitness" : "sigma")}
            aria-label={
              advanced
                ? "色が表す適応度 F を選択"
                : "断面に固定した象徴文化能力 σ を選択"
            }
          >
            {advanced ? "3D · COLOR = F" : `2D · σ = ${sigma.toFixed(2)}`}
          </button>
        </div>
      )}
      {advanced ? (
        <Landscape3D {...props} />
      ) : (
        <>
          <svg
            ref={svgRef}
            viewBox="0 0 580 370"
            className="ev-chart"
            aria-label="αとρに対する適応度地形。色はF、曲線は等高線。点をドラッグして状態を変更できます。"
            {...dragHandlers}
          >
            <ChartDefs id={id} />
            <g
              {...selectableProps(
                "fitness",
                selected,
                onSelect,
                "適応度地形 F を選択",
              )}
            >
              <rect
                x={PLOT.left}
                y={PLOT.top}
                width={PLOT.width}
                height={PLOT.height}
                fill="#0b141c"
              />
              <g pointerEvents="none">
                {baseTerrain.cells.map((c) => (
                  <rect
                    key={`${c.i}-${c.j}`}
                    x={PLOT.left + (c.i / baseTerrain.n) * PLOT.width}
                    y={PLOT.bottom - ((c.j + 1) / baseTerrain.n) * PLOT.height}
                    width={cellWidth}
                    height={cellHeight}
                    fill={heatColor(
                      c.terms.total,
                      baseTerrain.min,
                      baseTerrain.max,
                    )}
                    opacity=".8"
                  />
                ))}
              </g>
            </g>
            {layer && layerOverlay && (
              <g
                data-testid={layer.testId}
                data-selected="true"
                pointerEvents="none"
              >
                {baseTerrain.cells.map((c, idx) => (
                  <rect
                    key={`${c.i}-${c.j}`}
                    x={PLOT.left + (c.i / baseTerrain.n) * PLOT.width}
                    y={PLOT.bottom - ((c.j + 1) / baseTerrain.n) * PLOT.height}
                    width={cellWidth}
                    height={cellHeight}
                    fill={layer.color}
                    opacity={
                      (0.38 * layerOverlay.values[idx]) / layerOverlay.layerMax
                    }
                  />
                ))}
              </g>
            )}
            <g
              fill="none"
              stroke="#a0e9d4"
              strokeWidth=".75"
              opacity=".25"
              pointerEvents="none"
            >
              {baseTerrain.contours.map((d, i) => (
                <path key={i} d={d} />
              ))}
            </g>
            <AxisGrid
              yMin={0}
              yMax={1}
              selected={selected}
              onSelect={onSelect}
              rho
            />
            <g clipPath={`url(#${id}-plot)`}>
              <g
                stroke={COLORS.field}
                opacity={selected === "gradient" ? 0.8 : 0.34}
                markerEnd={`url(#${id}-field)`}
                pointerEvents="none"
              >
                {vectorField.map((arrow) => (
                  <line
                    key={arrow.key}
                    x1={arrow.x1}
                    y1={arrow.y1}
                    x2={arrow.x2}
                    y2={arrow.y2}
                  />
                ))}
              </g>
              <path
                d={svgPath(history.map((s) => stateToPlotPoint(s.state)))}
                fill="none"
                stroke={COLORS.mint}
                strokeWidth="2"
                opacity=".9"
                data-testid="evolution-trajectory"
                pointerEvents="none"
              />
              {vectorEntries.map(
                ({
                  key,
                  v,
                  color,
                  label,
                  testId,
                  strokeWidth,
                  strokeDasharray,
                  marker,
                }) => {
                  const end = stateToPlotPoint([
                    state[0] + v[0] * scale,
                    state[1] + v[1] * scale,
                    sigma,
                  ]);
                  return (
                    <InteractivePath
                      key={key}
                      d={svgPath([current, end])}
                      selection={key}
                      selected={selected}
                      onSelect={onSelect}
                      label={label}
                      testId={testId}
                      stroke={color}
                      strokeWidth={strokeWidth}
                      strokeDasharray={strokeDasharray}
                      markerEnd={`url(#${id}-${marker})`}
                    />
                  );
                },
              )}
            </g>
            <circle
              cx={current.x}
              cy={current.y}
              r={selected === "state" ? 17 : 12}
              fill={COLORS.mint}
              opacity=".16"
              pointerEvents="none"
            />
            <circle
              cx={current.x}
              cy={current.y}
              r="5"
              fill="#E8FFF8"
              stroke={COLORS.mint}
              strokeWidth="2"
              pointerEvents="none"
            />
            <circle
              {...selectableProps(
                "state",
                selected,
                onSelect,
                "現在状態。ドラッグまたは矢印キーでαとρを変更",
              )}
              data-testid="state-point"
              cx={current.x}
              cy={current.y}
              r="16"
              fill="transparent"
              style={{ cursor: "grab", touchAction: "none" }}
              onKeyDown={pointKey}
              onPointerDown={(e) => {
                if (e.button !== 0) return;
                e.preventDefault();
                e.currentTarget.focus();
                startDrag(e, true, svgRef.current);
                onSelect("state");
              }}
            />
            <text
              x={Math.min(current.x + 15, PLOT.right - 26)}
              y={current.y < PLOT.top + 24 ? current.y + 25 : current.y - 16}
              fill="#effffb"
              fontSize="12"
              pointerEvents="none"
            >
              z(t)
            </text>
          </svg>
          <div className="ev-chart-legend">
            <button
              onClick={() => onSelect("gradient")}
              data-selected={selected === "gradient"}
            >
              <i style={{ background: COLORS.gold }} />
              ∇F 勾配
            </button>
            <button
              onClick={() => onSelect("zdot")}
              data-selected={selected === "zdot"}
            >
              <i style={{ background: COLORS.blue }} />ż 進行方向
            </button>
            <span>
              LOW F <i className="ev-heat-legend" /> HIGH F
            </span>
          </div>
          <p className="ev-chart-note">
            点をドラッグして α・ρ を変更。矢印は2D断面への投影です。
            {layer && (
              <span style={{ color: layer.color }}> 強調：{layer.name}</span>
            )}
          </p>
        </>
      )}
    </section>
  );
}
