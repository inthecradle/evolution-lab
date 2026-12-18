import type { Params, Vec3 } from "./model";
import type { AxisId, Mode, TermId } from "./selection";

export const INITIAL_STATE: Vec3 = [0.05, 0.35, 0.35];

export const STATIONARY_GRADIENT_THRESHOLD = 1e-5;
export const MARGINAL_BENEFIT_THRESHOLD = 1e-9;
export const HISTORY_LIMIT = 1800;

export const COUPLING_MIN = -0.45;
export const COUPLING_MAX = 0.9;

export const QUALITY_WARNING_THRESHOLD = 65;
export const LOW_ALPHA_WARNING_THRESHOLD = 0.2;

export const PROOF_STEP_INTERVAL_MS = 2300;
export const COMPACT_LAYOUT_BREAKPOINT = 800;
export const COMPACT_LAYOUT_QUERY = `(max-width: ${COMPACT_LAYOUT_BREAKPOINT}px)`;

export type AxisConfig = {
  id: AxisId;
  symbol: string;
  name: string;
  marginalEquation: string;
};

export const AXES: readonly [AxisConfig, AxisConfig, AxisConfig] = [
  {
    id: "alpha",
    symbol: "α",
    name: "抽象度・抽象能力",
    marginalEquation:
      "\\beta\\partial_\\alpha\\mathrm{Share}+\\nu\\partial_\\alpha G>\\partial_\\alpha C",
  },
  {
    id: "rho",
    symbol: "ρ",
    name: "臨場感生成能力",
    marginalEquation: "\\mu\\partial_\\rho\\mathrm{Pres}>\\partial_\\rho C",
  },
  {
    id: "sigma",
    symbol: "σ",
    name: "象徴文化生成能力",
    marginalEquation:
      "\\omega\\partial_\\sigma\\mathrm{Sym}>\\partial_\\sigma C",
  },
];

export type TermConfig = {
  id: TermId;
  label: string;
  kind: "BASE" | "BENEFIT" | "COST";
  color: string;
};

export const FITNESS_TERMS: readonly TermConfig[] = [
  { id: "base", label: "−V", kind: "BASE", color: "#8d9aaa" },
  { id: "share", label: "β Share", kind: "BENEFIT", color: "#65e6d0" },
  { id: "group", label: "ν G", kind: "BENEFIT", color: "#8da7ff" },
  { id: "presence", label: "μ Pres", kind: "BENEFIT", color: "#77cafa" },
  { id: "symbolic", label: "ω Sym", kind: "BENEFIT", color: "#c495ff" },
  { id: "cost", label: "−C", kind: "COST", color: "#ff6b6b" },
];

export const BENEFIT_WEIGHTS: readonly {
  termId: TermId;
  label: string;
}[] = [
  { termId: "share", label: "β Share" },
  { termId: "group", label: "ν G" },
  { termId: "presence", label: "μ Pres" },
  { termId: "symbolic", label: "ω Sym" },
];

export const MODE_OPTIONS: readonly { id: Mode; label: string }[] = [
  { id: "intuition", label: "直感" },
  { id: "mathematics", label: "数式" },
  { id: "proof", label: "証明" },
];

export type PresetId =
  "low" | "high" | "weights" | "cost" | "ascent" | "reverse";

export type PresetDefinition = {
  id: PresetId;
  label: string;
  state: Vec3;
  weights?: Params["weights"];
  costs?: Vec3;
  experiment?: boolean;
  mode?: Mode;
};

export const PRESETS: readonly PresetDefinition[] = [
  {
    id: "low",
    label: "低抽象度",
    state: [...INITIAL_STATE],
  },
  {
    id: "high",
    label: "高抽象度",
    state: [0.75, 0.65, 0.65],
  },
  {
    id: "weights",
    label: "近似を壊す",
    state: [0.08, 0.35, 0.35],
    weights: [16, 16, 16, 16],
  },
  {
    id: "cost",
    label: "コストを上げる",
    state: [0.18, 0.2, 0.2],
    costs: [12, 12, 12],
  },
  {
    id: "ascent",
    label: "勾配流を観察",
    state: [0.25, 0.2, 0.1],
    mode: "mathematics",
  },
  {
    id: "reverse",
    label: "反勾配を試す",
    state: [0.25, 0.2, 0.1],
    experiment: true,
    mode: "mathematics",
  },
];

export const PRESET_MAP: Record<PresetId, PresetDefinition> =
  Object.fromEntries(PRESETS.map((preset) => [preset.id, preset])) as Record<
    PresetId,
    PresetDefinition
  >;

export const updateVec3 = (vec: Vec3, index: number, value: number): Vec3 => [
  index === 0 ? value : vec[0],
  index === 1 ? value : vec[1],
  index === 2 ? value : vec[2],
];

export const updateWeights = (
  weights: Params["weights"],
  index: number,
  value: number,
): Params["weights"] => [
  index === 0 ? value : weights[0],
  index === 1 ? value : weights[1],
  index === 2 ? value : weights[2],
  index === 3 ? value : weights[3],
];
