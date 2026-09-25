import { useId, useMemo, useRef, useState } from "react";
import type { KeyboardEvent, PointerEvent } from "react";
import {
  approximationProjection,
  approximationRegionEnd,
  APPROXIMATION_QUALITY_THRESHOLD,
  fitnessModel,
  flow,
} from "../model/index";
import type { Params, Vec3 } from "../model/index";
import "./visualizations.css";

export type Selection =
  | "fitness"
  | "alpha"
  | "rho"
  | "sigma"
  | "share"
  | "group"
  | "presence"
  | "symbolic"
  | "cost"
  | "gradient"
  | "metric"
  | "zdot"
  | "fitness-rate"
  | "approximation"
  | "state"
  | "base";
export type Sample = {
  time: number;
  state: Vec3;
  fitness: number;
  rate: number;
};
type CommonProps = {
  state: Vec3;
  params: Params;
  selected: Selection;
  onSelect: (id: Selection) => void;
  onChange: (z: Vec3) => void;
};
type Point = { x: number; y: number };
const mint = "#65E6D0",
  muted = "#8D9AAA",
  gold = "#FFCC66",
  blue = "#8DA7FF";
const left = 57,
  right = 537,
  top = 38,
  bottom = 304;
const clamp = (x: number) => Math.max(0, Math.min(1, x));
const path = (points: Point[]) =>
  points
    .map((p, i) => `${i ? "L" : "M"}${p.x.toFixed(2)},${p.y.toFixed(2)}`)
    .join(" ");
const xy = (z: Vec3): Point => ({
  x: left + z[0] * (right - left),
  y: bottom - z[1] * (bottom - top),
});
const format = (value: number) =>
  Math.abs(value) >= 100 ? value.toFixed(0) : value.toFixed(2);
function heat(value: number, min: number, max: number) {
  const t = clamp((value - min) / Math.max(1e-8, max - min));
  return `rgb(${Math.round(17 + t * 45)} ${Math.round(32 + t * 128)} ${Math.round(48 + t * 94)})`;
}
function selectable(
  id: Selection,
  selected: Selection,
  onSelect: CommonProps["onSelect"],
  label: string,
) {
  return {
    role: "button" as const,
    tabIndex: 0,
    "aria-label": label,
    "data-selected": selected === id,
    "data-selection": id,
    onClick: (e: React.MouseEvent<SVGElement>) => {
      e.stopPropagation();
      onSelect(id);
    },
    onKeyDown: (e: KeyboardEvent<SVGElement>) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        onSelect(id);
      }
    },
    className: "ev-svg-target",
  };
}
function localPoint(svg: SVGSVGElement, event: PointerEvent<SVGElement>) {
  const matrix = svg.getScreenCTM();
  if (!matrix) return null;
  const p = svg.createSVGPoint();
  p.x = event.clientX;
  p.y = event.clientY;
  return p.matrixTransform(matrix.inverse());
}
function Defs({ id }: { id: string }) {
  return (
    <defs>
      <linearGradient id={`${id}-heat`}>
        <stop stopColor={heat(0, 0, 1)} />
        <stop offset="1" stopColor={heat(1, 0, 1)} />
      </linearGradient>
      <linearGradient id={`${id}-area`} x1="0" y1="0" x2="0" y2="1">
        <stop stopColor={mint} stopOpacity=".13" />
        <stop offset="1" stopColor={mint} stopOpacity="0" />
      </linearGradient>
      {[
        ["gradient", gold],
        ["velocity", blue],
        ["field", "#89adac"],
      ].map(([name, color]) => (
        <marker
          key={name}
          id={`${id}-${name}`}
          markerWidth="8"
          markerHeight="8"
          refX="6"
          refY="3"
          orient="auto"
          markerUnits="userSpaceOnUse"
        >
          <path
            d="M0,0 L6,3 L0,6"
            fill="none"
            stroke={color}
            strokeWidth="1.3"
          />
        </marker>
      ))}
      <clipPath id={`${id}-plot`}>
        <rect x={left} y={top} width={right - left} height={bottom - top} />
      </clipPath>
    </defs>
  );
}
function AxisGrid({
  yMin,
  yMax,
  selected,
  onSelect,
  rho = false,
}: {
  yMin: number;
  yMax: number;
  selected: Selection;
  onSelect: CommonProps["onSelect"];
  rho?: boolean;
}) {
  return (
    <>
      <g className="ev-grid" pointerEvents="none">
        {[0, 0.25, 0.5, 0.75, 1].map((t) => (
          <g key={t}>
            <line
              x1={left}
              x2={right}
              y1={bottom - t * (bottom - top)}
              y2={bottom - t * (bottom - top)}
            />
            <line
              x1={left + t * (right - left)}
              x2={left + t * (right - left)}
              y1={top}
              y2={bottom}
            />
            <text
              x={left - 12}
              y={bottom - t * (bottom - top) + 4}
              textAnchor="end"
            >
              {format(yMin + t * (yMax - yMin))}
            </text>
            <text
              x={left + t * (right - left)}
              y={bottom + 22}
              textAnchor="middle"
            >
              {t.toFixed(2)}
            </text>
          </g>
        ))}
      </g>
      <g
        {...selectable("alpha", selected, onSelect, "α 抽象度の軸を選択")}
        data-testid="alpha-axis"
      >
        <rect
          x={left}
          y={bottom + 27}
          width={right - left}
          height="28"
          fill="transparent"
        />
        <text
          x={(left + right) / 2}
          y={bottom + 45}
          fill={selected === "alpha" ? mint : muted}
          textAnchor="middle"
          className="ev-axis-title"
        >
          ABSTRACTION α · 抽象度
        </text>
      </g>
      <g
        {...selectable(
          rho ? "rho" : "fitness",
          selected,
          onSelect,
          rho ? "ρ 臨場感生成能力の軸を選択" : "適応度 F の軸を選択",
        )}
        data-testid={rho ? "rho-axis" : "fitness-axis"}
      >
        <rect x="2" y="3" width="155" height="29" fill="transparent" />
        <text
          x={left}
          y="20"
          fill={selected === (rho ? "rho" : "fitness") ? mint : muted}
          className="ev-axis-title"
        >
          {rho ? "ρ · 臨場感生成能力" : "FITNESS F"}
        </text>
      </g>
    </>
  );
}

/** Marching squares; each segment is linearly interpolated in the sampled field. */
function contours(values: number[][], levels: number[]) {
  const n = values.length - 1;
  return levels.map((level) => {
    const segments: string[] = [];
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const corners = [
          { x: i, y: j, v: values[j][i] },
          { x: i + 1, y: j, v: values[j][i + 1] },
          { x: i + 1, y: j + 1, v: values[j + 1][i + 1] },
          { x: i, y: j + 1, v: values[j + 1][i] },
        ];
        const intersections: Point[] = [];
        corners.forEach((a, edge) => {
          const b = corners[(edge + 1) % 4];
          if (a.v < level !== b.v < level) {
            const t = (level - a.v) / (b.v - a.v);
            intersections.push({
              x: left + ((a.x + t * (b.x - a.x)) / n) * (right - left),
              y: bottom - ((a.y + t * (b.y - a.y)) / n) * (bottom - top),
            });
          }
        });
        for (let k = 0; k + 1 < intersections.length; k += 2)
          segments.push(path(intersections.slice(k, k + 2)));
      }
    return segments.join(" ");
  });
}
const layers: Partial<
  Record<
    Selection,
    {
      name: string;
      color: string;
      key: "share" | "group" | "presence" | "symbolic" | "cost" | "base";
    }
  >
> = {
  share: { name: "Share · 共有利益", color: mint, key: "share" },
  group: { name: "G · 集団利益", color: "#67E8A5", key: "group" },
  presence: { name: "Pres · 臨場感利益", color: blue, key: "presence" },
  symbolic: { name: "Sym · 象徴文化利益", color: "#C495FF", key: "symbolic" },
  cost: { name: "−C · コスト", color: "#FF6B6B", key: "cost" },
  base: { name: "−V · 基礎項", color: muted, key: "base" },
};

export function FitnessLandscape(
  props: CommonProps & { history: Sample[]; advanced: boolean },
) {
  const { state, params, selected, onSelect, onChange, history, advanced } =
    props;
  const id = useId().replace(/:/g, "");
  const svg = useRef<SVGSVGElement>(null),
    dragging = useRef(false);
  const layer = layers[selected];
  const terrain = useMemo(() => {
    const n = 32;
    const values = Array.from({ length: n + 1 }, (_, j) =>
      Array.from(
        { length: n + 1 },
        (_, i) => fitnessModel([i / n, j / n, state[2]], params).total,
      ),
    );
    const flat = values.flat(),
      min = Math.min(...flat),
      max = Math.max(...flat);
    const cells = Array.from({ length: n * n }, (_, k) => {
      const i = k % n,
        j = Math.floor(k / n),
        z: Vec3 = [(i + 0.5) / n, (j + 0.5) / n, state[2]];
      const terms = fitnessModel(z, params);
      return {
        i,
        j,
        value: terms.total,
        layerValue: layer ? Math.abs(terms[layer.key]) : 0,
      };
    });
    const layerMax = Math.max(1e-8, ...cells.map((c) => c.layerValue));
    return {
      n,
      cells,
      min,
      max,
      layerMax,
      contours: contours(
        values,
        Array.from({ length: 9 }, (_, i) => min + ((i + 1) / 10) * (max - min)),
      ),
    };
  }, [params, state[2], layer]);
  const vectors = flow(state, params),
    current = xy(state);
  const scale =
    0.18 /
    Math.max(
      1,
      Math.hypot(...vectors.gradient),
      Math.hypot(...vectors.velocity),
    );
  function move(e: PointerEvent<SVGSVGElement>) {
    if (!dragging.current || !svg.current) return;
    const p = localPoint(svg.current, e);
    if (p)
      onChange([
        clamp((p.x - left) / (right - left)),
        clamp((bottom - p.y) / (bottom - top)),
        state[2],
      ]);
  }
  function end(e: PointerEvent<SVGSVGElement>) {
    dragging.current = false;
    if (e.currentTarget.hasPointerCapture(e.pointerId))
      e.currentTarget.releasePointerCapture(e.pointerId);
  }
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
      onChange([clamp(state[0] + a), clamp(state[1] + r), state[2]]);
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onSelect("state");
    }
  }
  return (
    <section
      className="ev-visual-card"
      data-testid="fitness-landscape"
      data-selected={selected === "fitness"}
    >
      <div className="ev-visual-head">
        <div>
          <span className="ev-eyebrow">FITNESS LANDSCAPE</span>
          <h3>{advanced ? "3つの進化座標を見渡す" : "適応度の地形を動かす"}</h3>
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
          {advanced ? "3D · COLOR = F" : `2D · σ = ${state[2].toFixed(2)}`}
        </button>
      </div>
      {advanced ? (
        <Landscape3D {...props} />
      ) : (
        <>
          <svg
            ref={svg}
            viewBox="0 0 580 370"
            className="ev-chart"
            aria-label="αとρに対する適応度地形。色はF、曲線は等高線。点をドラッグして状態を変更できます。"
            onPointerMove={move}
            onPointerUp={end}
            onPointerCancel={end}
          >
            <Defs id={id} />
            <g
              {...selectable(
                "fitness",
                selected,
                onSelect,
                "適応度地形 F を選択",
              )}
            >
              <rect
                x={left}
                y={top}
                width={right - left}
                height={bottom - top}
                fill="#0b141c"
              />
              <g pointerEvents="none">
                {terrain.cells.map((c) => (
                  <rect
                    key={`${c.i}-${c.j}`}
                    x={left + (c.i / terrain.n) * (right - left)}
                    y={bottom - ((c.j + 1) / terrain.n) * (bottom - top)}
                    width={(right - left) / terrain.n + 0.5}
                    height={(bottom - top) / terrain.n + 0.5}
                    fill={heat(c.value, terrain.min, terrain.max)}
                    opacity=".8"
                  />
                ))}
              </g>
            </g>
            {layer && (
              <g
                data-testid={`${layer.key === "symbolic" ? "symbol" : layer.key}-layer`}
                data-selected="true"
                pointerEvents="none"
              >
                {terrain.cells.map((c) => (
                  <rect
                    key={`${c.i}-${c.j}`}
                    x={left + (c.i / terrain.n) * (right - left)}
                    y={bottom - ((c.j + 1) / terrain.n) * (bottom - top)}
                    width={(right - left) / terrain.n + 0.5}
                    height={(bottom - top) / terrain.n + 0.5}
                    fill={layer.color}
                    opacity={(0.38 * c.layerValue) / terrain.layerMax}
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
              {terrain.contours.map((d, i) => (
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
                stroke="#89adac"
                opacity={selected === "gradient" ? 0.8 : 0.34}
                markerEnd={`url(#${id}-field)`}
                pointerEvents="none"
              >
                {Array.from({ length: 48 }, (_, k) => {
                  const z: Vec3 = [
                      ((k % 8) + 0.5) / 8,
                      (Math.floor(k / 8) + 0.5) / 6,
                      state[2],
                    ],
                    p = xy(z),
                    v = flow(z, params).gradient;
                  const dx = v[0] * (right - left),
                    dy = -v[1] * (bottom - top);
                  const norm = Math.hypot(dx, dy);
                  if (norm < 1e-6) return null;
                  return (
                    <line
                      key={k}
                      x1={p.x}
                      y1={p.y}
                      x2={p.x + (14 * dx) / norm}
                      y2={p.y + (14 * dy) / norm}
                    />
                  );
                })}
              </g>
              <path
                d={path(history.map((s) => xy(s.state)))}
                fill="none"
                stroke={mint}
                strokeWidth="2"
                opacity=".9"
                data-testid="evolution-trajectory"
                pointerEvents="none"
              />
              {(
                [
                  ["gradient", vectors.gradient, gold],
                  ["zdot", vectors.velocity, blue],
                ] as const
              ).map(([key, v, color]) => {
                const end = xy([
                  state[0] + v[0] * scale,
                  state[1] + v[1] * scale,
                  state[2],
                ]);
                return (
                  <g
                    key={key}
                    {...selectable(
                      key,
                      selected,
                      onSelect,
                      key === "gradient"
                        ? "適応度勾配 ∇F を選択"
                        : "進行方向 ż を選択",
                    )}
                    data-testid={
                      key === "gradient" ? "gradient-vector" : "motion-vector"
                    }
                  >
                    <path
                      d={path([current, end])}
                      fill="none"
                      stroke="transparent"
                      strokeWidth="16"
                    />
                    <path
                      d={path([current, end])}
                      fill="none"
                      stroke={color}
                      strokeWidth={
                        selected === key ? 4 : key === "gradient" ? 1.7 : 2.6
                      }
                      strokeDasharray={key === "gradient" ? "4 2" : undefined}
                      markerEnd={`url(#${id}-${key === "gradient" ? "gradient" : "velocity"})`}
                    />
                  </g>
                );
              })}
            </g>
            <circle
              cx={current.x}
              cy={current.y}
              r={selected === "state" ? 17 : 12}
              fill={mint}
              opacity=".16"
              pointerEvents="none"
            />
            <circle
              cx={current.x}
              cy={current.y}
              r="5"
              fill="#E8FFF8"
              stroke={mint}
              strokeWidth="2"
              pointerEvents="none"
            />
            <circle
              {...selectable(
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
                dragging.current = true;
                svg.current?.setPointerCapture(e.pointerId);
                onSelect("state");
              }}
            />
            <text
              x={Math.min(current.x + 15, right - 26)}
              y={current.y < top + 24 ? current.y + 25 : current.y - 16}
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
              <i style={{ background: gold }} />
              ∇F 勾配
            </button>
            <button
              onClick={() => onSelect("zdot")}
              data-selected={selected === "zdot"}
            >
              <i style={{ background: blue }} />ż 進行方向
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

function Landscape3D({
  state,
  params,
  selected,
  onSelect,
  history,
}: CommonProps & { history: Sample[] }) {
  const [camera, setCamera] = useState({ yaw: -0.68, pitch: 0.43 });
  const drag = useRef<{
    x: number;
    y: number;
    yaw: number;
    pitch: number;
  } | null>(null);
  const id = useId().replace(/:/g, "");
  const project = (z: Vec3) => {
    const a = z[0] - 0.5,
      r = z[1] - 0.5,
      s = z[2] - 0.5;
    const x = a * Math.cos(camera.yaw) - r * Math.sin(camera.yaw);
    const depth = a * Math.sin(camera.yaw) + r * Math.cos(camera.yaw);
    return {
      x: 286 + x * 278,
      y:
        180 +
        (depth * Math.sin(camera.pitch) - s * Math.cos(camera.pitch)) * 232,
      depth: depth * Math.cos(camera.pitch) + s * Math.sin(camera.pitch),
    };
  };
  const cloud = useMemo(
    () =>
      Array.from({ length: 343 }, (_, k) => {
        const z: Vec3 = [
          (k % 7) / 6,
          (Math.floor(k / 7) % 7) / 6,
          Math.floor(k / 49) / 6,
        ];
        return { z, fitness: fitnessModel(z, params).total };
      }),
    [params],
  );
  const min = Math.min(...cloud.map((p) => p.fitness)),
    max = Math.max(...cloud.map((p) => p.fitness));
  const point = project(state),
    vectors = flow(state, params);
  const factor =
    0.24 /
    Math.max(
      1,
      Math.hypot(...vectors.gradient),
      Math.hypot(...vectors.velocity),
    );
  return (
    <>
      <svg
        viewBox="0 0 580 370"
        className="ev-chart ev-chart-3d"
        tabIndex={0}
        role="group"
        aria-label="α・ρ・σの3次元座標。ドラッグまたは矢印キーで視点を回転"
        data-testid="landscape-3d"
        onPointerDown={(e) => {
          if (e.button !== 0) return;
          e.currentTarget.focus();
          drag.current = { x: e.clientX, y: e.clientY, ...camera };
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (drag.current)
            setCamera({
              yaw: drag.current.yaw + (e.clientX - drag.current.x) * 0.008,
              pitch: Math.max(
                -1.2,
                Math.min(
                  1.2,
                  drag.current.pitch + (e.clientY - drag.current.y) * 0.008,
                ),
              ),
            });
        }}
        onPointerUp={(e) => {
          drag.current = null;
          if (e.currentTarget.hasPointerCapture(e.pointerId))
            e.currentTarget.releasePointerCapture(e.pointerId);
        }}
        onPointerCancel={() => {
          drag.current = null;
        }}
        onKeyDown={(e) => {
          if (
            e.target !== e.currentTarget ||
            !["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key)
          )
            return;
          e.preventDefault();
          setCamera((c) => ({
            yaw:
              c.yaw +
              (e.key === "ArrowLeft" ? -0.1 : e.key === "ArrowRight" ? 0.1 : 0),
            pitch: Math.max(
              -1.2,
              Math.min(
                1.2,
                c.pitch +
                  (e.key === "ArrowUp"
                    ? -0.1
                    : e.key === "ArrowDown"
                      ? 0.1
                      : 0),
              ),
            ),
          }));
        }}
      >
        <Defs id={id} />
        <g stroke="#42515f" strokeWidth="1" pointerEvents="none">
          {[0, 1, 2].flatMap((axis) =>
            [0, 1, 2, 3].map((k) => {
              const a: Vec3 = [0, 0, 0],
                b: Vec3 = [0, 0, 0];
              a[(axis + 1) % 3] = b[(axis + 1) % 3] = k % 2;
              a[(axis + 2) % 3] = b[(axis + 2) % 3] = Math.floor(k / 2);
              b[axis] = 1;
              return (
                <path key={`${axis}-${k}`} d={path([project(a), project(b)])} />
              );
            }),
          )}
        </g>
        <g
          {...selectable(
            "fitness",
            selected,
            onSelect,
            "色で示した適応度 F を選択",
          )}
          data-testid="fitness-point-cloud"
        >
          {cloud
            .map((p) => ({ ...p, ...project(p.z) }))
            .sort((a, b) => a.depth - b.depth)
            .map((p, i) => (
              <circle
                key={i}
                cx={p.x}
                cy={p.y}
                r={selected === "fitness" ? 3.5 : 2.7}
                fill={heat(p.fitness, min, max)}
                opacity={
                  0.35 +
                  0.5 * clamp((p.fitness - min) / Math.max(1e-8, max - min))
                }
              >
                <title>F = {format(p.fitness)}</title>
              </circle>
            ))}
        </g>
        {(["alpha", "rho", "sigma"] as const).map((axis, i) => {
          const z: Vec3 = [0, 0, 0];
          z[i] = 1.08;
          const end = project(z),
            start = project([0, 0, 0]);
          return (
            <g
              key={axis}
              {...selectable(
                axis,
                selected,
                onSelect,
                `${["α 抽象度", "ρ 臨場感生成能力", "σ 象徴文化生成能力"][i]}の軸を選択`,
              )}
              data-testid={`${axis}-axis`}
            >
              <path
                d={path([start, end])}
                fill="none"
                stroke="transparent"
                strokeWidth="16"
              />
              <path
                d={path([start, end])}
                fill="none"
                stroke={selected === axis ? mint : "#a6b6c7"}
                strokeWidth={selected === axis ? 3 : 1.3}
              />
              <text
                x={end.x + 6}
                y={end.y + 2}
                fill={selected === axis ? mint : "#e8eef5"}
                fontSize="15"
              >
                {["α", "ρ", "σ"][i]}
              </text>
            </g>
          );
        })}
        <path
          d={path(history.map((s) => project(s.state)))}
          fill="none"
          stroke={mint}
          strokeWidth="2"
          pointerEvents="none"
        />
        {(
          [
            ["gradient", vectors.gradient, gold],
            ["zdot", vectors.velocity, blue],
          ] as const
        ).map(([key, v, color]) => (
          <g
            key={key}
            {...selectable(
              key,
              selected,
              onSelect,
              key === "gradient"
                ? "3次元の勾配を選択"
                : "3次元の進行方向を選択",
            )}
          >
            <path
              d={path([
                point,
                project(state.map((z, i) => z + v[i] * factor) as Vec3),
              ])}
              fill="none"
              stroke="transparent"
              strokeWidth="16"
            />
            <path
              d={path([
                point,
                project(state.map((z, i) => z + v[i] * factor) as Vec3),
              ])}
              fill="none"
              stroke={color}
              strokeWidth={selected === key ? 4 : 2}
              markerEnd={`url(#${id}-${key === "gradient" ? "gradient" : "velocity"})`}
            />
          </g>
        ))}
        <circle
          {...selectable("state", selected, onSelect, "現在の進化座標を選択")}
          cx={point.x}
          cy={point.y}
          r="7"
          fill="#e8fff8"
          stroke={mint}
          strokeWidth="2"
        />
        <text
          x={point.x + 13}
          y={point.y - 12}
          fill={mint}
          fontSize="12"
          pointerEvents="none"
        >
          z(t)
        </text>
        <text x="30" y="350" fill={muted} fontSize="11">
          LOW F
        </text>
        <rect
          x="82"
          y="341"
          width="100"
          height="7"
          rx="3"
          fill={`url(#${id}-heat)`}
        />
        <text x="192" y="350" fill={muted} fontSize="11">
          HIGH F
        </text>
      </svg>
      <div className="ev-chart-legend">
        <button onClick={() => setCamera({ yaw: -0.68, pitch: 0.43 })}>
          視点を戻す
        </button>
        <span>
          α {state[0].toFixed(2)} / ρ {state[1].toFixed(2)} / σ{" "}
          {state[2].toFixed(2)}
        </span>
      </div>
      <p className="ev-chart-note">
        ドラッグ・矢印キーで回転。3軸は α・ρ・σ、色が適応度 F です。
      </p>
    </>
  );
}

export function FitnessCurveComparison({
  state,
  params,
  selected,
  onSelect,
  onChange,
}: CommonProps) {
  const id = useId().replace(/:/g, "");
  const svg = useRef<SVGSVGElement>(null),
    dragging = useRef(false);
  const regionEnd = useMemo(
    () => approximationRegionEnd(state[1], state[2], params),
    [state[1], state[2], params],
  );
  const samples = useMemo(
    () =>
      Array.from({ length: 121 }, (_, i) => ({
        alpha: i / 120,
        ...approximationProjection([i / 120, state[1], state[2]], params),
      })),
    [params, state[1], state[2]],
  );
  const values = samples.flatMap((s) => [
    s.fullFitness,
    s.lowAbstractionApprox,
  ]);
  const min = Math.min(...values),
    max = Math.max(...values),
    pad = Math.max(0.15, (max - min) * 0.14),
    yMin = min - pad,
    yMax = max + pad;
  const y = (f: number) =>
    bottom - ((f - yMin) / (yMax - yMin)) * (bottom - top);
  const full = path(
    samples.map((s) => ({
      x: left + s.alpha * (right - left),
      y: y(s.fullFitness),
    })),
  );
  const approx = path(
    samples.map((s) => ({
      x: left + s.alpha * (right - left),
      y: y(s.lowAbstractionApprox),
    })),
  );
  const current = approximationProjection(state, params),
    x = left + state[0] * (right - left);
  const fullY = y(current.fullFitness),
    approxY = y(current.lowAbstractionApprox);
  const setFromPointer = (e: PointerEvent<SVGElement>) => {
    if (!svg.current) return;
    const p = localPoint(svg.current, e);
    if (p) onChange([clamp((p.x - left) / (right - left)), state[1], state[2]]);
  };
  return (
    <section
      className="ev-visual-card ev-comparison"
      data-testid="curve-comparison"
    >
      <div className="ev-visual-head">
        <div>
          <span className="ev-eyebrow">FULL vs LOW-ABSTRACTION VIEW</span>
          <h3>近似は、どこまで重なる？</h3>
        </div>
        <span className="ev-chart-badge">DEMO APPROXIMATION</span>
      </div>
      <svg
        ref={svg}
        viewBox="0 0 580 370"
        className="ev-chart"
        aria-label="完全適応度と低抽象近似を比較。横軸は抽象度α、縦軸は適応度F"
        onPointerMove={(e) => {
          if (dragging.current) setFromPointer(e);
        }}
        onPointerUp={(e) => {
          dragging.current = false;
          if (e.currentTarget.hasPointerCapture(e.pointerId))
            e.currentTarget.releasePointerCapture(e.pointerId);
        }}
        onPointerCancel={() => {
          dragging.current = false;
        }}
      >
        <Defs id={id} />
        <rect
          data-testid="approximation-region"
          data-alpha-max={regionEnd}
          x={left}
          y={top}
          width={(right - left) * regionEnd}
          height={bottom - top}
          fill={mint}
          opacity=".09"
          pointerEvents="none"
        />
        <line
          x1={left + (right - left) * regionEnd}
          x2={left + (right - left) * regionEnd}
          y1={top}
          y2={bottom}
          stroke={mint}
          strokeOpacity=".45"
          strokeDasharray="2 5"
          pointerEvents="none"
        />
        <text
          x={left + 10}
          y={top + 17}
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
            d={`${full} L${right},${bottom} L${left},${bottom} Z`}
            fill={`url(#${id}-area)`}
            pointerEvents="none"
          />
          <line
            x1={x}
            x2={x}
            y1={top}
            y2={bottom}
            stroke={mint}
            strokeOpacity=".35"
            strokeDasharray="3 5"
            pointerEvents="none"
          />
          <g
            {...selectable(
              "fitness",
              selected,
              onSelect,
              "完全適応度 F の曲線を選択",
            )}
            data-testid="full-fitness-curve"
          >
            <path d={full} stroke="transparent" strokeWidth="17" fill="none" />
            <path
              d={full}
              stroke={mint}
              strokeWidth={selected === "fitness" ? 4 : 2.5}
              fill="none"
            />
          </g>
          <g
            {...selectable(
              "approximation",
              selected,
              onSelect,
              "低抽象近似の曲線と説明を選択",
            )}
            data-testid="low-abstraction-curve"
          >
            <path
              d={approx}
              stroke="transparent"
              strokeWidth="17"
              fill="none"
            />
            <path
              d={approx}
              stroke={muted}
              strokeWidth={selected === "approximation" ? 3.5 : 2}
              strokeDasharray="7 6"
              fill="none"
            />
          </g>
          <g
            {...selectable(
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
              stroke={gold}
              strokeWidth="2"
            />
            <line
              x1={x - 5}
              x2={x + 5}
              y1={approxY}
              y2={approxY}
              stroke={gold}
            />
            <circle
              cx={x}
              cy={approxY}
              r="4"
              fill="#111923"
              stroke={muted}
              strokeWidth="2"
            />
          </g>
        </g>
        <circle
          cx={x}
          cy={fullY}
          r="12"
          fill={mint}
          opacity=".13"
          pointerEvents="none"
        />
        <circle
          cx={x}
          cy={fullY}
          r="5"
          fill="#e7fff8"
          stroke={mint}
          strokeWidth="2"
          pointerEvents="none"
        />
        <circle
          {...selectable(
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
            dragging.current = true;
            svg.current?.setPointerCapture(e.pointerId);
            onSelect("alpha");
          }}
          onKeyDown={(e) => {
            if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
              e.preventDefault();
              onSelect("alpha");
              onChange([
                clamp(
                  state[0] +
                    (e.key === "ArrowLeft" ? -1 : 1) *
                      (e.shiftKey ? 0.05 : 0.01),
                ),
                state[1],
                state[2],
              ]);
            } else if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              onSelect("alpha");
            }
          }}
        />
        <text
          x={x > right - 100 ? x - 12 : x + 12}
          y={Math.max(top + 14, fullY - 14)}
          textAnchor={x > right - 100 ? "end" : "start"}
          fill={mint}
          fontSize="12"
          pointerEvents="none"
        >
          F = {format(current.fullFitness)}
        </text>
      </svg>
      <div className="ev-chart-legend">
        <button
          onClick={() => onSelect("fitness")}
          data-selected={selected === "fitness"}
        >
          <i style={{ background: mint }} />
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
          ΔF demo <strong>{format(current.demoGap)}</strong>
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

export function FitnessTimeGraph({
  history,
  selected,
  onSelect,
}: {
  history: Sample[];
  selected: Selection;
  onSelect: CommonProps["onSelect"];
}) {
  const id = useId().replace(/:/g, "");
  const current = history.at(-1),
    duration = Math.max(5, (current?.time ?? 0) * 1.1);
  const all = history.map((s) => s.fitness),
    min = all.length ? Math.min(...all) : 0,
    max = all.length ? Math.max(...all) : 1;
  const pad = Math.max(0.12, (max - min) * 0.2),
    yMin = min - pad,
    yMax = max + pad;
  const gx = (t: number) => 57 + (t / duration) * 480,
    gy = (f: number) => 146 - ((f - yMin) / (yMax - yMin)) * 115;
  const curve = path(history.map((s) => ({ x: gx(s.time), y: gy(s.fitness) })));
  const tangentDt = current
    ? Math.min(
        duration * 0.09,
        ((yMax - yMin) * 0.25) / Math.max(0.001, Math.abs(current.rate)),
      )
    : 0;
  return (
    <section
      className="ev-visual-card ev-time-card"
      data-selected={selected === "fitness-rate"}
      data-testid="fitness-time-graph"
    >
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
          {format(current?.rate ?? 0)}
        </button>
      </div>
      <svg
        viewBox="0 0 580 190"
        className="ev-chart"
        aria-label="進化時間に対する適応度F。黄色の接線は現在の適応度変化率。"
      >
        <defs>
          <clipPath id={`${id}-time-clip`}>
            <rect x="57" y="26" width="480" height="125" />
          </clipPath>
        </defs>
        <g className="ev-grid" pointerEvents="none">
          {[0, 0.5, 1].map((t) => (
            <g key={t}>
              <line
                x1="57"
                x2="537"
                y1={gy(yMin + t * (yMax - yMin))}
                y2={gy(yMin + t * (yMax - yMin))}
              />
              <text
                x="47"
                y={gy(yMin + t * (yMax - yMin)) + 4}
                textAnchor="end"
              >
                {format(yMin + t * (yMax - yMin))}
              </text>
              <text x={gx(duration * t)} y="167" textAnchor="middle">
                {format(duration * t)}
              </text>
            </g>
          ))}
        </g>
        <text x="57" y="17" fill={muted} fontSize="11">
          F(z(t))
        </text>
        <text x="537" y="186" fill={muted} fontSize="10" textAnchor="end">
          EVOLUTIONARY TIME t
        </text>
        <g clipPath={`url(#${id}-time-clip)`}>
          <path
            {...selectable(
              "fitness",
              selected,
              onSelect,
              "適応度の時間変化を選択",
            )}
            d={curve}
            stroke={mint}
            strokeWidth="2.3"
            fill="none"
          />
          {current && (
            <>
              <g
                {...selectable(
                  "fitness-rate",
                  selected,
                  onSelect,
                  "接線 dF/dt を選択",
                )}
                data-testid="fitness-tangent"
              >
                <path
                  d={path([
                    {
                      x: gx(current.time - tangentDt),
                      y: gy(current.fitness - tangentDt * current.rate),
                    },
                    {
                      x: gx(current.time + tangentDt),
                      y: gy(current.fitness + tangentDt * current.rate),
                    },
                  ])}
                  stroke="transparent"
                  strokeWidth="17"
                  fill="none"
                />
                <path
                  d={path([
                    {
                      x: gx(current.time - tangentDt),
                      y: gy(current.fitness - tangentDt * current.rate),
                    },
                    {
                      x: gx(current.time + tangentDt),
                      y: gy(current.fitness + tangentDt * current.rate),
                    },
                  ])}
                  stroke={gold}
                  strokeWidth={selected === "fitness-rate" ? 4 : 2}
                  fill="none"
                />
              </g>
              <circle
                cx={gx(current.time)}
                cy={gy(current.fitness)}
                r="4"
                fill={mint}
                pointerEvents="none"
              />
            </>
          )}
        </g>
        {history.length < 2 && (
          <text x="290" y="90" fill={muted} fontSize="12" textAnchor="middle">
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
