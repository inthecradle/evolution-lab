import type { ReactNode } from "react";
import type { Selection } from "../../selection";
import { formatChartValue } from "../../utils/format";
import { COLORS, heatColor, PLOT, selectableProps } from "./svgUtils";
import "../visualizations.css";

type InteractivePathProps = {
  d: string;
  selection: Selection;
  selected: Selection;
  onSelect: (id: Selection) => void;
  label: string;
  stroke: string;
  strokeWidth: number;
  hitWidth?: number;
  strokeDasharray?: string;
  markerEnd?: string;
  testId?: string;
  children?: ReactNode;
};

export function InteractivePath({
  d,
  selection,
  selected,
  onSelect,
  label,
  stroke,
  strokeWidth,
  hitWidth = 16,
  strokeDasharray,
  markerEnd,
  testId,
  children,
}: InteractivePathProps) {
  return (
    <g
      {...selectableProps(selection, selected, onSelect, label)}
      data-testid={testId}
    >
      <path d={d} fill="none" stroke="transparent" strokeWidth={hitWidth} />
      <path
        d={d}
        fill="none"
        stroke={stroke}
        strokeWidth={strokeWidth}
        strokeDasharray={strokeDasharray}
        markerEnd={markerEnd}
      />
      {children}
    </g>
  );
}

const MARKER_CONFIGS = [
  ["gradient", COLORS.gold],
  ["velocity", COLORS.blue],
  ["field", COLORS.field],
] as const;

export function ChartDefs({ id }: { id: string }) {
  return (
    <defs>
      <linearGradient id={`${id}-heat`}>
        <stop stopColor={heatColor(0, 0, 1)} />
        <stop offset="1" stopColor={heatColor(1, 0, 1)} />
      </linearGradient>
      <linearGradient id={`${id}-area`} x1="0" y1="0" x2="0" y2="1">
        <stop stopColor={COLORS.mint} stopOpacity=".13" />
        <stop offset="1" stopColor={COLORS.mint} stopOpacity="0" />
      </linearGradient>
      {MARKER_CONFIGS.map(([name, color]) => (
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
        <rect
          x={PLOT.left}
          y={PLOT.top}
          width={PLOT.width}
          height={PLOT.height}
        />
      </clipPath>
    </defs>
  );
}

const GRID_TICKS = [0, 0.25, 0.5, 0.75, 1] as const;

export function AxisGrid({
  yMin,
  yMax,
  selected,
  onSelect,
  rho = false,
}: {
  yMin: number;
  yMax: number;
  selected: Selection;
  onSelect: (id: Selection) => void;
  rho?: boolean;
}) {
  const ySelection: Selection = rho ? "rho" : "fitness";
  return (
    <>
      <g className="ev-grid" pointerEvents="none">
        {GRID_TICKS.map((t) => {
          const yPos = PLOT.bottom - t * PLOT.height;
          const xPos = PLOT.left + t * PLOT.width;
          return (
            <g key={t}>
              <line x1={PLOT.left} x2={PLOT.right} y1={yPos} y2={yPos} />
              <line x1={xPos} x2={xPos} y1={PLOT.top} y2={PLOT.bottom} />
              <text x={PLOT.left - 12} y={yPos + 4} textAnchor="end">
                {formatChartValue(yMin + t * (yMax - yMin))}
              </text>
              <text x={xPos} y={PLOT.bottom + 22} textAnchor="middle">
                {t.toFixed(2)}
              </text>
            </g>
          );
        })}
      </g>
      <g
        {...selectableProps("alpha", selected, onSelect, "α 抽象度の軸を選択")}
        data-testid="alpha-axis"
      >
        <rect
          x={PLOT.left}
          y={PLOT.bottom + 27}
          width={PLOT.width}
          height="28"
          fill="transparent"
        />
        <text
          x={(PLOT.left + PLOT.right) / 2}
          y={PLOT.bottom + 45}
          fill={selected === "alpha" ? COLORS.mint : COLORS.muted}
          textAnchor="middle"
          className="ev-axis-title"
        >
          ABSTRACTION α · 抽象度
        </text>
      </g>
      <g
        {...selectableProps(
          ySelection,
          selected,
          onSelect,
          rho ? "ρ 臨場感生成能力の軸を選択" : "適応度 F の軸を選択",
        )}
        data-testid={rho ? "rho-axis" : "fitness-axis"}
      >
        <rect x="2" y="3" width="155" height="29" fill="transparent" />
        <text
          x={PLOT.left}
          y="20"
          fill={selected === ySelection ? COLORS.mint : COLORS.muted}
          className="ev-axis-title"
        >
          {rho ? "ρ · 臨場感生成能力" : "FITNESS F"}
        </text>
      </g>
    </>
  );
}
