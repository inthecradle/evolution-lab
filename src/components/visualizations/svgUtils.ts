import type { KeyboardEvent, MouseEvent, PointerEvent } from "react";
import type { Params, Vec3 } from "../../model";
import type { Selection } from "../../selection";
import { clamp } from "../../utils/format";

export type Point = { x: number; y: number };

export type CommonVisualizationProps = {
  state: Vec3;
  params: Params;
  selected: Selection;
  onSelect: (id: Selection) => void;
  onChange: (z: Vec3) => void;
  showHeader?: boolean;
};

export const COLORS = {
  mint: "#65E6D0",
  muted: "#8D9AAA",
  gold: "#FFCC66",
  blue: "#8DA7FF",
  field: "#89adac",
} as const;

export const PLOT = {
  left: 57,
  right: 537,
  top: 38,
  bottom: 304,
  width: 537 - 57,
  height: 304 - 38,
} as const;

export const TIME_PLOT = {
  left: 57,
  right: 537,
  top: 26,
  bottom: 146,
  width: 480,
  height: 115,
  clipHeight: 125,
} as const;

export const svgPath = (points: readonly Point[]): string =>
  points
    .map((p, i) => `${i ? "L" : "M"}${p.x.toFixed(2)},${p.y.toFixed(2)}`)
    .join(" ");

export const stateToPlotPoint = (z: Vec3): Point => ({
  x: PLOT.left + z[0] * PLOT.width,
  y: PLOT.bottom - z[1] * PLOT.height,
});

export function heatColor(value: number, min: number, max: number): string {
  const t = clamp((value - min) / Math.max(1e-8, max - min));
  return `rgb(${Math.round(17 + t * 45)} ${Math.round(32 + t * 128)} ${Math.round(48 + t * 94)})`;
}

export function selectableProps(
  id: Selection,
  selected: Selection,
  onSelect: (id: Selection) => void,
  label: string,
) {
  return {
    role: "button" as const,
    tabIndex: 0,
    "aria-label": label,
    "data-selected": selected === id,
    "data-selection": id,
    onClick: (e: MouseEvent<SVGElement>) => {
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

export function getSvgLocalPoint(
  svg: SVGSVGElement,
  event: PointerEvent<SVGElement>,
): DOMPoint | null {
  const matrix = svg.getScreenCTM();
  if (!matrix) return null;
  const p = svg.createSVGPoint();
  p.x = event.clientX;
  p.y = event.clientY;
  return p.matrixTransform(matrix.inverse());
}

/** Marching squares; each segment is linearly interpolated in the sampled field. */
export function buildContours(values: number[][], levels: number[]): string[] {
  const n = values.length - 1;
  return levels.map((level) => {
    const segments: string[] = [];
    for (let j = 0; j < n; j++) {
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
              x: PLOT.left + ((a.x + t * (b.x - a.x)) / n) * PLOT.width,
              y: PLOT.bottom - ((a.y + t * (b.y - a.y)) / n) * PLOT.height,
            });
          }
        });
        for (let k = 0; k + 1 < intersections.length; k += 2) {
          segments.push(svgPath(intersections.slice(k, k + 2)));
        }
      }
    }
    return segments.join(" ");
  });
}
