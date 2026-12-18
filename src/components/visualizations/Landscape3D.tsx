import { useId, useMemo, useState } from "react";
import { AXES } from "../../constants";
import { fitnessModel, flow } from "../../model";
import type { Sample, Vec3 } from "../../model";
import { clamp, formatChartValue } from "../../utils/format";
import { ChartDefs, InteractivePath } from "./InteractivePath";
import {
  COLORS,
  type CommonVisualizationProps,
  heatColor,
  selectableProps,
  svgPath,
} from "./svgUtils";
import { usePointerDrag } from "./usePointerDrag";

type Camera = { yaw: number; pitch: number };

const INITIAL_CAMERA: Camera = { yaw: -0.68, pitch: 0.43 };
const PITCH_LIMIT = 1.2;
const CAMERA_DRAG_SENSITIVITY = 0.008;
const CAMERA_KEY_STEP = 0.1;

const AXIS_LABELS_3D = [
  "α 抽象度の軸を選択",
  "ρ 臨場感生成能力の軸を選択",
  "σ 象徴文化生成能力の軸を選択",
] as const;

const CUBE_EDGES: readonly [Vec3, Vec3][] = [0, 1, 2].flatMap((axis) =>
  [0, 1, 2, 3].map((k): [Vec3, Vec3] => {
    const a: Vec3 = [0, 0, 0];
    const b: Vec3 = [0, 0, 0];
    a[(axis + 1) % 3] = b[(axis + 1) % 3] = k % 2;
    a[(axis + 2) % 3] = b[(axis + 2) % 3] = Math.floor(k / 2);
    b[axis] = 1;
    return [a, b];
  }),
);

function project3D(z: Vec3, camera: Camera) {
  const a = z[0] - 0.5;
  const r = z[1] - 0.5;
  const s = z[2] - 0.5;
  const cosYaw = Math.cos(camera.yaw);
  const sinYaw = Math.sin(camera.yaw);
  const cosPitch = Math.cos(camera.pitch);
  const sinPitch = Math.sin(camera.pitch);
  const x = a * cosYaw - r * sinYaw;
  const depth = a * sinYaw + r * cosYaw;
  return {
    x: 286 + x * 278,
    y: 180 + (depth * sinPitch - s * cosPitch) * 232,
    depth: depth * cosPitch + s * sinPitch,
  };
}

export type Landscape3DProps = CommonVisualizationProps & {
  history: Sample[];
  dynamics?: ReturnType<typeof flow>;
};

export function Landscape3D({
  state,
  params,
  selected,
  onSelect,
  history,
  dynamics,
}: Landscape3DProps) {
  const [camera, setCamera] = useState<Camera>(INITIAL_CAMERA);
  const id = useId().replace(/:/g, "");

  const { start: startDrag, handlers: dragHandlers } = usePointerDrag<{
    x: number;
    y: number;
    yaw: number;
    pitch: number;
  }>((e, origin) => {
    setCamera({
      yaw: origin.yaw + (e.clientX - origin.x) * CAMERA_DRAG_SENSITIVITY,
      pitch: clamp(
        origin.pitch + (e.clientY - origin.y) * CAMERA_DRAG_SENSITIVITY,
        -PITCH_LIMIT,
        PITCH_LIMIT,
      ),
    });
  });

  const cloudData = useMemo(() => {
    const points = Array.from({ length: 343 }, (_, k) => {
      const z: Vec3 = [
        (k % 7) / 6,
        (Math.floor(k / 7) % 7) / 6,
        Math.floor(k / 49) / 6,
      ];
      return { z, fitness: fitnessModel(z, params).total };
    });
    let min = Infinity;
    let max = -Infinity;
    for (const p of points) {
      if (p.fitness < min) min = p.fitness;
      if (p.fitness > max) max = p.fitness;
    }
    return { points, min, max };
  }, [params]);

  const projectedCloud = useMemo(
    () =>
      cloudData.points
        .map((p) => ({ ...p, ...project3D(p.z, camera) }))
        .sort((a, b) => a.depth - b.depth),
    [cloudData, camera],
  );

  const originPoint = project3D([0, 0, 0], camera);
  const point = project3D(state, camera);
  const vectors = dynamics ?? flow(state, params);
  const factor =
    0.24 /
    Math.max(
      1,
      Math.hypot(...vectors.gradient),
      Math.hypot(...vectors.velocity),
    );

  const vectorEntries = [
    {
      key: "gradient" as const,
      v: vectors.gradient,
      color: COLORS.gold,
      label: "3次元の勾配を選択",
      marker: "gradient",
    },
    {
      key: "zdot" as const,
      v: vectors.velocity,
      color: COLORS.blue,
      label: "3次元の進行方向を選択",
      marker: "velocity",
    },
  ];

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
          startDrag(e, { x: e.clientX, y: e.clientY, ...camera });
        }}
        {...dragHandlers}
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
              (e.key === "ArrowLeft"
                ? -CAMERA_KEY_STEP
                : e.key === "ArrowRight"
                  ? CAMERA_KEY_STEP
                  : 0),
            pitch: clamp(
              c.pitch +
                (e.key === "ArrowUp"
                  ? -CAMERA_KEY_STEP
                  : e.key === "ArrowDown"
                    ? CAMERA_KEY_STEP
                    : 0),
              -PITCH_LIMIT,
              PITCH_LIMIT,
            ),
          }));
        }}
      >
        <ChartDefs id={id} />
        <g stroke="#42515f" strokeWidth="1" pointerEvents="none">
          {CUBE_EDGES.map(([a, b], index) => (
            <path
              key={index}
              d={svgPath([project3D(a, camera), project3D(b, camera)])}
            />
          ))}
        </g>
        <g
          {...selectableProps(
            "fitness",
            selected,
            onSelect,
            "色で示した適応度 F を選択",
          )}
          data-testid="fitness-point-cloud"
        >
          {projectedCloud.map((p, i) => (
            <circle
              key={i}
              cx={p.x}
              cy={p.y}
              r={selected === "fitness" ? 3.5 : 2.7}
              fill={heatColor(p.fitness, cloudData.min, cloudData.max)}
              opacity={
                0.35 +
                0.5 *
                  clamp(
                    (p.fitness - cloudData.min) /
                      Math.max(1e-8, cloudData.max - cloudData.min),
                  )
              }
            >
              <title>F = {formatChartValue(p.fitness)}</title>
            </circle>
          ))}
        </g>
        {AXES.map((axis, i) => {
          const z: Vec3 = [0, 0, 0];
          z[i] = 1.08;
          const end = project3D(z, camera);
          return (
            <InteractivePath
              key={axis.id}
              d={svgPath([originPoint, end])}
              selection={axis.id}
              selected={selected}
              onSelect={onSelect}
              label={AXIS_LABELS_3D[i]}
              testId={`${axis.id}-axis`}
              stroke={selected === axis.id ? COLORS.mint : "#a6b6c7"}
              strokeWidth={selected === axis.id ? 3 : 1.3}
            >
              <text
                x={end.x + 6}
                y={end.y + 2}
                fill={selected === axis.id ? COLORS.mint : "#e8eef5"}
                fontSize="15"
              >
                {axis.symbol}
              </text>
            </InteractivePath>
          );
        })}
        <path
          d={svgPath(history.map((s) => project3D(s.state, camera)))}
          fill="none"
          stroke={COLORS.mint}
          strokeWidth="2"
          pointerEvents="none"
        />
        {vectorEntries.map(({ key, v, color, label, marker }) => {
          const tip: Vec3 = [
            state[0] + v[0] * factor,
            state[1] + v[1] * factor,
            state[2] + v[2] * factor,
          ];
          return (
            <InteractivePath
              key={key}
              d={svgPath([point, project3D(tip, camera)])}
              selection={key}
              selected={selected}
              onSelect={onSelect}
              label={label}
              stroke={color}
              strokeWidth={selected === key ? 4 : 2}
              markerEnd={`url(#${id}-${marker})`}
            />
          );
        })}
        <circle
          {...selectableProps(
            "state",
            selected,
            onSelect,
            "現在の進化座標を選択",
          )}
          cx={point.x}
          cy={point.y}
          r="7"
          fill="#e8fff8"
          stroke={COLORS.mint}
          strokeWidth="2"
        />
        <text
          x={point.x + 13}
          y={point.y - 12}
          fill={COLORS.mint}
          fontSize="12"
          pointerEvents="none"
        >
          z(t)
        </text>
        <text x="30" y="350" fill={COLORS.muted} fontSize="11">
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
        <text x="192" y="350" fill={COLORS.muted} fontSize="11">
          HIGH F
        </text>
      </svg>
      <div className="ev-chart-legend">
        <button onClick={() => setCamera(INITIAL_CAMERA)}>視点を戻す</button>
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
